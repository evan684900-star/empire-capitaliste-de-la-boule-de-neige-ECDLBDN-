import { POSES } from './bonhomme.js';
import { AFFICHES } from './textes.js';

const $ = (id) => document.getElementById(id);
const ROUGE = '#a81219', OR = '#f5bf3d', CREME = '#fff5de', ENCRE = '#2b1013';

// Mêmes opérations pour l'aperçu (filtre CSS) et pour le tirage (calcul sur les pixels).
export const FILTRES = {
  aucun: { nom: 'Naturel', ops: [] },
  propagande: { nom: 'Propagande', ops: [['grayscale', 1], ['contrast', 1.35], ['brightness', 0.78], ['sepia', 1], ['hue-rotate', -42], ['saturate', 5], ['contrast', 1.1]] },
  archive: { nom: 'Vieille archive', ops: [['sepia', 0.85], ['contrast', 1.08]] },
  noirBlanc: { nom: 'Noir et blanc', ops: [['grayscale', 1], ['contrast', 1.25]] },
  bonbon: { nom: 'Bonbon', ops: [['saturate', 1.7], ['brightness', 1.06]] },
  siberie: { nom: 'Grand froid', ops: [['saturate', 0.6], ['hue-rotate', -14], ['contrast', 1.1]] },
};
export const cssFiltre = (ops) => ops.map(([n, v]) => `${n}(${v}${n === 'hue-rotate' ? 'deg' : ''})`).join(' ');

/** Matrice 3×4 d'une opération, telle que définie par la norme CSS. */
function matrice(nom, v) {
  const melange = (r, g, b, s) => [r + (1 - r) * s, g - g * s, b - b * s, 0, r - r * s, g + (1 - g) * s, b - b * s, 0, r - r * s, g - g * s, b + (1 - b) * s, 0];
  if (nom === 'grayscale') return melange(0.2126, 0.7152, 0.0722, 1 - v);
  if (nom === 'saturate') return melange(0.213, 0.715, 0.072, v);
  if (nom === 'brightness') return [v, 0, 0, 0, 0, v, 0, 0, 0, 0, v, 0];
  if (nom === 'contrast') { const o = 127.5 * (1 - v); return [v, 0, 0, o, 0, v, 0, o, 0, 0, v, o]; }
  if (nom === 'sepia') { const i = 1 - v; return [0.393 + 0.607 * i, 0.769 - 0.769 * i, 0.189 - 0.189 * i, 0, 0.349 - 0.349 * i, 0.686 + 0.314 * i, 0.168 - 0.168 * i, 0, 0.272 - 0.272 * i, 0.534 - 0.534 * i, 0.131 + 0.869 * i, 0]; }
  const a = (v * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return [0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928, 0,
    0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283, 0,
    0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072, 0];
}
export function filtrer(g, l, h, ops) {
  if (!ops.length) return;
  const image = g.getImageData(0, 0, l, h), d = image.data, ms = ops.map(([n, v]) => matrice(n, v));
  const borne = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i], v = d[i + 1], b = d[i + 2];
    for (const m of ms) {
      const r2 = borne(m[0] * r + m[1] * v + m[2] * b + m[3]), v2 = borne(m[4] * r + m[5] * v + m[6] * b + m[7]);
      b = borne(m[8] * r + m[9] * v + m[10] * b + m[11]); r = r2; v = v2;
    }
    d[i] = r; d[i + 1] = v; d[i + 2] = b;
  }
  g.putImageData(image, 0, 0);
}

function ecrire(g, texte, x, y, taille, max, couleur, graisse = 700) {
  let t = taille;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = couleur;
  do { g.font = `${graisse} ${t}px Oswald, 'Arial Narrow', sans-serif`; t *= 0.95; } while (g.measureText(texte).width > max && t > 6);
  g.fillText(texte, x, y);
}
/** Bordure pleine, laissant une fenêtre au milieu. */
function bordure(g, l, h, haut, bas, cote, couleur) {
  g.fillStyle = couleur;
  g.fillRect(0, 0, l, haut); g.fillRect(0, h - bas, l, bas); g.fillRect(0, 0, cote, h); g.fillRect(l - cote, 0, cote, h);
}
const mur = (i) => `${i.diametre.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\u00a0m`;

