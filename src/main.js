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
import { Decor } from './decor.js';
import { Effets } from './effets.js';
import { Tresors } from './tresors.js';
import { Peuple } from './peuple.js';
import { Rival } from './rival.js';
import { Decrets } from './decrets.js';
import { MESSAGE_STATUE, RIVAL, DECRETS } from './textes.js';
import { Sons } from './sons.js';
import { charger, enregistrer } from './sauvegarde.js';
import { CONFIG } from './config.js';
import { TYPES } from './economie.js';

// Les affiches sont peintes dans un canevas : il faut la police avant.
await Promise.race([document.fonts.load('700 40px Oswald', 'É'), new Promise((r) => setTimeout(r, 2000))]).catch(() => {});

const sauvegarde = charger();
const toile = document.getElementById('scene');
const rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true, powerPreference: 'high-performance' });
rendu.shadowMap.enabled = true;
rendu.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
const sons = new Sons(sauvegarde.son);
const neige = new Neige();
const decor = new Decor(scene);
const effets = new Effets(scene, sons);
const boule = new Boule();
const tresors = new Tresors(scene);
const peuple = new Peuple(scene);
let record = sauvegarde.record;
const bonhomme = new Bonhomme();
const camera = new CameraSuiveuse();
scene.add(neige.sol, boule.mesh, bonhomme.groupe);

let etat = 'accueil'; // accueil | jeu | pause | fin
const v = new THREE.Vector3();

const jeu = new Jeu(neige, decor.obstacles, {
  vente({ x, z, diametre, prix, victoire, premiereVictoire }) {
    v.set(x, diametre / 2, z).project(camera.cam);
    ui.billets({ x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight }, prix);
    effets.fete(x, diametre * 0.6, z, Math.round(25 + diametre * 24));
    tresors.vider();
    peuple.acclamer(victoire ? 25 : 0.6 + diametre * 0.35);
    boule.apparaitre();
    sons.vente(prix, victoire);
    navigator.vibrate?.(victoire ? [60, 60, 60, 60, 200] : 40);
    ui.boutique(jeu.boutique, jeu);
    if (victoire) { effets.artifice(premiereVictoire ? 60 : 7); sons.noel(premiereVictoire); }
    if (premiereVictoire) { etat = 'fin'; controles.relacher(); ui.fin(jeu, record); record = record ? Math.min(record, jeu.temps) : jeu.temps; } else ui.vente(prix);
    sauver();
  },
  refus() { ui.refus(); },
  max() { sons.tropLourd(); },
  choc({ x, z }) {
    sons.choc(jeu.diametre);
    camera.secouer(jeu.diametre);
    effets.impact(x, z, jeu.diametre);
    const sapin = decor.secouer(x, z);
    if (sapin) effets.neigeDuSapin(sapin);
  },
  ramasse(o, bonus) {
    tresors.coller(o, boule.mesh);
    sons.ramasser(o.type, tresors.colles.length);
    effets.fete(o.x, 0.4, o.z, 10);
    ui.tresor(o.type, bonus);
  },
  boutique(ouverte) { ui.boutique(ouverte, jeu); },
  achat(type, ok) {
    if (!ok) return sons.refus();
    sons.achat(type);
    ui.achat(type, jeu);
    sauver();
  },
});
decor.statue(sauvegarde.fini);
jeu.reinitialiser(sauvegarde);
decor.fixerHeure(jeu);

// --- Le concurrent
const bouleRivale = new Boule('#c4b4d6');
const bonhommeRival = new Bonhomme({ manteau: '#3a3148', echarpe: '#b3161b', gants: '#f5f0e6', hautDeForme: true });
scene.add(bouleRivale.mesh, bonhommeRival.groupe);
let rivalPresente = false;
const rival = new Rival(neige, decor.obstacles, {
  arrivee() {
    bouleRivale.apparaitre();
    if (!rivalPresente) { rivalPresente = true; ui.annoncer(RIVAL.arrivee); }
  },
  absorbe(x, z) {
    tresors.coller({ type: 'chapeau', x, z }, boule.mesh);
    effets.impact(x, z, 2.5);
    camera.secouer(1);
    sons.absorber();
    peuple.acclamer(1);
    ui.annoncer(RIVAL.absorbe, `+${Math.round(CONFIG.rival.bonus * 100)}\u00a0%`);
  },
  tropGros() { sons.refus(); ui.annoncer(RIVAL.tropGros); },
  depart(x, z) { effets.impact(x, z, 1.5); },
});
const decrets = new Decrets({
  debut(nom) { sons.decret(nom); ui.annoncer(DECRETS[nom].texte, DECRETS[nom].titre); },
});

