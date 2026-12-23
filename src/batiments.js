import * as THREE from 'three';
import { Charpente, NEIGE, BOIS, BOIS_CLAIR, OR, ROUGE, CREME, NUIT, nuance, semis } from './charpente.js';
import { cadeau, bonbon } from './nature.js';

const DORE = '#ffce73', PIERRE = '#8d879c';

/** Fenêtre éclairée avec cadre, croisillons, volets et jardinière, face à +z. */
function fenetre(f, x, y, z, ry, { l = 1.5, h = 1.4, volet, jardiniere = true } = {}) {
  const d = f.parties.length;
  f.planche(l, h, 0.05, DORE, 0, 0, 0.02).feu(1.75);
  // Rideaux, et la silhouette d'un petit sapin derrière la vitre
  f.cylindre(0, l * 0.2, h * 0.62, '#b86a2c', 0, -h * 0.17, 0.05, undefined, 6).feu(1.6);
  for (const s of [-1, 1]) f.planche(l * 0.16, h, 0.02, '#ff9a4a', s * l * 0.41, 0, 0.055).feu(1.6);
  f.boite(l + 0.22, 0.13, 0.13, CREME, 0, h / 2 + 0.05, 0.06).boite(l + 0.34, 0.11, 0.24, CREME, 0, -h / 2 - 0.05, 0.1);
  for (const s of [-1, 1]) f.boite(0.12, h, 0.13, CREME, s * (l / 2 + 0.04), 0, 0.06);
  f.planche(0.05, h, 0.06, CREME, 0, 0, 0.07).planche(l, 0.05, 0.06, CREME, 0, 0.06, 0.07);
  f.nappe(l + 0.4, 0.26, 0.09, { y: h / 2 + 0.13, z: 0.08, nx: 8, nz: 4 });
  if (volet) for (const s of [-1, 1]) {
    f.boite(0.46, h + 0.08, 0.07, volet, s * (l / 2 + 0.36), 0, 0.04);
    for (let i = 0; i < 5; i++) f.planche(0.34, 0.05, 0.03, nuance(volet, -1.4), s * (l / 2 + 0.36), -h * 0.36 + i * h * 0.18, 0.08, [0.4, 0, 0]);
  }
  if (jardiniere) {
    f.boite(l, 0.22, 0.26, BOIS, 0, -h / 2 - 0.2, 0.2).nappe(l, 0.26, 0.1, { y: -h / 2 - 0.09, z: 0.2, nx: 8, nz: 4 });
    for (let i = 0; i < 5; i++) f.sphere(0.055, '#d11f2a', (i - 2) * l * 0.18, -h / 2 + 0.01, 0.28, undefined, 1);
  }
  return f.tourner(d, x, y, z, ry);
}
/** Pan de toit enneigé ; s : côté (±1). Le faîte est le long de x. */
function pan(f, s, l, p, y, z, a, couleur) {
  f.boite(l, 0.16, p, couleur, 0, y, s * z, [s * a, 0, 0]);
  f.nappe(l + 0.24, p + 0.2, 0.3, { y: y + Math.cos(a) * 0.1, z: s * (z + Math.sin(a) * 0.1), r: [s * a, 0, 0], nx: Math.round(l * 2), nz: 9, graine: s + l });
}
function pignon(f, l, h, e, couleur, x, y, ry) {
  const s = new THREE.Shape([new THREE.Vector2(-l / 2, 0), new THREE.Vector2(l / 2, 0), new THREE.Vector2(0, h)]);
  return f.ajouter(new THREE.ExtrudeGeometry(s, { depth: e, bevelEnabled: false }), couleur, { p: [x, y, 0], r: [0, ry, 0] });
}
const couronne = (f, r, x, y, z) => {
  f.tore(r, r * 0.3, '#2f8a52', x, y, z);
  for (let i = 0; i < 12; i++) { const a = i * 0.5236; f.sphere(r * 0.2, i % 3 ? '#3b9a60' : '#e02a2a', x + Math.cos(a) * r, y + Math.sin(a) * r, z + r * 0.22, undefined, 1); }
  return f.noeud(r * 0.55, '#d11f2a', x, y - r, z + r * 0.35);
};

