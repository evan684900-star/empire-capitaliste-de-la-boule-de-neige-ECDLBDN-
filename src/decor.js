import * as THREE from 'three';
import { CONFIG } from './config.js';
import { AFFICHES, PLAQUES } from './textes.js';
import { textureAffiche, textureEnseigne, textureHalo, texturePlaque } from './affiches.js';
import { Charpente, MATIERE, NEIGE, BOIS, BOIS_CLAIR, OR, ROUGE, CREME, NUIT, nuance, semis } from './charpente.js';
import { etoffe } from './couture.js';
import { Bonhomme } from './bonhomme.js';
import { sapin, etoile, montagnes, bonhommeDeNeige, cadeau } from './nature.js';
import * as BATIMENTS from './batiments.js';

const DEMI = CONFIG.jardin.taille / 2, DEMI2 = CONFIG.acte2.taille / 2, PROIES = CONFIG.acte2.proies;
const LUMIERES = ['#ff4a3d', '#ffd23f', '#4fd67a', '#4db4ff', '#ff8ae0'];

const couleurs = (...c) => c.map((x) => new THREE.Color(x));
const HEURES = {
  bas: couleurs('#e0a9ad', '#5d5f9f'), milieu: couleurs('#6a6fb8', '#26357c'), haut: couleurs('#1a2260', '#090e2e'),
  ambiance: couleurs('#a9baff', '#8ca2ff'), soleil: couleurs('#ffb98a', '#b9c8ff'),
};
const alea = semis(7);

// Le bourg, au-delà de la clôture : on le voit dès le début, on l'avale à l'Acte II.
const MAISONS = [
  { x: -44, z: -40, a: 0.6, mur: '#3f6d8c', toit: '#3a3f5c', porte: '#8a1420', volet: '#e9dfd0' },
  { x: -49, z: -8, a: 1.5, mur: '#d9a441', toit: '#5a2f33', porte: '#25603f', volet: '#7a3029' },
  { x: -45, z: 27, a: 2.1, mur: '#7a9a6a', toit: '#4a3a4c', porte: '#33539c', volet: '#fff2d8' },
  { x: 49, z: 6, a: -1.6, mur: '#3f6d8c', toit: '#3a3f5c', porte: '#8a1420', volet: '#e9dfd0' },
  { x: 43, z: 39, a: -2.4, mur: '#d9a441', toit: '#5a2f33', porte: '#25603f', volet: '#7a3029' },
  { x: -7, z: 48, a: 3.0, mur: '#7a9a6a', toit: '#4a3a4c', porte: '#33539c', volet: '#fff2d8' },
];
const MAIRIE = { x: 2, z: -48, a: 0 }, BANQUE = { x: 43, z: -36, a: -0.75 };
const VOITURES = [[-36, -29, 0.5, '#c4262e'], [-38, 6, 1.7, '#3d8fb8'], [38, -14, 0.2, '#e0a92a'], [34, 26, -0.7, '#3d8f5c'], [14, 40, 1.4, '#c4262e'], [-23, 41, -1.2, '#e0a92a'], [16, -39, 1.3, '#3d8fb8']];
const LAMPADAIRES = [[-9, -37], [12, -35.5], [-34, -14], [-36, 17], [36, -23], [38, 15], [25, 37], [-13, 38], [6, 37], [-33, 34], [34, -5], [-27, -38]];

/** Transforme un point du repère d'un objet vers le monde. */
const placer = ([px, py, pz], x, z, a = 0, e = 1) => [x + (px * Math.cos(a) + pz * Math.sin(a)) * e, py * e, z + (-px * Math.sin(a) + pz * Math.cos(a)) * e];

