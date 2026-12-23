import * as THREE from 'three';
import { MAT } from './formes.js';
import { coudre, tenueValide } from './gardeRobe.js';

const mix = THREE.MathUtils.lerp;

// Poses du mode photo : [penché, tête, bras gauche (x, z), bras droit (x, z)]
export const POSES = {
  pousse: null, // l'attitude normale du jeu
  salut: { nom: 'Salut', buste: 0, bras: [[0, -0.15], [0, 2.7]], agite: true },
  triomphe: { nom: 'Triomphe', buste: -0.08, bras: [[0, -2.6], [0, 2.6]] },
  patron: { nom: 'Patron', buste: -0.05, bras: [[0.35, -0.75], [0.35, 0.75]] },
  orateur: { nom: 'Discours', buste: 0.08, bras: [[-1.5, -0.1], [-2.5, 0.25]] },
  trone: { nom: 'Trône', buste: 0, bras: [[0, -2.2], [0, 2.2]], trone: true },
  repos: { nom: 'Vitrine', buste: 0, bras: [[0, -0.22], [0, 0.22]] },
};

/** Petit bonhomme habillé par la garde-robe, environ 1,1 m. L'avant est +z. */
export class Bonhomme {
  constructor(tenue) {
    this.groupe = new THREE.Group();
    const noeud = (x, y, z, parent) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
    this.buste = noeud(0, 0.38, 0, this.groupe);
    this.tete = noeud(0, 0.42, 0, this.buste); // à part : elle se redresse quand le buste se penche
    this.bras = [noeud(-0.18, 0.33, 0, this.buste), noeud(0.18, 0.33, 0, this.buste)];
    this.jambes = [noeud(-0.09, 0.38, 0, this.groupe), noeud(0.09, 0.38, 0, this.groupe)];
    this.phase = this.lisse = this.souffle = 0;
    this.pose = 'pousse';
    this.meshes = [];
    this.habiller(tenue);
  }

  habiller(tenue) {
    for (const m of this.meshes) { m.removeFromParent(); m.geometry.dispose(); }
    const p = coudre(tenueValide(tenue));
    const poser = (parent, geometrie) => {
      const m = new THREE.Mesh(geometrie, MAT.opaque);
      m.castShadow = m.receiveShadow = true;
      parent.add(m);
      return m;
    };
    const bras = p.bras.geometrie(), jambe = p.jambe.geometrie();
    this.meshes = [poser(this.buste, p.buste.geometrie()), poser(this.tete, p.tete.geometrie()),
      ...this.bras.map((g) => poser(g, bras)), ...this.jambes.map((g) => poser(g, jambe))];
  }

  /** Immobile dans une pose, tourné vers « cap ». */
  poser(jeu, dt, cap) {
    const p = POSES[this.pose];
    this.souffle += dt;
    const r = Math.sin(this.souffle * 2.4);
    if (p.trone) this.groupe.position.set(jeu.x, jeu.diametre * 0.985, jeu.z); else this.groupe.position.set(jeu.jx, 0, jeu.jz);
    this.groupe.rotation.y = cap;
    this.buste.rotation.x = p.buste;
    this.buste.scale.y = 1 + r * 0.015;
    this.tete.rotation.x = -p.buste;
    for (const [i, [x, z]] of p.bras.entries()) this.bras[i].rotation.set(x, 0, z + (p.agite && i ? Math.sin(this.souffle * 7) * 0.3 : r * 0.03 * Math.sign(z)));
    for (const [i, j] of this.jambes.entries()) j.rotation.set(0, 0, (i ? 1 : -1) * 0.08);
  }

  maj(jeu, dt, cap) {
    if (POSES[this.pose]) return this.poser(jeu, dt, cap);
    this.groupe.position.set(jeu.jx, 0, jeu.jz);
    this.groupe.rotation.y = Math.atan2(jeu.x - jeu.jx, jeu.z - jeu.jz);

    const allure = Math.min(1, jeu.vitesse / 3);
    this.lisse += (allure - this.lisse) * Math.min(1, dt * 10);
    this.phase += jeu.vitesse * dt * 3.6;
    const pas = Math.sin(this.phase);
    this.jambes[0].rotation.set(pas * 0.8 * this.lisse, 0, 0);
    this.jambes[1].rotation.set(-pas * 0.8 * this.lisse, 0, 0);
    this.groupe.position.y = Math.abs(Math.cos(this.phase)) * 0.045 * this.lisse;

    // Petite boule : plié en deux, bras vers le sol. Grosse boule : bras tendus devant.
    const t = THREE.MathUtils.clamp(jeu.diametre / 1.1, 0, 1);
    const pench = mix(0.95, 0.3, t) * mix(0.75, 1, this.lisse);
    this.souffle += dt;
    this.buste.scale.y = 1 + Math.sin(this.souffle * 2.4) * 0.015 * (1 - this.lisse); // il respire
    this.buste.rotation.x = pench;
    this.tete.rotation.x = -pench * 0.75;
    const angle = mix(0.75, 1.75, t);
    this.bras[0].rotation.set(-angle - pench + pas * 0.12 * this.lisse, 0, 0);
    this.bras[1].rotation.set(-angle - pench - pas * 0.12 * this.lisse, 0, 0);
  }
}
