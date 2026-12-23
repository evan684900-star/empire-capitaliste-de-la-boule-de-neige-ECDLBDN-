import { CONFIG } from './config.js';
import { TYPES, NIVEAU_MAX, NIVEAUX_ACTE1, prixBoule, tailleMax, croissance, vitesse, coutSuivant } from './economie.js';

const { boule: B, joueur: J, stand: S, jardin, depart, victoire, acte2, tresors: T } = CONFIG;
const borne = (v, a, b) => Math.min(b, Math.max(a, v));
const ecartAngle = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/** Simulation pure : positions, collisions, croissance, argent. Aucun rendu ici. */
export class Jeu {
  /**
   * @param neige grille { fraicheur(x, z, dx, dz, rayon), vider(x, z, rayon) }
   * @param obstacles cercles { x, z, r }
   * @param ev rappels { vente, max, refus, boutique, achat, choc, ramasse, avale, rend }
   * @param proies ce que la boule peut avaler à l'Acte II : { x, z, tailleMin, bonus, obstacles }
   */
  constructor(neige, obstacles, ev = {}, proies = []) {
    this.neige = neige;
    this.obstacles = obstacles;
    this.proies = proies;
    this.ev = ev;
    this.reinitialiser();
  }

  reinitialiser(sauvegarde = null) {
    this.argent = sauvegarde?.argent ?? 0;
    this.niveaux = { force: 0, pelle: 0, bottes: 0, ...sauvegarde?.niveaux };
    this.temps = sauvegarde?.temps ?? 0;
    this.ventes = sauvegarde?.ventes ?? 0;
    this.fini = sauvegarde?.fini ?? false; // la boule de 6 m est vendue : Acte II
    this.empire = sauvegarde?.empire ?? false; // celle de 20 m aussi
    for (const p of this.proies) if (p.attente > 0) this.rendre(p);
    this.diametre = borne(sauvegarde?.diametre ?? B.diametreDepart, B.diametreDepart, this.max);
    this.x = depart.x;
    this.z = depart.z;
    this.cap = depart.cap;
    this.vitesse = 0;
    this.dx = this.dz = 0; // déplacement réel du dernier pas
    this.fraicheur = 0;
    this.bonus = 0;
    this.facteur = 1; // multiplié par les décrets
    this.semer();
    this.pret = true; // faux tant qu'on n'est pas ressorti de la zone après une vente
    this.derniereVente = this.dernierChoc = -Infinity;
    this.bloque = false;
    this.boutique = false;
    this.auMax = false;
    this.placerJoueur();
  }

  get rayon() { return this.diametre / 2; }
  get max() { return tailleMax(this.niveaux.force); }
  get demi() { return (this.fini ? acte2.taille : jardin.taille) / 2; }
  /** Dernier niveau d'amélioration ouvert à l'achat. */
  get plafond() { return this.fini ? NIVEAU_MAX : NIVEAUX_ACTE1; }
  get distanceStand() { return Math.hypot(this.x - S.zone.x, this.z - S.zone.z); }

  /** Distance entre le centre de la boule et le bonhomme. */
  get ecart() { return this.rayon + J.rayon + 0.42 * Math.max(0, 1 - this.diametre); }

  placerJoueur() {
    // Petite boule : le bonhomme se décale un peu de côté pour ne pas la cacher.
    const a = this.cap + 0.95 * Math.max(0, 1 - this.diametre / 0.9);
    this.jx = this.x - Math.sin(a) * this.ecart;
    this.jz = this.z - Math.cos(a) * this.ecart;
  }

  /** Disperse les objets à ramasser dans les endroits libres du jardin. */
  semer() {
    this.objets ??= Object.entries(T.types).flatMap(([type, t]) => Array.from({ length: t.nombre }, () => ({ type })));
    for (const o of this.objets) this.poser(o);
  }

  poser(o) {
    o.attente = 0;
    for (let essai = 0; essai < 40; essai++) {
      o.x = (Math.random() * 2 - 1) * (this.demi - 3.5);
      o.z = (Math.random() * 2 - 1) * (this.demi - 3.5);
      const libre = Math.hypot(o.x - S.zone.x, o.z - S.zone.z) > 6.5 && Math.hypot(o.x - this.x, o.z - this.z) > this.rayon + 3
        && this.obstacles.every((b) => Math.hypot(o.x - b.x, o.z - b.z) > b.r + 1.5);
      if (libre) return;
    }
  }

