import * as THREE from 'three';
import { Assemblage } from './formes.js';
import { CONFIG } from './config.js';

// Toutes les tenues, en formes simples. Prix dans config.js ; « succes » : offerte par un succès.
const OR = '#f5bf3d', BLANC = '#f7f3ea', NOIR = '#1c1726', ROUGE = '#d11f2a', VERT = '#2f8f3f';
const PENTE = -0.173; // le manteau s'évase : ce qu'on pose dessus suit la pente

const dome = (a, r, c, y, s = [1, 1, 1]) => a.ajouter(new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), c, { p: [0, y, 0], s });
const cone = (a, r, h, c, x, y, z, rot, cotes = 8) => a.cylindre(0, r, h, c, x, y, z, rot, cotes);
const tore = (a, r, e, c, x, y, z, rot = [0, 0, 0], arc = Math.PI * 2) => a.ajouter(new THREE.TorusGeometry(r, e, 6, 20, arc), c, { p: [x, y, z], r: rot });
/** Rayon du manteau à la hauteur y, pour y poser boutons, cravates et ceintures. */
const taille = (y) => 0.22 - ((y + 0.02) / 0.4) * 0.07;
const bouton = (a, y, c, r = 0.02, x = 0) => a.sphere(r, c, x, y, Math.sqrt(Math.max(0, taille(y) ** 2 - x * x)), undefined, 1);
const bande = (a, y, h, c) => a.cylindre(taille(y + h / 2) + 0.006, taille(y - h / 2) + 0.006, h, c, 0, y, 0, undefined, 14);
const plastron = (a, l, c, y = 0.18, h = 0.38, d = 0) => a.boite(l, h, 0.02, c, 0, y, taille(y) - 0.002 + d, [PENTE, 0, 0]);
const ceinture = (a, c = NOIR, boucle = OR) => { bande(a, 0.1, 0.05, c); return a.boite(0.07, 0.06, 0.02, boucle, 0, 0.1, taille(0.1) + 0.01); };

const bonnet = (c, bord = '#ffffff', pompon = '#ffffff') => (a) => a.cylindre(0.175, 0.18, 0.08, bord, 0, 0.21, 0, undefined, 12)
  .cylindre(0.04, 0.165, 0.24, c, 0, 0.36, -0.03, [-0.25, 0, 0], 12).sphere(0.065, pompon, 0, 0.49, -0.07, undefined, 1);

export const EMPLACEMENTS = {
  tete: 'Chapeaux',
  manteau: 'Habits',
  visage: 'Visage',
  cou: 'Cou',
  dos: 'Dos',
};
export const DEFAUT = { tete: 'bonnet', manteau: 'parti', visage: 'visageNu', cou: 'echarpeOr', dos: 'dosNu' };

