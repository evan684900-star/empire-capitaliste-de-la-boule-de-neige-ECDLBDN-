import * as THREE from 'three';
import { CONFIG } from './config.js';
import { textureHalo } from './affiches.js';

const LUMIERES = ['#ff4a3d', '#ffd23f', '#5fe08a', '#5fbcff', '#ff8ae0', '#ffffff'].map((c) => new THREE.Color(c));
const hasard = (a, b) => a + Math.random() * (b - a);

/** Réserve de particules : positions sur le processeur, un seul appel de dessin. */
class Particules {
  constructor(max, { additif = false, carre = false } = {}) {
    this.max = max; this.n = 0;
    this.p = new Float32Array(max * 3); this.v = new Float32Array(max * 3);
    this.c = new Float32Array(max * 4); this.t = new Float32Array(max);
    this.vie = new Float32Array(max); this.duree = new Float32Array(max);
    this.g = new Float32Array(max); this.frein = new Float32Array(max);
    const geo = this.geo = new THREE.BufferGeometry();
    const attr = (nom, tab, k) => { const a = new THREE.BufferAttribute(tab, k); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(nom, a); return a; };
    this.attrs = [attr('position', this.p, 3), attr('teinte', this.c, 4), attr('taille', this.t, 1)];
    geo.setDrawRange(0, 0);
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: additif ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { hauteur: { value: 600 }, halo: { value: carre ? null : textureHalo() }, temps: { value: 0 } },
      vertexShader: `attribute vec4 teinte; attribute float taille; uniform float hauteur; varying vec4 c; varying float id;
        void main() { c = teinte; id = position.x * 9. + position.y * 13.; vec4 p = modelViewMatrix * vec4(position, 1.);
          gl_Position = projectionMatrix * p; gl_PointSize = taille * hauteur / -p.z; }`,
      fragmentShader: `varying vec4 c; varying float id; uniform sampler2D halo;
        void main() { ${carre
          ? 'vec2 q = gl_PointCoord - .5; float s = sin(id), k = cos(id); q = mat2(k, -s, s, k) * q; if (abs(q.x) > .34 || abs(q.y) > .34 * abs(cos(id * .7))) discard; gl_FragColor = c;'
          : `gl_FragColor = vec4(c.rgb * ${additif ? '2.2' : '1.'}, c.a * texture2D(halo, gl_PointCoord).a);`}
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.objet = new THREE.Points(geo, this.mat);
    this.objet.frustumCulled = false;
  }

  emettre(x, y, z, vx, vy, vz, couleur, taille, duree, gravite, frein) {
    if (this.n >= this.max) return;
    const i = this.n++;
    this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3);
    this.c.set([couleur.r, couleur.g, couleur.b, 1], i * 4);
    this.t[i] = taille; this.vie[i] = this.duree[i] = duree; this.g[i] = gravite; this.frein[i] = frein;
  }

  maj(dt, hauteur) {
    this.mat.uniforms.hauteur.value = hauteur;
    if (!this.n && !this.geo.drawRange.count) return;
    const { p, v, c, t, vie, duree, g, frein } = this;
    for (let i = 0; i < this.n; i++) {
      vie[i] -= dt;
      if (vie[i] <= 0) { // on remplace la morte par la dernière
        const j = --this.n;
        p.copyWithin(i * 3, j * 3, j * 3 + 3); v.copyWithin(i * 3, j * 3, j * 3 + 3); c.copyWithin(i * 4, j * 4, j * 4 + 4);
        t[i] = t[j]; vie[i] = vie[j]; duree[i] = duree[j]; g[i] = g[j]; frein[i] = frein[j];
        i--; continue;
      }
      const k = Math.exp(-frein[i] * dt), a = i * 3;
      v[a] *= k; v[a + 1] = v[a + 1] * k - g[i] * dt; v[a + 2] *= k;
      p[a] += v[a] * dt; p[a + 1] = Math.max(0.03, p[a + 1] + v[a + 1] * dt); p[a + 2] += v[a + 2] * dt;
      c[i * 4 + 3] = Math.min(1, (vie[i] / duree[i]) * 2);
    }
    this.geo.setDrawRange(0, this.n);
    for (const a of this.attrs) a.needsUpdate = true;
  }
}

export class Effets {
  constructor(scene, sons) {
    this.sons = sons;
    this.poudre = new Particules(600);
    this.confettis = new Particules(700, { carre: true });
    this.feux = new Particules(2600, { additif: true });
    this.flocons = this.creerFlocons(2600);
    scene.add(this.poudre.objet, this.confettis.objet, this.feux.objet, this.flocons);
    this.blanc = new THREE.Color('#f4f8ff');
    this.gris = new THREE.Color('#b9b3cc');
    this.fumee = 0;
    this.cheminee = true; // éteinte quand la maison est avalée
    this.tempete = 0;
    this.fusees = [];
    this.reste = 0; this.prochain = 0;
  }

  /** Neige qui tombe : un cube de flocons replié autour de la caméra, animé par la carte graphique. */
  creerFlocons(n) {
    const pos = new Float32Array(n * 3).map(() => Math.random() * 40);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { force: { value: 0 }, temps: { value: 0 }, oeil: { value: new THREE.Vector3() }, hauteur: { value: 600 }, halo: { value: textureHalo() } },
      vertexShader: `uniform float temps, hauteur, force; uniform vec3 oeil; varying float a;
        void main() { vec3 p = position; p.y -= temps * (1.1 + fract(position.x * 7.) * .9);
          p.x += sin(temps * .7 + position.z) * .6; p.z += cos(temps * .5 + position.x) * .5;
          p = mod(p - oeil + 20., 40.) - 20. + oeil;
          vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v;
          a = smoothstep(1., 4., -v.z) * smoothstep(20., 13., length(p - oeil)) * step(0., p.y);
          // La moitié des flocons n'apparaît que pendant une tempête.
          a *= max(step(fract(position.x * 3.7), .5), force);
          gl_PointSize = (.1 + fract(position.z * 5.) * .1) * (1. + force * .5) * hauteur / max(1., -v.z); }`,
      fragmentShader: 'varying float a; uniform sampler2D halo; void main() { gl_FragColor = vec4(1., 1., 1., texture2D(halo, gl_PointCoord).a * a); }',
    });
    const o = new THREE.Points(g, m);
    o.frustumCulled = false;
    return o;
  }

  /** Petite gerbe de poudreuse au pied de la boule. */
  poudreuse(jeu) {
    const r = jeu.rayon, s = Math.sin(jeu.cap), c = Math.cos(jeu.cap);
    for (let i = 0; i < 2; i++) {
      const cote = hasard(-1, 1) * r;
      this.poudre.emettre(
        jeu.x + s * r * 0.6 - c * cote, 0.05, jeu.z + c * r * 0.6 + s * cote,
        s * jeu.vitesse * 0.6 + hasard(-0.6, 0.6), hasard(0.4, 1.2 + r * 0.7), c * jeu.vitesse * 0.6 + hasard(-0.6, 0.6),
        this.blanc, hasard(0.12, 0.25) * (1 + r * 0.6), hasard(0.35, 0.7), 4, 1.5);
    }
  }

  /** Gerbe de neige au point d'impact. */
  impact(x, z, diametre) {
    const n = Math.min(60, 14 + diametre * 8), h = diametre * 0.5;
    for (let i = 0; i < n; i++) {
      const a = hasard(0, 6.283), v = hasard(0.5, 2.2 + diametre * 0.4);
      this.poudre.emettre(x, hasard(0.1, h + 0.1), z, Math.cos(a) * v, hasard(0.5, 2.5), Math.sin(a) * v, this.blanc, hasard(0.12, 0.3) * (1 + diametre * 0.12), hasard(0.4, 0.9), 5, 1.4);
    }
  }

  /** La neige accumulée sur les branches tombe d'un coup. */
  neigeDuSapin({ x, z, r, h }) {
    for (let i = 0; i < 70; i++) {
      const a = hasard(0, 6.283), t = Math.random(), d = r * (1 - t) * hasard(0.6, 1.1);
      this.poudre.emettre(x + Math.cos(a) * d, h * (0.25 + t * 0.7), z + Math.sin(a) * d, Math.cos(a) * 0.7, hasard(-0.5, 0.8), Math.sin(a) * 0.7, this.blanc, hasard(0.15, 0.36), hasard(0.8, 1.6), 3.2, 1);
    }
  }

  fete(x, y, z, force) {
    for (let i = 0; i < force; i++) {
      const a = hasard(0, 6.283), v = hasard(1, 5);
      this.confettis.emettre(x, y, z, Math.cos(a) * v, hasard(4, 9.5), Math.sin(a) * v, LUMIERES[i % 6], hasard(0.14, 0.24), hasard(1.6, 3.2), 7, 1.1);
    }
  }

  artifice(duree) { this.reste = duree; this.prochain = 0; }
  arreter() { this.reste = 0; }

  maj(dt, jeu, camera, hauteur, tempete = false) {
    const f = this.flocons.material.uniforms;
    // La tempête accélère et épaissit la chute, en douceur.
    this.tempete += ((tempete ? 1 : 0) - this.tempete) * Math.min(1, dt * 1.5);
    f.temps.value += dt * (1 + this.tempete * 2.5); f.force.value = this.tempete; f.hauteur.value = hauteur; f.oeil.value.copy(camera.cam.position);

    // Fumée de la cheminée
    this.fumee -= dt;
    if (this.fumee <= 0 && this.cheminee) {
      this.fumee = 0.28;
      const c = CONFIG.maison;
      this.poudre.emettre(c.x + 3, 7.7, c.z - 1, hasard(0.2, 0.6), 1.1, hasard(-0.2, 0.2), this.gris, hasard(0.8, 1.3), hasard(3, 4.5), -0.12, 0.15);
    }

    if (this.reste > 0) {
      this.reste -= dt; this.prochain -= dt;
      if (this.prochain <= 0) {
        this.prochain = hasard(0.25, 0.65);
        // Devant la caméra, quel que soit l'endroit où l'on a vendu.
        const a = camera.lacet + hasard(-0.55, 0.55), d = hasard(26, 40);
        this.fusees.push({ x: jeu.x + Math.sin(a) * d, z: jeu.z + Math.cos(a) * d, y: 1, but: hasard(16, 27), couleur: LUMIERES[Math.floor(hasard(0, 6))] });
        this.sons.fusee();
      }
    }
    this.fusees = this.fusees.filter((r) => {
      r.y += (r.but + 6 - r.y) * dt * 1.7;
      this.feux.emettre(r.x, r.y, r.z, hasard(-0.3, 0.3), -1, hasard(-0.3, 0.3), LUMIERES[1], 0.5, 0.45, 1, 1);
      if (r.y < r.but) return true;
      for (let i = 0; i < 130; i++) {
        const u = hasard(-1, 1), a = hasard(0, 6.283), k = Math.sqrt(1 - u * u), v = hasard(8, 11);
        this.feux.emettre(r.x, r.y, r.z, Math.cos(a) * k * v, u * v, Math.sin(a) * k * v, i % 5 ? r.couleur : LUMIERES[5], hasard(0.7, 1.2), hasard(1.1, 2.1), 2.6, 1.3);
      }
      this.sons.explosion();
      return false;
    });
    this.poudre.maj(dt, hauteur); this.confettis.maj(dt, hauteur); this.feux.maj(dt, hauteur);
  }
}
