import * as THREE from 'three';
import { Couture } from './couture.js';
import { CONFIG } from './config.js';

// Toutes les tenues, en formes simples. Prix dans config.js ; « succes » : offerte par un succès.
const OR = '#f5bf3d', BLANC = '#f7f3ea', NOIR = '#1c1726', ROUGE = '#d11f2a', VERT = '#2f8f3f', PEAU = '#f3c4a0', CHEVEUX = '#6b4226', CUIR = '#4a2c1d';
const PENTE = -0.173; // le manteau s'évase : ce qu'on pose dessus suit la pente

const dome = (a, r, c, y, s = [1, 1, 1]) => a.ajouter(new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), c, { p: [0, y, 0], s });
const cone = (a, r, h, c, x, y, z, rot, cotes = 8) => a.cylindre(0, r, h, c, x, y, z, rot, cotes);
const tore = (a, r, e, c, x, y, z, rot = [0, 0, 0], arc = Math.PI * 2) => a.ajouter(new THREE.TorusGeometry(r, e, 10, 28, arc), c, { p: [x, y, z], r: rot });
/** Rayon du manteau à la hauteur y, pour y poser boutons, cravates et ceintures. */
const taille = (y) => 0.22 - ((y + 0.02) / 0.4) * 0.07;
const bouton = (a, y, c, r = 0.02, x = 0) => a.sphere(r, c, x, y, Math.sqrt(Math.max(0, taille(y) ** 2 - x * x)), undefined, 1);
const bande = (a, y, h, c) => a.cylindre(taille(y + h / 2) + 0.006, taille(y - h / 2) + 0.006, h, c, 0, y, 0, undefined, 14);
const plastron = (a, l, c, y = 0.18, h = 0.38, d = 0) => a.boite(l, h, 0.02, c, 0, y, taille(y) - 0.002 + d, [PENTE, 0, 0]);
const ceinture = (a, c = NOIR, boucle = OR) => { bande(a, 0.1, 0.05, c); return a.boite(0.07, 0.06, 0.02, boucle, 0, 0.1, taille(0.1) + 0.01); };

// « mou » : la partie souple d'une pièce, qui se balance autour de son « pivot ».
const bonnet = (c, bord = BLANC, pompon = BLANC) => ({
  dessin: (a) => a.tour([[0.15, 0.165], [0.186, 0.17], [0.196, 0.195], [0.194, 0.235], [0.178, 0.255], [0.15, 0.255]], bord, { cotes: 22 })
    .tour([[0.176, 0.24], [0.174, 0.28], [0.155, 0.33], [0.118, 0.375], [0.08, 0.4], [0, 0.41]], c),
  pivot: [0, 0.36, -0.01],
  mou: (a) => a.meche([[0, 0.335, 0], [0.015, 0.41, -0.03], [0.05, 0.445, -0.1], [0.085, 0.4, -0.175], [0.1, 0.32, -0.215]], 0.118, 0.034, c).pompon(0.062, pompon, 0.102, 0.285, -0.225),
});
const tignasse = (a) => a.sphere(0.176, CHEVEUX, 0, 0.152, -0.03, [1, 0.98, 1])
  .meche([[-0.11, 0.285, 0.03], [-0.02, 0.335, 0.08], [0.08, 0.325, 0.095], [0.14, 0.265, 0.075]], 0.042, 0.018, CHEVEUX, 0.018)
  .meche([[-0.115, 0.27, 0.06], [-0.04, 0.3, 0.115], [0.03, 0.29, 0.135], [0.085, 0.262, 0.13]], 0.03, 0.01, '#7d5030', 0.013)
  .meche([[0.02, 0.31, 0.02], [0.03, 0.36, -0.03], [0.0, 0.37, -0.09]], 0.035, 0.006, CHEVEUX);
