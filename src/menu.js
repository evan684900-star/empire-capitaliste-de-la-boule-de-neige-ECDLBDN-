import * as THREE from 'three';
import { Bonhomme } from './bonhomme.js';
import { EMPLACEMENTS, VITRINE, piece } from './gardeRobe.js';
import { SUCCES } from './succes.js';
import { texteMission, TYPES_MISSION } from './missions.js';
import { euros } from './interface.js';

const $ = (id) => document.getElementById(id);
const el = (balise, classe, texte) => { const e = document.createElement(balise); if (classe) e.className = classe; if (texte !== undefined) e.textContent = texte; return e; };
const COTE = 132;
// Cadrage des vignettes : hauteur visée, distance, angle
const CADRAGE = { tete: [1.12, 1.75, 0.45], manteau: [0.58, 2.35, 0.4], visage: [0.92, 1.15, 0.4], cou: [0.74, 1.35, 0.35], dos: [0.72, 2.6, 2.6] };

/** Petit studio qui photographie chaque pièce une seule fois, à la demande. */
class Vignettes {
  faites = new Map();
  dessiner(p) {
    if (this.faites.has(p.id)) return this.faites.get(p.id);
    if (!this.rendu) {
      this.rendu = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      this.rendu.setSize(COTE, COTE);
      this.rendu.toneMapping = THREE.NeutralToneMapping;
      this.scene = new THREE.Scene();
      const soleil = new THREE.DirectionalLight('#fff1dc', 2.6);
      soleil.position.set(2, 3, 3);
      this.scene.add(new THREE.HemisphereLight('#ffffff', '#b98a7a', 2), soleil);
      this.modele = new Bonhomme();
      this.modele.pose = 'repos';
      this.scene.add(this.modele.groupe);
      this.cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
    }
    this.modele.habiller({ tete: 'teteNue', cou: 'couNu', [p.place]: p.id });
    const [y, d, a] = CADRAGE[p.place];
    this.modele.poser({ jx: 0, jz: 0 }, 0, a);
    this.cam.position.set(0, y + 0.12, d);
    this.cam.lookAt(0, y, 0);
    this.rendu.render(this.scene, this.cam);
    const c = document.createElement('canvas');
    c.width = c.height = COTE;
    c.getContext('2d').drawImage(this.rendu.domElement, 0, 0, COTE, COTE);
    this.faites.set(p.id, c);
    return c;
  }
  liberer() { this.rendu?.dispose(); this.rendu?.forceContextLoss(); this.rendu = null; }
}

/** Panneau unique : tenues, missions, succès, et les boutons photo et recommencer. */
export class Menu {
  /** @param actions { essayer(tenue), acheter(id), porter(id), changerMission(), refus() } */
  constructor(carriere, jeu, actions) {
    Object.assign(this, { carriere, jeu, actions });
    this.vignettes = new Vignettes();
    this.onglet = 'tenues';
    this.place = 'tete';
    this.choix = null;
    this.vus = new Set(carriere.succes);

    for (const b of document.querySelectorAll('#onglets button')) b.addEventListener('click', () => { this.onglet = b.dataset.onglet; this.peindre(); });
    for (const [place, nom] of Object.entries(EMPLACEMENTS)) {
      const b = el('button', '', nom);
      b.addEventListener('click', () => { this.place = place; this.choisir(null); $('pieces').scrollTop = 0; });
      b.dataset.place = place;
      $('places').append(b);
    }
    $('hasard').addEventListener('click', () => this.auHasard());
    $('piece-action').addEventListener('click', () => this.valider());
    $('changer-mission').addEventListener('click', () => { actions.changerMission(); this.peindre(); });
  }

  ouvrir(onglet = this.onglet) {
    this.onglet = onglet;
    this.choix = null;
    $('menu').hidden = false;
    document.body.classList.add('menu-ouvert');
    this.peindre();
    $('fermer-menu').focus({ preventScroll: true });
  }
  fermer() {
    $('menu').hidden = true;
    document.body.classList.remove('menu-ouvert');
    this.vignettes.liberer();
  }

  /** Place prise par le panneau, pour décaler la caméra : { x, y } en pixels. */
  get emprise() {
    const r = $('menu').getBoundingClientRect();
    return r.width > innerWidth * 0.8 ? { x: 0, y: innerHeight - r.top } : { x: innerWidth - r.left, y: 0 };
  }

  peindre() {
    for (const b of document.querySelectorAll('#onglets button')) b.setAttribute('aria-pressed', b.dataset.onglet === this.onglet);
    for (const o of ['tenues', 'missions', 'succes']) $(`page-${o}`).hidden = o !== this.onglet;
    if (this.onglet === 'tenues') this.peindreTenues();
    if (this.onglet === 'missions') this.peindreMission();
    if (this.onglet === 'succes') this.peindreSucces();
  }