export class Decor {
  constructor(scene) {
    this.scene = scene;
    this.obstacles = []; // cercles { x, z, r }
    this.proies = []; // ce que NOTRE boule peut avaler à l'Acte II
    this.caches = []; // objets qui deviennent fantômes devant la caméra
    this.ampoules = [];
    this.lueurs = []; // [x, z, demi-largeur, demi-profondeur]
    this.temps = 0;
    this.geos = {};

    this.ciel();
    this.eclairage();
    this.scene.add(montagnes().mesh(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), false));
    this.maison(CONFIG.maison.x, CONFIG.maison.z);
    this.stand();
    this.sapins();
    this.affiches();
    this.coinDuStand();
    this.bourg();
    this.foret();
    this.cloture();
    this.frontiere();
    this.statue();
    this.allumerGuirlandes();
    this.allumerFlaques();
  }

  /**
   * Pose un objet. « proie » : son genre dans config.js, s'il peut être avalé ;
   * cercles : ses obstacles, dans son propre repère [x, z, r].
   */
  installer(geo, { x, z, a = 0, e = 1, r, h, cercles = [], proie, ombre = true, enfants = [], suspendre, lueurs = [], sapin: arbre = false }) {
    const mesh = new THREE.Mesh(geo, MATIERE.opaque);
    mesh.castShadow = ombre; mesh.receiveShadow = true;
    mesh.position.set(x, 0, z); mesh.rotation.y = a; mesh.scale.setScalar(e);
    if (enfants.length) mesh.add(...enfants);
    this.scene.add(mesh);
    const cache = { mesh, x, z, r: r * e, h: h * e, sapin: arbre, secousse: 0 };
    this.caches.push(cache);
    const obstacles = cercles.map(([cx, cz, cr]) => { const [ox, , oz] = placer([cx, 0, cz], x, z, a, e); return { x: ox, z: oz, r: cr * e }; });
    this.obstacles.push(...obstacles);
    const n = this.ampoules.length, l = this.lueurs.length;
    if (suspendre) suspendre((p) => this.ampoules.push(placer(p, x, z, a, e)));
    for (const [lx, lz, d] of lueurs) { const [ox, , oz] = placer([lx, 0, lz], x, z, a, e); this.lueurs.push([ox, oz, d * e, d * e]); }
    if (!proie) return cache;
    const regle = PROIES[proie];
    const p = { genre: proie, x, z, r: r * e, tailleMin: regle.tailleMin ?? regle.tailleParEchelle * e, bonus: regle.bonus, obstacles, mesh, echelle: e, cache, ampoules: [n, this.ampoules.length], lueurs: [l, this.lueurs.length], pousse: 1 };
    this.proies.push(p);
    return p;
  }

  ciel() {
    const horizon = '#c9a9bf';
    this.scene.fog = new THREE.Fog(horizon, 45, 330);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(300, 24, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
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
    dome.renderOrder = -2;
    this.teintesCiel = dome.material.uniforms;
    const pos = [];
    for (let i = 0; i < 350; i++) {
      const a = alea(0, 6.283), y = alea(0.2, 1), r = Math.sqrt(1 - y * y);
      pos.push(Math.cos(a) * r * 280, y * 280, Math.sin(a) * r * 280);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const etoiles = new THREE.Points(g, new THREE.PointsMaterial({ color: '#fff3d6', size: 1.8, sizeAttenuation: false, fog: false, opacity: 0.8, depthTest: false, depthWrite: false }));
    etoiles.renderOrder = -1;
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
  guirlande(poser, a, b, mou = 0.35, pas = 0.55) {
    const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / pas));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      poser([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - mou * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]);
    }
  }

  /** Un côté dessiné une fois, posé quatre fois ; chaque côté bascule d'un bloc quand la clôture tombe. */
  cloture() {
    const f = new Charpente(), n = 20, pas = (DEMI * 2) / n, bord = DEMI + 0.25, a0 = semis(3), debut = this.ampoules.length, flaques = this.lueurs.length;
    for (const y of [0.38, 0.8]) f.planche(DEMI * 2 + 0.6, 0.11, 0.06, nuance(BOIS_CLAIR, -1.5), 0, y, 0.02);
    for (let i = 0; i < n * 4; i++) {
      const x = -DEMI + (i + 0.5) * (pas / 4), h = a0(0.88, 1.02), penche = a0(-0.03, 0.03), c = nuance('#b98350', a0(-1.6, 1.2));
      f.planche(0.22, h, 0.055, c, x, 0.08 + h / 2, -0.04, [0, 0, penche]).cylindre(0, 0.156, 0.16, c, x, 0.16 + h, -0.04, [0, Math.PI / 4, penche], 4).tourner(-1, 0, 0, 0);
      f.sphere(0.13, NEIGE, x, 0.17 + h, -0.04, [1, a0(0.45, 0.8), 0.75], 1);
    }
    for (let i = 0; i <= n; i++) {
      const x = -DEMI + i * pas;
      f.boite(0.2, 1.6, 0.2, nuance(BOIS, a0(-1, 1)), x, 0.8, 0.04);
      if (i % 5 === 2) {
        f.boite(0.36, 0.07, 0.36, NUIT, x, 1.64, 0.04).cylindre(0.13, 0.11, 0.34, '#ffb648', x, 1.86, 0.04, undefined, 6).feu(2.6).cylindre(0.03, 0.24, 0.2, NUIT, x, 2.12, 0.04, undefined, 6).sphere(0.19, NEIGE, x, 2.17, 0.04, [1, 0.45, 1], 1);
        for (let k = 0; k < 6; k++) f.cylindre(0.012, 0.012, 0.36, NUIT, x + Math.cos(k * 1.047) * 0.135, 1.86, 0.04 + Math.sin(k * 1.047) * 0.135, undefined, 4);
      } else f.sphere(0.2, NEIGE, x, 1.62, 0.04, [1, 0.6, 1], 2);
    }
    f.nappe(DEMI * 2, 1.7, 0.26, { y: 0.02, z: 0.35, nx: 70, nz: 6, goutte: 0.3 }).nappe(DEMI * 2, 0.9, 0.17, { y: 0.02, z: -0.35, nx: 70, nz: 5, goutte: 0.3, graine: 9 });
    const geo = f.ombrer(0.9, 0.6).geometrie();
    this.pans = [0, 1, 2, 3].map((cote) => {
      const a = (cote * Math.PI) / 2, axe = new THREE.Group(), m = new THREE.Mesh(geo, MATIERE.opaque);
      m.castShadow = m.receiveShadow = true;
      axe.position.set(Math.sin(a) * bord, 0, Math.cos(a) * bord); axe.rotation.y = a; axe.add(m);
      this.scene.add(axe);
      for (let i = 0; i < n; i++) {
        const x = -DEMI + i * pas;
        this.guirlande((p) => this.ampoules.push(placer(p, axe.position.x, axe.position.z, a)), [x, 1.55, 0], [x + pas, 1.55, 0], 0.3);
        if (i % 5 === 2) { const [lx, , lz] = placer([x, 0, -1.1], axe.position.x, axe.position.z, a); this.lueurs.push([lx, lz, 3.4, 3.4]); }
      }
      return m;
    });
    this.barriere = { ampoules: [debut, this.ampoules.length], lueurs: [flaques, this.lueurs.length], chute: 0 };
  }

  /** La nouvelle limite du monde : poteaux rayés, cordes et drapeaux. */
  frontiere() {
    const f = new Charpente(), n = 10, pas = (DEMI2 * 2) / n;
    for (let i = 0; i < n; i++) {
      const x = -DEMI2 + (i + 0.5) * pas;
      for (let k = 0; k < 5; k++) f.cylindre(0.13, 0.13, 0.5, k % 2 ? CREME : ROUGE, x, 0.25 + k * 0.5, 0, undefined, 10);
      f.sphere(0.2, OR, x, 2.62, 0).tas(0.6, 0.25, x, 0, 1.3);
      f.meche([[x, 1.9, 0], [x + pas * 0.25, 1.35, 0], [x + pas * 0.5, 1.15, 0], [x + pas * 0.75, 1.35, 0], [x + pas, 1.9, 0]], 0.05, 0.05, OR);
      for (let k = 1; k < 8; k++) { const t = k / 8, y = 1.9 - 0.75 * 4 * t * (1 - t); f.planche(0.5, 0.42, 0.03, k % 2 ? ROUGE : CREME, x + pas * t, y - 0.27, 0); }
    }
    f.nappe(DEMI2 * 2 + 2, 2.4, 0.4, { z: 0.8, nx: 70, nz: 5, goutte: 0.3 });
    const geo = f.geometrie();
    for (let cote = 0; cote < 4; cote++) {
      const a = (cote * Math.PI) / 2, m = new THREE.Mesh(geo, MATIERE.opaque);
      m.position.set(Math.sin(a) * (DEMI2 + 0.4), 0, Math.cos(a) * (DEMI2 + 0.4)); m.rotation.y = a; m.receiveShadow = true;
      this.scene.add(m);
    }
  }

  /** Flaques de lumière chaude sur la neige, sous les lanternes et les fenêtres. */
  allumerFlaques() {
    const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    const m = new THREE.MeshBasicMaterial({ map: textureHalo(), color: '#ffa22e', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    this.flaques = new THREE.InstancedMesh(g, m, this.lueurs.length);
    this.flaques.frustumCulled = false;
    this.eclairerSol([0, this.lueurs.length], true);
    this.scene.add(this.flaques);
  }
  eclairerSol([debut, fin], oui) {
    const o = new THREE.Object3D();
    for (let i = debut; i < fin; i++) {
      const [x, z, l, p] = this.lueurs[i];
      o.position.set(x, 0.035, z); o.scale.set(oui ? l : 0, 1, oui ? p : 0); o.updateMatrix(); this.flaques.setMatrixAt(i, o.matrix);
    }
    this.flaques.instanceMatrix.needsUpdate = true;
  }
  /** Allume ou éteint les ampoules et les flaques d'un objet. */
  eclairer({ ampoules: [a, b], lueurs }, oui) {
    const y = this.points.geometry.attributes.position;
    for (let i = a; i < b; i++) y.setY(i, this.ampoules[i][1] - (oui ? 0 : 1000));
    if (b > a) y.needsUpdate = true;
    if (lueurs[1] > lueurs[0]) this.eclairerSol(lueurs, oui);
  }

  /** Trois modèles détaillés près du joueur, trois simplifiés pour la forêt. */
  planter(x, z, e, { decore = false, loin = false } = {}) {
    const v = Math.floor(alea(0, 3)), cle = `sapin${v}${loin}`;
    const geo = this.geos[cle] ??= sapin(semis(31 + v), { variante: v, simple: loin }).geometrie(), enfants = [];
    if (decore) {
      this.geos.etoile ??= etoile().geometrie();
      const m = new THREE.Mesh(this.geos.etoile, MATIERE.opaque);
      m.scale.setScalar(0.3); m.position.y = 4.4;
      enfants.push(m);
      this.geos.boules ??= this.boulesDeNoel();
      enfants.push(new THREE.Mesh(this.geos.boules, MATIERE.opaque));
    }
    this.installer(geo, {
      x, z, e, a: alea(0, 6.283), r: 1.4, h: 4.2, cercles: [[0, 0, 0.62]], proie: 'sapin', sapin: true, enfants,
      suspendre: decore && ((poser) => { for (let i = 0; i < 40; i++) { const t = i / 40, a = t * 32, r = 1.5 - t * 1.22; poser([Math.cos(a) * r, 0.8 + t * 2.95, Math.sin(a) * r]); } }),
    });
  }
  boulesDeNoel() {
    const f = new Charpente();
    for (let i = 0; i < 22; i++) { const t = i / 22, a = i * 2.4, r = 1.42 - t * 1.12; f.sphere(0.09, ['#ffc21a', '#ff2a2a', '#53c7f0', '#ffcb3a'][i % 4], Math.cos(a) * r, 0.72 + t * 2.9, Math.sin(a) * r).cylindre(0.025, 0.025, 0.04, OR, Math.cos(a) * r, 0.82 + t * 2.9, Math.sin(a) * r, undefined, 6); }
    return f.geometrie();
  }

  sapins() {
    // Dans le jardin : assez espacés pour laisser passer une boule de 6 m.
    for (const [x, z, e] of [[-15, -6, 1.25], [15.5, 1, 1.4], [-10.5, 12, 1.15], [9.5, 17, 1.2], [21, -15, 1.3], [-21.5, 5, 1.1]]) this.planter(x, z, e, { decore: true });
    // Le long de la clôture
    for (const [x, z] of [[-27.6, 27.4], [27.4, 27.6], [27.5, -27.4], [-27.5, -26], [-27.8, -3], [27.7, -8], [27.8, 15], [-27.7, 17], [12, 27.8], [-15, 27.7], [17.5, -27.7], [6.5, -27.9]]) this.planter(x, z, alea(0.95, 1.3), { decore: alea() < 0.4 });
  }

  /** La forêt autour du jardin, entre les maisons du bourg ; au-delà de la frontière, elle n'est plus qu'une image. */
  foret() {
    const pris = this.proies.filter((p) => Math.max(Math.abs(p.x), Math.abs(p.z)) > DEMI).map((p) => [p.x, p.z, p.r + 2.5]);
    for (let essai = 0, n = 0; essai < 3000 && n < 58; essai++) {
      const x = alea(-1, 1) * (DEMI2 - 3), z = alea(-1, 1) * (DEMI2 - 3), e = alea(1.05, 1.75), m = Math.max(Math.abs(x), Math.abs(z));
      if (m < DEMI + 4 || pris.some(([px, pz, r]) => Math.hypot(x - px, z - pz) < r + 1.4 * e)) continue;
      pris.push([x, z, 2.6 + 1.4 * e]); n++;
      this.planter(x, z, e, { loin: true });
    }
    const geo = this.geos.sapin1true ??= sapin(semis(32), { variante: 1, simple: true }).geometrie(), n = 120, o = new THREE.Object3D();
    const lointains = new THREE.InstancedMesh(geo, MATIERE.opaque, n);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + alea(-0.05, 0.05), c = Math.cos(a), s = Math.sin(a), d = (DEMI2 + alea(6, 50)) / Math.max(Math.abs(c), Math.abs(s)) ** 0.7;
      o.position.set(c * d, -0.2, s * d); o.rotation.y = alea(0, 6); o.scale.setScalar(alea(1.6, 3.2)); o.updateMatrix(); lointains.setMatrixAt(i, o.matrix);
    }
    this.scene.add(lointains);
  }

  maison(x, z, a = 0, style = {}) {
    const cle = `maison${style.mur}`, geo = this.geos[cle] ??= BATIMENTS.maison(style).geometrie();
    this.installer(geo, {
      x, z, a, r: 5.6, h: 6.8, proie: 'maison',
      cercles: [[-3.4, 0.6, 2.75], [0, 0.6, 2.75], [3.4, 0.6, 2.75], [-4.7, 2.6, 0.5], [4.7, 2.6, 0.5], [0, 3.6, 1.3]],
      lueurs: [[-3.1, 5.2, 2.9], [3.1, 5.2, 2.9], [0, 5.6, 2.6]],
      suspendre: (poser) => {
        for (const s of [-1, 1]) {
          this.guirlande(poser, [s * 5.4, 3.3, 3.75], [s * 1.4, 3.3, 3.75], 0.22, 0.42);
          this.guirlande(poser, [s * 5.6, 3.35, 3.7], [s * 5.6, 6.35, 0], 0.03, 0.42);
        }
        for (const s of [-1, 1]) this.guirlande(poser, [s * 1.5, 2.95, 4.5], [0, 3.75, 4.5], 0.02, 0.32);
      },
    });
  }

  plaque(cle, l, y, z) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, l * 200 / 1024), new THREE.MeshBasicMaterial({ map: texturePlaque(...PLAQUES[cle]) }));
    m.position.set(0, y, z);
    return m;
  }

  /** Le bourg : maisons, mairie, banque, voitures et lampadaires. */
  bourg() {
    for (const { x, z, a, ...style } of MAISONS) this.maison(x, z, a, { ...style, leger: true });
    this.installer(BATIMENTS.mairie().geometrie(), {
      ...MAIRIE, r: 8, h: 14, proie: 'mairie', enfants: [this.plaque('mairie', 3.7, 5.35, 3.74)],
      cercles: [[-5.4, 0, 3.4], [-1.8, 0, 3.6], [1.8, 0, 3.6], [5.4, 0, 3.4], [0, 3.6, 2.4]], lueurs: [[-5, 6, 4], [5, 6, 4], [0, 8, 4]],
      suspendre: (poser) => { for (const s of [-1, 1]) this.guirlande(poser, [s * 7.7, 6.2, 3.9], [s * 2.2, 6.2, 3.9], 0.35, 0.5); for (const s of [-1, 1]) this.guirlande(poser, [s * 2.2, 11, 3.95], [0, 11, 3.95], 0.25, 0.4); },
    });
    this.installer(BATIMENTS.banque().geometrie(), {
      ...BANQUE, r: 6.6, h: 10, proie: 'banque', enfants: [this.plaque('banque', 4.9, 5.68, 4.64)],
      cercles: [[-3.3, 0, 3.4], [0, 0.4, 4.2], [3.3, 0, 3.4], [-4.8, 3.4, 1.2], [4.8, 3.4, 1.2]], lueurs: [[0, 6, 5]],
      suspendre: (poser) => { for (const s of [-1, 1]) this.guirlande(poser, [s * 5.8, 6.3, 4.8], [0, 8.4, 4.8], 0.05, 0.5); },
    });
    for (const [x, z, a, c] of VOITURES) this.installer(this.geos[`voiture${c}`] ??= BATIMENTS.voiture(c).geometrie(), { x, z, a, r: 1.7, h: 2, proie: 'voiture', cercles: [[0, 0.95, 0.95], [0, -0.95, 0.95]], lueurs: [[0, 4, 2.2]] });
    this.geos.lampadaire = BATIMENTS.lampadaire().geometrie();
    for (const [x, z] of LAMPADAIRES) this.installer(this.geos.lampadaire, { x, z, a: alea(0, 6), r: 0.6, h: 4, proie: 'lampadaire', cercles: [[0, 0, 0.32]], lueurs: [[0, 0, 5]] });
  }

  stand() {
    const { position: { x, z }, zone } = CONFIG.stand;
    const enseigne = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.99), new THREE.MeshBasicMaterial({ map: textureEnseigne() }));
    enseigne.position.set(0, 3.62, 1.78);
    const f = new Charpente();
    f.boite(4.86, 1.25, 0.14, OR, 0, 3.62, 1.68).nappe(5, 0.4, 0.2, { y: 4.27, z: 1.68, nx: 14, nz: 4 });
    for (const s of [-1, 1]) f.boite(0.12, 1.4, 0.12, BOIS, s * 1.8, 3.4, 1.55).sphere(0.17, OR, s * 2.43, 4.3, 1.72);
    this.etal = this.installer(BATIMENTS.stand().geometrie(), {
      x, z, r: 2.4, h: 4.2, enfants: [f.mesh(), enseigne], cercles: [[-1.6, 0.3, 1.25], [0, 0.3, 1.25], [1.6, 0.3, 1.25]],
      suspendre: (poser) => { this.guirlande(poser, [-2.5, 2.62, 2.12], [2.5, 2.62, 2.12], 0.1, 0.3); for (const s of [-1, 1]) this.guirlande(poser, [s * 2.5, 4.35, 1.8], [0, 4.55, 1.8], 0.02, 0.35); },
    });
    // Le commis : payé en gratitude
    this.vendeur = new Bonhomme({ tete: 'casquette', manteau: 'smoking', visage: 'moustache', cou: 'noeud' }, { cheveux: '#a9a4ad' });
    this.vendeur.pose = 'repos';
    const estrade = this.estrade = new THREE.Group().add(this.vendeur.groupe);
    estrade.position.set(x - 0.1, 0.42, z + 0.1); estrade.scale.setScalar(1.15);
    this.scene.add(estrade);

    // Zone de vente : anneau au sol et halo vertical visible de loin
    const or = new THREE.MeshBasicMaterial({ color: '#ffb81f', transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide });
    this.anneau = new THREE.Group();
    for (let i = 0; i < 10; i++) this.anneau.add(new THREE.Mesh(new THREE.RingGeometry(zone.rayon - 0.28, zone.rayon, 10, 1, (i / 10) * Math.PI * 2, 0.42), or));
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
  /** Le commis se réjouit pour toi. Lui, il est payé en gratitude. */
  applaudir(duree) { this.vendeur.pose = 'triomphe'; this.bravo = duree; }

  affiches() {
    const poses = [[13, -16, -0.5], [-12.6, -13.4, 0.6], [28, 4, -Math.PI / 2], [-28, -13, Math.PI / 2], [-2, 28, Math.PI], [20.5, 27.8, Math.PI]];
    const l = 2.5, h = l * (720 / 512), geo = BATIMENTS.panneau(l, h).geometrie();
    poses.forEach(([x, z, a], i) => {
      const image = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ map: textureAffiche(AFFICHES[i]) }));
      image.position.set(0, h / 2 + 0.75, 0.03);
      this.installer(geo, { x, z, a, r: 1.5, h: h + 1.2, enfants: [image], proie: 'affiche', cercles: [[-0.85, 0, 0.45], [0, 0, 0.45], [0.85, 0, 0.45]], lueurs: [[0, 1.4, 2.4]] });
    });
  }

  /** Le Président-Directeur-Camarade et la pile de cadeaux, de part et d'autre du stand. */
  coinDuStand() {
    this.installer(bonhommeDeNeige(alea, true).ombrer(0.1, 1).geometrie(), { x: -3.95, z: -13, a: 0.45, r: 0.9, h: 3.2, proie: 'camarade', cercles: [[0, 0, 0.7]] });
    const f = new Charpente();
    cadeau(f, 0.82, ROUGE, OR, 0, 0, 0, 0.15); cadeau(f, 0.6, '#2f7d4b', CREME, 0.9, 0, 0.2, -0.3); cadeau(f, 0.46, OR, ROUGE, 0.35, 0, 0.8, 0.5); cadeau(f, 0.5, '#3d63b8', CREME, 0.02, 0.74, -0.03, 0.6); cadeau(f, 0.34, '#5a35a0', OR, 0.95, 0.54, 0.2, 0.2);
    f.tas(0.9, 0.16, 0.4, 0.2, 1.3);
    this.installer(f.ombrer(0.6, 0.65).geometrie(), { x: 3.55, z: -13.3, r: 1, h: 1.6, proie: 'cadeaux', cercles: [[0.35, 0.2, 0.85]] });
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
    this.points = new THREE.Points(g, this.lumieres);
    this.points.frustumCulled = false;
    this.scene.add(this.points);
  }

  /** Plus tu t'enrichis, plus la nuit tombe : 0 = crépuscule, 1 = nuit de Noël. */
  heureVoulue(jeu) { return Math.min(1, (jeu.niveaux.force + jeu.niveaux.pelle + jeu.niveaux.bottes) / 15); }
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

  /** Statue dorée du bonhomme et de NOTRE boule, dressée à l'ouverture de l'Acte II. */
  statue() {
    const { x, z, rayon } = CONFIG.statue, f = new Charpente();
    f.boite(3, 0.3, 3, '#7f7a90', 0, 0.15, 0).boite(2.6, 0.3, 2.6, '#9a94ab', 0, 0.42, 0).boite(2, 1.1, 2, '#8a1420', 0, 1.1, 0).boite(2.25, 0.16, 2.25, OR, 0, 1.68, 0).boite(2.2, 0.12, 2.2, OR, 0, 0.62, 0);
    for (let i = 0; i < 4; i++) { const d = f.parties.length; f.cylindre(0.3, 0.3, 0.06, OR, 0, 1.13, 1.01, [Math.PI / 2, 0, 0], 20).sphere(0.16, '#ffffff', 0, 1.13, 1.05, [1, 1, 0.5]); f.replacer(d, new THREE.Matrix4().makeRotationY(i * Math.PI / 2)); }
    f.nappe(2.95, 0.5, 0.16, { y: 0.32, z: 1.3, nx: 10, nz: 5 }).tas(0.7, 0.22, 1.5, 0.6).tas(0.8, 0.25, -1.4, -0.8);
    f.sphere(0.72, '#ffcb3a', 0, 2.45, 0.42, undefined, 5);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; f.cylindre(0, 0.05, i % 2 ? 0.34 : 0.55, '#ffc21a', Math.cos(a) * 1.05, 2.45 + Math.sin(a) * 1.05, 0.42, [0, 0, a - Math.PI / 2], 6); }
    const p = this.installer(f.ombrer(1, 0.7).geometrie(), { x, z, a: Math.PI * 0.62, r: rayon, h: 3.6, proie: 'statue', cercles: [[0, 0, rayon]], lueurs: [[0, 0, 4]] });
    this.proies.pop(); this.obstacles.pop(); // elle n'existe pas encore
    p.mesh.visible = false;
    this.monument = p;
  }
  dorer(tenue) {
    this.idole?.groupe.removeFromParent();
    this.idole = new Bonhomme(tenue, { materiau: etoffe({ vertexColors: false, color: '#f0b02c', emissive: '#5a3604' }) });
    this.idole.pose = 'triomphe';
    this.idole.poser({ jx: 0, jz: 0, diametre: 1 }, 0, 0);
    this.idole.groupe.position.set(0, 1.75, -0.55); this.idole.groupe.scale.setScalar(1.35);
    this.monument.mesh.add(this.idole.groupe);
  }

  /** Ouvre ou referme l'Acte II : clôture, bourg et statue. */
  acte2(oui, tenue, anime = false) {
    const b = this.barriere, m = this.monument;
    b.chute = oui ? (anime ? 0.001 : 1) : 0;
    for (const p of this.pans) { p.visible = b.chute < 1; p.rotation.x = 0; p.position.y = 0; }
    this.eclairer(b, !oui);
    this.eclairer(m, oui);
    m.mesh.visible = oui;
    if (oui) this.dorer(tenue);
    const present = this.proies.includes(m);
    if (oui && !present) { this.proies.push(m); this.obstacles.push(...m.obstacles); }
    if (!oui && present) { this.proies.splice(this.proies.indexOf(m), 1); this.obstacles.splice(this.obstacles.indexOf(m.obstacles[0]), 1); }
  }

  /** La proie est collée à NOTRE boule : elle quitte le paysage. */
  retirer(p) { p.mesh.visible = false; p.cache.parti = true; this.eclairer(p, false); }
  /** Le peuple a tout reconstruit, à ses frais. */
  rebatir(p) { p.mesh.visible = true; p.cache.parti = false; p.pousse = 0.02; p.mesh.scale.setScalar(p.echelle * 0.02); this.eclairer(p, true); }

  /** Secoue le sapin touché et le renvoie, ou null si l'obstacle n'en est pas un. */
  secouer(x, z) {
    const s = this.caches.find((c) => c.sapin && !c.parti && Math.hypot(c.x - x, c.z - z) < c.r + 0.3);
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

    // Le commis suit NOTRE boule des yeux
    if (this.bravo > 0) { this.bravo -= dt; if (this.bravo <= 0) this.vendeur.pose = 'repos'; }
    this.vendeur.poser({ jx: 0, jz: 0, diametre: 1 }, dt, THREE.MathUtils.clamp(Math.atan2(jeu.x - this.estrade.position.x, jeu.z - this.estrade.position.z), -0.9, 0.9));

    // La clôture s'abat vers l'extérieur, un côté après l'autre, puis la neige l'avale.
    const b = this.barriere;
    if (b.chute > 0 && b.chute < 1) {
      b.chute = Math.min(1, b.chute + dt / 4.5);
      this.pans.forEach((p, i) => {
        const t = THREE.MathUtils.clamp((b.chute * 4.5 - i * 0.35) / 0.9, 0, 1), rebond = t < 1 ? t * t : 1 - Math.max(0, Math.sin((b.chute * 4.5 - i * 0.35 - 0.9) * 9)) * 0.05 * Math.max(0, 1.5 - b.chute * 2);
        p.rotation.x = rebond * Math.PI * 0.49;
        p.position.y = -Math.max(0, b.chute - 0.6) * 1.6;
        p.visible = b.chute < 1;
      });
    }
    for (const p of this.proies) if (p.pousse < 1) { p.pousse = Math.min(1, p.pousse + dt * 0.8); p.mesh.scale.setScalar(p.echelle * p.pousse * (1 + Math.sin(p.pousse * Math.PI) * 0.15)); }

    // L'ombre suit la boule ; son cadre grandit avec elle.
    const l = 11 + jeu.diametre * 2.5, s = this.soleil, o = s.shadow.camera, k = Math.max(1, l / 24);
    s.target.position.set(jeu.x, 0, jeu.z);
    s.position.set(jeu.x + 31 * k, 21 * k, jeu.z + 9 * k); // lumière rasante : longues ombres
    if (Math.abs(o.right - l) > 0.5) {
      o.left = o.bottom = -l; o.right = o.top = l; o.near = 1; o.far = 80 * k;
      o.updateProjectionMatrix();
    }

    // Un obstacle entre la caméra et la boule devient transparent.
    const cx = cam.position.x, cz = cam.position.z, dx = jeu.x - cx, dz = jeu.z - cz, d2 = dx * dx + dz * dz;
    const but = jeu.diametre * 0.5;
    for (const c of this.caches) {
      if (c.parti) continue;
      if (c.secousse > 0) {
        c.secousse = Math.max(0, c.secousse - dt * 1.4);
        c.mesh.rotation.x = Math.sin(c.secousse * 28) * 0.05 * c.secousse;
      }
      const t = Math.min(1, Math.max(0, ((c.x - cx) * dx + (c.z - cz) * dz) / d2));
      const loin = Math.hypot(cx + dx * t - c.x, cz + dz * t - c.z);
      const devant = (Math.hypot(cx - c.x, cz - c.z) < c.r + 0.5 && cam.position.y < c.h) || (t < 0.96 && loin < c.r + but * t && cam.position.y + (but - cam.position.y) * t < c.h);
      if (c.devant === devant) continue;
      c.devant = devant;
      c.mesh.material = devant ? MATIERE.fantome : MATIERE.opaque;
      for (const enfant of c.mesh.children) enfant.visible = !devant;
    }
  }
}

