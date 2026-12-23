import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Assemble des formes simples colorées en une seule géométrie (= un seul appel de dessin). */
export class Assemblage {
  parties = [];

  ajouter(geo, couleur, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1] } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.deleteAttribute('uv');
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...p),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
      typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s),
    );
    g.applyMatrix4(m);
    const c = new THREE.Color(couleur);
    const n = g.attributes.position.count;
    const couleurs = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(couleurs, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(couleurs, 3));
    this.parties.push(g);
    return this;
  }
  boite(l, h, p, couleur, x, y, z, r) {
    return this.ajouter(new THREE.BoxGeometry(l, h, p), couleur, { p: [x, y, z], r });
  }
  cylindre(haut, bas, h, couleur, x, y, z, r, cotes = 8) {
    return this.ajouter(new THREE.CylinderGeometry(haut, bas, h, cotes), couleur, { p: [x, y, z], r });
  }
  sphere(rayon, couleur, x, y, z, s, detail = 2) {
    return this.ajouter(new THREE.IcosahedronGeometry(rayon, detail), couleur, { p: [x, y, z], s });
  }
  /** Étage de sapin : cône dentelé, coloré en dégradé du bord vers la pointe. */
  jupe(rayon, h, y, bord, pointe, tour, dents = 8) {
    const n = dents * 2, pos = [], coul = [], cb = new THREE.Color(bord), cp = new THREE.Color(pointe), sombre = cb.clone().multiplyScalar(0.45);
    const p = (i) => {
      const a = tour + (i / n) * Math.PI * 2, creux = i % 2, r = rayon * (creux ? 0.76 : 1 + 0.07 * Math.sin(i * 2.7 + tour * 5));
      return [Math.cos(a) * r, y + (creux ? 0.13 : -0.05) * rayon, Math.sin(a) * r];
    };
    for (let i = 0; i < n; i++) {
      const a = p(i), b = p((i + 1) % n);
      pos.push(0, y + h, 0, ...b, ...a, 0, y + h * 0.25, 0, ...a, ...b);
      for (const c of [cp, cb, cb, sombre, sombre, sombre]) coul.push(c.r, c.g, c.b);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    g.setAttribute('color', new THREE.Float32BufferAttribute(coul, 3));
    this.parties.push(g);
    return this;
  }
  geometrie() { return mergeGeometries(this.parties); }
  mesh(materiau = MAT.opaque, ombre = true) {
    const m = new THREE.Mesh(this.geometrie(), materiau);
    m.castShadow = ombre;
    m.receiveShadow = true;
    return m;
  }
}

export const MAT = {
  opaque: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
  // Version fantôme, pour ce qui s'interpose entre la caméra et la boule.
  fantome: new THREE.MeshLambertMaterial({
    vertexColors: true, flatShading: true, transparent: true, opacity: 0.2, depthWrite: false,
  }),
};
