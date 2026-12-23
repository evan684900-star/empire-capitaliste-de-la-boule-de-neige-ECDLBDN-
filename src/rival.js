import { CONFIG } from './config.js';

const R = CONFIG.rival, S = CONFIG.stand;
const borne = (v, a, b) => Math.min(b, Math.max(a, v));
const hasard = (a, b) => a + Math.random() * (b - a);

/**
 * Le concurrent : il roule sa propre boule dans le jardin. Il ne bloque jamais le joueur.
 * Mêmes champs que Jeu (x, z, jx, jz, diametre, vitesse), pour réutiliser Boule et Bonhomme.
 */
export class Rival {
  constructor(neige, obstacles, ev = {}) {
    Object.assign(this, { neige, obstacles, ev });
    this.reinitialiser();
  }

  reinitialiser() {
    this.etat = 'absent'; // absent | roule | fuit
    this.attente = R.arrivee;
    this.x = this.z = this.jx = this.jz = this.cap = 0;
    this.vitesse = this.dx = this.dz = 0;
    this.diametre = 0.3;
    this.dernierRefus = -Infinity;
  }

  get rayon() { return this.diametre / 2; }

  libre(x, z) {
    return Math.hypot(x - S.zone.x, z - S.zone.z) > 7
      && this.obstacles.every((o) => Math.hypot(x - o.x, z - o.z) > o.r + this.rayon + 0.8);
  }

  choisirBut(jeu, loin = 0) {
    for (let i = 0; i < 30; i++) {
      const x = hasard(-1, 1) * (jeu.demi - 4), z = hasard(-1, 1) * (jeu.demi - 4);
      if (this.libre(x, z) && Math.hypot(x - jeu.x, z - jeu.z) > loin) return { x, z };
    }
    return { x: 0, z: 10 };
  }

  pas(dt, jeu) {
    if (this.etat === 'absent') {
      if (jeu.niveaux.force > 0) this.attente -= dt; // il laisse le joueur apprendre d'abord
      if (this.attente > 0) return;
      this.diametre = 0.3;
      const p = this.choisirBut(jeu, 14);
      this.x = p.x; this.z = p.z;
      this.but = this.choisirBut(jeu);
      this.etat = 'roule';
      this.ev.arrivee?.();
    }

    const fuite = this.etat === 'fuit';
    if (fuite) {
      this.attente -= dt;
      if (this.attente <= 0) { this.etat = 'absent'; this.attente = R.retour; this.ev.depart?.(this.jx, this.jz); return; }
      this.cap = Math.atan2(this.jx - jeu.x, this.jz - jeu.z) + Math.sin(this.attente * 5) * 0.3;
    } else {
      const vise = Math.atan2(this.but.x - this.x, this.but.z - this.z);
      const ecart = Math.atan2(Math.sin(vise - this.cap), Math.cos(vise - this.cap));
      this.cap += borne(ecart, -2.6 * dt, 2.6 * dt);
    }

    this.vitesse = fuite ? R.vitesseFuite : R.vitesse;
    const ax = this.x, az = this.z, r = fuite ? 0.3 : this.rayon;
    this.x += Math.sin(this.cap) * this.vitesse * dt;
    this.z += Math.cos(this.cap) * this.vitesse * dt;
    for (const o of this.obstacles) {
      const dx = this.x - o.x, dz = this.z - o.z, d = Math.hypot(dx, dz) || 1e-4, min = r + o.r;
      if (d < min) { this.x = o.x + (dx / d) * min; this.z = o.z + (dz / d) * min; }
    }
    this.x = borne(this.x, r - jeu.demi, jeu.demi - r);
    this.z = borne(this.z, r - jeu.demi, jeu.demi - r);
    this.dx = this.x - ax; this.dz = this.z - az;

    const ecart = fuite ? 0.05 : this.rayon + CONFIG.joueur.rayon + 0.42 * Math.max(0, 1 - this.diametre);
    this.jx = this.x - Math.sin(this.cap) * ecart;
    this.jz = this.z - Math.cos(this.cap) * ecart;
    if (fuite) return;

    const distance = Math.hypot(this.dx, this.dz);
    const max = borne(jeu.max * R.tailleRelative, 0.45, jeu.fini ? R.tailleMaxActe2 : R.tailleMax);
    if (this.diametre < max) {
      this.diametre += (R.croissance / (1 + CONFIG.boule.frein * this.diametre)) * (jeu.fini ? 3 : 1) * distance * this.neige.fraicheur(this.x, this.z, Math.sin(this.cap), Math.cos(this.cap), this.rayon);
    }
    this.neige.vider(this.x, this.z, this.rayon);
    this.bloque = distance < this.vitesse * dt * 0.4 ? (this.bloque ?? 0) + dt : 0;
    if (this.bloque > 0.5 || Math.hypot(this.but.x - this.x, this.but.z - this.z) < 1 + this.rayon) {
      this.bloque = 0;
      this.but = this.choisirBut(jeu);
    }
    this.rencontre(jeu);
  }

  rencontre(jeu) {
    const dx = this.x - jeu.x, dz = this.z - jeu.z, d = Math.hypot(dx, dz) || 1e-4;
    if (d >= this.rayon + jeu.rayon) return;
    if (jeu.diametre > this.diametre) {
      jeu.bonus += R.bonus;
      this.ev.absorbe?.(this.x, this.z);
      this.x = this.jx; this.z = this.jz;
      this.etat = 'fuit';
      this.attente = 3.5;
      return;
    }
    // Plus gros que nous : il s'écarte et repart ailleurs, sans jamais gêner le joueur.
    const min = this.rayon + jeu.rayon;
    this.x = jeu.x + (dx / d) * min;
    this.z = jeu.z + (dz / d) * min;
    this.but = { x: borne(this.x + (dx / d) * 12, 4 - jeu.demi, jeu.demi - 4), z: borne(this.z + (dz / d) * 12, 4 - jeu.demi, jeu.demi - 4) };
    if (jeu.temps - this.dernierRefus > 12) { this.dernierRefus = jeu.temps; this.ev.tropGros?.(); }
  }
}
