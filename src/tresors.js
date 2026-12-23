import * as THREE from 'three';
import { CONFIG } from './config.js';
import { Charpente, MATIERE, OR, ROUGE } from './charpente.js';
import { bonbon, cadeau, bonhommeDeNeige } from './nature.js';

const FORMES = {
  bonbon: () => bonbon(),
  cadeau: () => cadeau(new Charpente(), 0.55, '#3d63b8', OR, 0, 0, 0),
  chapeau: () => new Charpente() // souvenir d'un concurrent absorbé
    .tour([[0, 0], [0.36, 0.02], [0.4, 0.07], [0.38, 0.09], [0.25, 0.05], [0.22, 0.1], [0.22, 0.32], [0.27, 0.58], [0.25, 0.6], [0, 0.6]], '#1c1726').cylindre(0.235, 0.235, 0.1, ROUGE, 0, 0.15, 0, undefined, 20),
  bonhomme() { const f = bonhommeDeNeige(null); return f.replacer(0, new THREE.Matrix4().makeScale(0.62, 0.62, 0.62)); },
};
const COLLES_MAX = 70;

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
    const m = new THREE.Mesh(this.geos[type], MATIERE.opaque);
    m.castShadow = m.receiveShadow = true;
    return m;
  }

  /** Plante l'objet dans la boule, à l'endroit du contact. */
  coller(o, boule) { this.planter(this.creer(o.type), o, boule, 0.9); }
  /** Une copie de ce que la boule vient d'avaler, un peu tassée par le choc. */
  collerProie(p, boule) {
    const m = p.mesh.clone();
    m.visible = true; m.material = MATIERE.opaque;
    for (const enfant of m.children) enfant.visible = true;
    m.scale.setScalar(p.echelle * (p.r > 3 ? 0.62 : 0.8));
    this.planter(m, p, boule, p.r > 3 ? 0.8 : 0.9);
  }
  planter(m, o, boule, enfonce) {
    m.position.set(0, 0, 0);
    this.q.copy(boule.quaternion).invert();
    const direction = new THREE.Vector3(o.x - boule.position.x, 0, o.z - boule.position.z).normalize();
    direction.y = -0.25;
    direction.normalize().applyQuaternion(this.q);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
    this.boule.add(m);
    this.colles.push({ m, direction, enfonce });
    if (this.colles.length > COLLES_MAX) this.boule.remove(this.colles.shift().m);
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
    for (const c of this.colles) c.m.position.copy(c.direction).multiplyScalar(jeu.rayon * c.enfonce);
  }
}
