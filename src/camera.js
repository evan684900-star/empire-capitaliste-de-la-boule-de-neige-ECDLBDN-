import * as THREE from 'three';
import { CONFIG } from './config.js';

const C = CONFIG.camera;

export class CameraSuiveuse {
  constructor() {
    this.cam = new THREE.PerspectiveCamera(C.champ, 1, 0.1, 400);
    this.pos = new THREE.Vector3();
    this.secousse = 0;
    this.libre = 0; // secondes pendant lesquelles la souris garde la main
    this.calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.regard = new THREE.Vector3();
    this.voulu = new THREE.Vector3();
    this.cible = new THREE.Vector3();
    this.fete = 0; // 0 = jeu, 1 = regarde le feu d'artifice
    this.zoom = 1;
    this.replacer(CONFIG.depart.cap, CONFIG.boule.diametreDepart);
  }

  replacer(cap, diametre) {
    this.lacet = cap;
    this.taille = diametre;
    this.saut = true;
  }

  redimensionner(l, h) {
    this.cam.aspect = l / h;
    // Écran vertical : on élargit un peu le champ et on recule.
    this.zoom = l < h ? 1.25 : 1;
    this.cam.updateProjectionMatrix();
  }

  tourner(radians) { this.lacet += radians; this.libre = 1.5; }

  secouer(diametre) { if (!this.calme) this.secousse = 0.06 + diametre * 0.09; }

  /** Convertit une entrée (droite, avant) en direction du monde. */
  versMonde({ x, y }) {
    const s = Math.sin(this.lacet), c = Math.cos(this.lacet);
    return { x: s * y - c * x, z: c * y + s * x };
  }

  maj(jeu, dt, fete = false) {
    // sin(écart) : aucune rotation si l'on marche vers la caméra, pas de tournis.
    const allure = Math.min(1, jeu.vitesse / 3);
    this.libre = Math.max(0, this.libre - dt);
    if (!this.libre) this.lacet += Math.sin(jeu.cap - this.lacet) * C.suivi * allure * dt;
    this.taille += (jeu.diametre - this.taille) * (1 - Math.exp(-3 * dt));
    this.fete += ((fete ? 1 : 0) - this.fete) * (1 - Math.exp(-1.5 * dt));

    const d = this.taille;
    const s = Math.sin(this.lacet), c = Math.cos(this.lacet);
    const recul = (C.distance + d * C.distanceParMetre) * this.zoom + this.fete * 7;
    const hauteur = (C.hauteur + d * C.hauteurParMetre) * this.zoom;
    this.voulu.set(jeu.x - s * recul, hauteur, jeu.z - c * recul);
    const avance = 2.9 + d * 0.5 + this.fete * 12;
    this.cible.set(jeu.x + s * avance, d * 0.45 + 0.55 + this.fete * 9, jeu.z + c * avance);

    const k = this.saut ? 1 : 1 - Math.exp(-9 * dt);
    this.saut = false;
    this.pos.lerp(this.voulu, k);
    this.regard.lerp(this.cible, k);
    this.secousse *= Math.exp(-7 * dt);
    const s2 = this.secousse;
    this.cam.position.copy(this.pos);
    if (s2 > 0.002) this.cam.position.add(this.cible.set((Math.random() - 0.5) * s2, (Math.random() - 0.5) * s2, (Math.random() - 0.5) * s2));
    this.cam.lookAt(this.regard);
  }
}
