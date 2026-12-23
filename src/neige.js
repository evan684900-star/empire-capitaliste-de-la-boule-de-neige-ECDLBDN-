import * as THREE from 'three';
import { CONFIG } from './config.js';

// Taille du terrain, cases par côté, côté d'une case : ils changent à l'Acte II.
let T, N, CASE;
const PAS_REPOUSSE = 0.1;

/** Grille de neige restante (0 = herbe, 1 = neige fraîche) et sa texture. */
export class Neige {
  constructor() {
    this.uniformes = { uNeige: { value: null }, uTaille: { value: 1 }, uCase: { value: 1 } };
    this.dimensionner(false);
    this.attente = 0;
    this.sol = this.creerSol();
  }

  /** Terrain du jardin, ou de l'Acte II ; les traces déjà faites restent en place. */
  dimensionner(grand) {
    const taille = grand ? CONFIG.acte2.taille : CONFIG.jardin.taille, n = grand ? CONFIG.acte2.resolution : CONFIG.neige.resolution;
    if (this.grille && taille === T) return;
    const grille = new Float32Array(n * n).fill(1), pixels = new Uint8Array(n * n).fill(255);
    if (this.grille && grand) for (let k = 0; k < grille.length; k++) {
      const x = ((k % n) + 0.5) / n * taille - taille / 2, z = (Math.floor(k / n) + 0.5) / n * taille - taille / 2;
      if (Math.max(Math.abs(x), Math.abs(z)) < T / 2) { grille[k] = this.lire(x, z); pixels[k] = grille[k] * 255; }
    }
    T = taille; N = n; CASE = T / N;
    Object.assign(this, { grille, pixels });
    this.texture?.dispose();
    this.texture = new THREE.DataTexture(pixels, N, N, THREE.RedFormat);
    this.texture.magFilter = this.texture.minFilter = THREE.LinearFilter;
    this.texture.unpackAlignment = 1;
    this.texture.needsUpdate = true;
    this.uniformes.uNeige.value = this.texture; this.uniformes.uTaille.value = T; this.uniformes.uCase.value = CASE * 0.8;
  }

  remplir() {
    this.grille.fill(1);
    this.pixels.fill(255);
    this.texture.needsUpdate = true;
  }

  lire(x, z) {
    const i = Math.floor((x + T / 2) / CASE), j = Math.floor((z + T / 2) / CASE);
    return i < 0 || j < 0 || i >= N || j >= N ? 0 : this.grille[j * N + i];
  }

  /**
   * Neige moyenne juste devant la boule, sur toute sa largeur.
   * On sonde au-delà de la zone que la boule vient elle-même de vider : le résultat
   * ne dépend donc pas du nombre d'images par seconde.
   */
  fraicheur(x, z, dx, dz, rayon) {
    const avant = Math.max(rayon, CASE) + CASE * 1.6;
    const n = Math.max(3, Math.ceil((rayon * 2) / CASE));
    let total = 0;
    for (let k = 0; k < n; k++) {
      const cote = ((k + 0.5) / n * 2 - 1) * rayon * 0.9;
      total += this.lire(x + dx * avant - dz * cote, z + dz * avant + dx * cote);
    }
    return total / n;
  }

