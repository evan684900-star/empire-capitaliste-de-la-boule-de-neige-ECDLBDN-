import * as THREE from 'three';
import { CONFIG } from './config.js';
import { Assemblage, MAT } from './formes.js';

const FORMES = {
  bonbon() {
    const f = new Assemblage(), n = 7;
    for (let i = 0; i < n; i++) f.cylindre(0.05, 0.05, 0.09, i % 2 ? '#fff5de' : '#d11f2a', 0, 0.045 + i * 0.09, 0, undefined, 7);
    for (let i = 0; i < 6; i++) {
      const a = (i / 5) * Math.PI;
      f.sphere(0.055, i % 2 ? '#d11f2a' : '#fff5de', 0.12 - Math.cos(a) * 0.12, 0.62 + Math.sin(a) * 0.12, 0, undefined, 1);
    }
    return f;
  },
  cadeau() {
    const f = new Assemblage();
    f.boite(0.55, 0.5, 0.55, '#3d63b8', 0, 0.25, 0).boite(0.57, 0.52, 0.11, '#f5bf3d', 0, 0.25, 0).boite(0.11, 0.52, 0.57, '#f5bf3d', 0, 0.25, 0);
    return f.sphere(0.09, '#f5bf3d', -0.08, 0.56, 0, undefined, 1).sphere(0.09, '#f5bf3d', 0.08, 0.56, 0, undefined, 1);
  },
  chapeau() { // souvenir d'un concurrent absorbé
    return new Assemblage().cylindre(0.36, 0.36, 0.05, '#1c1726', 0, 0.05, 0, undefined, 14).cylindre(0.25, 0.22, 0.5, '#1c1726', 0, 0.32, 0, undefined, 14)
      .cylindre(0.235, 0.23, 0.1, '#b3161b', 0, 0.13, 0, undefined, 14);
  },
  bonhomme() {
    const f = new Assemblage(), noir = '#231c2e';
    f.sphere(0.46, '#ffffff', 0, 0.4, 0, undefined, 1).sphere(0.32, '#ffffff', 0, 0.98, 0, undefined, 1).sphere(0.23, '#ffffff', 0, 1.42, 0, undefined, 1);
    f.cylindre(0, 0.05, 0.3, '#f0812b', 0, 1.42, 0.34, [Math.PI / 2, 0, 0], 6).cylindre(0.25, 0.27, 0.1, '#2f7d4b', 0, 1.22, 0, undefined, 10);
    f.sphere(0.035, noir, 0.08, 1.5, 0.2, undefined, 1).sphere(0.035, noir, -0.08, 1.5, 0.2, undefined, 1);
    f.cylindre(0.02, 0.21, 0.32, '#d11f2a', 0, 1.72, 0, undefined, 9);
    for (const s of [-1, 1]) f.cylindre(0.02, 0.03, 0.6, '#7a4a2b', s * 0.5, 1.1, 0, [0, 0, -s * 1.1], 5);
    return f;
  },
};

/** Affichage des objets du jardin, au sol ou collés sur la boule. Les règles sont dans jeu.js. */
export class Tresors {
  constructor(scene) {
    this.scene = scene;
    this.geos = Object.fromEntries(Object.keys(FORMES).map((t) => [t, FORMES[t]().geometrie()]));
    this.boule = new THREE.Group();
    scene.add(this.boule);
    this.meshes = new Map();
    this.colles = [];
    this.temps = 0;
    this.q = new THREE.Quaternion();
  }

  creer(type) {
    const m = new THREE.Mesh(this.geos[type], MAT.opaque);
    m.castShadow = m.receiveShadow = true;
    return m;
  }

  /** Plante l'objet dans la boule, à l'endroit du contact. */
  coller(o, boule) {
    const m = this.creer(o.type);
    this.q.copy(boule.quaternion).invert();
    const direction = new THREE.Vector3(o.x - boule.position.x, 0, o.z - boule.position.z).normalize();
    direction.y = -0.25;
    direction.normalize().applyQuaternion(this.q);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
    this.boule.add(m);
    this.colles.push({ m, direction });
  }

  vider() {
    for (const { m } of this.colles) this.boule.remove(m);
    this.colles.length = 0;
  }

  maj(dt, jeu, boule) {
    this.temps += dt;
    for (const o of jeu.objets) {
      let m = this.meshes.get(o);
      if (!m) { m = this.creer(o.type); this.scene.add(m); this.meshes.set(o, m); m.rotation.y = o.x * 3; }
      m.visible = o.attente <= 0;
      if (!m.visible) { m.scale.setScalar(0.01); continue; }
      m.scale.setScalar(Math.min(1, m.scale.x + dt * 2));
      // Ce que NOTRE boule peut ramasser sautille ; le reste attend sagement.
      const pret = jeu.diametre >= CONFIG.tresors.types[o.type].tailleMin;
      m.position.set(o.x, pret ? Math.abs(Math.sin(this.temps * 3 + o.x)) * 0.14 : 0, o.z);
      if (pret) m.rotation.y += dt * 1.2;
    }
    this.boule.position.copy(boule.position);
    this.boule.quaternion.copy(boule.quaternion);
    // La neige recouvre peu à peu le pied des objets quand la boule grossit.
    for (const c of this.colles) c.m.position.copy(c.direction).multiplyScalar(jeu.rayon * 0.9);
  }
}
