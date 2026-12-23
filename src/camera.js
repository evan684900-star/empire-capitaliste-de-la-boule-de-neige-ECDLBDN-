import * as THREE from 'three';
import { CONFIG } from './config.js';

const C = CONFIG.camera;

export class CameraSuiveuse {
  constructor() {
    this.cam = new THREE.PerspectiveCamera(C.champ, 1, 0.15, 620);
    this.pos = new THREE.Vector3();
    this.demi = CONFIG.jardin.taille / 2;
    this.secousse = 0;
    this.envol = 0;
    this.libre = 0; // secondes pendant lesquelles la souris garde la main
    this.calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.regard = new THREE.Vector3();
    this.voulu = new THREE.Vector3();
    this.cible = new THREE.Vector3();
    this.ox = this.oy = 0;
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
    this.decalage = l > 900 ? -7.5 : 0; // la scène se voit à droite du panneau d'accueil
    this.cam.updateProjectionMatrix();
  }

  tourner(radians) { this.lacet += radians; this.libre = 1.5; }

  secouer(diametre) { if (!this.calme) this.secousse = 0.06 + diametre * 0.09; }

  /** Convertit une entrée (droite, avant) en direction du monde. */
  versMonde({ x, y }) {
    const s = Math.sin(this.lacet), c = Math.cos(this.lacet);
    return { x: s * y - c * x, z: c * y + s * x };
  }

  /** Accueil : léger travelling devant le stand. */
  presenter(dt) {
    this.temps = (this.temps ?? 0) + dt;
    const a = Math.sin(this.temps * 0.14) * 0.42;
    this.pos.set(Math.sin(a) * 19, 4.4 + Math.sin(this.temps * 0.2) * 0.7, -10 + Math.cos(a) * 19);
    this.regard.set(this.decalage ?? 0, 2.7, -11);
    this.cam.position.copy(this.pos);
    this.cam.lookAt(this.regard);
    this.saut = false;
    this.envol = 1;
  }

  /** Décale le centre de l'image (pixels), pour cadrer à côté d'un panneau. */
  decaler(x, y, k) {
    this.ox += (x - this.ox) * k; this.oy += (y - this.oy) * k;
    if (Math.abs(this.ox) + Math.abs(this.oy) < 0.5) { if (this.cam.view?.enabled) this.cam.clearViewOffset(); return; }
    this.cam.setViewOffset(innerWidth, innerHeight, this.ox, this.oy, innerWidth, innerHeight);
  }

  /** Angle le plus dégagé (et le mieux éclairé) autour du point pour y placer la caméra. */
  angleLibre(x, z, distance, prefere, obstacles) {
    const demi = this.demi;
    let mieux = prefere, note = -Infinity;
    for (let i = 0; i < 24; i++) {
      const a = prefere + (i / 24) * Math.PI * 2;
      let degage = 1.5;
      for (let d = 0.7; d <= distance; d += 0.4) {
        const px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d;
        degage = Math.min(degage, demi - Math.abs(px), demi - Math.abs(pz));
        for (const o of obstacles) degage = Math.min(degage, Math.hypot(px - o.x, pz - o.z) - o.r * 2 - 0.2);
      }
      const n = degage + Math.cos(a - 1.29) * 0.4 + Math.cos(a - prefere) * 0.2; // 1,29 : côté du soleil
      if (n > note) { note = n; mieux = a; }
    }
    return mieux;
  }

  /** Vise (x, y, z) depuis l'angle a, l'élévation e et la distance d. */
  viser(x, y, z, a, e, d, dt, decalage) {
    const k = this.calme ? 1 : 1 - Math.exp(-7 * dt);
    this.voulu.set(x + Math.sin(a) * Math.cos(e) * d, Math.max(0.25, y + Math.sin(e) * d), z + Math.cos(a) * Math.cos(e) * d);
    this.pos.lerp(this.voulu, k);
    this.regard.lerp(this.cible.set(x, y, z), k);
    this.cam.position.copy(this.pos);
    this.cam.lookAt(this.regard);
    this.decaler(decalage.x, decalage.y, k);
    this.envol = 0.8;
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

    this.decaler(0, 0, 1 - Math.exp(-6 * dt));
    const k = this.saut ? 1 : 1 - Math.exp(-(9 - 7 * this.envol) * dt);
    this.envol = Math.max(0, this.envol - dt * 0.6); // de l'accueil au jeu, la caméra vole doucement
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
