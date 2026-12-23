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
import { ACTE2, RIVAL, DECRETS } from './textes.js';
import { Image } from './image.js';
import { Sons } from './sons.js';
import { charger, enregistrer } from './sauvegarde.js';
import { CONFIG } from './config.js';
import { TYPES } from './economie.js';
import { Carriere } from './carriere.js';
import { Menu } from './menu.js';
import { Photo } from './photo.js';
import { SUCCES } from './succes.js';
import { euros } from './interface.js';

// Les affiches sont peintes dans un canevas : il faut la police avant.
await Promise.race([document.fonts.load('700 40px Oswald', 'É'), new Promise((r) => setTimeout(r, 2000))]).catch(() => {});

const sauvegarde = charger();
const toile = document.getElementById('scene');
const scene = new THREE.Scene();
const sons = new Sons(sauvegarde.son);
const neige = new Neige();
const decor = new Decor(scene);
const effets = new Effets(scene, sons);
const boule = new Boule();
const tresors = new Tresors(scene);
const peuple = new Peuple(scene);
let record = sauvegarde.record;
const camera = new CameraSuiveuse();
const image = new Image(toile, scene, camera.cam);

let etat = 'accueil'; // accueil | jeu | pause | menu | photo | fin
const v = new THREE.Vector3();

const jeu = new Jeu(neige, decor.obstacles, {
  vente(vendue) {
    const { x, z, diametre, prix, victoire, premiereVictoire, empire, premierEmpire } = vendue, finale = premierEmpire ? 'empire' : premiereVictoire ? 'victoire' : null;
    v.set(x, diametre / 2, z).project(camera.cam);
    ui.billets({ x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight }, prix);
    effets.fete(x, diametre * 0.6, z, Math.round(25 + diametre * 24));
    tresors.vider();
    peuple.acclamer(victoire ? 25 : 0.6 + diametre * 0.35);
    boule.apparaitre();
    bonhomme.reagir('joie', finale ? 4 : 1.2);
    decor.applaudir(finale ? 8 : 1.6);
    sons.vente(prix, Boolean(finale));
    navigator.vibrate?.(finale ? [60, 60, 60, 60, 200] : 40);
    if (finale || empire || (victoire && diametre >= jeu.max - 0.01)) { effets.artifice(finale ? 60 : 7); if (finale || empire) sons.noel(Boolean(finale)); }
    if (!finale) ui.vente(prix);
    carriere.noter('vente', { ...vendue, bourse: decrets.actuel === 'bourse' });
    ui.boutique(jeu.boutique, jeu); // une prime a pu tomber
    if (finale) { etat = 'fin'; controles.relacher(); ui.fin(jeu, finale, premiereVictoire ? record : 0); suite = premiereVictoire; }
    if (premiereVictoire) record = record ? Math.min(record, jeu.temps) : jeu.temps;
    sauver();
  },
  refus() { ui.refus(); carriere.noter('refus'); },
  max() { sons.tropLourd(); },
  choc({ x, z }) {
    sons.choc(jeu.diametre);
    camera.secouer(jeu.diametre);
    bonhomme.reagir(jeu.diametre > 1.5 ? 'peine' : 'surprise', 0.7);
    effets.impact(x, z, jeu.diametre);
    const sapin = decor.secouer(x, z);
    if (sapin) effets.neigeDuSapin(sapin);
    carriere.noter('choc', { sapin: Boolean(sapin) });
  },
  ramasse(o, bonus) {
    tresors.coller(o, boule.mesh);
    sons.ramasser(o.type, tresors.colles.length);
    effets.fete(o.x, 0.4, o.z, 10);
    ui.tresor(o.type, bonus);
    carriere.noter('ramasse', { type: o.type });
  },
  avale(p) {
    decor.retirer(p);
    tresors.collerProie(p, boule.mesh);
    sons.choc(Math.min(jeu.diametre, 2 + p.r));
    sons.ramasser('cadeau', tresors.colles.length);
    camera.secouer(Math.min(6, p.r * 0.8));
    effets.impact(p.x, p.z, 2 + p.r);
    if (p.genre === 'sapin') effets.neigeDuSapin(p.cache);
    if (p.r > 4) { effets.fete(p.x, 3, p.z, 60); peuple.acclamer(2); bonhomme.reagir('joie', 1); }
    if (p === cheminee) effets.cheminee = false;
    ui.proie(p.genre, p.bonus);
    carriere.noter('avale', { genre: p.genre });
  },
  rend(p) { decor.rebatir(p); if (p === cheminee) effets.cheminee = true; },
  boutique(ouverte) { ui.boutique(ouverte, jeu); },
  achat(type, ok) {
    if (!ok) return sons.refus();
    sons.achat(type);
    ui.achat(type, jeu);
    carriere.noter('achat');
    sauver();
  },
}, decor.proies);
const cheminee = decor.proies.find((p) => p.genre === 'maison');
let suite = false; // la première victoire vient d'être fêtée : l'Acte II s'ouvre au clic
/** Agrandit (ou referme) le monde autour du joueur. */
function acte2(oui, tenue, anime) {
  decor.acte2(oui, tenue, anime);
  neige.dimensionner(oui);
  peuple.placer(jeu.demi);
  camera.demi = jeu.demi;
}
jeu.reinitialiser(sauvegarde);
decor.fixerHeure(jeu);

