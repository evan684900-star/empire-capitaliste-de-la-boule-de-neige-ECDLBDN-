import * as THREE from 'three';
import { Assemblage } from './formes.js';

const mix = THREE.MathUtils.lerp;

/** Petit bonhomme à bonnet, environ 1,1 m. L'avant est +z. */
export class Bonhomme {
  constructor({ manteau = '#23635a', echarpe = '#f2b632', gants = '#d11f2a', hautDeForme = false } = {}) {
    this.groupe = new THREE.Group();
    this.buste = new THREE.Group();
    this.buste.position.y = 0.38;
    this.groupe.add(this.buste);

    this.buste.add(new Assemblage()
      .cylindre(0.15, 0.22, 0.4, manteau, 0, 0.18, 0, undefined, 10) // manteau
      .cylindre(0.225, 0.225, 0.05, '#f7f3ea', 0, 0.0, 0, undefined, 10)
      .cylindre(0.16, 0.17, 0.08, echarpe, 0, 0.38, 0, undefined, 10) // écharpe
      .boite(0.08, 0.22, 0.04, echarpe, 0.08, 0.27, -0.17)
      .mesh());

    // La tête est à part : elle se redresse quand le buste se penche.
    this.tete = new THREE.Group();
    this.tete.position.y = 0.42;
    this.buste.add(this.tete);
    const visage = new Assemblage()
      .sphere(0.165, '#f0c19c', 0, 0.12, 0)
      .sphere(0.035, '#d9705a', 0, 0.11, 0.165, undefined, 1)
      .sphere(0.02, '#2a2030', 0.06, 0.15, 0.15, undefined, 1)
      .sphere(0.02, '#2a2030', -0.06, 0.15, 0.15, undefined, 1);
    if (hautDeForme) {
      visage.cylindre(0.27, 0.27, 0.035, '#1c1726', 0, 0.24, 0, undefined, 14).cylindre(0.18, 0.16, 0.36, '#1c1726', 0, 0.43, 0, undefined, 14)
        .cylindre(0.17, 0.168, 0.07, echarpe, 0, 0.29, 0, undefined, 14)
        .boite(0.16, 0.035, 0.03, '#1c1726', 0, 0.065, 0.165); // moustache
    } else {
      visage.cylindre(0.175, 0.18, 0.08, '#ffffff', 0, 0.21, 0, undefined, 12)
        .cylindre(0.04, 0.165, 0.24, '#d11f2a', 0, 0.36, -0.03, [-0.25, 0, 0], 12)
        .sphere(0.065, '#ffffff', 0, 0.49, -0.07, undefined, 1);
    }
    this.tete.add(visage.mesh());

    const membre = (x, y, geo, parent) => {
      const g = new THREE.Group();
      g.position.set(x, y, 0);
      g.add(geo.mesh());
      parent.add(g);
      return g;
    };
    const bras = () => new Assemblage().cylindre(0.055, 0.06, 0.3, manteau, 0, -0.15, 0).sphere(0.075, gants, 0, -0.33, 0, undefined, 1);
    const jambe = () => new Assemblage().cylindre(0.07, 0.065, 0.3, '#3a3f5c', 0, -0.15, 0).boite(0.13, 0.1, 0.2, '#4a2c1d', 0, -0.33, 0.03);
    this.bras = [membre(-0.18, 0.33, bras(), this.buste), membre(0.18, 0.33, bras(), this.buste)];
    this.jambes = [membre(-0.09, 0.38, jambe(), this.groupe), membre(0.09, 0.38, jambe(), this.groupe)];
    this.phase = 0;
    this.lisse = 0;
  }

  maj(jeu, dt) {
    this.groupe.position.set(jeu.jx, 0, jeu.jz);
    this.groupe.rotation.y = Math.atan2(jeu.x - jeu.jx, jeu.z - jeu.jz);

    const allure = Math.min(1, jeu.vitesse / 3);
    this.lisse += (allure - this.lisse) * Math.min(1, dt * 10);
    this.phase += jeu.vitesse * dt * 3.6;
    const pas = Math.sin(this.phase);
    this.jambes[0].rotation.x = pas * 0.8 * this.lisse;
    this.jambes[1].rotation.x = -pas * 0.8 * this.lisse;
    this.groupe.position.y = Math.abs(Math.cos(this.phase)) * 0.045 * this.lisse;

    // Petite boule : plié en deux, bras vers le sol. Grosse boule : bras tendus devant.
    const t = THREE.MathUtils.clamp(jeu.diametre / 1.1, 0, 1);
    const pench = mix(0.95, 0.3, t) * mix(0.75, 1, this.lisse);
    this.souffle = (this.souffle ?? 0) + dt;
    this.buste.scale.y = 1 + Math.sin(this.souffle * 2.4) * 0.015 * (1 - this.lisse); // il respire
    this.buste.rotation.x = pench;
    this.tete.rotation.x = -pench * 0.75;
    const angle = mix(0.75, 1.75, t);
    this.bras[0].rotation.x = -angle - pench + pas * 0.12 * this.lisse;
    this.bras[1].rotation.x = -angle - pench - pas * 0.12 * this.lisse;
  }
}