const P = {
  // --- Chapeaux (repère de la tête : sommet du crâne à 0,28)
  tete: {
    bonnet: { nom: 'Bonnet du Parti', dessin: bonnet(ROUGE) },
    teteNue: { nom: 'Tête nue', dessin: (a) => { dome(a, 0.172, '#6b4226', 0.13); a.sphere(0.07, '#6b4226', 0.05, 0.27, 0.07, [1.5, 0.7, 1], 1); } },
    bonnetVert: { nom: 'Bonnet syndical', dessin: bonnet('#2a7d4a', '#ffe9b8', '#ffe9b8') },
    casquette: { nom: 'Casquette ouvrière', dessin: (a) => a.sphere(0.19, '#5b5a66', 0, 0.24, -0.015, [1.08, 0.5, 1.12]).boite(0.22, 0.025, 0.14, '#45444f', 0, 0.215, 0.2, [0.15, 0, 0]).sphere(0.022, '#45444f', 0, 0.335, -0.01, undefined, 1) },
    beret: { nom: 'Béret', dessin: (a) => a.sphere(0.2, '#2b3f7a', 0.05, 0.255, 0, [1.1, 0.4, 1.05]).cylindre(0.165, 0.17, 0.04, '#1f2e5c', 0, 0.21, 0, undefined, 14).cylindre(0.01, 0.014, 0.06, '#1f2e5c', 0.05, 0.35, 0) },
    fete: { nom: 'Cotillon', dessin: (a) => { for (let i = 0; i < 4; i++) a.cylindre(0.03 * (3 - i), 0.03 * (4 - i), 0.08, i % 2 ? OR : '#e0479e', 0, 0.29 + i * 0.08, 0, undefined, 12); a.sphere(0.04, '#53c7f0', 0, 0.61, 0, undefined, 1); } },
    cacheOreilles: { nom: 'Cache-oreilles', dessin: (a) => { P.tete.teteNue.dessin(a); tore(a, 0.185, 0.016, '#f0f0f0', 0, 0.13, 0, undefined, Math.PI); for (const s of [-1, 1]) a.sphere(0.075, '#e0479e', s * 0.18, 0.12, 0, [0.6, 1, 1]); } },
    chantier: { nom: 'Casque de chantier', dessin: (a) => { dome(a, 0.19, '#ffc21a', 0.19, [1, 0.95, 1.08]); a.cylindre(0.225, 0.225, 0.02, '#ffc21a', 0, 0.195, 0.02, undefined, 16).boite(0.05, 0.03, 0.3, '#ffdd70', 0, 0.36, 0); } },
    toque: { nom: 'Toque de chef', dessin: (a) => { a.cylindre(0.17, 0.165, 0.16, '#ffffff', 0, 0.27, 0, undefined, 14); for (let i = 0; i < 6; i++) a.sphere(0.095, '#fbfbff', Math.cos(i * 1.047) * 0.1, 0.4, Math.sin(i * 1.047) * 0.1, undefined, 1); a.sphere(0.12, '#ffffff', 0, 0.43, 0, undefined, 1); } },
    seau: { nom: 'Seau réquisitionné', dessin: (a) => { a.cylindre(0.13, 0.18, 0.24, '#8d99a8', 0, 0.31, 0, undefined, 14).cylindre(0.188, 0.188, 0.025, '#6d7887', 0, 0.2, 0, undefined, 14); tore(a, 0.17, 0.01, '#6d7887', 0, 0.22, 0.03, [1.25, 0, 0], Math.PI); } },
    lapin: { nom: 'Oreilles de lapin', dessin: (a) => { dome(a, 0.176, '#ffffff', 0.13); for (const s of [-1, 1]) a.sphere(0.055, '#ffffff', s * 0.08, 0.45, 0, [1, 3, 0.7]).sphere(0.034, '#ffb3c7', s * 0.08, 0.45, 0.024, [1, 3.4, 0.7]); } },
    chapka: { nom: 'Chapka', dessin: (a) => { a.cylindre(0.19, 0.2, 0.15, '#6b4a34', 0, 0.26, 0, undefined, 14).boite(0.24, 0.12, 0.05, '#8a6347', 0, 0.27, 0.18); for (const s of [-1, 1]) a.boite(0.05, 0.2, 0.15, '#8a6347', s * 0.185, 0.13, -0.02); a.sphere(0.035, OR, 0, 0.275, 0.21, undefined, 1); } },
    sapin: { nom: 'Sapin de fonction', dessin: (a) => { a.jupe(0.27, 0.24, 0.2, '#2f7a4a', '#123f2c', 0, 8).jupe(0.21, 0.22, 0.34, '#38855a', '#17493a', 1, 7).jupe(0.14, 0.2, 0.47, '#2f7a4a', '#17493a', 2, 6); [ROUGE, OR, '#53c7f0', '#e0479e', OR].forEach((c, i) => a.sphere(0.03, c, Math.cos(i * 1.3) * 0.21, 0.24 + i * 0.05, Math.sin(i * 1.3) * (0.21 - i * 0.02), undefined, 1)); a.sphere(0.045, OR, 0, 0.68, 0, undefined, 1); } },
    cadeau: { nom: 'Paquet surprise', dessin: (a) => { a.boite(0.34, 0.24, 0.34, '#2d5fc4', 0, 0.33, 0).boite(0.06, 0.25, 0.35, OR, 0, 0.33, 0).boite(0.35, 0.25, 0.06, OR, 0, 0.33, 0); for (const s of [-1, 1]) a.sphere(0.055, OR, s * 0.06, 0.49, 0, [1.3, 0.8, 0.8], 1); } },
    renne: { nom: 'Bois de renne', dessin: (a) => { dome(a, 0.174, '#7a4c2c', 0.13); for (const s of [-1, 1]) a.cylindre(0.016, 0.022, 0.3, '#c9a26b', s * 0.15, 0.4, 0, [0, 0, -s * 0.4]).cylindre(0.012, 0.016, 0.14, '#c9a26b', s * 0.22, 0.42, 0, [0, 0, -s * 1.2]).cylindre(0.012, 0.016, 0.13, '#c9a26b', s * 0.13, 0.48, 0, [0, 0, s * 0.35]); } },
    sorcier: { nom: 'Chapeau de prévisionniste', dessin: (a) => { a.cylindre(0.29, 0.29, 0.02, '#4a2a86', 0, 0.22, 0, undefined, 16); cone(a, 0.18, 0.42, '#5a35a0', 0, 0.43, -0.03, [-0.14, 0, 0], 14); a.cylindre(0.17, 0.182, 0.05, OR, 0, 0.255, 0, undefined, 14); for (const [x, y, z] of [[0.05, 0.38, 0.1], [-0.05, 0.47, 0.05], [0.02, 0.32, 0.145]]) a.sphere(0.017, OR, x, y, z, undefined, 0); } },
    sombrero: { nom: 'Sombrero délocalisé', dessin: (a) => { a.cylindre(0.38, 0.36, 0.03, '#e8b34a', 0, 0.22, 0, undefined, 20); tore(a, 0.37, 0.025, ROUGE, 0, 0.235, 0, [Math.PI / 2, 0, 0]); a.cylindre(0.1, 0.17, 0.22, '#e8b34a', 0, 0.34, 0, undefined, 14).cylindre(0.165, 0.175, 0.04, VERT, 0, 0.26, 0, undefined, 14); } },
    viking: { nom: "Casque d'actionnaire viking", dessin: (a) => { dome(a, 0.19, '#9aa5b5', 0.17); a.cylindre(0.195, 0.195, 0.045, '#6b4a34', 0, 0.19, 0, undefined, 14); for (const s of [-1, 1]) { a.cylindre(0.035, 0.05, 0.12, '#f3e6c8', s * 0.23, 0.26, 0, [0, 0, -s * 1.1]); cone(a, 0.035, 0.16, '#f3e6c8', s * 0.3, 0.36, 0, [0, 0, -s * 0.2]); } } },
    hautDeForme: { nom: 'Haut-de-forme', dessin: (a) => a.cylindre(0.27, 0.27, 0.035, NOIR, 0, 0.24, 0, undefined, 14).cylindre(0.18, 0.16, 0.36, NOIR, 0, 0.43, 0, undefined, 14).cylindre(0.17, 0.168, 0.07, '#b3161b', 0, 0.29, 0, undefined, 14) },
    couronne: { nom: 'Couronne du peuple', dessin: (a) => { dome(a, 0.165, '#8a1420', 0.2, [1, 0.8, 1]); a.cylindre(0.185, 0.175, 0.1, OR, 0, 0.25, 0, undefined, 16); for (let i = 0; i < 8; i++) { const x = Math.cos(i * 0.7854) * 0.175, z = Math.sin(i * 0.7854) * 0.175; cone(a, 0.035, 0.1, OR, x, 0.34, z, undefined, 4); a.sphere(0.02, i % 2 ? '#53c7f0' : ROUGE, x * 1.06, 0.25, z * 1.06, undefined, 0); } } },
    aureole: { nom: 'Auréole fiscale', succes: 'refus', dessin: (a) => { P.tete.teteNue.dessin(a); tore(a, 0.15, 0.02, '#ffe06a', 0, 0.43, 0, [Math.PI / 2 - 0.15, 0, 0]); } },
    bouleTete: { nom: 'NOTRE boule sur TA tête', succes: 'metre', dessin: (a) => a.sphere(0.25, '#eef4ff', 0, 0.45, 0, [1, 0.95, 1]).sphere(0.05, '#cfdef5', 0.12, 0.5, 0.18, undefined, 1).sphere(0.04, '#cfdef5', -0.1, 0.4, 0.2, undefined, 1) },
  },

  // --- Habits : couleur, bord, gants, jambes, bottes, puis les détails (repère du buste)
  manteau: {
    parti: { nom: 'Manteau du Parti', couleur: '#23635a' },
    ouvrier: { nom: 'Salopette', couleur: '#d98c3a', bord: '#2f5d9b', gants: '#8a6347', jambes: '#2f5d9b', dessin: (a) => { bande(a, 0.09, 0.2, '#2f5d9b'); plastron(a, 0.17, '#2f5d9b', 0.24, 0.12, 0.004); for (const s of [-1, 1]) { a.boite(0.035, 0.14, 0.02, '#2f5d9b', s * 0.07, 0.33, 0.145, [PENTE, 0, 0]); bouton(a, 0.28, OR, 0.016, s * 0.07); } } },
    pull: { nom: 'Pull moche officiel', couleur: '#b3262e', gants: VERT, jambes: '#3a3f5c', dessin: (a) => { bande(a, 0.05, 0.03, BLANC); bande(a, 0.31, 0.03, BLANC); bande(a, 0.09, 0.025, VERT); bande(a, 0.275, 0.02, VERT); cone(a, 0.06, 0.11, '#3fae5a', 0, 0.185, taille(0.18) + 0.005, undefined, 4); bouton(a, 0.25, OR, 0.022); } },
    lutin: { nom: 'Lutin intérimaire', couleur: VERT, bord: ROUGE, gants: ROUGE, jambes: '#c93a3a', bottes: '#1f6b30', dessin: (a) => { a.jupe(0.25, 0.14, 0.27, ROUGE, ROUGE, 0, 7); ceinture(a); } },
    raye: { nom: 'Évasion fiscale', couleur: '#f0f0f0', bord: NOIR, gants: '#f0c19c', jambes: '#2a2833', bottes: NOIR, dessin: (a) => { for (const y of [0.05, 0.13, 0.21, 0.29]) bande(a, y, 0.04, '#2a2833'); a.boite(0.1, 0.045, 0.02, OR, 0.03, 0.25, taille(0.25), [PENTE, 0, 0]); } },
    doudoune: { nom: 'Doudoune rose', couleur: '#ef6aa8', bord: '#ffd0e4', gants: '#ffffff', jambes: '#5b4a78', bottes: '#ffffff', dessin: (a) => { for (const [y, r] of [[0.03, 0.245], [0.12, 0.235], [0.21, 0.215], [0.3, 0.19]]) a.sphere(r, '#f47fb6', 0, y, 0, [1, 0.28, 1]); } },
    noel: { nom: 'Père Noël en CDD', couleur: '#c4161f', gants: '#ffffff', jambes: '#a5121a', bottes: NOIR, dessin: (a) => { plastron(a, 0.06, '#ffffff'); ceinture(a); } },
    pingouin: { nom: 'Pingouin manchot-né', couleur: '#22222e', bord: '#22222e', gants: '#22222e', jambes: '#f59a23', bottes: '#f59a23', dessin: (a) => a.sphere(0.165, '#ffffff', 0, 0.15, 0.075, [0.95, 1.2, 0.85]) },
    renneHabit: { nom: 'Renne salarié', couleur: '#8a5a34', bord: '#6b4226', gants: '#3d2616', jambes: '#8a5a34', bottes: '#3d2616', dessin: (a) => a.sphere(0.14, '#e8cfa6', 0, 0.15, 0.09, [0.95, 1.2, 0.8]).sphere(0.055, '#ffffff', 0, 0.08, -0.21, undefined, 1) },
    neige: { nom: 'Bonhomme de neige', couleur: '#f2f6ff', bord: '#dbe6fa', gants: '#3a2a20', jambes: '#e6eefc', bottes: '#dbe6fa', dessin: (a) => { a.sphere(0.23, '#f8fbff', 0, 0.1, 0, [1, 0.85, 1]); for (const [y, z] of [[0.04, 0.228], [0.12, 0.23], [0.2, 0.205]]) a.sphere(0.022, NOIR, 0, y, z, undefined, 1); } },
    pdg: { nom: 'Costume de PDG', couleur: '#3b4256', bord: '#3b4256', gants: '#f0c19c', jambes: '#2f3547', bottes: NOIR, dessin: (a) => { plastron(a, 0.1, '#ffffff', 0.27, 0.2); plastron(a, 0.035, ROUGE, 0.25, 0.22, 0.01); bouton(a, 0.08, OR, 0.016); a.boite(0.05, 0.03, 0.02, '#ffffff', 0.09, 0.26, 0.15, [PENTE, 0.5, 0]); } },
    smoking: { nom: 'Smoking de gala populaire', couleur: '#17151f', bord: '#17151f', gants: '#ffffff', jambes: '#17151f', bottes: '#0c0b10', dessin: (a) => { plastron(a, 0.13, '#ffffff', 0.24, 0.26); for (const y of [0.16, 0.22, 0.28]) bouton(a, y, NOIR, 0.016); a.boite(0.13, 0.05, 0.03, ROUGE, 0, 0.09, taille(0.09), [PENTE, 0, 0]); } },
    general: { nom: 'Général des flocons', couleur: '#55663e', bord: '#6e2020', gants: '#ffffff', jambes: '#465533', bottes: NOIR, dessin: (a) => { ceinture(a, '#3a2a1a'); [[OR, 0.05], [ROUGE, 0.085], ['#53c7f0', 0.12]].forEach(([c, x], i) => { bouton(a, 0.29 - (i % 2) * 0.045, c, 0.02, x); bouton(a, 0.21 + (i % 2) * 0.04, OR, 0.018, x); }); for (const s of [-1, 1]) a.boite(0.13, 0.03, 0.13, OR, s * 0.17, 0.37, 0); } },
    sapinHabit: { nom: 'Sapin intégral', couleur: '#17493a', bord: '#17493a', gants: '#2f7a4a', jambes: '#5a3a22', bottes: '#5a3a22', dessin: (a) => { a.jupe(0.37, 0.3, -0.04, '#2f7a4a', '#123f2c', 0, 9).jupe(0.31, 0.26, 0.1, '#38855a', '#17493a', 1, 8).jupe(0.25, 0.2, 0.22, '#2f7a4a', '#17493a', 2, 8); [ROUGE, OR, '#53c7f0', '#e0479e', OR, ROUGE, '#53c7f0'].forEach((c, i) => a.sphere(0.03, c, Math.cos(i * 0.9) * (0.33 - i * 0.015), i * 0.035, Math.sin(i * 0.9) * (0.33 - i * 0.015), undefined, 1)); } },
    royal: { nom: 'Robe de chambre royale', couleur: '#5a2a86', gants: '#ffffff', jambes: '#f0f0f0', bottes: OR, dessin: (a) => { plastron(a, 0.08, BLANC); for (const y of [0.06, 0.16, 0.26]) bouton(a, y, NOIR, 0.012, 0.018); bande(a, 0.1, 0.03, OR); } },
    espace: { nom: 'Cosmonaute offshore', succes: 'distance10', couleur: '#e6eaf2', bord: '#3f6fd0', gants: '#3f6fd0', jambes: '#e6eaf2', bottes: '#8d99a8', dessin: (a) => { bande(a, 0.3, 0.03, '#3f6fd0'); a.boite(0.15, 0.1, 0.05, '#b9c2d0', 0, 0.18, 0.19, [PENTE, 0, 0]); [ROUGE, OR, VERT].forEach((c, i) => a.sphere(0.017, c, (i - 1) * 0.042, 0.185, 0.217, undefined, 1)); } },
    lingot: { nom: 'Lingot vivant', succes: 'riche3', couleur: '#ffcb3a', bord: '#ffe38a', gants: '#ffcb3a', jambes: '#e8a91c', bottes: '#ffcb3a', dessin: (a) => { plastron(a, 0.14, '#ffe38a', 0.2, 0.1); bande(a, 0.05, 0.02, '#ffe38a'); } },
    concurrent: { nom: 'Concurrent', cache: true, couleur: '#3a3148', gants: '#f5f0e6' },
  },

  // --- Visage (yeux à y 0,15 ; nez à 0,11)
  visage: {
    visageNu: { nom: 'Sans rien', dessin: () => {} },
    moustache: { nom: 'Moustache', dessin: (a) => { for (const s of [-1, 1]) a.sphere(0.045, '#3a2418', s * 0.045, 0.07, 0.155, [1.3, 0.55, 0.6], 1).sphere(0.022, '#3a2418', s * 0.1, 0.085, 0.14, undefined, 1); } },
    nezRouge: { nom: 'Nez rouge', dessin: (a) => a.sphere(0.055, '#ff2a2a', 0, 0.11, 0.175, undefined, 2) },
    carotte: { nom: 'Carotte', dessin: (a) => cone(a, 0.04, 0.22, '#f5842a', 0, 0.11, 0.26, [Math.PI / 2, 0, 0]) },
    lunettes: { nom: 'Lunettes de comptable', dessin: (a) => { for (const s of [-1, 1]) tore(a, 0.042, 0.009, NOIR, s * 0.062, 0.15, 0.168); a.boite(0.04, 0.012, 0.012, NOIR, 0, 0.155, 0.172); } },
    soleil: { nom: 'Lunettes de trader', dessin: (a) => { for (const s of [-1, 1]) a.boite(0.105, 0.06, 0.025, NOIR, s * 0.062, 0.152, 0.163, [0, s * 0.28, 0]).boite(0.012, 0.014, 0.17, NOIR, s * 0.162, 0.165, 0.07); a.boite(0.06, 0.018, 0.02, NOIR, 0, 0.17, 0.175); } },
    relief: { nom: 'Vision 3D', dessin: (a) => { a.boite(0.25, 0.085, 0.015, '#ffffff', 0, 0.152, 0.168); a.boite(0.09, 0.05, 0.02, '#e33', -0.062, 0.152, 0.17).boite(0.09, 0.05, 0.02, '#2ad', 0.062, 0.152, 0.17); } },
    ski: { nom: 'Masque de ski', dessin: (a) => { a.cylindre(0.172, 0.172, 0.05, '#22222e', 0, 0.15, 0, undefined, 16); a.sphere(0.12, '#ff9b2a', 0, 0.152, 0.085, [1.12, 0.55, 0.85]).sphere(0.03, '#ffe0a8', 0.05, 0.175, 0.175, [1.4, 0.6, 0.4], 1); } },
    monocle: { nom: 'Monocle de rentier', dessin: (a) => { tore(a, 0.045, 0.01, OR, 0.062, 0.15, 0.17); for (let i = 0; i < 5; i++) a.sphere(0.008, OR, 0.11 + i * 0.006, 0.13 - i * 0.03, 0.15 - i * 0.01, undefined, 0); } },
    barbe: { nom: 'Barbe de Noël', succes: 'victoire', dessin: (a) => { for (const [x, y, z, r] of [[0, 0.0, 0.13, 0.085], [-0.08, 0.03, 0.115, 0.065], [0.08, 0.03, 0.115, 0.065], [-0.13, 0.08, 0.07, 0.05], [0.13, 0.08, 0.07, 0.05], [0, -0.08, 0.12, 0.06]]) a.sphere(r, '#ffffff', x, y, z, undefined, 1); for (const s of [-1, 1]) a.sphere(0.04, '#ffffff', s * 0.045, 0.07, 0.16, [1.3, 0.6, 0.6], 1); } },
  },

  // --- Cou (repère du buste, y 0,38)
  cou: {
    echarpeOr: { nom: 'Écharpe dorée', dessin: (a) => echarpe(a, '#f2b632') },
    couNu: { nom: 'Sans rien', dessin: (a) => a.cylindre(0.09, 0.11, 0.08, '#f0c19c', 0, 0.39, 0) },
    echarpeRouge: { nom: 'Écharpe rouge', dessin: (a) => echarpe(a, '#c8202a') },
    echarpeBleue: { nom: 'Écharpe bleue', dessin: (a) => echarpe(a, '#3f7fd0') },
    supporter: { nom: 'Écharpe de supporter', dessin: (a) => { for (let i = 0; i < 3; i++) a.cylindre(0.165, 0.168, 0.03, i % 2 ? BLANC : ROUGE, 0, 0.35 + i * 0.03, 0, undefined, 12); for (let i = 0; i < 5; i++) a.boite(0.08, 0.05, 0.04, i % 2 ? BLANC : ROUGE, 0.08, 0.34 - i * 0.05, -0.175); } },
    noeud: { nom: 'Nœud papillon', dessin: (a) => { P.cou.couNu.dessin(a); for (const s of [-1, 1]) cone(a, 0.055, 0.1, ROUGE, s * 0.045, 0.355, 0.15, [0, 0, s * Math.PI / 2], 4); a.sphere(0.024, '#8a1420', 0, 0.355, 0.155, undefined, 1); } },
    grelots: { nom: 'Collier de grelots', dessin: (a) => { a.cylindre(0.158, 0.165, 0.04, ROUGE, 0, 0.37, 0, undefined, 14); for (let i = 0; i < 9; i++) a.sphere(0.028, OR, Math.cos(i * 0.698) * 0.17, 0.35, Math.sin(i * 0.698) * 0.17, undefined, 1); } },
    guirlande: { nom: 'Guirlande', dessin: (a) => { a.cylindre(0.165, 0.18, 0.05, '#2f7a4a', 0, 0.37, 0, undefined, 9); [ROUGE, OR, '#53c7f0', '#e0479e', '#7be07b', OR, ROUGE, '#53c7f0', '#e0479e', OR].forEach((c, i) => a.sphere(0.024, c, Math.cos(i * 0.628) * 0.18, 0.37 + (i % 2) * 0.02, Math.sin(i * 0.628) * 0.18, undefined, 1)); } },
    fraise: { nom: "Fraise d'ancien régime", dessin: (a) => a.jupe(0.27, 0.05, 0.38, '#ffffff', '#ffffff', 0, 14).jupe(0.25, 0.04, 0.355, '#dfe6f5', '#ffffff', 0.2, 14) },
    medaille: { nom: 'Héros du travail', succes: 'mission10', dessin: (a) => { P.cou.couNu.dessin(a); for (const s of [-1, 1]) a.boite(0.03, 0.16, 0.015, ROUGE, s * 0.045, 0.31, 0.15, [PENTE, 0, s * 0.5]); a.cylindre(0.06, 0.06, 0.025, OR, 0, 0.21, 0.195, [Math.PI / 2 + PENTE, 0, 0], 12).sphere(0.028, '#ffffff', 0, 0.21, 0.21, [1, 1, 0.6], 1); } },
  },

  // --- Dos (repère du buste, l'arrière est −z)
  dos: {
    dosNu: { nom: 'Sans rien', dessin: () => {} },
    cape: { nom: 'Cape de super-actionnaire', dessin: (a) => cape(a, '#c8202a') },
    sac: { nom: 'Hotte à bénéfices', dessin: (a) => { a.sphere(0.2, '#8a5a34', 0, 0.16, -0.32, [1.05, 1.15, 0.9]).cylindre(0.1, 0.06, 0.08, '#a87748', 0, 0.42, -0.3).cylindre(0.068, 0.068, 0.025, OR, 0, 0.375, -0.3); a.boite(0.09, 0.09, 0.09, '#2d5fc4', 0.03, 0.47, -0.3, [0.3, 0.5, 0.2]); } },
    cartable: { nom: 'Cartable', dessin: (a) => { a.boite(0.28, 0.28, 0.13, '#3f6fd0', 0, 0.2, -0.26).boite(0.29, 0.13, 0.14, '#2d4f9b', 0, 0.29, -0.262).boite(0.04, 0.05, 0.02, OR, 0, 0.22, -0.335); for (const s of [-1, 1]) a.boite(0.035, 0.3, 0.02, '#2d4f9b', s * 0.09, 0.24, 0.155, [PENTE, 0, 0]); } },
    drapeau: { nom: 'Porte-drapeau', dessin: (a) => a.cylindre(0.014, 0.014, 1.05, '#b0825a', 0.08, 0.6, -0.22, [-0.12, 0, 0]).boite(0.38, 0.25, 0.015, '#c8202a', 0.28, 0.98, -0.27).sphere(0.07, '#ffffff', 0.28, 0.98, -0.27, [1, 1, 0.3]) },
    cle: { nom: 'Clé de travailleur modèle', dessin: (a) => { a.cylindre(0.025, 0.025, 0.2, OR, 0, 0.2, -0.27, [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) tore(a, 0.075, 0.024, OR, s * 0.09, 0.2, -0.38); } },
    cadeauDos: { nom: 'Énorme cadeau', dessin: (a) => { a.boite(0.42, 0.42, 0.36, VERT, 0, 0.24, -0.4).boite(0.07, 0.43, 0.37, ROUGE, 0, 0.24, -0.4).boite(0.43, 0.07, 0.37, ROUGE, 0, 0.24, -0.4); for (const s of [-1, 1]) a.sphere(0.075, ROUGE, s * 0.075, 0.49, -0.4, [1.3, 0.8, 0.8], 1); } },
    ailes: { nom: "Ailes d'ange gardien du capital", dessin: (a) => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) a.ajouter(new THREE.IcosahedronGeometry(0.09, 1), i % 2 ? '#e8f0ff' : '#ffffff', { p: [s * (0.17 + i * 0.075), 0.34 - i * 0.045, -0.2 - i * 0.02], r: [0, 0, s * (-0.55 + i * 0.18)], s: [0.65, 2.1 - i * 0.28, 0.35] }); } },
    fusee: { nom: 'Fusée de croissance', dessin: (a) => { for (const s of [-1, 1]) { a.cylindre(0.075, 0.075, 0.32, '#c3ccd9', s * 0.09, 0.2, -0.26, undefined, 12); cone(a, 0.075, 0.12, ROUGE, s * 0.09, 0.42, -0.26, undefined, 12); a.cylindre(0.05, 0.075, 0.05, '#4a5060', s * 0.09, 0.015, -0.26); cone(a, 0.055, 0.17, '#ff9b2a', s * 0.09, -0.09, -0.26, [Math.PI, 0, 0]); cone(a, 0.03, 0.1, '#ffe06a', s * 0.09, -0.06, -0.26, [Math.PI, 0, 0]); } } },
    capeRoyale: { nom: 'Cape du monopole', succes: 'monopole', dessin: (a) => { cape(a, '#7a1530', BLANC); for (const x of [-0.17, -0.06, 0.06, 0.17]) a.sphere(0.014, NOIR, x, -0.19, -0.375 + Math.abs(x) * 0.35, undefined, 0); } },
  },
};

