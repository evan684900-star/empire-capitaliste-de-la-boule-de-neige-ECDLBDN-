import * as THREE from 'three';
import { CONFIG } from './config.js';
import { Charpente, MATIERE, BOIS, NUIT, ROUGE, OR, nuance } from './charpente.js';

const PAR_COTE = 9;

/** Une personne emmitouflée, en peu de triangles : il y en a trente-six. */
function dessiner(manteau, bonnet, genre) {
  const f = new Charpente(), peau = '#f0c19c';
  f.cylindre(0.15, 0.285, 0.66, manteau, 0, 0.5, 0, undefined, 12).cylindre(0.295, 0.295, 0.06, nuance(manteau, 2), 0, 0.19, 0, undefined, 12);
  for (const s of [-1, 1]) f.sphere(0.1, NUIT, s * 0.1, 0.07, 0.05, [0.9, 0.7, 1.4], 1);
  for (const y of [0.45, 0.6, 0.72]) f.sphere(0.02, OR, 0, y, 0.265 - (y - 0.17) * 0.2, undefined, 0);
  f.tore(0.145, 0.055, bonnet, 0, 0.87, 0, [Math.PI / 2, 0, 0], undefined, 12).boite(0.09, 0.26, 0.05, bonnet, 0.09, 0.73, 0.2, [-0.15, 0, 0]);
  f.sphere(0.185, peau, 0, 1.06, 0, undefined, 2).sphere(0.03, '#e8987a', 0, 1.04, 0.19, undefined, 1);
  for (const s of [-1, 1]) f.sphere(0.02, NUIT, s * 0.065, 1.09, 0.17, undefined, 1).sphere(0.03, '#ec9a86', s * 0.11, 1.02, 0.145, [1, 0.7, 0.5], 1);
  if (genre === 'chapka') f.cylindre(0.18, 0.2, 0.17, '#7a5238', 0, 1.24, 0, undefined, 12).boite(0.24, 0.12, 0.05, '#9a6f4e', 0, 1.23, 0.17);
  else f.cylindre(0.2, 0.2, 0.08, nuance(bonnet, 2), 0, 1.16, 0, undefined, 12).cylindre(0.05, 0.18, 0.22, bonnet, 0, 1.3, 0, undefined, 12).sphere(0.075, '#ffffff', 0, 1.43, 0, undefined, 1);
  for (const s of [-1, 1]) f.cylindre(0.05, 0.065, 0.4, manteau, s * 0.26, 0.92, 0.05, [0.1, 0, -s * 0.6], 8).sphere(0.065, bonnet, s * 0.38, 1.1, 0.07, undefined, 1);
  if (genre === 'pancarte') f.cylindre(0.025, 0.025, 1.3, BOIS, 0.4, 1.45, 0.08, undefined, 6).boite(0.84, 0.56, 0.05, OR, 0.4, 2, 0.08).boite(0.76, 0.48, 0.06, ROUGE, 0.4, 2, 0.085).cylindre(0.16, 0.16, 0.03, '#ffffff', 0.4, 2, 0.12, [Math.PI / 2, 0, 0], 14);
  if (genre === 'lampion') f.cylindre(0.015, 0.015, 0.7, BOIS, 0.42, 1.25, 0.2, [0.7, 0, 0], 5).cylindre(0.09, 0.09, 0.2, '#ffb648', 0.42, 1.36, 0.47, undefined, 8).feu(2.2).cylindre(0.02, 0.11, 0.07, NUIT, 0.42, 1.49, 0.47, undefined, 8);
  return f.geometrie();
}

/** Le peuple, derrière la clôture : il regarde, il acclame, il ne touche rien. */
export class Peuple {
  constructor(scene) {
    const variantes = [['#b3161b', '#f5bf3d', 'bonnet'], ['#33539c', '#d11f2a', 'pancarte'], ['#2f7d4b', '#fff5de', 'chapka'], ['#8a4b8f', '#f5bf3d', 'pancarte'], ['#c77a2a', '#2f7d4b', 'lampion']];
    this.groupes = variantes.map(([manteau, bonnet, genre]) => {
      const m = new THREE.InstancedMesh(dessiner(manteau, bonnet, genre), MATIERE.opaque, PAR_COTE * 4);
      m.frustumCulled = false;
      scene.add(m);
      return { m, gens: [] };
    });
    for (let i = 0; i < PAR_COTE * 4; i++) this.groupes[(Math.floor(i / 4) + (i % 4) * 2) % 5].gens.push({ i, phase: i * 1.7, e: 1.2 + 0.25 * Math.sin(i * 2.9) });
    for (const g of this.groupes) g.m.count = g.gens.length;
    this.placer(CONFIG.jardin.taille / 2);
    this.joie = 0;
    this.temps = 0;
    this.o = new THREE.Object3D();
  }

  /** Le peuple se range derrière la limite du terrain. */
  placer(demi) {
    const bord = demi + (demi > 40 ? 2.6 : 1.5);
    for (const { gens } of this.groupes) for (const g of gens) {
      const cote = g.i % 4, u = ((Math.floor(g.i / 4) + 0.5) / PAR_COTE - 0.5) * demi * 1.8 + Math.sin(g.i * 5.3) * 2, a = (cote * Math.PI) / 2;
      g.x = u * Math.cos(a) + bord * Math.sin(a); g.z = -u * Math.sin(a) + bord * Math.cos(a);
    }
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
