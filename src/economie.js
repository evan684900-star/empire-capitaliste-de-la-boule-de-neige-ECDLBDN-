import { CONFIG } from './config.js';

const { vente, ameliorations: A, joueur, boule } = CONFIG;

export const TYPES = ['force', 'pelle', 'bottes'];
export const NIVEAU_MAX = A.force.couts.length;

/** Prix en euros ; bonus = somme des objets ramassés (0,1 = +10 %). */
export const prixBoule = (d, bonus = 0) => Math.round(vente.prixBase * d ** vente.prixExposant * (1 + bonus));
export const tailleMax = (niveau) => A.force.tailleMax[niveau];
export const croissance = (niveau) => boule.croissanceParMetre * A.pelle.multiplicateur ** niveau;
export const vitesse = (niveau) => joueur.vitesse * A.bottes.multiplicateur ** niveau;
/** Coût du prochain niveau, ou null si tout est déjà acheté. */
export const coutSuivant = (type, niveau) => A[type].couts[niveau] ?? null;
