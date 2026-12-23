import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Assemblage } from './formes.js';

// Ce qui brille un peu : or, métal, cuir ciré, verre.
const BRILLANTS = new Set(['#f5bf3d', '#9aa5b5', '#8d99a8', '#c3ccd9', '#ffc21a', '#ffcb3a', '#ffe38a', '#e8a91c', '#ff9b2a', '#1c1726', '#2a2030', '#4a2c1d', '#0c0b10', '#ff2a2a', '#53c7f0', '#ffe06a']);

/** Assemblage du personnage : mêmes gestes que pour le décor, mais tout est arrondi et lissé. */
export class Couture extends Assemblage {
  ajouter(geo, couleur, pose) {
    super.ajouter(geo, couleur, pose);
    const g = this.parties.at(-1);
    g.setAttribute('lustre', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(BRILLANTS.has(couleur) ? 1 : 0), 1));
    return this;
  }
  boite(l, h, p, couleur, x, y, z, r) {
    return this.ajouter(new RoundedBoxGeometry(l, h, p, 2, Math.min(l, h, p) * 0.32), couleur, { p: [x, y, z], r });
  }
  cylindre(haut, bas, h, couleur, x, y, z, r, cotes = 20) {
    return super.cylindre(haut, bas, h, couleur, x, y, z, r, cotes > 5 ? Math.max(cotes, 20) : cotes);
  }
  sphere(rayon, couleur, x, y, z, s, detail = 2) {
    return super.sphere(rayon, couleur, x, y, z, s, rayon > 0.12 ? 5 : rayon > 0.028 ? Math.max(detail, 2) : Math.max(detail, 1));
  }
  jupe(...args) {
    super.jupe(...args);
    const g = this.parties.at(-1);
    g.setAttribute('lustre', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1));
    return this;
  }

  /** Forme tournée suivant un profil [[rayon, hauteur]…] ; « cotes » ajoute des côtes de tricot. */
  tour(profil, couleur, { cotes = 0, relief = 0.03, p, r, s } = {}) {
    const n = cotes ? cotes * 4 : 28;
    const g = new THREE.LatheGeometry(profil.map(([x, y]) => new THREE.Vector2(x, y)), n, Math.PI / 2);
    if (cotes) {
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const f = 1 + relief * Math.cos(Math.atan2(pos.getX(i), pos.getZ(i)) * cotes);
        pos.setX(i, pos.getX(i) * f); pos.setZ(i, pos.getZ(i) * f);
      }
      g.computeVertexNormals();
    }
    return this.ajouter(g, couleur, { p, r, s });
  }
  /** Tuyau souple passant par des points, dont l'épaisseur change le long du chemin. */
  meche(points, r0, r1, couleur, bombe = 0) {
    const courbe = new THREE.CatmullRomCurve3(points.map((q) => new THREE.Vector3(...q))), seg = 10, rad = 10;
    const g = new THREE.TubeGeometry(courbe, seg, 1, rad), pos = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, e = r0 + (r1 - r0) * t + bombe * Math.sin(t * Math.PI);
      courbe.getPointAt(t, c);
      for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(e).add(c); pos.setXYZ(k, v.x, v.y, v.z); }
    }
    this.ajouter(g, couleur);
    for (const [q, r] of [[points[0], r0], [points.at(-1), r1]]) if (r > 0.004) this.sphere(r, couleur, ...q, undefined, 1);
    return this;
  }
  /** Couronne de touffes sur un boudin : ourlet, col ou poignet en fourrure. */
  fourrure(rayon, epais, couleur, y, n = 16, z = 0) {
    if (n >= 12) { this.ajouter(new THREE.TorusGeometry(rayon, epais * 0.82, 8, 28), couleur, { p: [0, y, z], r: [Math.PI / 2, 0, 0] }); n = Math.round(n * 1.5); epais *= 0.72; rayon += epais * 0.45; }
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, d = 1 + 0.12 * Math.sin(i * 2.4);
      this.sphere(epais * d, couleur, Math.cos(a) * rayon, y + Math.sin(i * 1.7) * epais * 0.12, z + Math.sin(a) * rayon, undefined, 1);
    }
    return this;
  }
  /** Pompon : une boule hérissée de petites touffes. */
  pompon(rayon, couleur, x, y, z) {
    this.sphere(rayon * 0.82, couleur, x, y, z);
    for (let i = 0; i < 18; i++) {
      const h = 1 - ((i + 0.5) / 18) * 2, a = i * 2.4, q = Math.sqrt(1 - h * h) * rayon * 0.72;
      this.sphere(rayon * 0.36, couleur, x + Math.cos(a) * q, y + h * rayon * 0.72, z + Math.sin(a) * q, undefined, 1);
    }
    return this;
  }
  /** Tissu qui tombe dans le dos, avec des plis ; visible des deux côtés. */
  drape(couleur, { haut, bas, r0, r1, large = 1.15, plis = 5, creux = 0.02, doublure = couleur }) {
    const nx = 24, ny = 7, face = (d, inverse) => {
      const pos = [], idx = [];
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
        const u = (i / nx) * 2 - 1, v = j / ny, a = u * (large - 0.18 * v);
        const r = r0 + (r1 - r0) * v ** 1.2 + Math.cos(u * plis * Math.PI) * creux * v - d;
        pos.push(Math.sin(a) * r * (1 - 0.12 * v), haut + (bas - haut) * v - Math.abs(u) * 0.03 * v, -Math.cos(a) * r);
      }
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const k = j * (nx + 1) + i, t = [k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1];
        idx.push(...(inverse ? t.reverse() : t));
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    };
    return this.ajouter(face(0, false), couleur).ajouter(face(0.012, true), doublure);
  }

  /** Transforme tout ce qui a été posé depuis la partie n° « debut ». */
  replacer(debut, matrice) { for (const g of this.parties.slice(debut)) g.applyMatrix4(matrice); return this; }
}

/** Tissu lissé, avec un liseré de lumière sur les bords et un reflet sur ce qui brille. */
export function etoffe(options = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...options });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float lustre;\nvarying float vLustre;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLustre = lustre;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLustre;')
      .replace('#include <opaque_fragment>', `
        vec3 vueP = normalize(vViewPosition);
        float bordP = pow(1. - clamp(dot(normal, vueP), 0., 1.), 3.);
        outgoingLight += (diffuseColor.rgb * .55 + vec3(.06, .07, .11)) * bordP * smoothstep(-.5, .6, normal.y);
        float refletP = pow(max(dot(normal, normalize(vueP + vec3(-.35, .8, .35))), 0.), 38.);
        outgoingLight += vec3(1., .95, .85) * refletP * min(vLustre, 1.) * .55;
        if (vLustre > 1.5) outgoingLight = diffuseColor.rgb * vLustre; // vitres, lanternes : elles brillent seules
        #include <opaque_fragment>`);
  };
  return m;
}
export const ETOFFE = etoffe();