const ui = new Interface({
  jouer() { sons.demarrer(); etat = 'jeu'; ui.demarrer(); },
  acheter: (type) => jeu.acheter(type),
  son() { sons.basculer(!sons.actif); sons.demarrer(); ui.son(sons.actif); sauver(); },
  pause() { etat = 'pause'; controles.relacher(); },
  reprendre() { etat = 'jeu'; },
  recommencer() {
    decor.statue(false);
    rival.reinitialiser();
    decrets.reinitialiser();
    jeu.reinitialiser();
    tresors.vider();
    neige.remplir();
    effets.arreter();
    camera.replacer(jeu.cap, jeu.diametre);
    boule.apparaitre();
    ui.boutique(false, jeu);
    sauver();
  },
  continuer() { etat = 'jeu'; effets.arreter(); sons.finNoel(); ui.fermerFin(); ui.boutique(jeu.boutique, jeu); decor.statue(true); ui.annoncer(MESSAGE_STATUE); },
});
if (sauvegarde.temps > 1) document.getElementById('jouer').textContent = 'Reprendre la lutte';
ui.son(sons.actif);
ui.argentAffiche = jeu.argent;

const controles = new Controles(toile, document.getElementById('joystick'), (a) => { if (etat === 'jeu') camera.tourner(a); });
addEventListener('keydown', (e) => {
  if (etat !== 'jeu' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const i = ['1', '2', '3'].indexOf(e.code.replace(/^(Digit|Numpad)/, ''));
  if (i >= 0 && jeu.boutique) jeu.acheter(TYPES[i]);
});

// --- Sauvegarde
function sauver() { enregistrer({ ...jeu.exporter(), son: sons.actif, record }); }
let avantSauvegarde = CONFIG.sauvegarde.intervalle;
document.addEventListener('visibilitychange', () => { if (document.hidden && etat !== 'accueil') sauver(); });
addEventListener('pagehide', () => { if (etat !== 'accueil') sauver(); });

// --- Taille et finesse d'image
let finesse = Math.min(devicePixelRatio, 2), hauteurPixels = 600;
function redimensionner() {
  rendu.setPixelRatio(finesse);
  rendu.setSize(innerWidth, innerHeight, false);
  camera.redimensionner(innerWidth, innerHeight);
  // Convertit une taille en mètres en pixels à 1 m de distance.
  hauteurPixels = (innerHeight * finesse) / (2 * Math.tan(THREE.MathUtils.degToRad(CONFIG.camera.champ / 2)));
}
addEventListener('resize', redimensionner);
redimensionner();

// Si la machine peine à tenir la cadence, on baisse la finesse plutôt que les images par seconde.
let mesure = 0, images = 0;
function ajusterFinesse(dt) {
  if (dt > 0.2) { mesure = images = 0; return; } // onglet en veille
  mesure += dt; images++;
  if (mesure < 2.5) return;
  if (images / mesure < 50 && finesse > 0.75) { finesse = Math.max(0.75, finesse * 0.8); redimensionner(); }
  mesure = images = 0;
}

// --- Boucle
function simuler(dt) {
  const { x, z } = camera.versMonde(controles.lire());
  decrets.maj(dt);
  jeu.facteur = decrets.facteur;
  const n = Math.max(1, Math.ceil(dt * 60 - 0.01)); // pas fixes ≤ 1/60 s, même si l'affichage rame
  for (let i = 0; i < n && etat === 'jeu'; i++) {
    jeu.pas(dt / n, x, z);
    boule.rouler(jeu.dx, jeu.dz, jeu.rayon);
    rival.pas(dt / n, jeu);
    if (rival.etat === 'roule') bouleRivale.rouler(rival.dx, rival.dz, rival.rayon);
    const d = Math.hypot(jeu.dx, jeu.dz);
    if (d > 0.002) {
      sons.crisser(d, jeu.diametre, jeu.fraicheur);
      if (jeu.fraicheur > 0.3 && Math.random() < 0.5) effets.poudreuse(jeu);
    }
  }
  neige.maj(dt, decrets.repousse);
  avantSauvegarde -= dt;
  if (avantSauvegarde <= 0) { avantSauvegarde = CONFIG.sauvegarde.intervalle; sauver(); }
}

let avant = performance.now();
rendu.setAnimationLoop((t) => {
  const brut = Math.max(0, (t - avant) / 1000);
  avant = t;
  const dt = Math.min(0.1, brut);
  if (etat === 'jeu') { simuler(dt); ajusterFinesse(brut); }
  if (etat === 'fin') { jeu.vitesse = 0; neige.maj(dt); }
  boule.placer(jeu.x, jeu.z, jeu.rayon, dt);
  bouleRivale.mesh.visible = rival.etat === 'roule';
  bonhommeRival.groupe.visible = rival.etat !== 'absent';
  if (rival.etat !== 'absent') { bouleRivale.placer(rival.x, rival.z, rival.rayon, dt); bonhommeRival.maj(rival, dt); }
  tresors.maj(dt, jeu, boule.mesh);
  peuple.maj(dt, jeu);
  bonhomme.maj(jeu, dt);
  camera.maj(jeu, dt, etat === 'fin');
  decor.maj(dt, jeu, camera.cam, hauteurPixels);
  effets.maj(dt, jeu, camera, hauteurPixels, decrets.actuel === 'tempete');
  ui.maj(jeu, camera.lacet, dt, decrets.actuel === 'bourse' ? decrets.reste : 0);
  rendu.render(scene, camera.cam);
});

// Accès pour les tests, retiré du build de production.
if (import.meta.env.DEV) window.__jeu = { jeu, neige, camera, rendu, tresors, peuple, rival, decrets, decor, effets, sons };