/** Maison de 10 × 6 m, façade vers +z. */
export function maison({ mur = '#a8423a', toit = '#5a2f33', porte = '#25603f', volet = '#2c5e4a', graine = 5, leger = false } = {}) {
  const f = new Charpente(leger), alea = semis(graine);
  f.boite(9.9, 3.7, 5.9, nuance(mur, -2.5), 0, 1.85, 0);
  for (let i = 0; i < 11; i++) f.planche(10.02 + (i % 2) * 0.02, 0.27, 6.02, nuance(mur, alea(-0.6, 0.6)), 0, 0.62 + i * 0.3, 0); // bardage
  for (let i = 0; i < 34; i++) { // soubassement en pierres
    const face = i < 18, x = face ? -4.95 + i * 0.58 : (i % 2 ? 5 : -5), z = face ? 3 : 2.6 - Math.floor((i - 18) / 2) * 0.72;
    f.sphere(alea(0.26, 0.36), nuance(PIERRE, alea(-1.5, 1)), x, alea(0.12, 0.26), z, [1.15, 0.8, 0.7], 1);
  }
  for (const s of [-1, 1]) {
    pan(f, s, 11, 4.75, 4.78, 1.78, 0.68, toit);
    pignon(f, 6, 2.5, 0.2, mur, s * 4.95 - 0.1, 3.7, Math.PI / 2);
    for (const z of [-3, 3]) f.boite(0.28, 3.7, 0.28, CREME, s * 4.98, 1.85, z);
    // Planches de rive festonnées
    for (const c of [-1, 1]) f.boite(0.1, 0.26, 4.7, CREME, s * 5.5, 4.72, c * 1.79, [c * 0.68, 0, 0]);
    fenetre(f, s * 5.04, 2, 0, s * Math.PI / 2, { l: 1.4, volet });
    f.cylindre(0.4, 0.4, 0.06, '#ffc95e', s * 5.16, 4.7, 0, [0, 0, Math.PI / 2], 16).feu(1.7).tore(0.42, 0.07, CREME, s * 5.18, 4.7, 0, [0, Math.PI / 2, 0]).planche(0.05, 0.8, 0.05, CREME, s * 5.2, 4.7, 0).planche(0.05, 0.05, 0.8, CREME, s * 5.2, 4.7, 0);
  }
  f.meche([[-5.6, 6.45, 0], [-2, 6.52, 0], [2, 6.44, 0], [5.6, 6.5, 0]], 0.24, 0.24, NEIGE);
  f.glacons(-5.3, -1.6, 3.22, 3.62, alea).glacons(1.6, 5.3, 3.22, 3.62, alea);
  // Lucarne
  f.boite(1.7, 1.3, 1.5, mur, -2.6, 5, 1.9); fenetre(f, -2.6, 5, 2.66, 0, { l: 0.95, h: 0.8, jardiniere: false });
  let d = f.parties.length;
  for (const s of [-1, 1]) { f.boite(1.8, 0.1, 1.2, toit, 0, 0, s * 0.5, [s * 0.62, 0, 0]); f.nappe(1.95, 1.3, 0.2, { y: 0.07, z: s * 0.53, r: [s * 0.62, 0, 0], nx: 7, nz: 6, graine: s }); }
  f.tourner(d, -2.6, 5.92, 1.98, Math.PI / 2);
  // Cheminée en briques
  f.boite(0.95, 2.6, 0.95, '#7a3029', 3, 5.8, -1);
  for (let i = 0; i < 7; i++) for (let k = 0; k < 3; k++) for (const s of [-1, 1]) f.planche(0.27, 0.13, 0.04, nuance('#a04a3c', alea(-1.5, 1.5)), 3 - 0.3 + k * 0.3 + (i % 2) * 0.05 - 0.02, 5.65 + i * 0.18, -1 + s * 0.48).planche(0.04, 0.13, 0.27, nuance('#a04a3c', alea(-1.5, 1.5)), 3 + s * 0.48, 5.65 + i * 0.18, -1.3 + k * 0.3);
  f.boite(1.2, 0.18, 1.2, PIERRE, 3, 7.1, -1).nappe(1.2, 1.2, 0.2, { x: 3, y: 7.2, z: -1, nx: 7, nz: 7 }).cylindre(0.2, 0.24, 0.4, '#8a4a35', 3, 7.4, -1);
  // Porche
  for (const s of [-1, 1]) { f.boite(0.17, 2.5, 0.17, CREME, s * 1.15, 1.45, 4.1).boite(0.27, 0.14, 0.27, CREME, s * 1.15, 2.65, 4.1).boite(0.27, 0.2, 0.27, CREME, s * 1.15, 0.3, 4.1); bonbon(f, 1.5, s * 1.62 - 0.17, 4.3); }
  d = f.parties.length;
  for (const s of [-1, 1]) { f.boite(1.7, 0.1, 1.75, toit, 0, 0, s * 0.72, [s * 0.55, 0, 0]); f.nappe(1.85, 1.85, 0.24, { y: 0.07, z: s * 0.75, r: [s * 0.55, 0, 0], nx: 8, nz: 7, graine: s * 3 }); }
  f.tourner(d, 0, 3.2, 3.6, Math.PI / 2);
  pignon(f, 2.5, 0.78, 0.1, CREME, 0, 2.74, 0).tourner(-1, 0, 0, 4.12);
  f.boite(2.9, 0.18, 1.5, PIERRE, 0, 0.12, 3.75).boite(2.3, 0.16, 0.5, PIERRE, 0, 0.06, 4.7).nappe(0.7, 1.2, 0.07, { x: -1.05, y: 0.22, z: 3.8, nx: 5, nz: 6 }).nappe(0.7, 1.2, 0.07, { x: 1.05, y: 0.22, z: 3.8, nx: 5, nz: 6 });
  f.boite(1.55, 2.5, 0.14, CREME, 0, 1.45, 3.03).boite(1.2, 2.25, 0.16, porte, 0, 1.34, 3.07);
  for (const y of [0.75, 1.55]) for (const s of [-1, 1]) f.boite(0.42, 0.6, 0.05, nuance(porte, 1.6), s * 0.28, y, 3.16);
  f.sphere(0.06, OR, 0.47, 1.25, 3.2); couronne(f, 0.3, 0, 1.95, 3.24);
  f.boite(0.18, 0.28, 0.14, NUIT, 0.98, 2.1, 3.12).planche(0.12, 0.18, 0.12, '#ffb648', 0.98, 2.08, 3.15).feu(2.4);
  for (const x of [-3.1, 3.1]) fenetre(f, x, 2, 3.04, 0, { l: 1.7, h: 1.55, volet });
  // Le long des murs : congères, tas de bois, luge
  for (const [x, z, r, e] of [[-4.3, 3.4, 0.9, 1.5], [4.5, 3.3, 0.8, 1.3], [-5.2, -1, 0.9, 0.7], [5.2, 1.5, 0.9, 0.7], [0, -3.2, 1.2, 3.4]]) f.tas(r, 0.34, x, z, e);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 6 - j; i++) f.cylindre(0.13, 0.13, 0.9, '#6b4227', 2.4 + i * 0.27 + j * 0.135, 0.16 + j * 0.23, 3.5, [Math.PI / 2, 0, 0], 8).cylindre(0.1, 0.1, 0.92, '#d8a86a', 2.4 + i * 0.27 + j * 0.135, 0.16 + j * 0.23, 3.5, [Math.PI / 2, 0, 0], 8);
  f.nappe(1.5, 0.9, 0.12, { x: 3.05, y: 0.76, z: 3.5, nx: 8, nz: 5 });
  return f.ombrer(1.6, 0.6);
}