  // --- Tenues
  peindreTenues() {
    const { pieces, tenue } = this.carriere;
    for (const b of $('places').children) b.setAttribute('aria-pressed', b.dataset.place === this.place);
    if (this.placePeinte !== this.place) {
      this.placePeinte = this.place;
      $('pieces').replaceChildren(...VITRINE.filter((p) => p.place === this.place).map((p) => {
        const b = el('button', 'piece');
        b.dataset.id = p.id;
        b.append(this.vignettes.dessiner(p), el('span'));
        b.addEventListener('click', () => this.choisir(p.id));
        return b;
      }));
    }
    for (const b of $('pieces').children) {
      const p = piece(b.dataset.id), a = pieces.has(p.id), porte = tenue[p.place] === p.id;
      const etat = porte ? 'Sur toi' : a ? 'À toi' : p.succes ? 'Succès' : euros(p.prix);
      b.classList.toggle('verrou', !a);
      b.classList.toggle('portee', porte);
      b.setAttribute('aria-pressed', this.choix ? this.choix === p.id : porte);
      b.setAttribute('aria-label', `${p.nom}, ${etat}`);
      b.lastElementChild.textContent = etat;
    }
    const p = piece(this.choix ?? tenue[this.place]), a = pieces.has(p.id);
    $('piece-nom').textContent = p.nom;
    $('piece-note').textContent = a ? 'À toi. Le peuple est prié d\'admirer.' : p.succes ? `À gagner : ${SUCCES[p.succes].texte}` : 'Essayage gratuit. La suite, non.';
    const bouton = $('piece-action');
    bouton.hidden = a || Boolean(p.succes);
    bouton.textContent = `Acheter ${euros(p.prix)}`;
    bouton.setAttribute('aria-disabled', this.jeu.argent < p.prix);
  }

  choisir(id) {
    this.choix = id;
    if (id && this.carriere.pieces.has(id)) { this.actions.porter(id); this.choix = null; }
    // Une pièce non achetée est seulement essayée : fermer le menu la rend au vestiaire.
    this.actions.essayer(this.choix ? { ...this.carriere.tenue, [this.place]: this.choix } : this.carriere.tenue);
    this.peindre();
  }
  valider() {
    if (!this.choix) return;
    if (!this.actions.acheter(this.choix)) { this.actions.refus(); return; }
    this.choisir(this.choix);
  }
  auHasard() {
    for (const place of Object.keys(EMPLACEMENTS)) {
      const miennes = VITRINE.filter((p) => p.place === place && this.carriere.pieces.has(p.id));
      this.carriere.porter(miennes[Math.floor(Math.random() * miennes.length)].id);
    }
    this.choisir(null);
  }

  // --- Missions
  peindreMission() {
    const m = this.carriere.mission;
    $('mission-titre').textContent = m ? texteMission(m) : 'Vends d\'abord NOTRE première boule. Le Parti t\'observe.';
    $('mission-prime').textContent = m ? `Récompense : notre estime. Et ${euros(m.prime)}.` : '';
    $('mission-avance').textContent = m && m.but > 1 ? `${Math.floor(m.fait)} sur ${m.but}` : m && TYPES_MISSION[m.type].chrono ? 'Le chronomètre repart à chaque nouvelle boule.' : '';
    $('changer-mission').hidden = !m;
    const n = this.carriere.stats.missions;
    $('mission-total').textContent = n ? `${n} mission${n > 1 ? 's' : ''} accomplie${n > 1 ? 's' : ''} pour la cause (la tienne).` : 'Aucune mission accomplie. Le Parti est patient, mais il note.';
  }

  // --- Succès
  peindreSucces() {
    const c = this.carriere, tous = Object.entries(SUCCES);
    $('succes-total').textContent = `${c.succes.size} sur ${tous.length}`;
    $('succes-jauge').style.transform = `scaleX(${c.succes.size / tous.length})`;
    $('succes-liste').replaceChildren(...tous.sort((a, b) => c.succes.has(b[0]) - c.succes.has(a[0])).map(([id, s]) => {
      const fait = c.succes.has(id), li = el('li', fait ? 'fait' : ''), avance = !fait && s.avance?.(c.stats), cadeau = VITRINE.find((p) => p.succes === id);
      li.append(el('b', '', s.nom), el('p', '', s.texte));
      if (cadeau) li.append(el('em', '', `${fait ? 'Tenue gagnée' : 'Tenue à gagner'} : ${cadeau.nom}`));
      if (avance && avance[1] > 1) li.append(el('small', '', `${Math.floor(avance[0]).toLocaleString('fr-FR')} / ${avance[1].toLocaleString('fr-FR')}`));
      return li;
    }));
  }
}
