import * as THREE from 'three';
import { CONFIG } from './config.js';
import { Assemblage, MAT } from './formes.js';
import { AFFICHES } from './textes.js';
import { textureAffiche, textureEnseigne, textureHalo } from './affiches.js';

const DEMI = CONFIG.jardin.taille / 2;
const LUMIERES = ['#ff4a3d', '#ffd23f', '#4fd67a', '#4db4ff', '#ff8ae0'];
const NEIGE = '#eef4ff', BOIS = '#7a4a2b', BOIS_CLAIR = '#a9713f';

const couleurs = (...c) => c.map((x) => new THREE.Color(x));
const HEURES = {
  bas: couleurs('#e0a9ad', '#5d5f9f'), milieu: couleurs('#6a6fb8', '#26357c'), haut: couleurs('#1a2260', '#090e2e'),
  ambiance: couleurs('#a9baff', '#8ca2ff'), soleil: couleurs('#ffb98a', '#b9c8ff'),
};

// Hasard reproductible : le jardin est le même à chaque visite.
let graine = 7;
const alea = (a = 0, b = 1) => { graine = (graine * 16807) % 2147483647; return a + (graine / 2147483647) * (b - a); };

export class Decor {
  constructor(scene) {
    this.scene = scene;
    this.obstacles = []; // cercles { x, z, r }
    this.caches = []; // objets qui deviennent fantômes devant la caméra
    this.ampoules = [];
    this.lueurs = []; // [x, z, demi-largeur, demi-profondeur]
    this.temps = 0;

    this.ciel();
    this.eclairage();
    this.montagnes();
    this.cloture();
    this.maison(CONFIG.maison.x, CONFIG.maison.z);
    this.stand();
    this.sapins();
    this.affiches();
    this.bonhommeDeNeige(-3.75, -13);
    this.cadeaux(3.1, -13.3);
    this.allumerGuirlandes();
    this.allumerFlaques();
  }