/** Boutons du dos et martingale : c'est surtout de dos qu'on voit ce travailleur. */
const martingale = (a, c, y = 0.13) => {
  for (let i = -3; i <= 3; i++) a.boite(0.055, 0.045, 0.02, c, Math.sin(i * 0.2) * (taille(y) + 0.004), y, -Math.cos(i * 0.2) * (taille(y) + 0.004), [0, i * 0.2, 0]);
  for (const x of [-0.085, 0.085]) a.sphere(0.017, OR, x, y, -taille(y) - 0.002, [1, 1, 0.6], 1);
  return a;
};
const poches = (a, c, y = 0.09) => { for (const s of [-1, 1]) a.boite(0.09, 0.03, 0.022, c, s * 0.125, y, 0.155, [PENTE, s * 0.7, 0]); return a; };
const revers = (a, c, y = 0.29) => { for (const s of [-1, 1]) a.boite(0.05, 0.17, 0.022, c, s * 0.055, y, taille(y) - 0.004, [PENTE, s * 0.35, s * 0.32]); return a; };
const galon = (c, y = -0.1, h = 0.03) => (b) => b.cylindre(0.064, 0.066, h, c, 0, y, 0);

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
    bonnet: { nom: 'Bonnet du Parti', ...bonnet(ROUGE) },
    teteNue: { nom: 'Tête nue', dessin: tignasse },
    bonnetVert: { nom: 'Bonnet syndical', ...bonnet('#2a7d4a', '#ffe9b8', '#ffe9b8') },
    casquette: { nom: 'Casquette ouvrière', dessin: (a) => a.sphere(0.19, '#5b5a66', 0, 0.24, -0.015, [1.08, 0.5, 1.12]).boite(0.22, 0.025, 0.14, '#45444f', 0, 0.215, 0.2, [0.15, 0, 0]).sphere(0.022, '#45444f', 0, 0.335, -0.01, undefined, 1) },
    beret: { nom: 'Béret', dessin: (a) => a.tour([[0.15, 0.19], [0.178, 0.195], [0.178, 0.225], [0.2, 0.235], [0.225, 0.262], [0.19, 0.3], [0.1, 0.32], [0, 0.325]], '#2b3f7a', { r: [0, 0, -0.12], p: [0.01, 0.005, 0] }).cylindre(0.181, 0.181, 0.024, '#1f2e5c', 0.02, 0.205, 0, [0, 0, -0.12]).cylindre(0.008, 0.013, 0.06, '#1f2e5c', 0.05, 0.345, 0, [0, 0, -0.4]) },
    fete: { nom: 'Cotillon', dessin: (a) => { for (let i = 0; i < 4; i++) a.cylindre(0.03 * (3 - i), 0.03 * (4 - i), 0.08, i % 2 ? OR : '#e0479e', 0, 0.29 + i * 0.08, 0, undefined, 12); a.sphere(0.04, '#53c7f0', 0, 0.61, 0, undefined, 1); } },
    cacheOreilles: { nom: 'Cache-oreilles', dessin: (a) => { P.tete.teteNue.dessin(a); tore(a, 0.185, 0.016, '#f0f0f0', 0, 0.13, 0, undefined, Math.PI); for (const s of [-1, 1]) a.sphere(0.075, '#e0479e', s * 0.18, 0.12, 0, [0.6, 1, 1]); } },
    chantier: { nom: 'Casque de chantier', dessin: (a) => { dome(a, 0.19, '#ffc21a', 0.19, [1, 0.95, 1.08]); a.cylindre(0.225, 0.225, 0.02, '#ffc21a', 0, 0.195, 0.02, undefined, 16).boite(0.05, 0.03, 0.3, '#ffdd70', 0, 0.36, 0); } },
    toque: { nom: 'Toque de chef', dessin: (a) => { a.cylindre(0.17, 0.165, 0.16, '#ffffff', 0, 0.27, 0, undefined, 14); for (let i = 0; i < 6; i++) a.sphere(0.095, '#fbfbff', Math.cos(i * 1.047) * 0.1, 0.4, Math.sin(i * 1.047) * 0.1, undefined, 1); a.sphere(0.12, '#ffffff', 0, 0.43, 0, undefined, 1); } },
    seau: { nom: 'Seau réquisitionné', dessin: (a) => { a.cylindre(0.13, 0.18, 0.24, '#8d99a8', 0, 0.31, 0, undefined, 14).cylindre(0.188, 0.188, 0.025, '#6d7887', 0, 0.2, 0, undefined, 14); tore(a, 0.17, 0.01, '#6d7887', 0, 0.22, 0.03, [1.25, 0, 0], Math.PI); } },
    lapin: {
      nom: 'Oreilles de lapin', pivot: [0, 0.3, -0.02],
      dessin: (a) => { a.sphere(0.184, '#ffffff', 0, 0.142, -0.022); a.fourrure(0.06, 0.026, '#ffffff', 0.31, 7); },
      mou: (a) => { for (const s of [-1, 1]) a.meche([[s * 0.06, 0.28, 0], [s * 0.085, 0.42, 0.005], [s * 0.1, 0.56, -0.01], [s * 0.13, 0.66, -0.04]], 0.04, 0.016, '#ffffff', 0.022).meche([[s * 0.066, 0.34, 0.03], [s * 0.086, 0.44, 0.038], [s * 0.102, 0.57, 0.024]], 0.014, 0.008, '#ffb3c7', 0.016); },
    },
    chapka: { nom: 'Chapka', dessin: (a) => { a.cylindre(0.19, 0.2, 0.15, '#6b4a34', 0, 0.26, 0, undefined, 14).boite(0.24, 0.12, 0.05, '#8a6347', 0, 0.27, 0.18); for (const s of [-1, 1]) a.boite(0.05, 0.2, 0.15, '#8a6347', s * 0.185, 0.13, -0.02); a.sphere(0.035, OR, 0, 0.275, 0.21, undefined, 1); } },
    sapin: { nom: 'Sapin de fonction', dessin: (a) => { a.jupe(0.27, 0.24, 0.2, '#2f7a4a', '#123f2c', 0, 8).jupe(0.21, 0.22, 0.34, '#38855a', '#17493a', 1, 7).jupe(0.14, 0.2, 0.47, '#2f7a4a', '#17493a', 2, 6); [ROUGE, OR, '#53c7f0', '#e0479e', OR].forEach((c, i) => a.sphere(0.03, c, Math.cos(i * 1.3) * 0.21, 0.24 + i * 0.05, Math.sin(i * 1.3) * (0.21 - i * 0.02), undefined, 1)); a.sphere(0.045, OR, 0, 0.68, 0, undefined, 1); } },
    cadeau: { nom: 'Paquet surprise', dessin: (a) => { a.boite(0.34, 0.24, 0.34, '#2d5fc4', 0, 0.33, 0).boite(0.06, 0.25, 0.35, OR, 0, 0.33, 0).boite(0.35, 0.25, 0.06, OR, 0, 0.33, 0); for (const s of [-1, 1]) a.sphere(0.055, OR, s * 0.06, 0.49, 0, [1.3, 0.8, 0.8], 1); } },
    renne: { nom: 'Bois de renne', dessin: (a) => { a.sphere(0.183, '#7a4c2c', 0, 0.142, -0.02); a.pompon(0.04, '#8a5a34', 0, 0.31, 0.04); for (const s of [-1, 1]) { a.meche([[s * 0.07, 0.28, 0], [s * 0.14, 0.38, -0.01], [s * 0.2, 0.46, 0], [s * 0.2, 0.58, 0.03]], 0.024, 0.012, '#c9a26b').meche([[s * 0.13, 0.37, 0], [s * 0.22, 0.38, 0.03], [s * 0.27, 0.44, 0.05]], 0.016, 0.009, '#c9a26b').meche([[s * 0.195, 0.45, 0], [s * 0.13, 0.5, 0.02], [s * 0.12, 0.56, 0.03]], 0.014, 0.008, '#c9a26b'); a.sphere(0.045, '#8a5a34', s * 0.18, 0.24, -0.01, [1.5, 0.7, 0.6]).sphere(0.028, '#e8b9a0', s * 0.185, 0.24, 0.012, [1.4, 0.6, 0.5]); } } },
    sorcier: {
      nom: 'Chapeau de prévisionniste', pivot: [0, 0.36, -0.01],
      dessin: (a) => { a.tour([[0.15, 0.215], [0.24, 0.212], [0.305, 0.228], [0.3, 0.238], [0.2, 0.232], [0.178, 0.245], [0.15, 0.32], [0.118, 0.38], [0, 0.39]], '#5a35a0'); a.cylindre(0.172, 0.184, 0.045, OR, 0, 0.262, 0); for (const [x, y, z] of [[0.05, 0.33, 0.132], [-0.07, 0.35, 0.105], [0.09, 0.34, -0.1], [-0.05, 0.33, -0.13]]) a.sphere(0.015, OR, x, y, z, undefined, 0); },
      mou: (a) => a.meche([[0, 0.35, 0], [0, 0.46, -0.02], [0.03, 0.57, -0.07], [0.1, 0.63, -0.13]], 0.128, 0.012, '#5a35a0').sphere(0.026, OR, 0.105, 0.63, -0.135),
    },
    sombrero: { nom: 'Sombrero délocalisé', dessin: (a) => { a.cylindre(0.38, 0.36, 0.03, '#e8b34a', 0, 0.22, 0, undefined, 20); tore(a, 0.37, 0.025, ROUGE, 0, 0.235, 0, [Math.PI / 2, 0, 0]); a.cylindre(0.1, 0.17, 0.22, '#e8b34a', 0, 0.34, 0, undefined, 14).cylindre(0.165, 0.175, 0.04, VERT, 0, 0.26, 0, undefined, 14); } },
    viking: { nom: "Casque d'actionnaire viking", dessin: (a) => { dome(a, 0.195, '#9aa5b5', 0.185); a.cylindre(0.202, 0.202, 0.045, '#6b4a34', 0, 0.2, 0).meche([[0, 0.21, 0.205], [0, 0.32, 0.15], [0, 0.375, 0], [0, 0.32, -0.15], [0, 0.21, -0.205]], 0.018, 0.018, '#8d99a8'); for (let i = 0; i < 10; i++) a.sphere(0.012, OR, Math.cos(i * 0.628 + 0.3) * 0.202, 0.2, Math.sin(i * 0.628 + 0.3) * 0.202, undefined, 1); for (const s of [-1, 1]) a.meche([[s * 0.17, 0.26, 0], [s * 0.26, 0.29, 0], [s * 0.32, 0.36, 0.01], [s * 0.31, 0.48, 0.03]], 0.05, 0.006, '#f3e6c8').cylindre(0.056, 0.056, 0.03, OR, s * 0.19, 0.265, 0, [0, 0, -s * 1.25]); } },
    hautDeForme: { nom: 'Haut-de-forme', dessin: (a) => a.tour([[0.15, 0.215], [0.24, 0.215], [0.285, 0.24], [0.278, 0.252], [0.2, 0.235], [0.166, 0.245], [0.162, 0.4], [0.185, 0.6], [0.178, 0.612], [0, 0.612]], NOIR).cylindre(0.168, 0.17, 0.07, '#b3161b', 0, 0.285, 0).boite(0.05, 0.05, 0.02, OR, 0.0, 0.285, 0.17) },
    couronne: { nom: 'Couronne du peuple', dessin: (a) => { dome(a, 0.165, '#8a1420', 0.2, [1, 0.8, 1]); a.cylindre(0.185, 0.175, 0.1, OR, 0, 0.25, 0, undefined, 16); for (let i = 0; i < 8; i++) { const x = Math.cos(i * 0.7854) * 0.175, z = Math.sin(i * 0.7854) * 0.175; cone(a, 0.035, 0.1, OR, x, 0.34, z, undefined, 4); a.sphere(0.02, i % 2 ? '#53c7f0' : ROUGE, x * 1.06, 0.25, z * 1.06, undefined, 0); } } },
    aureole: { nom: 'Auréole fiscale', succes: 'refus', dessin: (a) => { P.tete.teteNue.dessin(a); tore(a, 0.15, 0.02, '#ffe06a', 0, 0.43, 0, [Math.PI / 2 - 0.15, 0, 0]); } },
    bouleTete: { nom: 'NOTRE boule sur TA tête', succes: 'metre', dessin: (a) => a.sphere(0.25, '#eef4ff', 0, 0.45, 0, [1, 0.95, 1]).sphere(0.05, '#cfdef5', 0.12, 0.5, 0.18, undefined, 1).sphere(0.04, '#cfdef5', -0.1, 0.4, 0.2, undefined, 1) },
  },

  // --- Habits : couleur, bord, gants, jambes, bottes, puis les détails (repère du buste)
  manteau: {
    parti: {
      nom: 'Manteau du Parti', couleur: '#1f7466', manche: galon(OR, -0.095, 0.014),
      dessin: (a) => {
        plastron(a, 0.012, '#155549', 0.19, 0.34);
        for (const y of [0.17, 0.235, 0.3]) for (const s of [-1, 1]) bouton(a, y, OR, 0.016, s * 0.05);
        ceinture(a, CUIR); poches(a, '#175c50', 0.045);
        // L'emblème au dos : NOTRE boule rayonnante
        const y = 0.24, z = -taille(y), r = [-PENTE, 0, 0];
        a.cylindre(0.078, 0.078, 0.018, ROUGE, 0, y, z, [Math.PI / 2 - PENTE, 0, 0]);
        for (let i = 0; i < 10; i++) { const t = i * 0.6283; a.boite(0.01, 0.03, 0.012, OR, Math.cos(t) * 0.055, y + Math.sin(t) * 0.055, z - 0.007 + Math.sin(t) * 0.0095, [r[0], 0, t - Math.PI / 2]); }
        a.sphere(0.034, '#ffffff', 0, y, z - 0.008, [1, 1, 0.55]);
      },
    },
    ouvrier: { nom: 'Salopette', couleur: '#d98c3a', bord: '#2f5d9b', gants: '#8a6347', jambes: '#2f5d9b', manche: galon('#b8722c', -0.13, 0.02), dessin: (a) => { bande(a, 0.09, 0.2, '#2f5d9b'); plastron(a, 0.18, '#2f5d9b', 0.24, 0.13, 0.004); plastron(a, 0.1, '#26497c', 0.235, 0.07, 0.014); poches(a, '#26497c', 0.07); a.boite(0.012, 0.075, 0.012, OR, 0.03, 0.262, taille(0.25) + 0.02, [PENTE, 0, 0.1]); for (const s of [-1, 1]) { a.boite(0.035, 0.14, 0.02, '#2f5d9b', s * 0.07, 0.33, 0.145, [PENTE, 0, 0]).boite(0.035, 0.27, 0.02, '#2f5d9b', s * 0.04, 0.27, -0.172, [-PENTE, 0, s * 0.35]).boite(0.08, 0.075, 0.018, '#26497c', s * 0.08, 0.06, -0.192, [-PENTE, -s * 0.4, 0]); bouton(a, 0.28, OR, 0.016, s * 0.07); } } },
    pull: { nom: 'Pull moche officiel', couleur: '#b3262e', gants: VERT, jambes: '#3a3f5c', manche: (b) => { galon(BLANC, -0.06, 0.02)(b); galon(VERT, -0.1, 0.02)(b); }, dessin: (a) => { bande(a, 0.05, 0.03, BLANC); bande(a, 0.31, 0.03, BLANC); bande(a, 0.09, 0.025, VERT); bande(a, 0.275, 0.02, VERT); cone(a, 0.06, 0.11, '#3fae5a', 0, 0.185, taille(0.18) + 0.005, undefined, 4); bouton(a, 0.25, OR, 0.022); bande(a, 0.19, 0.012, BLANC); for (let i = 0; i < 6; i++) { const t = Math.PI * (0.35 + i * 0.26) + Math.PI * 0.35; a.sphere(0.016, BLANC, Math.cos(t) * taille(0.23), 0.23, Math.sin(t) * taille(0.23), undefined, 1); } a.pompon(0.05, BLANC, 0, 0.19, -0.2); } },
    lutin: { nom: 'Lutin intérimaire', couleur: VERT, bord: ROUGE, gants: ROUGE, jambes: '#c93a3a', bottes: '#1f6b30', dessin: (a) => { a.jupe(0.25, 0.14, 0.27, ROUGE, ROUGE, 0, 7); for (let i = 0; i < 7; i++) a.sphere(0.02, OR, Math.cos(i * 0.8976) * 0.25, 0.25, Math.sin(i * 0.8976) * 0.25, undefined, 1); ceinture(a); bouton(a, 0.17, OR, 0.017); martingale(a, NOIR, 0.1); }, pointe: true },
    raye: { nom: 'Évasion fiscale', couleur: '#f0f0f0', bord: NOIR, gants: PEAU, jambes: '#2a2833', bottes: NOIR, manche: (b) => { galon('#2a2833', -0.04, 0.035)(b); galon('#2a2833', -0.11, 0.035)(b); }, dessin: (a) => { for (const y of [0.05, 0.13, 0.21, 0.29]) bande(a, y, 0.04, '#2a2833'); a.boite(0.13, 0.06, 0.02, OR, 0, 0.25, -taille(0.25), [-PENTE, 0, 0]); a.boite(0.1, 0.045, 0.02, OR, 0.03, 0.25, taille(0.25), [PENTE, 0, 0]); } },
    doudoune: { nom: 'Doudoune rose', couleur: '#ef6aa8', bord: '#ffd0e4', gants: '#ffffff', jambes: '#5b4a78', bottes: '#ffffff', manche: (b) => { b.sphere(0.072, '#f47fb6', 0, -0.04, 0, [1, 0.62, 1]).sphere(0.07, '#f47fb6', 0, -0.11, 0, [1, 0.6, 1]); }, dessin: (a) => { for (const [y, r] of [[0.03, 0.245], [0.12, 0.235], [0.21, 0.215], [0.3, 0.19]]) a.sphere(r, '#f47fb6', 0, y, 0, [1, 0.28, 1]); plastron(a, 0.014, '#ffffff', 0.19, 0.34, 0.022); a.boite(0.07, 0.03, 0.02, '#ffffff', 0.09, 0.3, 0.175, [PENTE, 0.5, 0]); } },
    noel: { nom: 'Père Noël en CDD', couleur: '#c4161f', gants: '#ffffff', jambes: '#a5121a', bottes: NOIR, dessin: (a) => { a.fourrure(0.035, 0.028, '#ffffff', 0.35, 4, 0.13); for (let i = 0; i < 8; i++) a.sphere(0.03, '#ffffff', 0, 0.02 + i * 0.045, taille(0.02 + i * 0.045), [1.1, 1, 0.8], 1); ceinture(a); martingale(a, '#a5121a', 0.22); } },
    pingouin: { nom: 'Pingouin manchot-né', couleur: '#22222e', bord: '#22222e', gants: '#22222e', jambes: '#f59a23', bottes: '#f59a23', dessin: (a) => a.sphere(0.165, '#ffffff', 0, 0.15, 0.075, [0.95, 1.2, 0.85]).meche([[0, 0.05, -0.2], [0, 0.0, -0.28], [0, -0.03, -0.33]], 0.07, 0.015, '#22222e') },
    renneHabit: { nom: 'Renne salarié', couleur: '#8a5a34', bord: '#6b4226', gants: '#3d2616', jambes: '#8a5a34', bottes: '#3d2616', dessin: (a) => a.sphere(0.14, '#e8cfa6', 0, 0.15, 0.09, [0.95, 1.2, 0.8]).pompon(0.07, '#ffffff', 0, 0.09, -0.215) },
    neige: { nom: 'Bonhomme de neige', couleur: '#f2f6ff', bord: '#dbe6fa', gants: '#3a2a20', jambes: '#e6eefc', bottes: '#dbe6fa', dessin: (a) => { a.sphere(0.23, '#f8fbff', 0, 0.1, 0, [1, 0.85, 1]); for (const [y, z] of [[0.04, 0.228], [0.12, 0.23], [0.2, 0.205]]) a.sphere(0.022, NOIR, 0, y, z, undefined, 1); a.sphere(0.19, '#f8fbff', 0, 0.27, 0, [1, 0.72, 1]); } },
    pdg: { nom: 'Costume de PDG', couleur: '#3b4256', bord: '#3b4256', gants: PEAU, jambes: '#2f3547', bottes: NOIR, poignet: '#ffffff', dessin: (a) => { revers(a, '#2f3547'); poches(a, '#2f3547', 0.07); a.boite(0.008, 0.2, 0.01, '#232838', 0, 0.09, -0.206, [-PENTE, 0, 0]); martingale(a, '#2f3547', 0.17); plastron(a, 0.1, '#ffffff', 0.27, 0.2); plastron(a, 0.035, ROUGE, 0.25, 0.22, 0.01); bouton(a, 0.08, OR, 0.016); a.boite(0.05, 0.03, 0.02, '#ffffff', 0.09, 0.26, 0.15, [PENTE, 0.5, 0]); } },
    smoking: { nom: 'Smoking de gala populaire', couleur: '#17151f', bord: '#17151f', gants: '#ffffff', jambes: '#17151f', bottes: '#0c0b10', poignet: '#ffffff', dessin: (a) => { revers(a, '#34303f'); for (const s of [-1, 1]) a.boite(0.13, 0.32, 0.025, '#17151f', s * 0.075, -0.08, -0.215, [0.12, -s * 0.25, s * 0.06]).sphere(0.016, OR, s * 0.07, 0.1, -taille(0.1), undefined, 1); plastron(a, 0.13, '#ffffff', 0.24, 0.26); for (const y of [0.16, 0.22, 0.28]) bouton(a, y, NOIR, 0.016); a.boite(0.13, 0.05, 0.03, ROUGE, 0, 0.09, taille(0.09), [PENTE, 0, 0]); } },
    general: { nom: 'Général des flocons', couleur: '#55663e', bord: '#6e2020', gants: '#ffffff', jambes: '#465533', bottes: NOIR, manche: (b) => { galon(OR, -0.09, 0.014)(b); galon(OR, -0.12, 0.014)(b); }, dessin: (a) => { ceinture(a, '#3a2a1a'); martingale(a, '#465533', 0.2); poches(a, '#465533', 0.04); a.meche([[-0.15, 0.36, 0.07], [-0.1, 0.24, 0.16], [-0.03, 0.27, 0.175], [-0.03, 0.34, 0.15]], 0.009, 0.009, OR); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) a.sphere(0.013, OR, s * 0.235, 0.35, -0.05 + i * 0.025, [1, 2, 1], 1); [[OR, 0.05], [ROUGE, 0.085], ['#53c7f0', 0.12]].forEach(([c, x], i) => { bouton(a, 0.29 - (i % 2) * 0.045, c, 0.02, x); bouton(a, 0.21 + (i % 2) * 0.04, OR, 0.018, x); }); for (const s of [-1, 1]) a.boite(0.13, 0.03, 0.13, OR, s * 0.17, 0.385, 0); } },
    sapinHabit: { nom: 'Sapin intégral', couleur: '#17493a', bord: '#17493a', gants: '#2f7a4a', jambes: '#5a3a22', bottes: '#5a3a22', dessin: (a) => { a.jupe(0.37, 0.3, -0.04, '#2f7a4a', '#123f2c', 0, 9).jupe(0.31, 0.26, 0.1, '#38855a', '#17493a', 1, 8).jupe(0.25, 0.2, 0.22, '#2f7a4a', '#17493a', 2, 8); [ROUGE, OR, '#53c7f0', '#e0479e', OR, ROUGE, '#53c7f0'].forEach((c, i) => a.sphere(0.03, c, Math.cos(i * 0.9) * (0.33 - i * 0.015), i * 0.035, Math.sin(i * 0.9) * (0.33 - i * 0.015), undefined, 1)); } },
    royal: { nom: 'Robe de chambre royale', couleur: '#5a2a86', gants: '#ffffff', jambes: '#f0f0f0', bottes: OR, dessin: (a) => { for (let i = 0; i < 8; i++) a.sphere(0.036, BLANC, 0, 0.02 + i * 0.045, taille(0.02 + i * 0.045), [1.15, 1, 0.7], 1); for (const y of [0.05, 0.15, 0.25]) bouton(a, y, NOIR, 0.012, y > 0.1 && y < 0.2 ? -0.02 : 0.02); bande(a, 0.1, 0.022, OR); a.pompon(0.028, OR, 0.05, 0.04, 0.215).pompon(0.028, OR, 0.09, 0.05, 0.2); for (const [x, y] of [[-0.09, 0.2], [0.09, 0.2], [0, 0.27], [0, 0.17], [-0.1, 0.05], [0.1, 0.05]]) a.boite(0.026, 0.026, 0.012, OR, x, y, -Math.sqrt(taille(y) ** 2 - x * x), [-PENTE, -x * 4, Math.PI / 4]); } },
    espace: { nom: 'Cosmonaute offshore', succes: 'distance10', couleur: '#e6eaf2', bord: '#3f6fd0', gants: '#3f6fd0', jambes: '#e6eaf2', bottes: '#8d99a8', manche: galon('#3f6fd0', -0.05, 0.025), dessin: (a) => { bande(a, 0.3, 0.03, '#3f6fd0'); bande(a, 0.06, 0.02, '#b9c2d0'); a.boite(0.22, 0.24, 0.1, '#c9d1de', 0, 0.21, -0.2).boite(0.16, 0.05, 0.02, '#3f6fd0', 0, 0.26, -0.255); a.meche([[0.08, 0.16, 0.2], [0.17, 0.13, 0.15], [0.2, 0.2, -0.05], [0.1, 0.16, -0.2]], 0.014, 0.014, '#8d99a8'); a.boite(0.15, 0.1, 0.05, '#b9c2d0', 0, 0.18, 0.19, [PENTE, 0, 0]); [ROUGE, OR, VERT].forEach((c, i) => a.sphere(0.017, c, (i - 1) * 0.042, 0.185, 0.217, undefined, 1)); } },
    lingot: { nom: 'Lingot vivant', succes: 'riche3', couleur: '#ffcb3a', bord: '#ffe38a', gants: '#ffcb3a', jambes: '#e8a91c', bottes: '#ffcb3a', dessin: (a) => { plastron(a, 0.14, '#ffe38a', 0.2, 0.1); bande(a, 0.05, 0.02, '#ffe38a'); a.boite(0.16, 0.1, 0.02, '#ffe38a', 0, 0.22, -taille(0.22), [-PENTE, 0, 0]).boite(0.1, 0.02, 0.02, '#e8a91c', 0, 0.22, -taille(0.22) - 0.008, [-PENTE, 0, 0]); } },
    concurrent: { nom: 'Concurrent', cache: true, couleur: '#3a3148', bord: '#3a3148', gants: '#f5f0e6', jambes: '#5b5468', bottes: '#0c0b10', poignet: '#ffffff', dessin: (a) => { plastron(a, 0.13, '#c79a2e', 0.18, 0.26); for (const y of [0.09, 0.15, 0.21]) bouton(a, y, NOIR, 0.013); revers(a, '#5a2a4a'); a.meche([[-0.06, 0.14, 0.2], [0, 0.1, 0.215], [0.07, 0.14, 0.2]], 0.007, 0.007, OR); martingale(a, '#5a2a4a', 0.15); for (const s of [-1, 1]) a.boite(0.13, 0.3, 0.025, '#3a3148', s * 0.075, -0.07, -0.215, [0.12, -s * 0.25, s * 0.06]); } },
  },

  // --- Visage (yeux à y 0,15 ; nez à 0,11)
  visage: {
    visageNu: { nom: 'Sans rien', dessin: () => {} },
    moustache: { nom: 'Moustache', dessin: (a) => { for (const s of [-1, 1]) a.meche([[0, 0.078, 0.166], [s * 0.05, 0.07, 0.165], [s * 0.095, 0.078, 0.148], [s * 0.125, 0.115, 0.125]], 0.018, 0.005, '#3a2418', 0.013); } },
    nezRouge: { nom: 'Nez rouge', dessin: (a) => a.sphere(0.055, '#ff2a2a', 0, 0.11, 0.175, undefined, 2) },
    carotte: { nom: 'Carotte', dessin: (a) => { cone(a, 0.042, 0.24, '#f5842a', 0, 0.11, 0.27, [Math.PI / 2, 0, 0]); for (const [z, e] of [[0.2, 0.034], [0.24, 0.027], [0.29, 0.018]]) tore(a, e, 0.0025, '#c9601a', 0, 0.11, z); } },
    lunettes: { nom: 'Lunettes de comptable', dessin: (a) => { for (const s of [-1, 1]) tore(a, 0.042, 0.009, NOIR, s * 0.062, 0.15, 0.168); a.boite(0.04, 0.012, 0.012, NOIR, 0, 0.155, 0.172); } },
    soleil: { nom: 'Lunettes de trader', dessin: (a) => { for (const s of [-1, 1]) a.boite(0.105, 0.06, 0.025, NOIR, s * 0.062, 0.152, 0.163, [0, s * 0.28, 0]).boite(0.012, 0.014, 0.17, NOIR, s * 0.162, 0.165, 0.07); a.boite(0.06, 0.018, 0.02, NOIR, 0, 0.17, 0.175); } },
    relief: { nom: 'Vision 3D', dessin: (a) => { a.boite(0.25, 0.085, 0.015, '#ffffff', 0, 0.152, 0.168); a.boite(0.09, 0.05, 0.02, '#e33', -0.062, 0.152, 0.17).boite(0.09, 0.05, 0.02, '#2ad', 0.062, 0.152, 0.17); } },
    ski: { nom: 'Masque de ski', dessin: (a) => { a.cylindre(0.172, 0.172, 0.05, '#22222e', 0, 0.15, 0, undefined, 16); a.sphere(0.12, '#ff9b2a', 0, 0.152, 0.085, [1.12, 0.55, 0.85]).sphere(0.03, '#ffe0a8', 0.05, 0.175, 0.175, [1.4, 0.6, 0.4], 1); } },
    monocle: { nom: 'Monocle de rentier', dessin: (a) => { tore(a, 0.045, 0.01, OR, 0.062, 0.15, 0.17); for (let i = 0; i < 5; i++) a.sphere(0.008, OR, 0.11 + i * 0.006, 0.13 - i * 0.03, 0.15 - i * 0.01, undefined, 0); } },
    barbe: { nom: 'Barbe de Noël', succes: 'victoire', dessin: (a) => { for (const s of [-1, 1]) a.meche([[s * 0.16, 0.14, 0.05], [s * 0.13, 0.03, 0.12], [s * 0.05, -0.06, 0.17], [0, -0.17, 0.15]], 0.035, 0.012, '#eef2fb', 0.03).meche([[0, 0.08, 0.168], [s * 0.06, 0.075, 0.17], [s * 0.115, 0.1, 0.14]], 0.022, 0.006, '#ffffff', 0.014); for (const [x, y, z, r] of [[0, 0.0, 0.13, 0.085], [-0.08, 0.03, 0.115, 0.065], [0.08, 0.03, 0.115, 0.065], [-0.13, 0.08, 0.07, 0.05], [0.13, 0.08, 0.07, 0.05], [0, -0.08, 0.12, 0.06]]) a.sphere(r, '#ffffff', x, y, z, undefined, 1);} },
  },

  // --- Cou (repère du buste, y 0,38)
  cou: {
    echarpeOr: { nom: 'Écharpe dorée', ...echarpe('#f2b632', '#d8961c') },
    couNu: { nom: 'Sans rien', dessin: (a) => a.cylindre(0.09, 0.11, 0.08, PEAU, 0, 0.39, 0) },
    echarpeRouge: { nom: 'Écharpe rouge', ...echarpe('#c8202a', '#9c1520') },
    echarpeBleue: { nom: 'Écharpe bleue', ...echarpe('#3f7fd0', '#2c5fa3') },
    supporter: { nom: 'Écharpe de supporter', ...echarpe(ROUGE, BLANC, true) },
    noeud: { nom: 'Nœud papillon', dessin: (a) => { P.cou.couNu.dessin(a); a.tour([[0.1, 0.37], [0.15, 0.365], [0.135, 0.41], [0.1, 0.415]], '#ffffff'); for (const s of [-1, 1]) a.meche([[0, 0.36, 0.165], [s * 0.045, 0.362, 0.165], [s * 0.085, 0.362, 0.155]], 0.014, 0.036, ROUGE); a.boite(0.032, 0.04, 0.035, '#8a1420', 0, 0.36, 0.172); } },
    grelots: { nom: 'Collier de grelots', dessin: (a) => { a.cylindre(0.158, 0.165, 0.04, ROUGE, 0, 0.37, 0, undefined, 14); for (let i = 0; i < 9; i++) a.sphere(0.028, OR, Math.cos(i * 0.698) * 0.17, 0.35, Math.sin(i * 0.698) * 0.17, undefined, 1); } },
    guirlande: { nom: 'Guirlande', dessin: (a) => { a.fourrure(0.165, 0.034, '#2f7a4a', 0.37, 20); [ROUGE, OR, '#53c7f0', '#e0479e', '#7be07b', OR, ROUGE, '#53c7f0', '#e0479e', OR].forEach((c, i) => a.sphere(0.024, c, Math.cos(i * 0.628) * 0.18, 0.37 + (i % 2) * 0.02, Math.sin(i * 0.628) * 0.18, undefined, 1)); } },
    fraise: { nom: "Fraise d'ancien régime", dessin: (a) => a.jupe(0.27, 0.05, 0.38, '#ffffff', '#ffffff', 0, 14).jupe(0.25, 0.04, 0.355, '#dfe6f5', '#ffffff', 0.2, 14) },
    medaille: { nom: 'Héros du travail', succes: 'mission10', dessin: (a) => { P.cou.couNu.dessin(a); for (const s of [-1, 1]) a.boite(0.03, 0.16, 0.015, ROUGE, s * 0.045, 0.31, 0.15, [PENTE, 0, s * 0.5]); a.cylindre(0.06, 0.06, 0.025, OR, 0, 0.21, 0.195, [Math.PI / 2 + PENTE, 0, 0], 12).sphere(0.028, '#ffffff', 0, 0.21, 0.21, [1, 1, 0.6], 1); } },
  },

  // --- Dos (repère du buste, l'arrière est −z)
  dos: {
    dosNu: { nom: 'Sans rien', dessin: () => {} },
    cape: { nom: 'Cape de super-actionnaire', ...cape('#c8202a', '#e8a91c') },
    sac: { nom: 'Hotte à bénéfices', dessin: (a) => { a.tour([[0, -0.08], [0.1, -0.07], [0.19, 0.0], [0.215, 0.11], [0.18, 0.25], [0.1, 0.34], [0.062, 0.375], [0.1, 0.43], [0.085, 0.44], [0, 0.4]], '#8a5a34', { cotes: 9, relief: 0.025, p: [0, 0, -0.33] }); tore(a, 0.068, 0.014, OR, 0, 0.375, -0.33, [Math.PI / 2, 0, 0]); a.boite(0.09, 0.09, 0.09, '#2d5fc4', 0.03, 0.47, -0.33, [0.3, 0.5, 0.2]).cylindre(0.05, 0.05, 0.014, OR, -0.05, 0.46, -0.32, [0.7, 0, 0.4]).boite(0.11, 0.09, 0.02, '#a87748', 0.05, 0.12, -0.545, [0.05, 0, 0.1]); for (const s of [-1, 1]) a.boite(0.03, 0.3, 0.02, CUIR, s * 0.1, 0.24, 0.155, [PENTE, 0, 0]); } },
    cartable: { nom: 'Cartable', dessin: (a) => { a.boite(0.28, 0.28, 0.13, '#3f6fd0', 0, 0.2, -0.26).boite(0.29, 0.13, 0.14, '#2d4f9b', 0, 0.29, -0.262).boite(0.04, 0.05, 0.02, OR, 0, 0.22, -0.335); for (const s of [-1, 1]) a.boite(0.035, 0.3, 0.02, '#2d4f9b', s * 0.09, 0.24, 0.155, [PENTE, 0, 0]); } },
    drapeau: { nom: 'Porte-drapeau', dessin: (a) => a.cylindre(0.014, 0.014, 1.05, '#b0825a', 0.08, 0.6, -0.22, [-0.12, 0, 0]).boite(0.38, 0.25, 0.015, '#c8202a', 0.28, 0.98, -0.27).sphere(0.07, '#ffffff', 0.28, 0.98, -0.27, [1, 1, 0.3]) },
    cle: { nom: 'Clé de travailleur modèle', dessin: (a) => { a.cylindre(0.025, 0.025, 0.2, OR, 0, 0.2, -0.27, [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) tore(a, 0.075, 0.024, OR, s * 0.09, 0.2, -0.38); } },
    cadeauDos: { nom: 'Énorme cadeau', dessin: (a) => { a.boite(0.42, 0.42, 0.36, VERT, 0, 0.24, -0.4).boite(0.07, 0.43, 0.37, ROUGE, 0, 0.24, -0.4).boite(0.43, 0.07, 0.37, ROUGE, 0, 0.24, -0.4); for (const s of [-1, 1]) a.sphere(0.075, ROUGE, s * 0.075, 0.49, -0.4, [1.3, 0.8, 0.8], 1); } },
    ailes: { nom: "Ailes d'ange gardien du capital", dessin: (a) => { for (const s of [-1, 1]) { a.meche([[s * 0.05, 0.27, -0.17], [s * 0.18, 0.44, -0.23], [s * 0.34, 0.47, -0.27], [s * 0.45, 0.41, -0.29]], 0.035, 0.014, '#ffffff', 0.012); for (let r = 0; r < 2; r++) for (let i = 0; i < 7 - r; i++) { const t = i / 6, x = 0.1 + t * 0.34, y = 0.38 + Math.sin(t * 2.6) * 0.09, l = (0.27 - Math.abs(t - 0.45) * 0.16) * (r ? 0.62 : 1); a.meche([[s * x, y, -0.2 - t * 0.09 - r * 0.018], [s * (x + 0.02 + t * 0.03), y - l * 0.6, -0.215 - t * 0.09 - r * 0.018], [s * (x + 0.015 + t * 0.06), y - l, -0.2 - t * 0.09]], 0.02, 0.006, r ? '#ffffff' : '#dfe8fb', 0.014); } } } },
    fusee: { nom: 'Fusée de croissance', dessin: (a) => { for (const s of [-1, 1]) { a.cylindre(0.075, 0.075, 0.32, '#c3ccd9', s * 0.09, 0.2, -0.26, undefined, 12); cone(a, 0.075, 0.12, ROUGE, s * 0.09, 0.42, -0.26, undefined, 12); a.cylindre(0.05, 0.075, 0.05, '#4a5060', s * 0.09, 0.015, -0.26); cone(a, 0.055, 0.17, '#ff9b2a', s * 0.09, -0.09, -0.26, [Math.PI, 0, 0]); cone(a, 0.03, 0.1, '#ffe06a', s * 0.09, -0.06, -0.26, [Math.PI, 0, 0]); } } },
    capeRoyale: { nom: 'Cape du monopole', succes: 'monopole', ...cape('#7a1530', '#e9dcc4', BLANC) },
  },
};