function colonnes(f, xs, z, y, h, r = 0.3) {
  for (const x of xs) f.cylindre(r * 0.85, r, h, '#f3ead9', x, y + h / 2, z, undefined, 16).cylindre(r * 1.3, r * 0.95, 0.3, OR, x, y + h - 0.12, z, undefined, 16).boite(r * 3, 0.24, r * 3, '#ded3c2', x, y + 0.12, z).boite(r * 3, 0.16, r * 3, '#ded3c2', x, y + h + 0.06, z);
}
function drapeau(f, x, y, z, e = 1, sens = 1) {
  f.cylindre(0.05 * e, 0.06 * e, 3 * e, OR, x, y + 1.5 * e, z, undefined, 8).sphere(0.13 * e, OR, x, y + 3.05 * e, z);
  for (const s of [0, 1]) f.surface(10, 3, (u, v) => { const k = s ? 1 - u : u; return [x + (0.06 + k * 1.7) * e * sens, y + (2.9 - v * 1.05 - k * 0.12) * e, z + Math.sin(k * 6) * 0.13 * e * k + (s ? -0.012 : 0.012)]; }, () => ROUGE);
  return f.cylindre(0.27 * e, 0.27 * e, 0.34 * e, '#ffffff', x + 0.85 * e * sens, y + 2.3 * e, z, [Math.PI / 2, 0, 0], 16);
}

