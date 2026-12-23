import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Couture, etoffe, ETOFFE } from './couture.js';

export const NEIGE = '#f1f6ff', BOIS = '#6f4227', BOIS_CLAIR = '#a8703f', OR = '#f5bf3d', ROUGE = '#b3161b', CREME = '#fff2d8', NUIT = '#2b2436';
const FANTOME = etoffe({ transparent: true, opacity: 0.2, depthWrite: false });
export const MATIERE = { opaque: ETOFFE, fantome: FANTOME };

// Hasard reproductible : le décor est le même à chaque visite.
export function semis(graine) {
  return (a = 0, b = 1) => { graine = (graine * 16807) % 2147483647; return a + (graine / 2147483647) * (b - a); };
}
/** Bruit doux et déterministe, entre -1 et 1. */
export const onde = (x, z, g = 0) => (Math.sin(x * 1.7 + g) + Math.sin(z * 2.1 + g * 1.7) + Math.sin((x + z) * 1.1 + g * 2.3)) / 3;
export const nuance = (couleur, v) => new THREE.Color(couleur).offsetHSL(v * 0.02, 0, v * 0.06);

const TELEPHONE = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;

/** Assemblage du décor : arrondi comme les vêtements, mais bien plus économe en triangles. */
export class Charpente extends Couture {
  /** leger : arêtes vives et rondeurs grossières, pour ce qu'on voit de loin. */
  constructor(leger = TELEPHONE) { super(); this.leger = leger; }
  boite(l, h, p, couleur, x, y, z, r) {
    if (this.leger) return this.planche(l, h, p, couleur, x, y, z, r);
    const m = Math.min(l, h, p);
    return this.ajouter(new RoundedBoxGeometry(l, h, p, 1, Math.min(m * 0.25, 0.07)), couleur, { p: [x, y, z], r });
  }
  /** Boîte à arêtes vives : 12 triangles, pour ce qui se répète. */
  planche(l, h, p, couleur, x, y, z, r) { return this.ajouter(new THREE.BoxGeometry(l, h, p), couleur, { p: [x, y, z], r }); }
  cylindre(haut, bas, h, couleur, x, y, z, r, cotes = 14) {
    return this.ajouter(new THREE.CylinderGeometry(haut, bas, h, this.leger ? Math.min(cotes, 9) : cotes), couleur, { p: [x, y, z], r });
  }
  sphere(rayon, couleur, x, y, z, s, detail = rayon > 0.5 ? 5 : rayon > 0.2 ? 3 : rayon > 0.07 ? 2 : 1) {
    return this.ajouter(new THREE.IcosahedronGeometry(rayon, this.leger ? Math.max(0, detail - 1) : detail), couleur, { p: [x, y, z], s });
  }
  tore(rayon, epais, couleur, x, y, z, r, arc = Math.PI * 2, n = 18) {
    return this.ajouter(new THREE.TorusGeometry(rayon, epais, this.leger ? 5 : 7, this.leger ? Math.round(n * 0.6) : n, arc), couleur, { p: [x, y, z], r });
  }
  /** La dernière pièce posée brille d'elle-même (vitre éclairée, lanterne, étoile). */
  feu(force = 2) { this.parties.at(-1).attributes.lustre.array.fill(force); return this; }