function echarpe(c, ombre, raye) {
  const pan = (a, x, l, z) => {
    const n = 7;
    for (let i = 0; i < n; i++) a.boite(0.078, l / n + 0.012, 0.03, raye ? (i % 2 ? ombre : c) : i === n - 2 ? ombre : c, x + i * 0.003, 0.37 - ((i + 0.5) / n) * l, z - i * 0.004, [0.06, 0, 0.03]);
    for (let i = 0; i < 5; i++) a.cylindre(0.006, 0.004, 0.04, raye ? c : ombre, x + 0.018 + (i - 2) * 0.016, 0.355 - l, z - 0.03, [0.06, 0, 0]);
  };
  return {
    dessin: (a) => {
      const anneau = (y, r, t, incl) => a.tour([[r - 0.03, y - t], [r, y - t * 0.8], [r + 0.014, y], [r, y + t * 0.8], [r - 0.03, y + t]], t > 0.03 ? c : raye ? ombre : c, { cotes: 26, relief: 0.022, r: [incl, 0, incl * 0.6] });
      anneau(0.365, 0.168, 0.034, 0.05); anneau(0.408, 0.15, 0.026, -0.06);
      a.sphere(0.045, raye ? ombre : c, 0.07, 0.375, -0.165, [1.1, 1, 0.8]);
    },
    pivot: [0.07, 0.36, -0.18],
    mou: (a) => { pan(a, 0.045, 0.3, -0.192); pan(a, 0.105, 0.23, -0.178); },
  };
}
function cape(c, doublure, bord) {
  const f = { haut: 0.37, bas: -0.27, r0: 0.17, r1: 0.4 };
  return {
    dessin: (a) => {
      if (bord) { a.fourrure(0.165, 0.042, bord, 0.375, 15); for (let i = 0; i < 9; i++) a.sphere(0.011, NOIR, Math.cos(i * 0.7) * 0.2, 0.385 + (i % 2) * 0.014, Math.sin(i * 0.7) * 0.2, undefined, 1); } else a.tour([[0.12, 0.345], [0.172, 0.34], [0.18, 0.365], [0.16, 0.42], [0.145, 0.42]], c);
      a.sphere(0.026, OR, -0.05, 0.35, 0.17, [1, 1, 0.6]).sphere(0.026, OR, 0.05, 0.35, 0.17, [1, 1, 0.6]).boite(0.1, 0.012, 0.012, OR, 0, 0.35, 0.175);
    },
    pivot: [0, 0.36, -0.16],
    mou: (a) => {
      a.drape(c, { ...f, doublure });
      if (bord) for (let i = 0; i < 15; i++) { const u = (i / 14) * 2 - 1, t = u * 0.97, r = 0.4 + Math.cos(u * 5 * Math.PI) * 0.02; a.sphere(0.036, bord, Math.sin(t) * r * 0.88, -0.27 - Math.abs(u) * 0.03, -Math.cos(t) * r, undefined, 1); if (i % 2) a.sphere(0.011, NOIR, Math.sin(t) * (r + 0.034) * 0.88, -0.265, -Math.cos(t) * (r + 0.034), undefined, 1); }
      else { // l'emblème, brodé d'or
        const y = 0.12, z = -0.268, r = [0.36, 0, 0];
        a.cylindre(0.08, 0.08, 0.012, OR, 0, y, z, [Math.PI / 2 + 0.36, 0, 0]).sphere(0.05, '#ffffff', 0, y, z - 0.004, [1, 1, 0.35]);
        for (let i = 0; i < 10; i++) { const q = i * 0.6283; a.boite(0.013, 0.032, 0.012, OR, Math.cos(q) * 0.1, y + Math.sin(q) * 0.1, z + Math.sin(q) * 0.037, [r[0], 0, q - Math.PI / 2]); }
      }
    },
  };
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

const INCLINE = new THREE.Matrix4().makeTranslation(0, 0.134, 0).multiply(new THREE.Matrix4().makeRotationX(-0.13)).multiply(new THREE.Matrix4().makeTranslation(0, -0.12, 0)); // chapeau porté un peu en arrière
const VISAGE_BAS = new THREE.Matrix4().makeTranslation(0, -0.016, 0);

/** Géométries d'une tenue. Les parties souples (pointe, pans, voile) n'existent que si la pièce en a. */
export function coudre(tenue, { cheveux = CHEVEUX } = {}) {
  const m = PAR_ID[tenue.manteau], chapeau = PAR_ID[tenue.tete], cou = PAR_ID[tenue.cou], dos = PAR_ID[tenue.dos], c = m.couleur;
  const bord = m.bord ?? BLANC, doux = !m.bord, gants = m.gants ?? ROUGE, bottes = m.bottes ?? CUIR, jambes = m.jambes ?? '#3a3f5c';
  const ourlet = (a, r, e, y) => (doux ? a.fourrure(r, e, bord, y, Math.round(r * 40) + 7) : a.tour([[r - e, y - e * 0.8], [r + e * 0.4, y - e * 0.7], [r + e * 0.6, y], [r + e * 0.4, y + e * 0.7], [r - e, y + e * 0.8]], bord));

  const buste = new Couture().tour([[0, -0.02], [0.2, -0.03], [0.221, -0.018], [0.2165, 0], [0.199, 0.1], [0.1815, 0.2], [0.164, 0.3], [0.158, 0.34], [0.145, 0.37], [0.115, 0.392], [0, 0.4]], c);
  ourlet(buste, 0.212, 0.032, -0.002);
  m.dessin?.(buste);
  cou.dessin(buste);
  dos.dessin(buste);

  const tete = new Couture().sphere(0.165, PEAU, 0, 0.12, 0).sphere(0.12, PEAU, 0, 0.065, 0.035, [1.12, 0.82, 1])
    .sphere(0.166, cheveux, 0, 0.135, -0.03, [1.02, 0.98, 1]);
  for (const s of [-1, 1]) tete.sphere(0.036, PEAU, s * 0.166, 0.108, 0.005, [0.6, 1.1, 0.9]).sphere(0.02, '#e09a80', s * 0.182, 0.106, 0.012, [0.5, 1.1, 0.8]).sphere(0.034, '#f0a08a', s * 0.1, 0.073, 0.125, [1, 0.72, 0.5]);
  let n = tete.parties.length;
  tete.sphere(0.036, '#e88970', 0, 0.11, 0.168);
  PAR_ID[tenue.visage].dessin(tete);
  tete.replacer(n, VISAGE_BAS);
  n = tete.parties.length;
  chapeau.dessin(tete);
  tete.replacer(n, INCLINE);

  const bras = new Couture().tour([[0, 0.062], [0.04, 0.052], [0.064, 0.02], [0.062, -0.06], [0.06, -0.15]], c).sphere(0.06, c, 0, -0.15, 0);
  m.manche?.(bras);
  const avantBras = new Couture().cylindre(0.06, 0.066, 0.13, c, 0, -0.065, 0);
  if (m.poignet) avantBras.cylindre(0.052, 0.054, 0.04, m.poignet, 0, -0.14, 0); else ourlet(avantBras, 0.056, 0.022, -0.128);
  // Moufle : paume, bout des doigts et pouce vers l'avant
  avantBras.cylindre(0.045, 0.052, 0.04, gants, 0, -0.15, 0).sphere(0.066, gants, 0, -0.198, 0, [0.8, 1.05, 0.95]).meche([[0, -0.175, 0.035], [0, -0.19, 0.07], [0, -0.222, 0.088]], 0.024, 0.018, gants, 0.004);

  const cuisse = new Couture().tour([[0, 0.03], [0.06, 0.02], [0.078, -0.02], [0.074, -0.1], [0.068, -0.17]], jambes).sphere(0.068, jambes, 0, -0.17, 0);
  const tibia = new Couture().cylindre(0.067, 0.064, 0.08, jambes, 0, -0.03, 0)
    .tour([[0.05, -0.045], [0.076, -0.05], [0.07, -0.1], [0.072, -0.16], [0, -0.17]], bottes).sphere(0.075, bottes, 0, -0.158, 0.045, [0.92, 0.66, 1.35])
    .boite(0.146, 0.024, 0.226, '#2b1a12', 0, -0.198, 0.03);
  ourlet(tibia, 0.066, 0.021, -0.052);
  if (m.pointe) tibia.meche([[0, -0.165, 0.12], [0, -0.165, 0.17], [0, -0.125, 0.195]], 0.035, 0.014, bottes).sphere(0.024, OR, 0, -0.105, 0.195, undefined, 1);

  const parties = { buste, tete, bras, avantBras, cuisse, tibia };
  for (const [nom, p] of [['pointe', chapeau], ['pans', cou], ['voile', dos]]) {
    if (!p.mou) continue;
    const a = parties[nom] = new Couture();
    p.mou(a);
    a.pivot = new THREE.Vector3(...p.pivot);
    a.replacer(0, new THREE.Matrix4().makeTranslation(...p.pivot.map((v) => -v)));
    if (nom === 'pointe') a.pivot.applyMatrix4(INCLINE);
  }
  return parties;
}

/** Visage : yeux, sourcils et bouches, à part pour pouvoir changer d'humeur. Repères de la tête. */
export function dessinerVisage(cheveux = CHEVEUX) {
  const neuf = () => new Couture(), ENCRE = '#2a2030', LEVRE = '#8f3b34';
  const yeux = neuf(), ris = neuf(), serres = neuf();
  for (const s of [-1, 1]) {
    yeux.sphere(0.029, ENCRE, s * 0.061, 0, 0.147, [0.86, 1.3, 0.55], 3).sphere(0.0095, '#ffffff', s * 0.061 + 0.009, 0.014, 0.161, [1, 1, 0.6]).sphere(0.005, '#ffffff', s * 0.061 - 0.008, -0.012, 0.161, [1, 1, 0.6]);
    ris.meche([[s * 0.061 - 0.028, -0.008, 0.152], [s * 0.061, 0.018, 0.16], [s * 0.061 + 0.028, -0.008, 0.152]], 0.0065, 0.0065, ENCRE);
    serres.meche([[s * 0.09, 0.017, 0.142], [s * 0.04, 0, 0.162], [s * 0.09, -0.017, 0.142]], 0.0065, 0.0065, ENCRE);
  }
  return {
    yeux, ris, serres,
    sourcil: neuf().meche([[-0.03, -0.003, -0.006], [0, 0.005, 0.004], [0.03, -0.003, -0.006]], 0.006, 0.006, cheveux, 0.005),
    sourire: neuf().meche([[-0.045, 0.05, 0.15], [-0.022, 0.032, 0.158], [0.022, 0.032, 0.158], [0.045, 0.05, 0.15]], 0.004, 0.004, LEVRE, 0.002),
    rire: neuf().sphere(0.042, '#5e1820', 0, 0.034, 0.143, [1, 0.72, 0.45], 3).sphere(0.024, '#e8707a', 0, 0.019, 0.152, [1, 0.55, 0.5]).boite(0.054, 0.012, 0.012, '#ffffff', 0, 0.052, 0.157),
    effort: neuf().boite(0.082, 0.034, 0.02, LEVRE, 0, 0.036, 0.15).boite(0.072, 0.024, 0.02, '#ffffff', 0, 0.036, 0.154).boite(0.072, 0.003, 0.02, '#b9a9a9', 0, 0.036, 0.1552),
    oh: neuf().sphere(0.022, '#5e1820', 0, 0.034, 0.152, [0.9, 1.25, 0.5], 3),
    rictus: neuf().meche([[-0.04, 0.032, 0.151], [0.005, 0.034, 0.158], [0.045, 0.054, 0.15]], 0.0045, 0.0045, LEVRE, 0.002),
  };
}