// --- Carrière : succès, missions, tenues
const carriere = new Carriere(jeu, sauvegarde.carriere, {
  succes(id, cadeau) {
    sons.succes();
    ui.annoncer(cadeau ? `Tenue offerte : ${cadeau.nom}.` : SUCCES[id].texte, SUCCES[id].nom, true);
    ui.nouveau(true);
  },
  mission(m) {
    sons.mission();
    effets.fete(jeu.jx, 1.4, jeu.jz, 30);
    peuple.acclamer(1);
    ui.annoncer('Mission accomplie. Le Parti a noté ton nom.', `+ ${euros(m.prime)}`, true);
  },
});
const bonhomme = new Bonhomme(carriere.tenue);
acte2(jeu.fini, carriere.tenue);
scene.add(neige.sol, boule.mesh, bonhomme.groupe);

// --- Le concurrent
const bouleRivale = new Boule('#c4b4d6');
const bonhommeRival = new Bonhomme({ tete: 'hautDeForme', manteau: 'concurrent', visage: 'moustache', cou: 'echarpeRouge' }, { cheveux: '#57505f', humeur: 'ruse' });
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
    carriere.noter('absorbe');
  },
  tropGros() { sons.refus(); ui.annoncer(RIVAL.tropGros); carriere.noter('tropGros'); },
  depart(x, z) { effets.impact(x, z, 1.5); },
});
const decrets = new Decrets({
  debut(nom) { sons.decret(nom); ui.annoncer(DECRETS[nom].texte, DECRETS[nom].titre); },
});

// --- Menu et photo : la partie est figée, le bonhomme prend la pose
let cap = 0, angle = 0, tourne = 0; // orientation du bonhomme, de la caméra, et ajout du joueur
function entrer(nouvel) {
  etat = nouvel;
  jeu.vitesse = 0;
  controles.relacher();
  ui.suspendre(true);
  tourne = 0;
}
function sortir() {
  etat = 'jeu';
  controles.studio = null;
  bonhomme.habiller(carriere.tenue);
  bonhomme.pose = 'pousse';
  ui.suspendre(false);
  ui.boutique(jeu.boutique, jeu);
  sauver();
}
const menu = new Menu(carriere, jeu, {
  essayer(tenue) { bonhomme.habiller(tenue); },
  acheter(id) {
    if (!carriere.acheter(id)) return false;
    sons.achat('tenue');
    effets.fete(jeu.jx, 1.3, jeu.jz, 30);
    return true;
  },
  porter(id) { carriere.porter(id); sons.habit(); },
  changerMission() { carriere.changerMission(); sons.habit(); },
  refus() { sons.refus(); },
});
function ouvrirMenu(onglet) {
  if (etat !== 'jeu') return;
  entrer('menu');
  angle = camera.angleLibre(jeu.jx, jeu.jz, 3.2, Math.atan2(jeu.x - jeu.jx, jeu.z - jeu.jz), decor.obstacles);
  cap = angle;
  controles.studio = { glisser(dx) { tourne += dx * 0.012; } };
  ui.nouveau(false);
  menu.ouvrir(onglet);
}
function fermerMenu() { if (etat === 'menu') { menu.fermer(); sortir(); } }