  /** Surface libre : point(u, v) et couleur(u, v), u et v de 0 à 1. */
  surface(nu, nv, point, couleur, { boucle = false, parFace = false } = {}) {
    const pos = [], coul = [], idx = [], m = boucle ? nu : nu + 1, c = new THREE.Color();
    for (let j = 0; j <= nv; j++) for (let i = 0; i < m; i++) {
      pos.push(...point(i / nu, j / nv));
      c.set(couleur(i / nu, j / nv)); coul.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * m + i, b = j * m + ((i + 1) % m), d = a + m, e = b + m;
      idx.push(a, d, b, b, d, e);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(coul, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const f = g.toNonIndexed();
    if (parFace) {
      for (let q = 0; q < nu * nv; q++) {
        c.set(couleur(((q % nu) + 0.5) / nu, (Math.floor(q / nu) + 0.5) / nv));
        for (let k = 0; k < 6; k++) c.toArray(f.attributes.color.array, (q * 6 + k) * 3);
      }
    }
    f.setAttribute('lustre', new THREE.BufferAttribute(new Float32Array(f.attributes.position.count), 1));
    this.parties.push(f);
    return this;
  }

  /** Épaisse couche de neige posée à plat : bosselée dessus, elle déborde et goutte sur les bords. */
  nappe(l, p, e, { x = 0, y = 0, z = 0, r = [0, 0, 0], nx = 14, nz = 8, goutte = 0.6, graine = l + x } = {}) {
    const doux = (t) => Math.sin((t * 2 - 1) * Math.PI / 2);
    this.surface(nx, nz, (a, b) => {
      const u = doux(a), v = doux(b), bord = Math.abs(u) > 0.999 || Math.abs(v) > 0.999;
      const px = u * l / 2, pz = v * p / 2, n = onde(px * 1.6, pz * 1.6, graine);
      const h = bord ? -e * goutte * (0.55 + 0.45 * onde(px * 4.1, pz * 4.1, graine)) : e * (0.78 + 0.3 * n) * Math.min(1, ((1 - u ** 6) * (1 - v ** 6)) ** 0.35 + 0.25);
      const large = 1 + (bord ? 0 : 0.012);
      return [px * large, h, pz * large];
    }, () => NEIGE);
    return this.replacer(-1, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(1, 1, 1)));
  }
  /** Petit tas de neige au pied des choses. */
  tas(r, h, x, z, etire = 1) { return this.sphere(r, NEIGE, x, 0, z, [etire, h / r, 1], r > 0.8 ? 3 : 2); }
  /** Glaçons sous un bord, le long de l'axe x. */
  glacons(x0, x1, y, z, alea, pas = 0.32) {
    for (let x = x0; x < x1; x += pas * alea(0.5, 1.5)) { const h = alea(0.1, 0.42); this.cylindre(0.032, 0, h, '#cfe6ff', x, y - h / 2, z, undefined, 5); }
    return this;
  }
  /** Nœud de ruban : deux boucles, deux pans. */
  noeud(t, couleur, x, y, z, ry = 0) {
    const d = this.parties.length;
    for (const s of [-1, 1]) this.tore(t * 0.5, t * 0.17, couleur, s * t * 0.5, t * 0.3, 0, [0, 0, s * 0.5], undefined, 12).boite(t * 0.28, t * 0.9, t * 0.08, couleur, s * t * 0.42, -t * 0.02, t * 0.34, [-1.15, 0, s * 0.5]);
    this.sphere(t * 0.27, couleur, 0, t * 0.2, 0, undefined, 1);
    return this.replacer(d, new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z));
  }
  /** Déplace et tourne tout ce qui a été dessiné depuis la partie « debut ». */
  tourner(debut, x, y, z, ry = 0, e = 1) {
    return this.replacer(debut, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(e, e, e)));
  }

  /** Ombre peinte : tout s'assombrit doucement vers le sol, sauf la neige et les lumières. */
  ombrer(h = 1.4, fond = 0.55) {
    for (const { attributes: { position: p, color: c, lustre: l } } of this.parties) {
      if (l.array[0] > 1.5) continue;
      for (let i = 0; i < p.count; i++) {
        if (c.getY(i) > 0.8 && c.getZ(i) > 0.9) continue;
        const k = fond + (1 - fond) * Math.min(1, Math.max(0, p.getY(i) / h)) ** 0.7;
        c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * (k * 0.9 + 0.1));
      }
    }
    return this;
  }
  mesh(materiau = MATIERE.opaque, ombre = true) { return super.mesh(materiau, ombre); }
}
