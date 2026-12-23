import * as THREE from 'three';

/** Boule de rayon 1 mise à l'échelle ; bosselée et tachetée pour que la rotation se voie. */
export class Boule {
  constructor(teinte = '#ffffff') {
    const g = new THREE.IcosahedronGeometry(1, 11);
    const pos = g.attributes.position;
    const couleurs = new Float32Array(pos.count * 3);
    const v = new THREE.Vector3(), c = new THREE.Color();
    const neige = new THREE.Color('#ffffff'), bleu = new THREE.Color('#b9d0ee'), herbe = new THREE.Color('#7d9a5c');
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const n = Math.sin(v.x * 4.1 + 1) * Math.sin(v.y * 3.7 + 2) * Math.sin(v.z * 4.5 + 0.5);
      const n2 = Math.sin(v.x * 11 + v.y * 7) * Math.sin(v.z * 12 - v.y * 5) * Math.sin(v.y * 10 + v.x * 3);
      v.multiplyScalar(0.985 + n * 0.05);
      pos.setXYZ(i, v.x, v.y, v.z);
      c.copy(neige).lerp(bleu, THREE.MathUtils.clamp(0.35 - n * 1.6, 0, 1));
      if (n2 > 0.52) c.lerp(herbe, 0.75);
      c.toArray(couleurs, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(couleurs, 3));
    g.computeVertexNormals();
    this.mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: teinte, vertexColors: true, flatShading: true }));
    this.mesh.castShadow = true;
    this.axe = new THREE.Vector3();
    this.q = new THREE.Quaternion();
    this.apparition = 1;
  }

  /** Rotation sans glissement : angle = distance / rayon, autour de (haut × direction). */
  rouler(dx, dz, rayon) {
    const d = Math.hypot(dx, dz);
    if (d < 1e-6) return;
    this.axe.set(dz / d, 0, -dx / d);
    this.q.setFromAxisAngle(this.axe, d / rayon);
    this.mesh.quaternion.premultiply(this.q).normalize();
  }

  apparaitre() { this.apparition = 0; }

  placer(x, z, rayon, dt) {
    this.apparition = Math.min(1, this.apparition + dt * 2.5);
    const t = this.apparition - 1;
    const rebond = 1 + 2.7 * t ** 3 + 1.7 * t ** 2; // petit « pop » à l'apparition
    this.mesh.position.set(x, rayon, z);
    this.mesh.scale.setScalar(Math.max(0.001, rayon * rebond));
  }
}