  /** Acte II : tout ce qui est assez petit et touche la boule y reste collé. */
  avaler(dt) {
    if (!this.fini) return;
    for (const p of this.proies) {
      if (p.attente > 0) {
        p.attente -= dt;
        if (p.attente > 0) continue;
        if (Math.hypot(p.x - this.x, p.z - this.z) < this.rayon + p.r + 9) p.attente = 1; // pas sous le nez du joueur
        else this.rendre(p);
      } else if (this.diametre >= p.tailleMin && p.obstacles.some((o) => Math.hypot(o.x - this.x, o.z - this.z) < this.rayon + o.r + 0.15)) {
        p.attente = acte2.retour;
        for (const o of p.obstacles) { o.vraiX = o.x; o.x = 1e6; } // hors du monde, le temps d'être reconstruit
        this.bonus += p.bonus;
        this.ev.avale?.(p);
      }
    }
  }
  rendre(p) {
    p.attente = 0;
    for (const o of p.obstacles) o.x = o.vraiX;
    this.ev.rend?.(p);
  }

  ramasser(dt) {
    for (const o of this.objets) {
      if (o.attente > 0) { o.attente -= dt; if (o.attente <= 0) this.poser(o); continue; }
      const t = T.types[o.type], dx = o.x - this.x, dz = o.z - this.z, min = this.rayon + t.rayon, d2 = dx * dx + dz * dz;
      if (d2 >= min * min) continue;
      if (this.diametre >= t.tailleMin) {
        this.bonus += t.bonus;
        o.attente = T.retour;
        this.ev.ramasse?.(o, t.bonus);
      } else { // encore trop petite : la boule le pousse de côté
        const d = Math.sqrt(d2) || 1e-4;
        o.x = borne(this.x + (dx / d) * min, 1 - this.demi, this.demi - 1);
        o.z = borne(this.z + (dz / d) * min, 1 - this.demi, this.demi - 1);
      }
    }
  }

  /** Avance d'un pas. (dirX, dirZ) : direction voulue dans le monde, norme ≤ 1. */
  pas(dt, dirX, dirZ) {
    this.temps += dt;
    const force = Math.min(1, Math.hypot(dirX, dirZ));
    let cible = 0;
    if (force > 0.08) {
      const ecart = ecartAngle(this.cap, Math.atan2(dirX, dirZ));
      const virage = J.virage / (1 + J.virageLourdeur * this.diametre);
      this.cap += borne(ecart, -virage * dt, virage * dt);
      // On ralentit dans les demi-tours pour garder des virages serrés.
      cible = vitesse(this.niveaux.bottes) * force * Math.max(0.25, Math.cos(ecart));
    }
    this.vitesse += (cible - this.vitesse) * (1 - Math.exp(-J.acceleration * dt));
    if (this.vitesse < 0.01) this.vitesse = 0;

    const ax = this.x, az = this.z;
    this.x += Math.sin(this.cap) * this.vitesse * dt;
    this.z += Math.cos(this.cap) * this.vitesse * dt;
    this.avaler(dt);
    this.collisions();
    this.dx = this.x - ax;
    this.dz = this.z - az;

    // Choc : lancée, la boule vient d'être arrêtée net par un obstacle.
    const bloque = this.vitesse > 1.5 && Math.hypot(this.dx, this.dz) < this.vitesse * dt * 0.45;
    if (bloque && !this.bloque && this.temps - this.dernierChoc > 0.7) {
      this.dernierChoc = this.temps;
      this.ev.choc?.({ x: this.x + Math.sin(this.cap) * this.rayon, z: this.z + Math.cos(this.cap) * this.rayon });
    }
    this.bloque = bloque;

    this.grossir(Math.min(Math.hypot(this.dx, this.dz), this.vitesse * dt));
    this.neige.vider(this.x, this.z, this.rayon);
    this.ramasser(dt);
    this.gererStand();
  }

  collisions() {
    for (let i = 0; i < 4; i++) {
      this.x = borne(this.x, -this.demi + this.rayon, this.demi - this.rayon);
      this.z = borne(this.z, -this.demi + this.rayon, this.demi - this.rayon);
      let touche = this.repousser(this.x, this.z, this.rayon);
      this.placerJoueur();
      // Le bonhomme et la boule sont solidaires : ce qui repousse l'un repousse l'autre.
      const px = borne(this.jx, -this.demi + J.rayon, this.demi - J.rayon) - this.jx;
      const pz = borne(this.jz, -this.demi + J.rayon, this.demi - J.rayon) - this.jz;
      if (px || pz) { this.x += px; this.z += pz; this.placerJoueur(); touche = true; }
      if (this.repousser(this.jx, this.jz, J.rayon)) { this.placerJoueur(); touche = true; }
      if (!touche) break;
    }
  }