const photo = new Photo(toile, {
  infos: () => ({ diametre: jeu.diametre, argent: euros(Math.round(jeu.argent)) }),
  /** Rend une image plus fine que l'écran si possible, et renvoie sa copie. */
  capturer() {
    const finesse = image.finesse;
    image.finesse = Math.max(finesse, Math.min(2, 2600 / Math.max(innerWidth, innerHeight)));
    redimensionner();
    decor.maj(0, jeu, camera.cam, hauteurPixels);
    effets.maj(0, jeu, camera, hauteurPixels);
    image.dessiner();
    const c = document.createElement('canvas');
    c.width = toile.width; c.height = toile.height;
    c.getContext('2d').drawImage(toile, 0, 0);
    image.finesse = finesse;
    redimensionner();
    image.dessiner();
    return c;
  },
  prise() { sons.photo(); carriere.noter('photo'); sauver(); },
});
function ouvrirPhoto() {
  fermerMenu();
  if (etat !== 'jeu') return;
  entrer('photo');
  controles.studio = photo;
  photo.ouvrir(camera.angleLibre(jeu.jx, jeu.jz, 4 + jeu.diametre * 2, Math.atan2(jeu.jx - jeu.x, jeu.jz - jeu.z) + 0.9, decor.obstacles));
}
function fermerPhoto() { if (etat === 'photo') { photo.fermer(); sortir(); } }

const ui = new Interface({
  menu: ouvrirMenu,
  fermerMenu,
  photo: ouvrirPhoto,
  fermerPhoto,
  jouer() { sons.demarrer(); etat = 'jeu'; ui.demarrer(); },
  acheter: (type) => jeu.acheter(type),
  son() { sons.basculer(!sons.actif); sons.demarrer(); ui.son(sons.actif); sauver(); },
  pause() { etat = 'pause'; controles.relacher(); },
  reprendre() { etat = 'jeu'; },
  recommencer() {
    rival.reinitialiser();
    decrets.reinitialiser();
    jeu.reinitialiser();
    acte2(false);
    carriere.recommencer();
    tresors.vider();
    neige.remplir();
    effets.arreter();
    camera.replacer(jeu.cap, jeu.diametre);
    boule.apparaitre();
    ui.boutique(false, jeu);
    sauver();
  },
  continuer() { if (suite) ui.annoncerDabord(ACTE2.texte, ACTE2.titre); etat = 'jeu'; effets.arreter(); sons.finNoel(); ui.fermerFin(); ui.boutique(jeu.boutique, jeu); if (suite) { suite = false; acte2(true, carriere.tenue, true); peuple.acclamer(6); sons.choc(6); camera.secouer(5); jeu.semer(); } },
});
if (sauvegarde.temps > 1) document.getElementById('jouer').textContent = 'Reprendre la lutte';
ui.son(sons.actif);
ui.argentAffiche = jeu.argent;

const controles = new Controles(toile, document.getElementById('joystick'), (a) => { if (etat === 'jeu') camera.tourner(a); });
addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
  const touche = e.key.toLowerCase();
  if (touche === 'escape') { fermerMenu(); fermerPhoto(); }
  if (touche === 'm') { if (etat === 'menu') fermerMenu(); else ouvrirMenu(); }
  if (touche === 'p') { if (etat === 'photo') fermerPhoto(); else ouvrirPhoto(); }
  if (etat !== 'jeu') return;
  const i = ['1', '2', '3'].indexOf(e.code.replace(/^(Digit|Numpad)/, ''));
  if (i >= 0 && jeu.boutique) jeu.acheter(TYPES[i]);
});

// --- Sauvegarde
function sauver() { enregistrer({ ...jeu.exporter(), ...carriere.exporter(), son: sons.actif, record }); }
let avantSauvegarde = CONFIG.sauvegarde.intervalle;
document.addEventListener('visibilitychange', () => { if (document.hidden && etat !== 'accueil') sauver(); });
addEventListener('pagehide', () => { if (etat !== 'accueil') sauver(); });

// --- Taille et finesse d'image
let hauteurPixels = 600;
function redimensionner() {
  image.redimensionner(innerWidth, innerHeight);
  camera.redimensionner(innerWidth, innerHeight);
  mesurer();
  if (etat === 'photo') photo.peindre();
}
// Convertit une taille en mètres en pixels à 1 m de distance.
function mesurer() { hauteurPixels = (innerHeight * image.finesse) / (2 * Math.tan(THREE.MathUtils.degToRad(CONFIG.camera.champ / 2))); }
addEventListener('resize', redimensionner);
redimensionner();

