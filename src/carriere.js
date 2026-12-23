import { CONFIG } from './config.js';
import { DEFAUT, VITRINE, piece, tenueValide } from './gardeRobe.js';
import { TYPES_MISSION, missionValide, tirerMission } from './missions.js';
import { STATS, SUCCES } from './succes.js';

/** Statistiques, succès, mission et garde-robe. Aucun affichage ici ; tout survit à « recommencer », sauf la mission. */
export class Carriere {
  /** @param ev rappels { succes(id), mission(mission) } */
  constructor(jeu, sauvegarde, ev = {}) {
    this.jeu = jeu;
    this.ev = ev;
    const s = { ...sauvegarde };
    // Partie commencée avant les succès : on reprend ce qu'on sait d'elle.
    s.stats ??= { ventes: s.ventes };
    if (!s.succes && s.fini === true) s.succes = ['victoire'];
    this.stats = Object.fromEntries(STATS.map((n) => [n, Number.isFinite(s.stats?.[n]) && s.stats[n] > 0 ? s.stats[n] : 0]));
    this.succes = new Set((Array.isArray(s.succes) ? s.succes : []).filter((id) => Object.hasOwn(SUCCES, id)));
    this.pieces = new Set([...Object.values(DEFAUT), ...(Array.isArray(s.pieces) ? s.pieces : []).filter((id) => piece(id) && !piece(id).cache)]);
    for (const p of VITRINE) if (p.succes && this.succes.has(p.succes)) this.pieces.add(p.id);
    this.tenue = tenueValide(s.tenue);
    for (const place of Object.keys(DEFAUT)) if (!this.pieces.has(this.tenue[place])) this.tenue[place] = DEFAUT[place];
    this.mission = missionValide(s.mission);
    this.nouvelleBoule();
    this.repos = 0;
  }

  nouvelleBoule() { this.debut = this.jeu.temps; this.chocs = this.bonshommes = 0; }
  recommencer() { this.mission = null; this.repos = 0; this.nouvelleBoule(); }

  /** Secondes écoulées sur une mission chronométrée, sinon null. */
  get chrono() { return this.mission && TYPES_MISSION[this.mission.type].chrono ? this.jeu.temps - this.debut : null; }

  noter(e, donnees = {}) {
    const s = this.stats, v = { ...donnees };
    if (e === 'vente') { s.ventes++; v.duree = this.jeu.temps - this.debut; v.chocs = this.chocs; v.temps = this.jeu.temps; this.nouvelleBoule(); }
    if (e === 'ramasse') { s.objets++; if (v.type === 'bonhomme') this.bonshommes++; v.bonshommes = this.bonshommes; }
    if (e === 'choc') { this.chocs++; if (v.sapin) s.sapins++; }
    if (e === 'avale') { if (v.genre === 'sapin') s.foret++; if (v.genre === 'maison') s.maisons++; }
    if (e === 'absorbe') s.absorptions++;
    if (e === 'distance') { s.distance += v.d; this.repos = 0; }
    if (e === 'photo') s.photos++;
    if (e === 'repos') { this.repos += v.dt; v.duree = this.repos; }

    this.avancer(e, v);
    this.verifier(e, v);
    if (!this.mission && this.jeu.ventes >= CONFIG.missions.premiere && e === 'vente') this.changerMission();
  }

  avancer(e, v) {
    const m = this.mission;
    if (!m) return;
    const gain = Number(TYPES_MISSION[m.type].suivre(m, e, v));
    if (!gain) return;
    m.fait = Math.min(m.but, m.fait + gain);
    if (m.fait < m.but) return;
    this.jeu.argent += m.prime;
    this.stats.missions++;
    this.changerMission();
    this.ev.mission?.(m);
  }

  changerMission() { this.mission = tirerMission(this.jeu.niveaux, this.mission?.type); }

  verifier(e, v) {
    v.argent = this.jeu.argent;
    v.niveaux = this.jeu.niveaux;
    v.pieces = this.pieces.size;
    for (const [id, x] of Object.entries(SUCCES)) {
      if (this.succes.has(id) || !x.quand(this.stats, e, v)) continue;
      this.succes.add(id);
      const cadeau = VITRINE.find((p) => p.succes === id);
      if (cadeau) this.pieces.add(cadeau.id);
      this.ev.succes?.(id, cadeau);
    }
  }

  /** Achète une pièce ; faux si elle est déjà là, réservée à un succès, ou trop chère. */
  acheter(id) {
    const p = piece(id);
    if (!p || p.cache || p.succes || this.pieces.has(id) || this.jeu.argent < p.prix) return false;
    this.jeu.argent -= p.prix;
    this.pieces.add(id);
    this.porter(id);
    this.noter('tenue');
    return true;
  }
  porter(id) { if (this.pieces.has(id)) this.tenue = { ...this.tenue, [piece(id).place]: id }; }

  exporter() {
    return { stats: { ...this.stats }, succes: [...this.succes], pieces: [...this.pieces], tenue: { ...this.tenue }, mission: this.mission };
  }
}