/** Banque : 11 × 8 m, colonnes et pièce géante sur le toit. */
export function banque() {
  const f = new Charpente(true);
  f.boite(11, 5.4, 7, '#cbbfb2', 0, 3.1, -0.5).boite(12, 0.45, 9.4, PIERRE, 0, 0.22, 0.2).boite(11.6, 0.2, 9, '#a59fb2', 0, 0.5, 0.2);
  for (const [i, w] of [5, 4.4, 3.8].entries()) f.boite(w, 0.18, 0.5, '#b5afc0', 0, 0.1 + i * 0.16, 5.6 - i * 0.35);
  colonnes(f, [-4.6, -2.8, 2.8, 4.6, -1.35, 1.35], 3.9, 0.6, 4.6, 0.36);
  f.boite(11.8, 0.8, 9, '#e9dfd0', 0, 5.8, 0.1).boite(12.1, 0.2, 9.3, OR, 0, 6.25, 0.1);
  pignon(f, 11.6, 2.2, 0.7, '#e9dfd0', 0, 6.3, 0).tourner(-1, 0, 0, 3.8);
  for (const s of [-1, 1]) f.nappe(6.3, 9.2, 0.35, { x: s * 2.95, y: 7.4, z: 0, r: [0, 0, -s * 0.363], nx: 12, nz: 14, graine: s });
  // NOTRE pièce (la tienne)
  f.cylindre(1.5, 1.5, 0.4, OR, 0, 9.9, 1.5, [Math.PI / 2, 0, 0], 32).tore(1.42, 0.14, '#ffdf7a', 0, 9.9, 1.72, undefined, undefined, 32).tore(0.72, 0.14, '#a86a08', 0.1, 9.9, 1.74, [0, 0, 0.75], 4.7);
  for (const y of [9.78, 10.05]) f.boite(0.95, 0.13, 0.1, '#a86a08', -0.32, y, 1.76);
  f.boite(1.6, 0.6, 1, '#a59fb2', 0, 8.2, 1.5);
  f.boite(2.3, 3.4, 0.2, '#5d3a22', 0, 2.3, 3.06).boite(1, 3.1, 0.14, OR, -0.53, 2.2, 3.14).boite(1, 3.1, 0.14, OR, 0.53, 2.2, 3.14).cylindre(0.34, 0.34, 0.16, '#8d99a8', 0, 2.3, 3.24, [Math.PI / 2, 0, 0], 20);
  for (const x of [-3.9, 3.9]) for (const y of [2, 4]) fenetre(f, x, y, 3.05, 0, { l: 1, h: 1.2, jardiniere: false });
  for (const s of [-1, 1]) { for (const z of [-2.4, 0, 1.8]) fenetre(f, s * 5.55, 3, z, s * Math.PI / 2, { l: 1, h: 2, jardiniere: false }); drapeau(f, s * 5.5, 6.3, 3.6, 1); }
  // Sacs de TON argent, sortis « pour inventaire »
  for (const [x, z, r] of [[-4.6, 5.2, 0.5], [-3.8, 5.4, 0.4], [4.4, 5.3, 0.48]]) f.sphere(r, '#c8a670', x, r * 0.8, z, [1, 0.95, 1]).cylindre(r * 0.5, r * 0.22, r * 0.4, '#c8a670', x, r * 1.75, z).cylindre(r * 0.26, r * 0.26, 0.07, OR, x, r * 1.6, z).cylindre(r * 0.4, r * 0.4, 0.05, OR, x, r * 0.85, z + r * 0.93, [Math.PI / 2, 0, 0]);
  return f.ombrer(2, 0.65);
}

