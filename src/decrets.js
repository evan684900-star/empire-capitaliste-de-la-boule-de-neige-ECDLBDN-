import { CONFIG } from './config.js';

const D = CONFIG.decrets;
const hasard = ([a, b]) => a + Math.random() * (b - a);

/** Décrets surprise : la bourse double le prix, la tempête refait tomber la neige. */
export class Decrets {
  constructor(ev = {}) { this.ev = ev; this.reinitialiser(); }

  reinitialiser() {
    this.actuel = null;
    this.reste = 0;
    this.attente = D.premier;
    this.dernier = 'tempete'; // le premier décret est donc une bonne affaire
  }

  get facteur() { return this.actuel === 'bourse' ? D.bourse.facteur : 1; }
  get repousse() { return this.actuel === 'tempete' ? D.tempete.repousse : 1; }

  maj(dt) {
    if (this.actuel) {
      this.reste -= dt;
      if (this.reste <= 0) { const fini = this.actuel; this.actuel = null; this.attente = hasard(D.intervalle); this.ev.fin?.(fini); }
      return;
    }
    this.attente -= dt;
    if (this.attente > 0) return;
    this.actuel = this.dernier === 'bourse' ? 'tempete' : 'bourse';
    this.dernier = this.actuel;
    this.reste = D[this.actuel].duree;
    this.ev.debut?.(this.actuel);
  }
}
