import { CONFIG } from './config.js';
import { TYPES, NIVEAU_MAX, tailleMax, croissance, vitesse, coutSuivant } from './economie.js';
import { BOUTIQUE, MESSAGE_MAX, MESSAGE_REFUS, MESSAGES_TRESOR, MESSAGES_VENTE } from './textes.js';

const $ = (id) => document.getElementById(id);
const nb = (v, min = 0, max = min) => v.toLocaleString('fr-FR', { minimumFractionDigits: min, maximumFractionDigits: max });
export const euros = (v) => `${nb(v)}\u00a0€`;
export function duree(s) {
  s = Math.floor(s);
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
  return `${h ? `${h} h ` : ''}${h || m ? `${m} min ` : ''}${s % 60} s`;
}

const EFFETS = {
  force: (n) => `${nb(tailleMax(n), 0, 1)}\u00a0m`,
  pelle: (n) => `${nb(croissance(n) * 100, 0, 1)}\u00a0cm/m`,
  bottes: (n) => `${nb(vitesse(n), 0, 1)}\u00a0m/s`,
};
const HAUT_PARLEUR = '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/>';
const ICONE_SON = {
  true: `${HAUT_PARLEUR}<path d="M16.5 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/></svg>`,
  false: `${HAUT_PARLEUR}<path d="m17 9.500 5 5m0-5-5 5"/></svg>`,
};

export class Interface {
  constructor(actions) {
    this.argentAffiche = 0;
    this.derniersTextes = new Map();
    this.dernierMessage = -1;
    this.vus = new Set();
    this.articles = {};
    for (const type of TYPES) {
      const el = document.createElement('div');
      el.className = 'article';
      el.innerHTML = `<h3>${BOUTIQUE[type].nom}<span class="niveaux">${'<i></i>'.repeat(NIVEAU_MAX)}</span></h3>
        <p class="effet"></p><button></button>`;
      const bouton = el.querySelector('button');
      bouton.addEventListener('click', () => { actions.acheter(type); bouton.blur(); });
      $('articles').append(el);
      this.articles[type] = el;
    }
    const clic = (id, f) => $(id).addEventListener('click', (e) => { e.currentTarget.blur(); f(); });
    clic('jouer', actions.jouer);
    clic('son', actions.son);
    clic('continuer', actions.continuer);
    clic('recommencer', () => { actions.pause(); $('confirmation').showModal(); });
    clic('annuler', () => $('confirmation').close());
    clic('confirmer', () => { actions.recommencer(); $('confirmation').close(); });
    $('confirmation').addEventListener('close', actions.reprendre); // aussi avec Échap
  }

  texte(id, v) {
    if (this.derniersTextes.get(id) === v) return;
    this.derniersTextes.set(id, v);
    $(id).textContent = v;
  }

  son(actif) {
    $('son').innerHTML = ICONE_SON[actif];
    $('son').setAttribute('aria-label', actif ? 'Couper le son' : 'Activer le son');
  }

  demarrer() { $('accueil').hidden = true; $('hud').hidden = false; }

  maj(jeu, lacet, dt, bourse = 0) {
    const ecart = jeu.argent - this.argentAffiche;
    // Le compteur attend l'arrivée des billets avant de monter.
    if (ecart < 0 || performance.now() > (this.attendre ?? 0)) {
      this.argentAffiche = Math.abs(ecart) < 1 ? jeu.argent : this.argentAffiche + ecart * Math.min(1, dt * 9);
    }
    this.texte('argent', euros(Math.round(this.argentAffiche)));
    this.texte('diametre', nb(jeu.diametre, 2));
    this.texte('maximum', `/ ${nb(jeu.max, 0, 1)}\u00a0m`);
    this.texte('bonus', jeu.bonus > 0 ? `+${nb(jeu.bonus * 100)}\u00a0%` : '');
    $('bonus').hidden = jeu.bonus <= 0;
    $('jauge').style.transform = `scaleX(${(jeu.diametre / jeu.max).toFixed(3)})`;

    const { x, z } = CONFIG.stand.zone;
    const angle = lacet - Math.atan2(x - jeu.x, z - jeu.z);
    $('fleche').firstElementChild.style.transform = `rotate(${angle.toFixed(3)}rad)`;
    const d = Math.max(0, jeu.distanceStand - CONFIG.stand.zone.rayon);
    this.texte('distance', d < 0.5 ? '' : `${nb(Math.ceil(d))} m${bourse > 0 ? ` · ×2 · ${Math.ceil(bourse)} s` : ''}`);
    $('fleche').classList.toggle('bourse', bourse > 0);

    $('fleche').style.opacity = jeu.boutique ? 0 : 1; // au stand, elle ne sert plus

    const alerte = jeu.auMax && !jeu.boutique ? MESSAGE_MAX : '';
    if (alerte !== this.alerte) { this.alerte = alerte; $('alerte').hidden = !alerte; $('alerte').textContent = alerte; }
  }

