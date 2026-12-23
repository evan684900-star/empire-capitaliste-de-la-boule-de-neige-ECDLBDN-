import { CONFIG } from './config.js';

const { vente, ameliorations: A, joueur, boule } = CONFIG;

export const TYPES = ['force', 'pelle', 'bottes'];
export const NIVEAUX_ACTE1 = A.niveauxActe1;
export const NIVEAU_MAX = A.force.couts.length;
const palier = (base, a, n) => base * a.multiplicateur ** Math.min(n, NIVEAUX_ACTE1) * a.multiplicateurActe2 ** Math.max(0, n - NIVEAUX_ACTE1);

/** Prix en euros ; bonus = somme des objets ramassés (0,1 = +10 %). */
export const prixBoule = (d, bonus = 0) => Math.round(vente.prixBase * d ** vente.prixExposant * (1 + bonus));
export const tailleMax = (niveau) => A.force.tailleMax[niveau];
/** Mètres de diamètre gagnés par mètre roulé, pour une boule de diamètre d. */
export const croissance = (niveau, d = 0) => palier(boule.croissanceParMetre, A.pelle, niveau) / (1 + boule.frein * d);
/** Distance à rouler sur neige fraîche pour atteindre le diamètre d. */
export const distancePour = (d, niveau) => (d - boule.diametreDepart + (boule.frein / 2) * (d * d - boule.diametreDepart ** 2)) / croissance(niveau);
export const vitesse = (niveau) => palier(joueur.vitesse, A.bottes, niveau);
/** Coût du prochain niveau, ou null si tout est déjà acheté. */
export const coutSuivant = (type, niveau) => A[type].couts[niveau] ?? null;