/** Mairie : 15 × 8 m, beffroi à horloge de 15 m. */
export function mairie() {
  const f = new Charpente(true), alea = semis(11), mur = '#d9b98a';
  f.boite(15, 6.2, 7, mur, 0, 3.4, 0).boite(15.6, 0.6, 7.6, PIERRE, 0, 0.3, 0).boite(15.4, 0.3, 7.4, CREME, 0, 3.7, 0).boite(15.7, 0.4, 7.7, CREME, 0, 6.6, 0);
  for (const s of [-1, 1]) {
    pan(f, s, 15.8, 4.6, 8, 1.95, 0.6, '#3d4a63');
    pignon(f, 7, 2.6, 0.2, mur, s * 7.4 - 0.1, 6.7, Math.PI / 2);
    for (const x of [-7.4, 7.4]) for (let i = 0; i < 9; i++) f.boite(i % 2 ? 0.5 : 0.8, 0.6, 0.3, nuance(CREME, -0.6), x, 0.9 + i * 0.66, s * 3.5);
    for (const x of [-6, -4, 4, 6]) { fenetre(f, x, 2.2, s * 3.52, s > 0 ? 0 : Math.PI, { l: 1, h: 1.7, jardiniere: s > 0 }); fenetre(f, x, 5.1, s * 3.52, s > 0 ? 0 : Math.PI, { l: 1, h: 1.4, jardiniere: false }); }
    drapeau(f, s * 2.4, 3.9, 4.6, 0.9, s);
  }
  f.glacons(-7.7, 7.7, 6.4, 3.95, alea, 0.4);
  // Beffroi
  f.boite(4, 11, 4, nuance(mur, 1), 0, 5.6, 1.7).boite(4.4, 0.4, 4.4, CREME, 0, 7.3, 1.7).boite(4.5, 0.4, 4.5, CREME, 0, 11.1, 1.7);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, s = Math.sin(a), c = Math.cos(a), d = f.parties.length;
    f.cylindre(1.15, 1.15, 0.1, '#fff3cf', 0, 9.3, 2.05, [Math.PI / 2, 0, 0], 28).feu(1.55).tore(1.2, 0.15, OR, 0, 9.3, 2.08, undefined, undefined, 28).boite(0.12, 0.8, 0.06, NUIT, 0, 9.62, 2.13).boite(0.1, 0.62, 0.06, NUIT, 0.24, 9.46, 2.13, [0, 0, -0.95]);
    for (let k = 0; k < 12; k++) f.planche(0.07, 0.2, 0.05, NUIT, Math.sin(k * 0.5236) * 0.95, 9.3 + Math.cos(k * 0.5236) * 0.95, 2.12, [0, 0, -k * 0.5236]);
    f.replacer(d, new THREE.Matrix4().makeRotationY(a).setPosition(0, 0, 1.7));
    f.boite(0.4, 1.7, 0.4, CREME, c * 1.7 - s * 1.7, 12.1, 1.7 + s * 1.7 + c * 1.7);
  }
  f.cylindre(0.55, 0.85, 1, OR, 0, 12.1, 1.7, undefined, 18).sphere(0.18, '#8a5a12', 0, 11.6, 1.7);
  f.cylindre(0.05, 3.3, 3.2, '#3d4a63', 0, 14.5, 1.7, [0, Math.PI / 4, 0], 4);
  f.surface(24, 6, (u, v) => { const a = -u * Math.PI * 2, k = 0.62 + 0.12 * Math.sin(a * 5), q = v * k, r = (3.35 * q) / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) * 0.72; return [Math.cos(a) * r, 16.25 - q * 3.2 + (v === 1 ? -0.05 : 0.12), 1.7 + Math.sin(a) * r]; }, () => NEIGE, { boucle: true });
  f.sphere(0.35, OR, 0, 16.4, 1.7);
  // Perron
  for (let i = 0; i < 4; i++) f.boite(5.2 - i * 0.4, 0.2, 0.6, '#b5afc0', 0, 0.1 + i * 0.17, 5.7 - i * 0.42);
  f.boite(4.2, 0.25, 1.4, CREME, 0, 3.8, 4.5); colonnes(f, [-1.8, 1.8], 4.8, 0.6, 3.05, 0.24);
  f.boite(1.9, 2.9, 0.2, BOIS, 0, 2.1, 3.75).boite(0.8, 2.6, 0.12, '#8a1420', -0.44, 2, 3.85).boite(0.8, 2.6, 0.12, '#8a1420', 0.44, 2, 3.85); couronne(f, 0.36, 0, 2.6, 3.98);
  for (const [x, z, r, e] of [[-6, 3.9, 1.1, 1.8], [6, 3.9, 1.1, 1.8], [0, -4, 1.4, 4]]) f.tas(r, 0.45, x, z, e);
  return f.ombrer(2, 0.65);
}

