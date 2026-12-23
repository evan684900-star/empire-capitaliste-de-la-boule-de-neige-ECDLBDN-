import * as THREE from 'three';
import { CONFIG } from './config.js';

const C = CONFIG.camera;

export class CameraSuiveuse {
  constructor() {
    this.cam = new THREE.PerspectiveCamera(C.champ, 1, 0.1, 400);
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

  /** Convertit une entrée (droite, avant) en direction du monde. */
  versMonde({ x, y }) {
    const s = Math.sin(this.lacet), c = Math.cos(this.lacet);
    return { x: s * y - c * x, z: c * y + s * x };
  }

  maj(jeu, dt, fete = false) {
    // sin(écart) : aucune rotation si l'on marche vers la caméra, pas de tournis.
    const allure = Math.min(1, jeu.vitesse / 3);
    this.lacet += Math.sin(jeu.cap - this.lacet) * C.suivi * allure * dt;
    this.taille += (jeu.diametre - this.taille) * (1 - Math.exp(-3 * dt));
    this.fete += ((fete ? 1 : 0) - this.fete) * (1 - Math.exp(-1.5 * dt));

    const d = this.taille;
    const s = Math.sin(this.lacet), c = Math.cos(this.lacet);
    const recul = (C.distance + d * C.distanceParMetre) * this.zoom + this.fete * 7;
    const hauteur = (C.hauteur + d * C.hauteurParMetre) * this.zoom;
    this.voulu.set(jeu.x - s * recul, hauteur, jeu.z - c * recul);
    const avance = 0.9 + d * 0.5 + this.fete * 12;
    this.cible.set(jeu.x + s * avance, d * 0.45 + 0.25 + this.fete * 9, jeu.z + c * avance);

    const k = this.saut ? 1 : 1 - Math.exp(-9 * dt);
    this.saut = false;
    this.cam.position.lerp(this.voulu, k);
    this.regard.lerp(this.cible, k);
    this.cam.lookAt(this.regard);
  }
}