  repousser(x, z, r) {
    let touche = false;
    for (const o of this.obstacles) {
      const dx = x - o.x, dz = z - o.z, min = r + o.r;
      const d2 = dx * dx + dz * dz;
      if (d2 >= min * min) continue;
      const d = Math.sqrt(d2) || 1e-4;
      const p = (min - d) / d;
      this.x += dx * p; this.z += dz * p;
      x += dx * p; z += dz * p;
      touche = true;
    }
    return touche;
  }

  grossir(distance) {
    this.fraicheur = 0;
    if (distance > 1e-5) {
      this.fraicheur = this.neige.fraicheur(this.x, this.z, Math.sin(this.cap), Math.cos(this.cap), this.rayon);
      this.diametre = Math.min(this.max, this.diametre + croissance(this.niveaux.pelle, this.diametre) * distance * this.fraicheur);
    }
    const auMax = this.diametre >= this.max - 1e-6;
    if (auMax && !this.auMax) this.ev.max?.();
    this.auMax = auMax;
  }

  gererStand() {
    const d = this.distanceStand;
    const dedans = d < S.zone.rayon + this.rayon * 0.6;
    if (dedans && !this.boutique) { this.boutique = true; this.ev.boutique?.(true); }
    else if (this.boutique && d > S.fermetureBoutique) { this.boutique = false; this.ev.boutique?.(false); }

    if (d > S.zone.rayon + this.rayon * 0.6 + 1) this.pret = true; // 1 m de marge
    if (dedans && this.pret) {
      this.pret = false;
      if (this.diametre >= B.diametreMinVente) this.vendre();
      else if (this.temps - this.derniereVente > 10) this.ev.refus?.(); // laisse lire le message de vente
    }
  }

  vendre() {
    const vendue = { x: this.x, z: this.z, diametre: this.diametre, bonus: this.bonus, prix: prixBoule(this.diametre, this.bonus) * this.facteur };
    vendue.victoire = this.diametre >= victoire.diametre - 1e-6;
    vendue.premiereVictoire = vendue.victoire && !this.fini;
    vendue.empire = this.diametre >= acte2.victoire - 1e-6;
    vendue.premierEmpire = vendue.empire && !this.empire;
    if (vendue.victoire) this.fini = true;
    if (vendue.empire) this.empire = true;
    this.argent += vendue.prix;
    this.ventes++;
    this.derniereVente = this.temps;
    this.bonus = 0;
    // La boule neuve apparaît aux pieds du bonhomme ; après une boule géante, on l'invite au comptoir.
    const loin = Math.hypot(this.jx - S.zone.x, this.jz - S.zone.z), proche = S.fermetureBoutique - 3;
    if (loin > proche) { this.jx = S.zone.x + ((this.jx - S.zone.x) * proche) / loin; this.jz = S.zone.z + ((this.jz - S.zone.z) * proche) / loin; }
    this.diametre = B.diametreDepart;
    this.auMax = false;
    this.x = this.jx + Math.sin(this.cap) * this.ecart;
    this.z = this.jz + Math.cos(this.cap) * this.ecart;
    this.vitesse = 0;
    this.dx = this.dz = 0;
    this.placerJoueur();
    this.ev.vente?.(vendue);
  }

  peutAcheter(type) {
    const cout = this.niveaux[type] < this.plafond ? coutSuivant(type, this.niveaux[type]) : null;
    return cout !== null && this.argent >= cout;
  }

  acheter(type) {
    if (!TYPES.includes(type) || this.niveaux[type] >= this.plafond) return false;
    const ok = this.boutique && this.peutAcheter(type);
    if (ok) {
      this.argent -= coutSuivant(type, this.niveaux[type]);
      this.niveaux[type]++;
      this.auMax = this.diametre >= this.max - 1e-6;
    }
    this.ev.achat?.(type, ok);
    return ok;
  }

  exporter() {
    const { argent, niveaux, temps, ventes, fini, empire, diametre } = this;
    return { argent, niveaux: { ...niveaux }, temps, ventes, fini, empire, diametre };
  }
}