// Cadres : dessinés pareil sur l'aperçu et sur le tirage. u = 1 % du petit côté.
export const CADRES = {
  aucun: { nom: 'Sans cadre', dessin() {} },
  affiche: {
    nom: 'Affiche du Parti',
    dessin(g, l, h, u, i) {
      bordure(g, l, h, 4 * u, 25 * u, 4 * u, ROUGE);
      g.strokeStyle = OR; g.lineWidth = 0.8 * u; g.strokeRect(2 * u, 2 * u, l - 4 * u, h - 4 * u);
      ecrire(g, i.slogan[0], l / 2, h - 18.5 * u, 6.2 * u, l - 12 * u, CREME, 500);
      ecrire(g, i.slogan[1], l / 2, h - 9 * u, 8.5 * u, l - 12 * u, OR);
    },
  },
  carte: {
    nom: 'Carte de vœux',
    dessin(g, l, h, u, i) {
      bordure(g, l, h, 5 * u, 20 * u, 5 * u, CREME);
      g.strokeStyle = ROUGE; g.lineWidth = 0.5 * u; g.strokeRect(5 * u, 5 * u, l - 10 * u, h - 25 * u);
      ecrire(g, 'Joyeux Noël !', l / 2, h - 13 * u, 9 * u, l - 12 * u, ROUGE);
      ecrire(g, `De la part de NOTRE boule (${mur(i)}). Les cadeaux sont pour moi.`, l / 2, h - 5 * u, 3.8 * u, l - 12 * u, ENCRE, 400);
    },
  },
  une: {
    nom: 'Une de journal',
    dessin(g, l, h, u, i) {
      bordure(g, l, h, 21 * u, 15 * u, 4 * u, '#f1ead8');
      ecrire(g, 'LE FLOCON DÉCHAÎNÉ', l / 2, 9.5 * u, 10.5 * u, l - 10 * u, ENCRE);
      g.fillStyle = ENCRE; g.fillRect(4 * u, 16 * u, l - 8 * u, 0.4 * u); g.fillRect(4 * u, 20 * u, l - 8 * u, 0.4 * u);
      ecrire(g, 'Journal du peuple. Prix : tout ce que tu as.', l / 2, 18.3 * u, 2.9 * u, l - 10 * u, ENCRE, 400);
      ecrire(g, `NOTRE boule atteint ${mur(i)}`, l / 2, h - 10 * u, 6.5 * u, l - 10 * u, ENCRE);
      ecrire(g, 'Le peuple est ravi. Il ne touchera rien, page 2.', l / 2, h - 3.8 * u, 3.4 * u, l - 10 * u, ENCRE, 400);
    },
  },
  fisc: {
    nom: 'Avis de recherche',
    dessin(g, l, h, u, i) {
      bordure(g, l, h, 19 * u, 18 * u, 6 * u, '#dcb87c');
      g.strokeStyle = '#6b4226'; g.lineWidth = 0.7 * u; g.strokeRect(6 * u, 19 * u, l - 12 * u, h - 37 * u); g.strokeRect(2 * u, 2 * u, l - 4 * u, h - 4 * u);
      ecrire(g, 'RECHERCHÉ PAR LE FISC', l / 2, 11.5 * u, 9.5 * u, l - 12 * u, '#4a2714');
      ecrire(g, `Fortune déclarée : 0 €. Trouvée : ${i.argent}.`, l / 2, h - 11.5 * u, 5 * u, l - 12 * u, '#4a2714');
      ecrire(g, 'Récompense : NOTRE gratitude.', l / 2, h - 5.5 * u, 3.6 * u, l - 12 * u, '#4a2714', 400);
    },
  },
};

const suivant = (objet, cle) => { const c = Object.keys(objet); return c[(c.indexOf(cle) + 1) % c.length]; };
const POSES_PHOTO = Object.fromEntries(Object.entries(POSES).filter(([id]) => id !== 'repos').map(([id, p]) => [id, p?.nom ?? 'Au travail']));

/** Studio photo : orbite, pose, filtre, cadre et tirage. */
export class Photo {
  /** @param actions { capturer(): canvas, infos(): { diametre, argent }, prise() } */
  constructor(toile, actions) {
    this.toile = toile;
    this.actions = actions;
    this.pose = 'salut'; this.filtre = 'aucun'; this.cadre = 'affiche';
    const regler = (id, f) => $(id).addEventListener('click', () => { f(); this.peindre(); });
    regler('photo-pose', () => { this.pose = suivant(POSES_PHOTO, this.pose); });
    regler('photo-filtre', () => { this.filtre = suivant(FILTRES, this.filtre); });
    regler('photo-cadre', () => { this.cadre = suivant(CADRES, this.cadre); this.slogan = AFFICHES[Math.floor(Math.random() * AFFICHES.length)]; });
    $('declencheur').addEventListener('click', () => this.prendre());
    $('garder').addEventListener('click', () => this.garder());
    $('partager').addEventListener('click', () => this.partager());
    $('refaire').addEventListener('click', () => $('tirage').close());
    $('tirage').addEventListener('close', () => { URL.revokeObjectURL(this.adresse); $('tirage-image').removeAttribute('src'); });
    this.reinitialiser();
  }