// --- Boucle
function simuler(dt) {
  const { x, z } = camera.versMonde(controles.lire());
  decrets.maj(dt);
  jeu.facteur = decrets.facteur;
  let parcouru = 0;
  const n = Math.max(1, Math.ceil(dt * 60 - 0.01)); // pas fixes ≤ 1/60 s, même si l'affichage rame
  for (let i = 0; i < n && etat === 'jeu'; i++) {
    jeu.pas(dt / n, x, z);
    boule.rouler(jeu.dx, jeu.dz, jeu.rayon);
    rival.pas(dt / n, jeu);
    if (rival.etat === 'roule') bouleRivale.rouler(rival.dx, rival.dz, rival.rayon);
    const d = Math.hypot(jeu.dx, jeu.dz);
    parcouru += d;
    if (d > 0.002) {
      sons.crisser(d, jeu.diametre, jeu.fraicheur);
      if (jeu.fraicheur > 0.3 && Math.random() < 0.5) effets.poudreuse(jeu);
    }
  }
  if (parcouru > 1e-4) carriere.noter('distance', { d: parcouru }); else carriere.noter('repos', { dt });
  neige.maj(dt, decrets.repousse);
  avantSauvegarde -= dt;
  if (avantSauvegarde <= 0) { avantSauvegarde = CONFIG.sauvegarde.intervalle; sauver(); }
}

let avant = performance.now();
image.rendu.setAnimationLoop((t) => {
  const brut = Math.max(0, (t - avant) / 1000);
  avant = t;
  const dt = Math.min(0.1, brut);
  if (etat === 'jeu') { simuler(dt); if (image.surveiller(brut)) mesurer(); }
  if (etat === 'fin') { jeu.vitesse = 0; neige.maj(dt); }
  boule.placer(jeu.x, jeu.z, jeu.rayon, dt);
  // À l'essayage, rien ne doit cacher le bonhomme.
  const vitrine = etat === 'menu';
  boule.mesh.visible = !vitrine;
  bouleRivale.mesh.visible = rival.etat === 'roule' && !vitrine;
  bonhommeRival.groupe.visible = rival.etat !== 'absent' && !vitrine;
  if (rival.etat !== 'absent') { bouleRivale.placer(rival.x, rival.z, rival.rayon, dt); bonhommeRival.maj(rival, dt); }
  tresors.maj(dt, jeu, boule.mesh);
  tresors.boule.visible = !vitrine;
  if (vitrine) for (const m of tresors.meshes.values()) m.visible &&= Math.hypot(m.position.x - jeu.jx, m.position.z - jeu.jz) > 4.5;
  peuple.maj(dt, jeu);
  if (vitrine) {
    cap += (angle + tourne + (menu.onglet === 'tenues' && menu.place === 'dos' ? 2.6 : 0.25) - cap) * Math.min(1, dt * 8);
    bonhomme.pose = 'repos';
    const { x, y } = menu.emprise;
    camera.viser(jeu.jx, 0.72, jeu.jz, angle, 0.12, y ? 4.1 : 3.2, dt, { x: x / 2, y: y / 2 });
  } else if (etat === 'photo') {
    const { a, e, zoom } = photo.orbite, haut = photo.pose === 'trone';
    bonhomme.pose = photo.pose;
    const cible = haut ? jeu.diametre * 0.75 + 0.45 : Math.max(0.65, jeu.diametre * 0.5);
    camera.viser(haut ? jeu.x : (jeu.x + jeu.jx) / 2, cible, haut ? jeu.z : (jeu.z + jeu.jz) / 2, a, e, (2.9 + jeu.diametre * 1.9) * zoom, dt, { x: 0, y: photo.barre / 2 });
    cap = Math.atan2(camera.cam.position.x - (haut ? jeu.x : jeu.jx), camera.cam.position.z - (haut ? jeu.z : jeu.jz));
  } else if (etat === 'accueil') camera.presenter(dt); else camera.maj(jeu, dt, etat === 'fin');
  bonhomme.maj(jeu, dt, cap);
  decor.maj(dt, jeu, camera.cam, hauteurPixels);
  effets.maj(dt, jeu, camera, hauteurPixels, decrets.actuel === 'tempete');
  ui.maj(jeu, camera.lacet, dt, decrets.actuel === 'bourse' ? decrets.reste : 0);
  ui.mission(carriere.mission, carriere.chrono);
  image.dessiner();
});

// Accès pour les tests, retiré du build de production.
if (import.meta.env.DEV) window.__jeu = { jeu, boule, neige, camera, image, rendu: image.rendu, tresors, peuple, rival, decrets, decor, effets, sons, carriere, menu, photo, bonhomme, ui, get etat() { return etat; } };