  ciel() {
    const horizon = '#c9a9bf';
    this.scene.fog = new THREE.Fog(horizon, 40, 235);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(300, 24, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: { bas: { value: new THREE.Color(horizon) }, milieu: { value: new THREE.Color('#5d6bb0') }, haut: { value: new THREE.Color('#131a48') }, nuit: { value: 0 }, temps: { value: 0 } },
        vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `varying vec3 d; uniform vec3 bas, milieu, haut; uniform float nuit, temps;
          // Aurore boréale : deux rideaux qui ondulent, visibles seulement la nuit.
          vec3 aurore(vec3 n) {
            float a = atan(n.z, n.x), y = n.y;
            float onde = sin(a * 3. + temps * .12 + sin(a * 7. - temps * .17) * .7);
            float plis = .68 + .32 * sin(a * 46. + sin(a * 11. + temps * .4) * 3.);
            float r1 = y - .24 - .06 * onde, r2 = y - .4 - .07 * sin(a * 2. - temps * .1);
            float v1 = smoothstep(0., .03, r1) * exp(-max(r1, 0.) * 9.), v2 = smoothstep(0., .03, r2) * exp(-max(r2, 0.) * 8.);
            return (mix(vec3(.05, .55, .32), vec3(.32, .12, .5), smoothstep(0., .25, r1)) * v1 + vec3(.12, .2, .5) * v2 * .7) * plis;
          }
          void main() { vec3 n = normalize(d); float h = n.y;
            gl_FragColor = vec4(mix(mix(bas, milieu, smoothstep(0., .2, h)), haut, smoothstep(.12, .6, h)) + aurore(n) * nuit * .6, 1.);
            // Lueur du couchant, puis lune et son halo
            gl_FragColor.rgb += vec3(1., .42, .16) * pow(max(0., dot(n, normalize(vec3(.55, .02, -.83)))), 7.) * .5 * (1. - nuit) * smoothstep(.45, .0, abs(h));
            float lune = dot(n, normalize(vec3(-.42, .2, -.88)));
            float cratere = .82 + .18 * sin(n.x * 160.) * sin(n.y * 190.);
            gl_FragColor.rgb += vec3(1.5, 1.42, 1.25) * smoothstep(.9988, .99905, lune) * cratere * (.55 + .7 * nuit) + vec3(.45, .5, .75) * pow(max(0., lune), 160.) * (.25 + .5 * nuit);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    );
    dome.frustumCulled = false;
    this.teintesCiel = dome.material.uniforms;
    const pos = [];
    for (let i = 0; i < 350; i++) {
      const a = alea(0, 6.283), y = alea(0.2, 1), r = Math.sqrt(1 - y * y);
      pos.push(Math.cos(a) * r * 280, y * 280, Math.sin(a) * r * 280);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const etoiles = new THREE.Points(g, new THREE.PointsMaterial({ color: '#fff3d6', size: 1.8, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8 }));
    this.voute = new THREE.Group().add(dome, etoiles);
    this.scene.add(this.voute);
  }

  eclairage() {
    this.ambiance = new THREE.HemisphereLight('#a9baff', '#9a87b8', 1.5);
    this.scene.add(this.ambiance);
    this.soleil = new THREE.DirectionalLight('#ffb98a', 3);
    this.soleil.castShadow = true;
    this.soleil.shadow.mapSize.set(2048, 2048);
    this.soleil.shadow.radius = 3;
    this.soleil.shadow.normalBias = 0.04;
    this.scene.add(this.soleil, this.soleil.target);
    const lampe = this.lampe = new THREE.PointLight('#ffb35c', 16, 16, 1.8);
    lampe.position.set(CONFIG.stand.position.x, 2.6, CONFIG.stand.position.z + 1.8);
    this.scene.add(lampe);
  }

  /** Suspend des ampoules entre deux points, avec un peu de mou. */
  guirlande(a, b, mou = 0.35, pas = 0.55) {
    const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / pas));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      this.ampoules.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - mou * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]);
    }
  }

  cloture() {
    const f = new Assemblage(), verres = new Assemblage(), n = 20, pas = (DEMI * 2) / n, bord = DEMI + 0.25;
    for (let cote = 0; cote < 4; cote++) {
      const a = (cote * Math.PI) / 2, s = Math.sin(a), c = Math.cos(a);
      const w = (u, v) => [u * c + v * s, -u * s + v * c];
      for (const y of [0.4, 0.8]) {
        const [x, z] = w(0, bord);
        f.boite(DEMI * 2 + 0.6, 0.1, 0.06, BOIS_CLAIR, x, y, z, [0, a, 0]);
      }
      for (let i = 0; i < n * 3; i++) {
        const [x, z] = w(-DEMI + (i + 0.5) * (pas / 3), bord - 0.05);
        f.boite(0.2, 1, 0.05, BOIS_CLAIR, x, 0.55, z, [0, a, 0]);
        f.boite(0.24, 0.07, 0.11, NEIGE, x, 1.08, z, [0, a, 0]);
      }
      for (let i = 0; i < n; i++) {
        const [x, z] = w(-DEMI + i * pas, bord), [x2, z2] = w(-DEMI + (i + 1) * pas, bord);
        f.boite(0.18, 1.6, 0.18, BOIS, x, 0.8, z, [0, a, 0]);
        f.sphere(0.17, NEIGE, x, 1.62, z, [1, 0.6, 1], 1);
        this.guirlande([x, 1.55, z], [x2, 1.55, z2], 0.3);
        if (i % 5 === 2) this.lanterne(f, verres, x, z, a);
      }
    }
    this.scene.add(f.mesh(), verres.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(2.4, 2, 1.7) }), false));
  }

  lanterne(f, verres, x, z, a) {
    f.boite(0.3, 0.06, 0.3, '#2b2436', x, 1.74, z, [0, a, 0]).cylindre(0.03, 0.24, 0.16, '#2b2436', x, 2.2, z, [0, a + Math.PI / 4, 0], 4);
    for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.boite(0.03, 0.36, 0.03, '#2b2436', x + u * 0.11, 1.94, z + v * 0.11);
    verres.boite(0.17, 0.3, 0.17, '#ffb648', x, 1.92, z, [0, a, 0]);
    this.lueurs.push([x - Math.sin(a) * 1.1, z - Math.cos(a) * 1.1, 3.4, 3.4]);
  }

  /** Flaques de lumière chaude sur la neige, sous les lanternes et les fenêtres. */
  allumerFlaques() {
    const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    const m = new THREE.MeshBasicMaterial({ map: textureHalo(), color: '#ffa22e', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    this.flaques = new THREE.InstancedMesh(g, m, this.lueurs.length);
    const o = new THREE.Object3D();
    this.lueurs.forEach(([x, z, l, p], i) => { o.position.set(x, 0.035, z); o.scale.set(l, 1, p); o.updateMatrix(); this.flaques.setMatrixAt(i, o.matrix); });
    this.flaques.frustumCulled = false;
    this.scene.add(this.flaques);
  }

  /** Chaîne de montagnes tout autour, adoucie par la brume. */
  montagnes() {
    const f = new Assemblage();
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * Math.PI * 2 + alea(-0.06, 0.06), d = i % 2 ? alea(118, 130) : alea(140, 158);
      const h = alea(17, 30) * (i % 2 ? 0.75 : 1.35), r = h * alea(1.05, 1.4), x = Math.cos(a) * d, z = Math.sin(a) * d, tour = alea(0, 3);
      const pierre = new THREE.CylinderGeometry(0, r, h, 7, 3), p = pierre.attributes.position;
      for (let k = 0; k < p.count; k++) { // sommets bousculés, de façon identique pour les points confondus
        const s = Math.sin(p.getX(k).toFixed(2) * 12.9 + p.getY(k).toFixed(2) * 78.2 + p.getZ(k).toFixed(2) * 37.7 + i) * r * 0.09;
        p.setX(k, p.getX(k) + s); p.setZ(k, p.getZ(k) - s);
      }
      f.ajouter(pierre, i % 3 ? '#6d78b4' : '#7c80b8', { p: [x, h / 2 - 2, z], r: [0, tour, 0] });
      f.jupe(r * 0.5, h * 0.5, 0, '#e8eeff', '#ffffff', tour, 6);
      f.parties.at(-1).translate(x, h * 0.5 - 1.2, z);
    }
    const m = f.mesh(MAT.opaque, false);
    m.receiveShadow = false;
    this.scene.add(m);
  }

  sapin(x, z, e, { decore = false, ombre = true } = {}) {
    const f = new Assemblage(), vert = [['#2f7a4a', '#123f2c'], ['#38855a', '#17493a'], ['#2a6b50', '#0f3a30']][Math.floor(alea(0, 3))];
    f.cylindre(0.16, 0.22, 0.9, BOIS, 0, 0.45, 0, undefined, 7);
    for (let i = 0; i < 5; i++) {
      const r = 1.45 - i * 0.24, h = 1.3 - i * 0.08, y = 0.6 + i * 0.62, tour = alea(0, 3), dents = 9 - i;
      f.jupe(r, h, y, vert[0], vert[1], tour, dents);
      const k = alea(0.62, 0.8); // la neige couvre plus ou moins chaque étage
      f.jupe(r * k, h * k, y + h * (1 - k) + 0.05, '#dfe9ff', '#ffffff', tour, dents);
    }
    const m = f.mesh(MAT.opaque, ombre);
    m.position.set(x, 0, z);
    m.scale.setScalar(e);
    this.scene.add(m);
    this.caches.push({ mesh: m, x, z, r: 1.4 * e, h: 4 * e, sapin: true, secousse: 0 });
    if (!decore) return;
    for (let i = 0; i < 26; i++) {
      const t = i / 26, a = t * 25, r = (1.32 - t * 1.12) * e;
      this.ampoules.push([x + Math.cos(a) * r, (0.75 + t * 2.75) * e, z + Math.sin(a) * r]);
    }
    const etoile = new THREE.Mesh(new THREE.OctahedronGeometry(0.24 * e), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd23a').multiplyScalar(2.2) }));
    etoile.position.set(x, 4.05 * e, z);
    this.scene.add(etoile);
  }

  sapins() {
    // Dans le jardin : assez espacés pour laisser passer une boule de 6 m.
    for (const [x, z, e] of [[-15, -6, 1.25], [15.5, 1, 1.4], [-10.5, 12, 1.15], [9.5, 17, 1.2], [21, -15, 1.3], [-21.5, 5, 1.1]]) {
      this.sapin(x, z, e, { decore: true });
      this.obstacles.push({ x, z, r: 0.62 * e });
    }
    // Le long de la clôture, puis la forêt autour.
    for (const [x, z] of [[-27.6, 27.4], [27.4, 27.6], [27.5, -27.4], [-27.5, -26], [-27.8, -3], [27.7, -8], [27.8, 15], [-27.7, 17], [12, 27.8], [-15, 27.7], [17.5, -27.7], [6.5, -27.9]]) {
      const e = alea(0.95, 1.3);
      this.sapin(x, z, e, { decore: alea() < 0.4 });
      this.obstacles.push({ x, z, r: 0.62 * e });
    }
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * Math.PI * 2 + alea(-0.05, 0.05), c = Math.cos(a), s = Math.sin(a);
      const d = (DEMI + alea(5, 17)) / Math.max(Math.abs(c), Math.abs(s));
      this.sapin(c * d, s * d, alea(1.4, 2.7), { ombre: false });
    }
  }

  maison(x, z) {
    const f = new Assemblage(), MUR = '#a8423a', CREME = '#f7e6c8';
    f.boite(10, 3.6, 6, MUR, 0, 1.8, 0);
    f.boite(10.2, 0.35, 6.2, '#6e6a78', 0, 0.17, 0);
    for (const s of [-1, 1]) {
      f.boite(11, 0.22, 4.7, '#5a2f33', 0, 4.78, s * 1.78, [s * 0.68, 0, 0]);
      f.boite(11.1, 0.2, 4.75, NEIGE, 0, 4.95, s * 1.83, [s * 0.68, 0, 0]);
      f.boite(0.26, 3.7, 0.26, CREME, s * 4.95, 1.85, 3);
      // Pignons
      const p = new THREE.CylinderGeometry(0, 3.05, 2.35, 4, 1);
      f.ajouter(p, MUR, { p: [s * 4.92, 4.75, 0], r: [0, Math.PI / 4, 0], s: [0.05, 1, 1.39] });
    }
    f.boite(0.9, 2.2, 0.9, '#8a3630', 3, 6, -1);
    f.boite(1.1, 0.25, 1.1, NEIGE, 3, 7.15, -1);
    f.boite(1.5, 2.5, 0.14, CREME, 0, 1.4, 3.02);
    f.boite(1.2, 2.25, 0.16, '#25603f', 0, 1.3, 3.05);
    f.sphere(0.06, '#f5bf3d', 0.42, 1.25, 3.17, undefined, 1);
    f.ajouter(new THREE.TorusGeometry(0.33, 0.1, 6, 14), '#2f8a52', { p: [0, 1.9, 3.17] });
    f.sphere(0.1, '#e02a2a', 0, 1.6, 3.26, undefined, 1);
    f.boite(2.4, 0.2, 1.2, NEIGE, 0, 0.1, 3.6);
    for (const fx of [-3.1, 3.1]) {
      f.boite(1.9, 1.7, 0.14, CREME, fx, 1.95, 3.02);
      f.boite(2, 0.16, 0.4, NEIGE, fx, 1.08, 3.12);
    }
    const mur = f.mesh();
    for (const fx of [-3.1, 3.1]) this.lueurs.push([x + fx, z + 5.2, 2.4, 3.4]);
    const vitres = new Assemblage();
    for (const fx of [-3.1, 3.1]) for (const a of [-0.4, 0.4]) for (const b of [-0.36, 0.36]) vitres.boite(0.7, 0.62, 0.05, '#ffd071', fx + a, 1.95 + b, 3.1);
    const v = vitres.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.9, 1.7, 1.5) }), false);
    mur.position.set(x, 0, z); v.position.copy(mur.position);
    this.scene.add(mur, v);
    this.caches.push({ mesh: mur, x, z, r: 5.6, h: 6.5 });
    for (const dx of [-3.4, 0, 3.4]) this.obstacles.push({ x: x + dx, z: z + 0.6, r: 2.75 });
    for (const dx of [-4.7, 4.7]) this.obstacles.push({ x: x + dx, z: z + 2.6, r: 0.5 });
    this.guirlande([x - 5.4, 3.35, z + 3.75], [x, 3.35, z + 3.75], 0.25, 0.45);
    this.guirlande([x, 3.35, z + 3.75], [x + 5.4, 3.35, z + 3.75], 0.25, 0.45);
    for (const s of [-1, 1]) this.guirlande([x + s * 5.5, 3.4, z + 3.7], [x + s * 5.5, 6.3, z], 0.05, 0.45);
  }

  stand() {
    const { position: { x, z }, zone } = CONFIG.stand;
    const f = new Assemblage();
    f.boite(4.2, 1, 0.9, BOIS, 0, 0.5, 0.9);
    f.boite(4.5, 0.12, 1.15, BOIS_CLAIR, 0, 1.05, 0.9);
    for (let i = -2; i <= 2; i++) f.boite(0.7, 0.8, 0.05, i % 2 ? '#f5bf3d' : '#b3161b', i * 0.82, 0.5, 1.37);
    f.boite(4.2, 2.6, 0.12, BOIS, 0, 1.3, -1.1);
    for (const px of [-2.1, 2.1]) for (const pz of [-1.1, 1.3]) f.boite(0.16, 2.9, 0.16, BOIS, px, 1.45, pz);
    for (let i = 0; i < 9; i++) f.boite(0.55, 0.1, 3.3, i % 2 ? '#fff5de' : '#b3161b', -2.2 + i * 0.55, 3, 0.25, [0.2, 0, 0]);
    for (const [dx, s] of [[-1.5, 0.7], [-0.4, 0.5], [0.9, 0.8]]) f.sphere(s, NEIGE, dx, 3.25, -0.5, [1.3, 0.35, 1], 1);
    // Caisse enregistreuse
    f.boite(0.6, 0.36, 0.45, '#f5bf3d', 1.3, 1.29, 0.9).boite(0.5, 0.26, 0.1, '#2b1013', 1.3, 1.58, 0.8, [-0.3, 0, 0]);
    // Petites boules en vitrine
    for (const [dx, s] of [[-1.6, 0.2], [-1.15, 0.15], [-0.82, 0.11]]) f.sphere(s, '#ffffff', dx, 1.11 + s, 0.95, undefined, 1);
    const m = f.mesh();
    m.position.set(x, 0, z);
    const enseigne = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.99), new THREE.MeshBasicMaterial({ map: textureEnseigne() }));
    enseigne.position.set(x, 3.35, z + 2);
    this.scene.add(m, enseigne);
    // En reculant dans la zone, la caméra peut passer derrière : le stand s'efface aussi.
    this.caches.push({ mesh: m, x, z, r: 2.4, h: 3.8 });
    for (const dx of [-1.6, 0, 1.6]) this.obstacles.push({ x: x + dx, z: z + 0.3, r: 1.25 });
    this.guirlande([x - 2.4, 2.75, z + 2], [x + 2.4, 2.75, z + 2], 0.12, 0.35);

    // Zone de vente : anneau au sol et halo vertical visible de loin
    const or = new THREE.MeshBasicMaterial({ color: '#ffb81f', transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide });
    this.anneau = new THREE.Group();
    for (let i = 0; i < 10; i++) {
      const arc = new THREE.Mesh(new THREE.RingGeometry(zone.rayon - 0.28, zone.rayon, 10, 1, (i / 10) * Math.PI * 2, 0.42), or);
      this.anneau.add(arc);
    }
    this.anneau.rotation.x = -Math.PI / 2;
    this.anneau.position.set(zone.x, 0.04, zone.z);
    this.halo = new THREE.Mesh(
      new THREE.CylinderGeometry(zone.rayon, zone.rayon, 3.4, 40, 1, true),
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        uniforms: { force: { value: 0.3 } },
        vertexShader: 'varying float h; void main() { h = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: 'varying float h; uniform float force; void main() { gl_FragColor = vec4(1., .62, .12, pow(1. - h, 2.) * force); }',
      }),
    );
    this.halo.position.set(zone.x, 1.7, zone.z);
    this.scene.add(this.anneau, this.halo);
  }

  affiches() {
    const poses = [[13, -16, -0.5], [-12.6, -13.4, 0.6], [28, 4, -Math.PI / 2], [-28, -13, Math.PI / 2], [-2, 28, Math.PI], [20.5, 27.8, Math.PI]];
    const l = 2.5, h = l * (720 / 512);
    poses.forEach(([x, z, a], i) => {
      const f = new Assemblage();
      for (const s of [-1, 1]) f.boite(0.14, h + 1, 0.14, BOIS, s * (l / 2 + 0.05), (h + 1) / 2, -0.05);
      f.boite(l + 0.1, h + 0.1, 0.08, '#7d0c14', 0, h / 2 + 0.75, -0.02);
      f.boite(l + 0.4, 0.14, 0.32, NEIGE, 0, h + 0.9, 0);
      const cadre = f.mesh();
      const image = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ map: textureAffiche(AFFICHES[i]) }));
      image.position.set(0, h / 2 + 0.75, 0.04);
      const g = new THREE.Group().add(cadre, image);
      g.position.set(x, 0, z); g.rotation.y = a;
      this.scene.add(g);
      for (const s of [-0.85, 0, 0.85]) this.obstacles.push({ x: x + Math.cos(a) * s, z: z - Math.sin(a) * s, r: 0.45 });
    });
  }

  /** Le Président-Directeur-Camarade, en haut-de-forme et monocle. */
  bonhommeDeNeige(x, z) {
    const f = new Assemblage(), noir = '#231c2e';
    f.sphere(0.75, '#ffffff', 0, 0.65, 0).sphere(0.52, '#ffffff', 0, 1.6, 0).sphere(0.37, '#ffffff', 0, 2.32, 0);
    f.cylindre(0.52, 0.52, 0.06, noir, 0, 2.62, 0, undefined, 14).cylindre(0.33, 0.3, 0.6, noir, 0, 2.93, 0, undefined, 14);
    f.cylindre(0.315, 0.31, 0.12, '#b3161b', 0, 2.72, 0, undefined, 14);
    f.cylindre(0, 0.07, 0.45, '#f0812b', 0, 2.3, 0.55, [Math.PI / 2, 0, 0], 7);
    f.sphere(0.045, noir, -0.13, 2.42, 0.34, undefined, 1).sphere(0.045, noir, 0.13, 2.42, 0.34, undefined, 1);
    f.ajouter(new THREE.TorusGeometry(0.1, 0.02, 5, 14), '#f5bf3d', { p: [0.13, 2.42, 0.37] });
    f.cylindre(0.4, 0.44, 0.16, '#b3161b', 0, 2, 0, undefined, 12);
    for (const y of [1.4, 1.65]) f.sphere(0.055, '#f5bf3d', 0, y, 0.5, undefined, 1);
    for (const s of [-1, 1]) f.cylindre(0.03, 0.045, 0.95, BOIS, s * 0.85, 1.85, 0.05, [0, 0, -s * 1.05], 5);
    const m = f.mesh();
    m.position.set(x, 0, z); m.rotation.y = 0.45;
    this.scene.add(m);
    this.obstacles.push({ x, z, r: 0.7 });
  }

  cadeaux(x, z) {
    const f = new Assemblage();
    for (const [dx, dz, s, c, r] of [[0, 0, 0.8, '#b3161b', '#f5bf3d'], [0.85, 0.2, 0.6, '#2f7d4b', '#fff5de'], [0.35, 0.75, 0.45, '#f5bf3d', '#b3161b'], [0.1, -0.05, 0.5, '#3d63b8', '#fff5de']]) {
      const y = c === '#3d63b8' ? 1.05 : s / 2;
      f.boite(s, s, s, c, dx, y, dz).boite(s * 1.03, s * 1.03, s * 0.18, r, dx, y, dz).boite(s * 0.18, s * 1.03, s * 1.03, r, dx, y, dz);
      f.sphere(s * 0.14, r, dx - s * 0.12, y + s * 0.58, dz, undefined, 1).sphere(s * 0.14, r, dx + s * 0.12, y + s * 0.58, dz, undefined, 1);
    }
    const m = f.mesh();
    m.position.set(x, 0, z);
    this.scene.add(m);
    this.obstacles.push({ x: x + 0.35, z: z + 0.2, r: 0.85 });
  }

  /** Toutes les ampoules du jardin en un seul nuage de points qui scintille. */
  allumerGuirlandes() {
    const g = new THREE.BufferGeometry(), c = new THREE.Color(), couleurs = [], phases = [];
    this.ampoules.forEach((_, i) => { c.set(LUMIERES[i % 5]); couleurs.push(c.r, c.g, c.b); phases.push(i % 5); });
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.ampoules.flat(), 3));
    g.setAttribute('teinte', new THREE.Float32BufferAttribute(couleurs, 3));
    g.setAttribute('phase', new THREE.Float32BufferAttribute(phases, 1));
    this.lumieres = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { temps: { value: 0 }, hauteur: { value: 600 } },
      vertexShader: `attribute vec3 teinte; attribute float phase; uniform float temps, hauteur; varying vec3 c; varying float f;
        void main() { c = teinte; f = .55 + .45 * sin(temps * 2.6 + phase * 1.2566);
          vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p;
          gl_PointSize = max(2., .52 * hauteur / -p.z); }`,
      fragmentShader: `varying vec3 c; varying float f;
        void main() { float d = length(gl_PointCoord - .5) * 2.; float coeur = smoothstep(.34, .24, d);
          float a = coeur + pow(max(0., 1. - d), 2.) * .75 * f; if (a < .01) discard;
          gl_FragColor = vec4(mix(c, vec3(1.), coeur * f * .3) * (1. + coeur * f * 2.2), a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.scene.add(new THREE.Points(g, this.lumieres));
  }

  /** Plus tu t'enrichis, plus la nuit tombe : 0 = crépuscule, 1 = nuit de Noël. */
  heureVoulue(jeu) { return (jeu.niveaux.force + jeu.niveaux.pelle + jeu.niveaux.bottes) / 15; }
  fixerHeure(jeu) { this.heure = this.heureVoulue(jeu); this.peindreHeure(); }

  peindreHeure() {
    const h = this.heure, m = (cible, [a, b]) => cible.lerpColors(a, b, h);
    m(this.teintesCiel.bas.value, HEURES.bas); m(this.teintesCiel.milieu.value, HEURES.milieu); m(this.teintesCiel.haut.value, HEURES.haut);
    m(this.scene.fog.color, HEURES.bas); m(this.ambiance.color, HEURES.ambiance); m(this.soleil.color, HEURES.soleil);
    this.teintesCiel.nuit.value = Math.max(0, h * 1.6 - 0.6);
    this.ambiance.intensity = 1.5 - h * 0.35;
    this.soleil.intensity = 3 - h * 1.5;
    this.flaques.material.opacity = 0.3 + h * 0.4;
    this.lampe.intensity = 16 + h * 14;
  }

  /** Statue dorée du bonhomme et de NOTRE boule, offerte après la victoire. */
  statue(visible) {
    const { x, z, rayon } = CONFIG.statue;
    if (!this.monument) {
      const f = new Assemblage(), or = '#e8ac2a', clair = '#ffd35c';
      f.boite(2.6, 0.5, 2.6, '#8f8aa0', 0, 0.25, 0).boite(2, 1, 2, '#b3161b', 0, 1, 0).boite(2.2, 0.14, 2.2, or, 0, 1.55, 0).boite(2.7, 0.1, 2.7, NEIGE, 0, 0.52, 0);
      f.sphere(0.72, clair, 0, 2.3, 0.35);
      f.cylindre(0.13, 0.2, 0.5, or, 0, 2.15, -0.68, [0.3, 0, 0]).sphere(0.17, or, 0, 2.56, -0.56).cylindre(0.03, 0.17, 0.3, clair, 0, 2.8, -0.58, [-0.2, 0, 0]);
      for (const s of [-1, 1]) f.cylindre(0.045, 0.05, 0.45, or, s * 0.19, 2.35, -0.42, [1.4, 0, 0]).cylindre(0.06, 0.06, 0.35, or, s * 0.09, 1.78, -0.76);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; f.boite(0.07, 0.42, 0.05, clair, Math.cos(a) * 1.02, 2.3 + Math.sin(a) * 1.02, 0.35, [0, 0, a - Math.PI / 2]); }
      this.monument = f.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: '#6b4306' }));
      this.monument.position.set(x, 0, z);
      this.monument.rotation.y = Math.PI * 0.62;
      this.scene.add(this.monument);
      this.socle = { x, z, r: rayon };
    }
    this.monument.visible = visible;
    const i = this.obstacles.indexOf(this.socle);
    if (visible && i < 0) this.obstacles.push(this.socle);
    if (!visible && i >= 0) this.obstacles.splice(i, 1);
  }

  /** Secoue le sapin touché et le renvoie, ou null si l'obstacle n'en est pas un. */
  secouer(x, z) {
    const s = this.caches.find((c) => c.sapin && Math.hypot(c.x - x, c.z - z) < c.r + 0.3);
    if (s) s.secousse = 1;
    return s ?? null;
  }

  maj(dt, jeu, cam, hauteurPixels) {
    this.temps += dt;
    const ecart = this.heureVoulue(jeu) - this.heure;
    if (Math.abs(ecart) > 0.001) { this.heure += ecart * Math.min(1, dt * 0.5); this.peindreHeure(); }
    this.teintesCiel.temps.value = this.temps;
    this.voute.position.copy(cam.position);
    this.lumieres.uniforms.temps.value = this.temps;
    this.lumieres.uniforms.hauteur.value = hauteurPixels;
    this.anneau.rotation.z = this.temps * 0.4;
    this.halo.material.uniforms.force.value = 0.24 + 0.08 * Math.sin(this.temps * 3);

    // L'ombre suit la boule ; son cadre grandit avec elle.
    const l = 11 + jeu.diametre * 2.5, s = this.soleil, o = s.shadow.camera;
    s.target.position.set(jeu.x, 0, jeu.z);
    s.position.set(jeu.x + 31, 21, jeu.z + 9); // lumière rasante : longues ombres
    if (Math.abs(o.right - l) > 0.5) {
      o.left = o.bottom = -l; o.right = o.top = l; o.near = 1; o.far = 80;
      o.updateProjectionMatrix();
    }

    // Un obstacle entre la caméra et la boule devient transparent.
    const cx = cam.position.x, cz = cam.position.z, dx = jeu.x - cx, dz = jeu.z - cz, d2 = dx * dx + dz * dz;
    const but = jeu.diametre * 0.5;
    for (const c of this.caches) {
      if (c.secousse > 0) {
        c.secousse = Math.max(0, c.secousse - dt * 1.4);
        c.mesh.rotation.z = Math.sin(c.secousse * 28) * 0.05 * c.secousse;
      }
      const t = Math.min(1, Math.max(0, ((c.x - cx) * dx + (c.z - cz) * dz) / d2));
      const loin = Math.hypot(cx + dx * t - c.x, cz + dz * t - c.z);
      const devant = t < 0.96 && loin < c.r + but * t && cam.position.y + (but - cam.position.y) * t < c.h;
      c.mesh.material = devant ? MAT.fantome : MAT.opaque;
    }
  }
}

