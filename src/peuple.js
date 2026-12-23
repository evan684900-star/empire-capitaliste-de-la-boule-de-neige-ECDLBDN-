import * as THREE from 'three';
import { CONFIG } from './config.js';
import { Assemblage, MAT } from './formes.js';

const PAR_COTE = 9;

/** Le peuple, derrière la clôture : il regarde, il acclame, il ne touche rien. */
export class Peuple {
  constructor(scene) {
    const variantes = [['#b3161b', '#f5bf3d', false], ['#33539c', '#d11f2a', true], ['#2f7d4b', '#fff5de', false], ['#8a4b8f', '#f5bf3d', true]];
    this.groupes = variantes.map(([manteau, bonnet, pancarte]) => {
      const f = new Assemblage();
      f.cylindre(0.17, 0.27, 0.75, manteau, 0, 0.5, 0, undefined, 8).cylindre(0.2, 0.2, 0.08, bonnet, 0, 0.88, 0, undefined, 8);
      f.sphere(0.18, '#f0c19c', 0, 1.05, 0, undefined, 1).cylindre(0.03, 0.19, 0.28, bonnet, 0, 1.28, 0, undefined, 9).sphere(0.07, '#ffffff', 0, 1.44, 0, undefined, 1);
      for (const s of [-1, 1]) f.cylindre(0.05, 0.05, 0.42, manteau, s * 0.27, 0.93, 0.04, [0, 0, -s * 0.55], 6);
      if (pancarte) f.boite(0.05, 1.2, 0.05, '#7a4a2b', 0.4, 1.4, 0.05).boite(0.75, 0.5, 0.05, '#b3161b', 0.4, 1.95, 0.05).cylindre(0.17, 0.17, 0.03, '#ffffff', 0.4, 1.95, 0.085, [Math.PI / 2, 0, 0], 14);
      const m = new THREE.InstancedMesh(f.geometrie(), MAT.opaque, PAR_COTE);
      m.frustumCulled = false;
      scene.add(m);
      return { m, gens: [] };
    });
    const bord = CONFIG.jardin.taille / 2 + 1.35;
    for (let i = 0; i < PAR_COTE * 4; i++) {
      const cote = i % 4, u = ((Math.floor(i / 4) + 0.5) / PAR_COTE - 0.5) * 54 + Math.sin(i * 5.3) * 2, a = (cote * Math.PI) / 2;
      this.groupes[(Math.floor(i / 4) + cote) % 4].gens.push({ x: u * Math.cos(a) + bord * Math.sin(a), z: -u * Math.sin(a) + bord * Math.cos(a), phase: i * 1.7, e: 1.2 + 0.25 * Math.sin(i * 2.9) });
    }
    for (const g of this.groupes) g.m.count = g.gens.length;
    this.joie = 0;
    this.temps = 0;
    this.o = new THREE.Object3D();
  }

  acclamer(force) { this.joie = Math.max(this.joie, force); }

  maj(dt, jeu) {
    this.temps += dt;
    this.joie = Math.max(0, this.joie - dt * 0.4);
    const { o } = this, fete = Math.min(1, this.joie);
    for (const { m, gens } of this.groupes) {
      gens.forEach((g, i) => {
        const saut = Math.abs(Math.sin(this.temps * (2 + fete * 5) + g.phase));
        o.position.set(g.x, saut * (0.03 + fete * 0.55), g.z);
        o.rotation.set(0, Math.atan2(jeu.x - g.x, jeu.z - g.z), Math.sin(this.temps * 2 + g.phase) * 0.05); // tous les regards sur NOTRE boule
        o.scale.setScalar(g.e);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    }
  }
}
