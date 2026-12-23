import * as THREE from 'three';
import { Jeu } from './jeu.js';
import { Neige } from './neige.js';
import { Boule } from './boule.js';
import { Bonhomme } from './bonhomme.js';
import { Controles } from './controles.js';
import { CameraSuiveuse } from './camera.js';
const toile = document.getElementById('scene');
document.body.style.margin = 0;
const rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true });
rendu.setSize(innerWidth, innerHeight);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#8fa8cf');
scene.add(new THREE.HemisphereLight('#fff', '#89a', 2), new THREE.DirectionalLight('#fff', 1.5));

const neige = new Neige(); scene.add(neige.sol);
const jeu = new Jeu(neige, []);
const boule = new Boule(), perso = new Bonhomme(), camera = new CameraSuiveuse();
camera.redimensionner(innerWidth, innerHeight);
scene.add(boule.mesh, perso.groupe);
const ctl = new Controles(toile);
let t0 = performance.now();
rendu.setAnimationLoop((t) => {
  const dt = Math.min(.05, (t - t0) / 1000); t0 = t;
  const m = camera.versMonde(ctl.lire());
  jeu.pas(dt, m.x, m.z); neige.maj(dt); boule.rouler(jeu.dx, jeu.dz, jeu.rayon);
  boule.placer(jeu.x, jeu.z, jeu.rayon, dt); perso.maj(jeu, dt); camera.maj(jeu, dt);
  rendu.render(scene, camera.cam);
});
window.__jeu = { neige, jeu, camera };