  reinitialiser() { this.orbite = { a: 0, e: 0.16, zoom: 1 }; }

  ouvrir(angle) {
    this.reinitialiser();
    this.orbite.a = angle;
    this.slogan = AFFICHES[Math.floor(Math.random() * AFFICHES.length)];
    $('photo').hidden = false;
    document.body.classList.add('mode-photo');
    this.peindre();
    $('declencheur').focus({ preventScroll: true });
  }
  fermer() {
    if ($('tirage').open) $('tirage').close();
    $('photo').hidden = true;
    document.body.classList.remove('mode-photo');
    this.toile.style.filter = '';
  }

  glisser(dx, dy) {
    this.orbite.a -= dx * 0.007;
    this.orbite.e = Math.min(1.25, Math.max(-0.06, this.orbite.e + dy * 0.005));
  }
  zoomer(f) { this.orbite.zoom = Math.min(2.6, Math.max(0.35, this.orbite.zoom * f)); }

  /** Hauteur de la barre de réglages, hors de l'image. */
  get barre() { return $('photo-barre').offsetHeight; }

  peindre() {
    $('photo-pose').lastElementChild.textContent = POSES_PHOTO[this.pose];
    $('photo-filtre').lastElementChild.textContent = FILTRES[this.filtre].nom;
    $('photo-cadre').lastElementChild.textContent = CADRES[this.cadre].nom;
    this.toile.style.filter = cssFiltre(FILTRES[this.filtre].ops);
    const c = $('cadre'), k = Math.min(devicePixelRatio, 2), l = innerWidth, h = innerHeight - this.barre;
    c.width = l * k; c.height = h * k;
    c.style.height = `${h}px`;
    this.encadrer(c.getContext('2d'), c.width, c.height);
  }
  encadrer(g, l, h) { CADRES[this.cadre].dessin(g, l, h, Math.min(l, h) / 100, { ...this.actions.infos(), slogan: this.slogan }); }

  async prendre() {
    if ($('tirage').open || this.occupe) return;
    this.occupe = true;
    const source = this.actions.capturer(), k = source.width / innerWidth;
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
    c.width = source.width; c.height = Math.round((innerHeight - this.barre) * k);
    g.drawImage(source, 0, 0);
    filtrer(g, c.width, c.height, FILTRES[this.filtre].ops);
    this.encadrer(g, c.width, c.height);
    this.fichier = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92));
    this.occupe = false;
    if (!this.fichier) return;
    this.adresse = URL.createObjectURL(this.fichier);
    $('tirage-image').src = this.adresse;
    $('tirage-note').textContent = '';
    const partage = new File([this.fichier], 'notre-boule.jpg', { type: 'image/jpeg' });
    $('partager').hidden = Boolean(window.claude) || !navigator.canShare?.({ files: [partage] });
    $('garder').hidden = false;
    $('tirage').showModal();
    this.actions.prise();
  }

  async garder() {
    const note = (t) => { $('tirage-note').textContent = t; };
    if (window.claude?.use) { // dans une page Claude, l'enregistrement passe par l'hôte
      this.coffre ??= window.claude.use('downloads');
      const coffre = await this.coffre;
      const secours = () => { $('garder').hidden = true; note('Enregistrement impossible ici : fais un clic droit ou un appui long sur la photo.'); };
      if (!coffre) return secours();
      try { await coffre.save({ filename: 'notre-boule.jpg', data: this.fichier }); note('Photo enregistrée. La gloire est à toi.'); } catch (e) {
        if (e?.code === 'declined') note('Photo non enregistrée.');
        else if (e?.code === 'rate_limited') note('Trop de gloire d\'un coup : réessaie dans un instant.');
        else secours();
      }
      return;
    }
    const a = document.createElement('a');
    a.href = this.adresse; a.download = 'notre-boule.jpg';
    a.click();
    note('Photo envoyée dans tes téléchargements.');
  }
  async partager() {
    try { await navigator.share({ files: [new File([this.fichier], 'notre-boule.jpg', { type: 'image/jpeg' })] }); } catch { /* annulé */ }
  }
}