/** Petite voiture ronde, un sapin de Noël sanglé sur le toit. */
export function voiture(couleur) {
  const f = new Charpente();
  f.boite(1.75, 0.62, 3.7, couleur, 0, 0.72, 0).sphere(0.95, couleur, 0, 0.78, 1.15, [0.9, 0.52, 0.85], 3).sphere(0.95, couleur, 0, 0.78, -1.1, [0.9, 0.55, 0.85], 3);
  f.boite(1.5, 0.68, 1.85, couleur, 0, 1.3, -0.15).boite(1.52, 0.42, 1.55, '#ffd58a', 0, 1.33, -0.15).feu(1.55).boite(1.25, 0.42, 1.88, '#a9cdf0', 0, 1.33, -0.15);
  for (const s of [-1, 1]) {
    for (const z of [-1.15, 1.2]) f.cylindre(0.4, 0.4, 0.26, NUIT, s * 0.82, 0.4, z, [0, 0, Math.PI / 2], 16).cylindre(0.2, 0.2, 0.28, '#c3ccd9', s * 0.83, 0.4, z, [0, 0, Math.PI / 2], 12).tore(0.47, 0.07, nuance(couleur, -1.5), s * 0.85, 0.42, z, [0, Math.PI / 2, 0], Math.PI);
    f.sphere(0.16, '#fff0b8', s * 0.58, 0.85, 1.93, [1, 1, 0.5]).feu(2.2).boite(0.2, 0.14, 0.06, '#ff3b2f', s * 0.62, 0.85, -1.93).feu(1.6);
  }
  for (const z of [1.95, -1.92]) f.boite(1.8, 0.16, 0.18, '#c3ccd9', 0, 0.5, z);
  f.nappe(1.55, 1.9, 0.18, { y: 1.68, z: -0.15, nx: 8, nz: 8 }).nappe(1.35, 0.95, 0.14, { y: 1.2, z: 1.2, nx: 7, nz: 6 });
  let z = -1.4; for (const r of [0.42, 0.36, 0.28, 0.18]) { f.cylindre(0.04, r, 0.75, nuance('#2f7a4a', r * 3), 0, 2.1, z + 0.35, [Math.PI / 2, 0, 0], 10); z += 0.52; }
  f.cylindre(0.07, 0.07, 0.5, BOIS, 0, 2.1, -1.6, [Math.PI / 2, 0, 0], 6);
  return f.ombrer(0.9, 0.55);
}

export function lampadaire() {
  const f = new Charpente();
  f.cylindre(0.2, 0.28, 0.4, NUIT, 0, 0.2, 0, undefined, 10).cylindre(0.065, 0.1, 3.2, NUIT, 0, 1.9, 0, undefined, 10).tore(0.12, 0.04, OR, 0, 0.5, 0, [Math.PI / 2, 0, 0]).tore(0.1, 0.035, OR, 0, 3.2, 0, [Math.PI / 2, 0, 0]);
  f.cylindre(0.24, 0.14, 0.46, '#ffbd55', 0, 3.72, 0, undefined, 6).feu(2.6).cylindre(0.05, 0.36, 0.26, NUIT, 0, 4.06, 0, undefined, 6).cylindre(0.17, 0.12, 0.1, NUIT, 0, 3.45, 0, undefined, 6);
  for (let i = 0; i < 6; i++) f.cylindre(0.014, 0.014, 0.5, NUIT, Math.cos(i * 1.047 + 0.52) * 0.21, 3.71, Math.sin(i * 1.047 + 0.52) * 0.21, undefined, 4);
  f.sphere(0.3, NEIGE, 0, 4.12, 0, [1, 0.5, 1]).tas(0.5, 0.2, 0, 0); couronne(f, 0.26, 0, 2.7, 0.16);
  return f.ombrer(1.5, 0.7);
}