  /** Vide un disque de la largeur de la boule, avec un bord adouci. */
  vider(x, z, rayon) {
    const r = Math.max(rayon, CASE * 0.75);
    const cx = (x + T / 2) / CASE - 0.5, cz = (z + T / 2) / CASE - 0.5, rc = r / CASE + 0.5;
    const i0 = Math.max(0, Math.ceil(cx - rc)), i1 = Math.min(N - 1, Math.floor(cx + rc));
    const j0 = Math.max(0, Math.ceil(cz - rc)), j1 = Math.min(N - 1, Math.floor(cz + rc));
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const reste = 1 - Math.min(1, rc - Math.hypot(i - cx, j - cz));
        const k = j * N + i;
        if (reste < this.grille[k]) {
          this.grille[k] = reste;
          this.pixels[k] = reste * 255;
          this.modifiee = true;
        }
      }
    }
  }

  /** acceleration > 1 pendant une tempête. */
  maj(dt, acceleration = 1) {
    this.attente += dt;
    if (this.attente >= PAS_REPOUSSE) {
      const plus = (this.attente * acceleration) / CONFIG.neige.dureeRepousse;
      this.attente = 0;
      const { grille, pixels } = this;
      for (let k = 0; k < grille.length; k++) {
        if (grille[k] < 1) {
          grille[k] = Math.min(1, grille[k] + plus);
          pixels[k] = grille[k] * 255;
          this.modifiee = true;
        }
      }
    }
    if (this.modifiee) { this.texture.needsUpdate = true; this.modifiee = false; }
  }

  /** Un seul grand plan : dans le jardin, la grille mélange neige et herbe ; au-delà, tout est blanc. */
  creerSol() {
    const mat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.uniformes);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vSol;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSol = vec2(position.x, -position.y);');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
          uniform sampler2D uNeige;
          uniform float uTaille, uCase;
          varying vec2 vSol;
          float hasard(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
          float bruit(vec2 p) {
            vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
            return mix(mix(hasard(i), hasard(i + vec2(1, 0)), f.x), mix(hasard(i + vec2(0, 1)), hasard(i + vec2(1, 1)), f.x), f.y);
          }
          float neigeEn(vec2 p) {
            vec2 uv = p / uTaille + .5;
            vec2 d = step(vec2(0), uv) * step(uv, vec2(1));
            return mix(1., texture2D(uNeige, uv).r, d.x * d.y);
          }`)
        .replace('#include <map_fragment>', `
          float fin = bruit(vSol * 9.), gros = bruit(vSol * .35);
          float couche = neigeEn(vSol);
          float blanc = smoothstep(.06, .94, couche + (fin - .5) * .5 * (1. - couche));
          vec3 herbe = mix(vec3(.075, .16, .05), vec3(.2, .33, .09), bruit(vSol * vec2(26., 19.)));
          herbe = mix(herbe, vec3(.24, .2, .1), gros * .35);
          vec3 poudre = mix(vec3(.72, .81, .97), vec3(.96, .97, 1.), .35 + .45 * gros + .2 * fin);
          // Neige alentour : ombre au pied des talus, liseré clair sur leur crête.
          float autour = (neigeEn(vSol + vec2(.38, 0.)) + neigeEn(vSol - vec2(.38, 0.)) + neigeEn(vSol + vec2(0., .38)) + neigeEn(vSol - vec2(0., .38))) * .25;
          herbe *= 1. - .6 * autour;
          poudre = mix(poudre, vec3(.6, .72, .95), clamp(1. - couche, 0., 1.) * .5) + (1. - autour) * .07;
          diffuseColor.rgb = mix(herbe, poudre, blanc);`)
        .replace('#include <opaque_fragment>', `
          // Paillettes : quelques grains s'allument selon l'angle de vue.
          vec2 grain = floor(vSol * 17.);
          float tirage = hasard(grain * .37 + 3.1);
          float eclat = pow(max(0., sin(tirage * 900. + dot(cameraPosition, vec3(2.1, 1.3, 1.7)))), 24.);
          float rond = smoothstep(.45, .1, length(fract(vSol * 17.) - .5));
          outgoingLight += vec3(1., .96, .88) * step(.965, tirage) * eclat * rond * blanc * 2.4 * smoothstep(26., 5., length(vViewPosition));
          #include <opaque_fragment>`)
        .replace('#include <normal_fragment_maps>', `
          float e = uCase;
          vec2 pente = vec2(neigeEn(vSol + vec2(e, 0.)) - neigeEn(vSol - vec2(e, 0.)), neigeEn(vSol + vec2(0., e)) - neigeEn(vSol - vec2(0., e)));
          vec2 dune = vec2(bruit(vSol * .8 + 7.) - .5, bruit(vSol * .8 + 31.) - .5) * .42;
          normal = normalize((viewMatrix * vec4(normalize(vec3(-pente.x * .9 + dune.x, 1., -pente.y * .9 + dune.y)), 0.)).xyz);`);
    };
    const sol = new THREE.Mesh(new THREE.PlaneGeometry(620, 620), mat);
    sol.rotation.x = -Math.PI / 2;
    sol.receiveShadow = true;
    return sol;
  }
}