  boutique(ouverte, jeu) {
    $('boutique').hidden = !ouverte;
    document.body.classList.toggle('boutique-ouverte', ouverte);
    if (!ouverte) return;
    for (const type of TYPES) {
      const n = jeu.niveaux[type], el = this.articles[type], cout = coutSuivant(type, n);
      el.querySelectorAll('.niveaux i').forEach((p, i) => p.classList.toggle('ok', i < n));
      const suite = cout === null ? EFFETS[type](n) : `${EFFETS[type](n).split('\u00a0')[0]} → ${EFFETS[type](n + 1)}`;
      el.querySelector('.effet').textContent = suite;
      const b = el.querySelector('button'), manque = cout === null ? 0 : cout - jeu.argent;
      b.innerHTML = cout === null ? 'Complet' : manque > 0 ? `${euros(cout)}` : `${euros(cout)}`;
      b.setAttribute('aria-disabled', cout === null || manque > 0);
      b.setAttribute('aria-label', cout === null ? `${BOUTIQUE[type].nom} : complet` : `Acheter ${BOUTIQUE[type].nom}, ${euros(cout)}. ${BOUTIQUE[type].effet}`);
    }
  }

  achat(type, jeu) {
    this.boutique(true, jeu);
    this.annoncer(BOUTIQUE[type].slogan);
    const el = this.articles[type];
    el.classList.remove('achete'); void el.offsetWidth; el.classList.add('achete');
  }

  annoncer(texte, titre) {
    const p = document.createElement('p');
    if (titre) { const b = document.createElement('b'); b.textContent = titre; p.append(b); }
    p.append(texte);
    $('annonces').replaceChildren(p);
    clearTimeout(this.minuterie);
    this.minuterie = setTimeout(() => { p.style.opacity = 0; this.minuterie = setTimeout(() => p.remove(), 400); }, 4200);
  }

  vente(prix) {
    let i;
    do i = Math.floor(Math.random() * MESSAGES_VENTE.length); while (i === this.dernierMessage);
    this.dernierMessage = i;
    this.annoncer(MESSAGES_VENTE[i], `+ ${euros(prix)}`);
  }
  refus() { this.annoncer(MESSAGE_REFUS); }

  /** Des billets s'envolent de la boule jusqu'au compteur. */
  billets(depuis, prix) {
    const but = $('argent').getBoundingClientRect();
    const n = Math.min(16, 4 + Math.floor(Math.log2(prix + 1)));
    this.attendre = performance.now() + 750;
    for (let i = 0; i < n; i++) {
      const b = document.createElement('span');
      b.className = 'billet'; b.textContent = '€';
      document.body.append(b);
      const ax = depuis.x + (Math.random() - 0.5) * 220, ay = depuis.y - 40 - Math.random() * 130;
      const t = (x, y, s, r) => `translate(${x}px, ${y}px) scale(${s}) rotate(${r}deg)`;
      const r = Math.random() * 60 - 30;
      b.animate([
        { transform: t(depuis.x, depuis.y, 0.3, 0), easing: 'ease-out' },
        { transform: t(ax, ay, 1.2, r), offset: 0.4, easing: 'ease-in' },
        { transform: t(but.left + 20, but.top + 6, 0.6, r * 3) },
      ], { duration: 800 + i * 45, fill: 'both' }).finished.then(() => {
        b.remove();
        const e = document.querySelector('.etiquette.argent');
        e.classList.remove('gagne'); void e.offsetWidth; e.classList.add('gagne');
      });
    }
  }

  tresor(type, bonus) {
    if (this.vus.has(type)) return; // une explication par sorte d'objet, puis on se tait
    this.vus.add(type);
    this.annoncer(MESSAGES_TRESOR[type], `+${nb(bonus * 100)}\u00a0%`);
  }

  /** ancien : meilleur temps avant cette partie, 0 s'il n'y en a pas. */
  fin(jeu, ancien) {
    $('fin').hidden = false;
    $('fin-temps').textContent = duree(jeu.temps);
    $('fin-record').hidden = !ancien;
    if (ancien) $('fin-record').textContent = jeu.temps < ancien ? 'Nouveau record !' : `Record : ${duree(ancien)}`;
    $('fin-argent').textContent = euros(jeu.argent);
    $('fin-ventes').textContent = nb(jeu.ventes);
    $('annonces').replaceChildren();
    $('hud').hidden = true;
  }
  fermerFin() { $('fin').hidden = true; $('hud').hidden = false; }
}