/** Le Comptoir du Peuple : comptoir, marchandises, store festonné et toit enneigé. */
export function stand() {
  const f = new Charpente(), alea = semis(23);
  for (let i = 0; i < 9; i++) f.boite(0.46, 0.12, 3, nuance(BOIS_CLAIR, alea(-1.5, 0.5)), -1.92 + i * 0.48, 0.05, 0.1); // plancher
  f.boite(4.2, 0.95, 0.8, BOIS, 0, 0.56, 0.95).boite(4.6, 0.12, 1.1, BOIS_CLAIR, 0, 1.09, 0.95).boite(4.64, 0.05, 1.14, OR, 0, 1.03, 0.95);
  for (let i = -2; i <= 2; i++) {
    f.boite(0.74, 0.74, 0.07, i % 2 ? OR : ROUGE, i * 0.83, 0.55, 1.37).boite(0.56, 0.56, 0.04, i % 2 ? '#ffd977' : '#cf2a2a', i * 0.83, 0.55, 1.41);
    const c = i % 2 ? ROUGE : OR; f.cylindre(0.15, 0.15, 0.04, i % 2 ? '#fff5de' : '#ffffff', i * 0.83, 0.55, 1.445, [Math.PI / 2, 0, 0], 16);
    for (let k = 0; k < 8; k++) f.planche(0.03, 0.09, 0.03, c, i * 0.83 + Math.sin(k * 0.785) * 0.22, 0.55 + Math.cos(k * 0.785) * 0.22, 1.44, [0, 0, -k * 0.785]);
  }
  for (let i = 0; i < 9; i++) f.boite(4.3, 0.31, 0.08, nuance(BOIS, alea(-1.5, 1.5)), 0, 0.2 + i * 0.31, -1.12);
  for (const px of [-2.15, 2.15]) for (const pz of [-1.1, 1.4]) f.boite(0.18, 2.9, 0.18, nuance(BOIS, -1), px, 1.45, pz).boite(0.28, 0.2, 0.28, OR, px, 2.8, pz);
  for (const s of [-1, 1]) f.boite(0.1, 0.9, 0.1, BOIS, s * 1.9, 2.5, 1.4, [0, 0, -s * 0.8]);
  // Étagère du fond : boules en stock, conserves, livre de comptes
  f.boite(3.9, 0.08, 0.42, BOIS_CLAIR, 0, 1.55, -0.88).boite(3.9, 0.08, 0.42, BOIS_CLAIR, 0, 2.15, -0.88);
  for (let i = 0; i < 9; i++) f.sphere(alea(0.12, 0.18), '#ffffff', -1.7 + i * 0.27, 1.74, -0.86);
  for (let i = 0; i < 6; i++) f.cylindre(0.11, 0.11, 0.26, ['#d11f2a', '#2f8a52', '#3d63b8'][i % 3], 0.95 + (i % 4) * 0.27, i < 4 ? 1.73 : 1.99, -0.86).cylindre(0.114, 0.114, 0.1, CREME, 0.95 + (i % 4) * 0.27, i < 4 ? 1.73 : 1.99, -0.86);
  for (let i = 0; i < 5; i++) f.boite(0.1, 0.34, 0.26, ['#8a1420', '#25603f', '#33539c', OR, '#5a35a0'][i], -1.6 + i * 0.13, 2.37, -0.86, [0, 0, i === 4 ? -0.2 : 0]);
  cadeau(f, 0.38, '#3d63b8', OR, 0.2, 2.19, -0.86, 0.2); cadeau(f, 0.32, '#2f8a52', CREME, 0.8, 2.19, -0.86, -0.3); cadeau(f, 0.36, ROUGE, OR, 1.45, 2.19, -0.86, 0.4);
  // Store rayé festonné
  const n = 11, l = 5 / n;
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? '#fff5de' : ROUGE, x = -2.5 + (i + 0.5) * l;
    f.surface(4, 6, (u, v) => [x + (u - 0.5) * l, 3.32 - v * 0.62 + Math.sin(u * Math.PI) * 0.045 - Math.sin(v * Math.PI) * 0.07, -1.3 + v * 3.35], () => c);
    f.surface(4, 6, (u, v) => [x + (0.5 - u) * l, 3.27 - v * 0.62 + Math.sin(u * Math.PI) * 0.045 - Math.sin(v * Math.PI) * 0.07, -1.3 + v * 3.35], () => nuance(c, -2.5));
    f.cylindre(l / 2, l / 2, 0.06, c, x, 2.68, 2.06, [Math.PI / 2, 0, 0], 16).boite(l, 0.12, 0.06, c, x, 2.73, 2.06);
  }
  f.nappe(4.9, 2.1, 0.3, { y: 3.24, z: -0.42, r: [0.18, 0, 0], nx: 18, nz: 9 }).glacons(-2.4, 2.4, 2.62, 2.1, alea, 0.45);
  // Caisse enregistreuse, balance, cloche, monnaie
  f.boite(0.62, 0.3, 0.5, OR, 1.45, 1.3, 0.92).boite(0.5, 0.34, 0.26, '#e8a91c', 1.45, 1.6, 0.78, [-0.25, 0, 0]).boite(0.42, 0.18, 0.06, '#8fe3a4', 1.45, 1.86, 0.74).feu(1.5).sphere(0.045, ROUGE, 1.82, 1.5, 0.95).cylindre(0.015, 0.015, 0.22, '#9aa5b5', 1.8, 1.4, 0.95, [0, 0, -0.3], 6);
  for (let i = 0; i < 9; i++) f.sphere(0.04, '#fff5de', 1.3 + (i % 3) * 0.13, 1.47 + Math.floor(i / 3) * 0.015, 1.02 + Math.floor(i / 3) * 0.07, undefined, 1);
  f.sphere(0.11, OR, 0.62, 1.18, 1.25, [1, 0.8, 1]).sphere(0.03, '#9aa5b5', 0.62, 1.29, 1.25);
  for (const [x, z, k] of [[0.95, 1.3, 4], [1.05, 1.18, 6], [0.86, 1.15, 2]]) for (let i = 0; i < k; i++) f.cylindre(0.055, 0.055, 0.022, '#ffcb3a', x, 1.16 + i * 0.026, z, undefined, 10);
  for (const [x, r] of [[-1.75, 0.24], [-1.24, 0.18], [-0.88, 0.13]]) f.cylindre(r * 0.75, r * 0.85, 0.07, OR, x, 1.18, 1.05).sphere(r, '#ffffff', x, 1.2 + r * 0.95, 1.05, undefined, 3);
  // Lanternes, caisses et tonneau
  for (const s of [-1, 1]) f.boite(0.2, 0.05, 0.2, NUIT, s * 2.15, 2.5, 1.66).cylindre(0.09, 0.09, 0.24, '#ffb648', s * 2.15, 2.34, 1.66, undefined, 6).feu(2.6).boite(0.2, 0.05, 0.2, NUIT, s * 2.15, 2.2, 1.66);
  for (const [x, y, z, t, r] of [[2.65, 0.32, 0.7, 0.64, 0.2], [2.72, 0.88, 0.66, 0.46, -0.3], [-2.65, 0.3, 0.2, 0.6, -0.15]]) { const d = f.parties.length; f.boite(t, t, t, BOIS_CLAIR, 0, 0, 0); for (const s of [-1, 1]) f.boite(t * 1.04, 0.1, t * 1.04, BOIS, 0, s * t * 0.42, 0).boite(0.07, t * 1.1, 0.04, BOIS, s * 0.01, 0, t * 0.51, [0, 0, s * 0.78]); f.tourner(d, x, y, z, r); }
  f.nappe(0.5, 0.5, 0.1, { x: 2.72, y: 1.12, z: 0.66, r: [0, -0.3, 0], nx: 6, nz: 6 });
  f.tour([[0, 0], [0.27, 0], [0.34, 0.25], [0.36, 0.42], [0.34, 0.6], [0.27, 0.84], [0.24, 0.84], [0.23, 0.78], [0, 0.78]], '#8a5a34', { p: [-2.7, 0, 0.95] });
  for (const y of [0.17, 0.66]) f.tore(0.325, 0.025, '#9aa5b5', -2.7, y, 0.95, [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 5; i++) bonbon(f, 0.8, -2.8 + (i % 3) * 0.1, 0.85 + Math.floor(i / 3) * 0.17);
  for (const [x, z, r, e] of [[-2.2, 1.5, 0.45, 1.2], [2.3, 1.45, 0.4, 1.4], [0, -1.4, 0.7, 3.2], [-2.7, -0.6, 0.6, 0.8], [2.8, -0.4, 0.6, 0.8]]) f.tas(r, 0.22, x, z, e);
  return f.ombrer(1.3, 0.6);
}

