import '@fontsource/oswald/latin-400.css';
import '@fontsource/oswald/latin-500.css';
import '@fontsource/oswald/latin-700.css';
import './style.css';
import * as THREE from 'three';
import { Neige } from './neige.js';
import { Jeu } from './jeu.js';
import { Boule } from './boule.js';
import { Bonhomme } from './bonhomme.js';
import { Controles } from './controles.js';
import { CameraSuiveuse } from './camera.js';
import { Interface } from './interface.js';
import { TYPES } from './economie.js';

const toile = document.getElementById('scene');
const rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true });
const scene = new THREE.Scene(); scene.background = new THREE.Color('#8fa8cf');
scene.add(new THREE.HemisphereLight('#fff', '#89a', 2), new THREE.DirectionalLight('#fff', 1.5));
const neige = new Neige(), boule = new Boule(), perso = new Bonhomme(), camera = new CameraSuiveuse();
scene.add(neige.sol, boule.mesh, perso.groupe);
let actif = false;
const v = new THREE.Vector3();
const jeu = new Jeu(neige, [], {
  vente({ x, z, diametre, prix }) {
    v.set(x, diametre / 2, z).project(camera.cam);
    ui.billets({ x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }, prix);
    ui.vente(prix); boule.apparaitre(); ui.boutique(jeu.boutique, jeu);
  },
  refus: () => ui.refus(),
  boutique: (o) => ui.boutique(o, jeu),
  achat: (t, ok) => ok && ui.achat(t, jeu),
});
const ui = new Interface({
  jouer() { actif = true; ui.demarrer(); }, acheter: (t) => jeu.acheter(t), son() {}, continuer() {},
  pause() { actif = false; }, reprendre() { actif = true; },
  recommencer() { jeu.reinitialiser(); neige.remplir(); ui.boutique(false, jeu); },
});
ui.son(true);
const ctl = new Controles(toile);
const taille = () => { rendu.setSize(innerWidth, innerHeight, false); camera.redimensionner(innerWidth, innerHeight); };
taille(); addEventListener('resize', taille);
let t0 = performance.now();
rendu.setAnimationLoop((t) => {
  const dt = Math.min(.05, (t - t0) / 1000); t0 = t;
  if (actif) { const m = camera.versMonde(ctl.lire()); jeu.pas(dt, m.x, m.z); neige.maj(dt); boule.rouler(jeu.dx, jeu.dz, jeu.rayon); ui.maj(jeu, camera.lacet, dt); }
  boule.placer(jeu.x, jeu.z, jeu.rayon, dt); perso.maj(jeu, dt); camera.maj(jeu, dt);
  rendu.render(scene, camera.cam);
});
window.__jeu = { neige, jeu, camera };
