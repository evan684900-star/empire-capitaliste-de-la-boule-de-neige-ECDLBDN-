import { CONFIG } from './config.js';
import { prixBoule, tailleMax, distancePour, vitesse } from './economie.js';

const M = CONFIG.missions;
const hasard = (a, b) => a + Math.random() * (b - a);
const entier = (a, b) => Math.floor(hasard(a, b + 1));
const m = (v) => `${v.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}\u00a0m`;
const dixieme = (v) => Math.round(v * 10) / 10;
/** Montant rond : 10, 45, 380, 1 250… */
function rond(v) { const p = v < 100 ? 5 : v < 1000 ? 10 : v < 10000 ? 50 : 500; return Math.max(M.recompenseMin, Math.round(v / p) * p); }

/**
 * creer(niveaux) → { but, … } ; suivre(mission, evenement, donnees) → progression gagnée ;
 * coef : difficulté, multiplie la récompense ; force : niveau de Force nécessaire.
 */
export const TYPES_MISSION = {
  taille: {
    coef: 1,
    creer: (n) => ({ but: 1, d: dixieme(tailleMax(n.force) * hasard(0.75, 0.95)) }),
    texte: (x) => `Livre NOTRE boule à ${m(x.d)} ou plus`,
    suivre: (x, e, v) => e === 'vente' && v.diametre >= x.d - 0.005,
  },
  chrono: {
    coef: 1.3,
    creer(n) {
      const d = dixieme(tailleMax(n.force) * hasard(0.6, 0.8));
      const ideal = distancePour(d, n.pelle) / vitesse(n.bottes);
      return { but: 1, d, s: Math.ceil((ideal * M.margeChrono + 14) / 5) * 5 };
    },
    texte: (x) => `Livre NOTRE boule à ${m(x.d)} en moins de ${x.s}\u00a0s`,
    suivre: (x, e, v) => e === 'vente' && v.diametre >= x.d - 0.005 && v.duree <= x.s,
    chrono: true,
  },
  delicat: {
    coef: 1.2,
    creer: (n) => ({ but: 1, d: dixieme(tailleMax(n.force) * hasard(0.6, 0.8)) }),
    texte: (x) => `Livre NOTRE boule à ${m(x.d)} sans rien percuter`,
    suivre: (x, e, v) => e === 'vente' && v.diametre >= x.d - 0.005 && v.chocs === 0,
  },
  ventes: {
    coef: 1.2,
    creer: () => ({ but: entier(2, 4) }),
    texte: (x) => `Vends NOTRE boule ${x.but} fois`,
    suivre: (x, e) => e === 'vente',
  },
  objets: {
    coef: 0.8,
    creer: () => ({ but: entier(3, 6) }),
    texte: (x) => `Réquisitionne ${x.but} objets pour NOTRE boule`,
    suivre: (x, e) => e === 'ramasse',
  },
  distance: {
    coef: 0.8,
    creer: () => ({ but: entier(3, 6) * 50 }),
    texte: (x) => `Roule NOTRE boule sur ${x.but}\u00a0m`,
    suivre: (x, e, v) => (e === 'distance' ? v.d : 0),
  },
  sapins: {
    coef: 0.7,
    creer: () => ({ but: entier(2, 4) }),
    texte: (x) => `Secoue ${x.but} sapins improductifs`,
    suivre: (x, e, v) => (e === 'choc' && v.sapin) || (e === 'avale' && v.genre === 'sapin'),
  },
  bonus: {
    coef: 1.2, force: 1,
    creer: () => ({ but: 1, p: entier(2, 5) * 10 }),
    texte: (x) => `Vends NOTRE boule avec +${x.p}\u00a0% de bonus`,
    suivre: (x, e, v) => e === 'vente' && v.bonus * 100 >= x.p - 0.5,
  },
  rival: {
    coef: 1.3, force: 1,
    creer: () => ({ but: 1 }),
    texte: () => 'Absorbe le concurrent',
    suivre: (x, e) => e === 'absorbe',
  },
  expropriation: {
    coef: 1.1, force: 6,
    creer: () => ({ but: entier(4, 10) * 2 }),
    texte: (x) => `Exproprie ${x.but} choses pour NOTRE boule`,
    suivre: (x, e) => e === 'avale',
  },
  immobilier: {
    coef: 1.3, force: 7,
    creer: () => ({ but: entier(2, 4) }),
    texte: (x) => `Rase ${x.but} maisons. Pour le bien commun`,
    suivre: (x, e, v) => e === 'avale' && v.genre === 'maison',
  },
  bourse: {
    coef: 1.2, force: 1,
    creer: () => ({ but: 1 }),
    texte: () => 'Vends NOTRE boule quand le prix double',
    suivre: (x, e, v) => e === 'vente' && v.bourse,
  },
};

/** Tire une mission adaptée au niveau, différente de la précédente. */
export function tirerMission(niveaux, sauf) {
  const possibles = Object.keys(TYPES_MISSION).filter((t) => t !== sauf && (TYPES_MISSION[t].force ?? 0) <= niveaux.force);
  const type = possibles[Math.floor(Math.random() * possibles.length)], T = TYPES_MISSION[type];
  return { type, fait: 0, ...T.creer(niveaux), prime: rond(prixBoule(tailleMax(niveaux.force)) * M.recompense * T.coef) };
}

export const texteMission = (x) => TYPES_MISSION[x.type].texte(x);

/** Une mission lue dans la sauvegarde est-elle utilisable ? */
export function missionValide(x) {
  if (!x || !Object.hasOwn(TYPES_MISSION, x.type)) return null;
  const ok = ['but', 'fait', 'prime', ...Object.keys(TYPES_MISSION[x.type].creer({ force: 1, pelle: 0, bottes: 0 }))].every((c) => Number.isFinite(x[c]) && x[c] >= 0);
  return ok ? x : null;
}