function echarpe(a, c) { return a.cylindre(0.16, 0.17, 0.08, c, 0, 0.38, 0, undefined, 10).boite(0.08, 0.22, 0.04, c, 0.08, 0.27, -0.17); }
function cape(a, c, bord) {
  for (const s of [-1, 0, 1]) {
    a.boite(0.17, 0.6, 0.02, c, s * 0.13, 0.09, -0.25 + Math.abs(s) * 0.045, [0.28, s * 0.4, 0]);
    if (bord) a.boite(0.18, 0.07, 0.035, bord, s * 0.135, -0.19, -0.33 + Math.abs(s) * 0.05, [0.28, s * 0.4, 0]);
  }
  return a.cylindre(0.17, 0.18, 0.06, bord ?? c, 0, 0.36, 0, undefined, 12);
}

/** Toutes les pièces, à plat : { id, place, nom, prix, succes, dessin… }. */
export const PIECES = Object.entries(P).flatMap(([place, liste]) => Object.entries(liste).map(([id, piece]) => Object.assign(piece, { id, place, prix: CONFIG.tenues[id] ?? 0 })));
const PAR_ID = Object.fromEntries(PIECES.map((p) => [p.id, p]));
export const piece = (id) => PAR_ID[id];
export const VITRINE = PIECES.filter((p) => !p.cache);

