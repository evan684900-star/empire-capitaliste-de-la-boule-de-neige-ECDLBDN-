import { CONFIG } from './config.js';
import { TYPES, NIVEAU_MAX } from './economie.js';

const { cle } = CONFIG.sauvegarde;
const nombre = (v) => (Number.isFinite(v) && v >= 0 ? v : 0);

/** Lit la partie en se méfiant de tout : données absentes, abîmées ou stockage bloqué. */
export function charger() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(cle)) ?? {}; } catch { /* partie neuve */ }
  return {
    argent: Math.round(nombre(s.argent)),
    niveaux: Object.fromEntries(TYPES.map((t) => [t, Math.min(NIVEAU_MAX, Math.floor(nombre(s.niveaux?.[t])))])),
    temps: nombre(s.temps),
    ventes: Math.floor(nombre(s.ventes)),
    fini: s.fini === true,
    empire: s.empire === true,
    diametre: nombre(s.diametre),
    record: nombre(s.record), // meilleur temps, survit à « recommencer »
    son: s.son !== false,
    carriere: s, // succès, tenues, mission : vérifiés par Carriere
  };
}

export function enregistrer(donnees) {
  try { localStorage.setItem(cle, JSON.stringify(donnees)); } catch { /* navigation privée : tant pis */ }
}