/** Panneau d'affichage : cadre doré, étoile, spots et chapeau de neige. l × h : l'affiche. */
export function panneau(l, h) {
  const f = new Charpente(), m = h / 2 + 0.75;
  for (const s of [-1, 1]) f.boite(0.18, h + 1.05, 0.18, BOIS, s * (l / 2 + 0.16), (h + 1.05) / 2, -0.06).sphere(0.14, OR, s * (l / 2 + 0.16), h + 1.12, -0.06).boite(0.15, h + 0.24, 0.13, OR, s * (l / 2 + 0.03), m, 0.02).boite(0.12, 0.9, 0.12, BOIS, s * (l / 2 + 0.16), 0.32, -0.4, [0.75, 0, 0]).tas(0.4, 0.2, s * (l / 2 + 0.16), 0);
  for (const s of [-1, 1]) f.boite(l + 0.24, 0.15, 0.13, OR, 0, m + s * (h / 2 + 0.03), 0.02);
  f.boite(l + 0.1, h + 0.1, 0.08, '#7d0c14', 0, m, -0.06).boite(l + 0.7, 0.14, 0.42, BOIS, 0, h + 0.98, 0.02).nappe(l + 0.8, 0.52, 0.2, { y: h + 1.06, z: 0.02, nx: 12, nz: 5 });
  for (const x of [-0.7, 0.7]) f.cylindre(0.02, 0.02, 0.4, NUIT, x, h + 0.9, 0.36, [1.1, 0, 0], 5).cylindre(0.05, 0.13, 0.17, NUIT, x, h + 0.78, 0.55, [-0.5, 0, 0], 10).sphere(0.07, '#ffd98a', x, h + 0.71, 0.52).feu(2.6);
  return f.ombrer(1.2, 0.6);
}