/** Ne garde d'une tenue que des pièces qui existent, au bon endroit. */
export function tenueValide(t) {
  return Object.fromEntries(Object.keys(DEFAUT).map((place) => [place, PAR_ID[t?.[place]]?.place === place ? t[place] : DEFAUT[place]]));
}

/** Géométries d'une tenue : { buste, tete, bras, jambe }. */
export function coudre(tenue) {
  const m = PAR_ID[tenue.manteau], couleur = m.couleur;
  const buste = new Assemblage().cylindre(0.15, 0.22, 0.4, couleur, 0, 0.18, 0, undefined, 10)
    .cylindre(0.225, 0.225, 0.05, m.bord ?? BLANC, 0, 0, 0, undefined, 10);
  m.dessin?.(buste);
  PAR_ID[tenue.cou].dessin(buste);
  PAR_ID[tenue.dos].dessin(buste);
  const tete = new Assemblage().sphere(0.165, '#f0c19c', 0, 0.12, 0).sphere(0.035, '#d9705a', 0, 0.11, 0.165, undefined, 1)
    .sphere(0.02, '#2a2030', 0.06, 0.15, 0.15, undefined, 1).sphere(0.02, '#2a2030', -0.06, 0.15, 0.15, undefined, 1);
  PAR_ID[tenue.tete].dessin(tete);
  PAR_ID[tenue.visage].dessin(tete);
  return {
    buste, tete,
    bras: new Assemblage().cylindre(0.055, 0.06, 0.3, couleur, 0, -0.15, 0).sphere(0.075, m.gants ?? ROUGE, 0, -0.33, 0, undefined, 1),
    jambe: new Assemblage().cylindre(0.07, 0.065, 0.3, m.jambes ?? '#3a3f5c', 0, -0.15, 0).boite(0.13, 0.1, 0.2, m.bottes ?? '#4a2c1d', 0, -0.33, 0.03),
  };
}
