import * as THREE from 'three';
import { Charpente, NEIGE, BOIS, OR, ROUGE, CREME, NUIT, onde, nuance } from './charpente.js';

const VERTS = [['#17492f', '#3d8f57'], ['#1b5140', '#4a9a6a'], ['#143f38', '#357f66']];
const mix = THREE.MathUtils.lerp;

/** Sapin d'environ 4,2 m : étages de branches qui retombent, chargés de neige. */
export function sapin(alea, { variante = 0, simple = false } = {}) {
  const f = new Charpente(), [sombre, clair] = VERTS[variante % 3].map((c) => new THREE.Color(c));
  const etages = simple ? 4 : 6, lobes = simple ? 6 : 9, nu = lobes * (simple ? 2 : 4), c = new THREE.Color();
  f.cylindre(0.13, 0.24, 1, BOIS, 0, 0.45, 0, undefined, simple ? 6 : 10);
  if (!simple) for (let i = 0; i < 4; i++) f.cylindre(0.03, 0.1, 0.4, '#553019', Math.cos(i * 1.57 + 0.4) * 0.2, 0.1, Math.sin(i * 1.57 + 0.4) * 0.2, [Math.sin(i * 1.57 + 0.4) * 0.6, 0, -Math.cos(i * 1.57 + 0.4) * 0.6], 5);
  for (let i = 0; i < etages; i++) {
    const t = i / (etages - 1), R = mix(1.5, 0.42, t), H = mix(1.25, 0.95, t), y = mix(0.62, 3.28, t), g = alea(0, 6), tour = alea(0, 6);
    const lobe = (a) => Math.abs(Math.cos((a * lobes) / 2)) ** 0.8; // 1 au bout d'une branche, 0 entre deux
    const point = (a, q, plus = 0) => {
      const l = lobe(a), r = q * R * (0.86 + 0.2 * l + 0.05 * Math.sin(a * 3 + g));
      return [Math.cos(a + tour) * r, y + H * (1 - q) ** 1.45 - q * q * R * (0.02 + 0.13 * l) + plus, Math.sin(a + tour) * r];
    };
    const ang = (u) => -u * Math.PI * 2, rangs = simple ? 2 : 4;
    f.surface(nu, rangs, (u, v) => point(ang(u), 0.04 + 0.96 * v), (u, v) => c.lerpColors(sombre, clair, v * v * (0.45 + 0.55 * lobe(ang(u)))), { boucle: true });
    f.surface(nu, 1, (u, v) => { const [px, py, pz] = point(ang(u), 1); return v ? [px * 0.25, y + H * 0.18, pz * 0.25] : [px, py, pz]; }, (u, v) => c.copy(sombre).multiplyScalar(v ? 0.35 : 0.8), { boucle: true });
    // La neige couvre le haut de chaque étage, en langues inégales
    const jusque = (a) => 0.66 + 0.17 * Math.cos(a * lobes + g * 0.3) + 0.09 * Math.sin(a * 2 + g);
    f.surface(nu, simple ? 2 : 4, (u, v) => { const a = ang(u), q = jusque(a); return point(a, Math.max(0.02, v * q), v === 1 ? -0.02 : 0.075 * (1 + 0.3 * onde(a * 3, v * 4, g))); }, (u, v) => (v === 1 ? '#cddcf7' : NEIGE), { boucle: true });
  }
  if (!simple) f.tas(0.95, 0.2, 0, 0);
  return f;
}

/** Étoile à cinq branches, de rayon 1. */
export function etoile(couleur = '#ffcf3a', force = 2.4) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.45 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  return new Charpente().ajouter(new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelSize: 0.08, bevelThickness: 0.14, bevelSegments: 1 }), couleur, { p: [0, 0, -0.08] }).feu(force);
}

/** Chaîne de montagnes tout autour : parois bleutées à facettes, neige sur les pentes douces et les sommets. */
export function montagnes() {
  const f = new Charpente(), nu = 170, nv = 15, c = new THREE.Color(), roche = new THREE.Color('#3c4a86'), roche2 = new THREE.Color('#5a62a0'), neige = new THREE.Color('#f6f9ff');
  const pics = [], hasard = (i) => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5; return s - Math.floor(s); };
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2 + (hasard(i) - 0.5) * 0.12, d = 178 + (i % 3) * 24 + hasard(i + 50) * 14;
    pics.push([Math.cos(a) * d, Math.sin(a) * d, 24 + hasard(i + 99) * 26 + (i % 3) * 9, 30 + hasard(i + 150) * 16]);
  }
  const hauteur = (x, z, v) => {
    let h = 0;
    for (const [px, pz, haut, large] of pics) {
      const dx = x - px, dz = z - pz, q = Math.hypot(dx, dz) / large;
      if (q < 1.3) h = Math.max(h, haut * (1 - q * (0.94 + 0.16 * Math.cos(Math.atan2(dz, dx) * 5 + px)))); // arêtes en étoile
    }
    return -1.5 + h + (3 + h * 0.07) * onde(x * 0.16, z * 0.16, 1) + 9 * v * v;
  };
  const lieu = (u, v) => { const j = Math.round(v * nv), a = -(u + (j % 2 ? 0.5 / nu : 0)) * Math.PI * 2, d = 132 + v * 118; return [Math.cos(a) * d, Math.sin(a) * d]; };
  f.surface(nu, nv, (u, v) => { const [x, z] = lieu(u, v); return [x, v === 0 ? -3 : hauteur(x, z, v), z]; }, (u, v) => {
    const [x, z] = lieu(u, v), h = hauteur(x, z, v), p = Math.hypot(hauteur(x + 3, z, v) - h, hauteur(x, z + 3, v) - h) / 3;
    c.lerpColors(roche, roche2, 0.5 + 0.5 * onde(x * 0.2, z * 0.2, 2));
    const blanc = h > 30 + 5 * onde(x * 0.5, z * 0.5, 4) || p < 0.75 + 0.2 * onde(x * 0.7, z * 0.7);
    return blanc ? neige : c;
  }, { boucle: true, parFace: true });
  return f;
}

/** Bonhomme de neige ; « chef » : le Président-Directeur-Camarade, en haut-de-forme et monocle. */
export function bonhommeDeNeige(alea, chef = false) {
  const f = new Charpente(), d = chef ? 4 : 2, boule = (r, y, z = 0) => {
    f.sphere(r, '#ffffff', 0, y, z, [1, 0.94, 1], chef ? 5 : 3);
    const p = f.parties.at(-1).attributes.position;
    for (let i = 0; i < p.count; i++) { const k = 1 + 0.022 * onde(p.getX(i) * 6, p.getZ(i) * 6 + p.getY(i) * 5, r * 9); p.setX(i, p.getX(i) * k); p.setZ(i, (p.getZ(i) - z) * k + z); }
  };
  boule(0.74, 0.62); boule(0.53, 1.55); boule(0.38, 2.27);
  f.tas(1, 0.16, 0, 0);
  // Carotte un peu tordue, yeux et sourire en charbon
  f.meche([[0, 2.27, 0.33], [0.01, 2.25, 0.55], [0.03, 2.2, 0.78]], 0.075, 0.012, '#f07a25');
  for (const s of [-1, 1]) f.sphere(0.052, NUIT, s * 0.13, 2.4, 0.325, [1, 1.15, 0.7], d);
  for (let i = -2; i <= 2; i++) f.sphere(0.026, NUIT, i * 0.068, 2.115 + i * i * 0.014, 0.335 - i * i * 0.008, undefined, 1);
  // Bras en branches
  for (const s of [-1, 1]) {
    f.meche([[s * 0.44, 1.65, 0.05], [s * 0.75, 1.85, 0.12], [s * 1.12, 2.05 + (chef && s > 0 ? 0.35 : 0), 0.12]], 0.045, 0.022, BOIS);
    const by = 2.05 + (chef && s > 0 ? 0.35 : 0);
    for (const k of [-0.6, 0.1, 0.8]) f.cylindre(0.008, 0.018, 0.24, BOIS, s * (1.12 + 0.09 * Math.cos(k)), by + 0.09 * Math.sin(k) + 0.03, 0.12, [0, 0, -s * (Math.PI / 2 - k)], 5);
  }
  const echarpe = chef ? ROUGE : '#2f8a52', frange = chef ? OR : '#fff5de';
  f.tore(0.36, 0.1, echarpe, 0, 1.96, 0, [Math.PI / 2, 0, 0], undefined, 24);
  f.meche([[0.24, 1.94, 0.3], [0.3, 1.75, 0.5], [0.27, 1.45, 0.56]], 0.09, 0.085, echarpe);
  f.cylindre(0.092, 0.092, 0.06, frange, 0.275, 1.5, 0.555, [0.15, 0, 0]);
  for (const [i, y] of [1.35, 1.55, 1.74].entries()) f.sphere(0.05, chef ? OR : NUIT, -0.03, y, 0.515 - i * 0.012, [1, 1, 0.6], d);
  if (chef) {
    f.tour([[0, 2.6], [0.5, 2.575], [0.56, 2.61], [0.54, 2.64], [0.35, 2.63], [0.31, 2.68], [0.3, 2.95], [0.36, 3.28], [0.33, 3.31], [0, 3.31]], NUIT).cylindre(0.322, 0.33, 0.13, ROUGE, 0, 2.74, 0, undefined, 24);
    f.nappe(0.62, 0.62, 0.07, { y: 3.32, nx: 8, nz: 8 });
    f.tore(0.105, 0.018, OR, 0.13, 2.4, 0.36).meche([[0.23, 2.37, 0.35], [0.33, 2.15, 0.36], [0.3, 1.75, 0.45]], 0.008, 0.008, OR);
    // Médaille de l'Ordre du Flocon
    f.boite(0.09, 0.16, 0.02, ROUGE, -0.26, 1.68, 0.46, [0, -0.5, 0]).cylindre(0.08, 0.08, 0.03, OR, -0.27, 1.55, 0.475, [Math.PI / 2, 0, 0.5]);
  } else f.tour([[0.2, 2.5], [0.36, 2.5], [0.37, 2.56], [0.32, 2.6], [0.28, 2.75], [0.12, 2.88], [0, 2.9]], '#d11f2a', { cotes: 0 }).pompon(0.1, CREME, 0, 2.94, 0);
  return f;
}

/** Paquet à ruban, posé au sol, de côté t. */
export function cadeau(f, t, couleur, ruban, x, y, z, ry = 0) {
  const d = f.parties.length, h = t * 0.9;
  f.boite(t, h, t, couleur, 0, h / 2, 0).boite(t * 1.07, h * 0.24, t * 1.07, nuance(couleur, -1), 0, h * 0.9, 0);
  f.boite(t * 0.2, h * 1.03, t * 1.09, ruban, 0, h / 2 + 0.004, 0).boite(t * 1.09, h * 1.03, t * 0.2, ruban, 0, h / 2 + 0.004, 0);
  f.noeud(t * 0.36, ruban, 0, h * 1.02, 0, 0.4);
  return f.tourner(d, x, y, z, ry);
}

/** Sucre d'orge en crosse, à rayures en spirale. */
export function bonbon(f = new Charpente(), e = 1, x = 0, z = 0) {
  const chemin = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 0.3, 0], [0, 0.6, 0], [0.03, 0.72, 0], [0.12, 0.79, 0], [0.21, 0.73, 0], [0.235, 0.62, 0]].map((p) => new THREE.Vector3(...p))), n = 30, rep = chemin.computeFrenetFrames(n), p = new THREE.Vector3(), N = new THREE.Vector3();
  f.surface(12, n, (u, v) => {
    const i = Math.round(v * n), a = u * Math.PI * 2, r = v === 0 || v === 1 ? 0.03 : 0.052;
    chemin.getPointAt(v, p); N.copy(rep.normals[i]).multiplyScalar(Math.cos(a) * r).addScaledVector(rep.binormals[i], Math.sin(a) * r).add(p);
    return [N.x * e + x, N.y * e, N.z * e + z];
  }, (u, v) => ((u * 12 + v * n) % 6 < 3 ? '#d11f2a' : '#fff8ec'), { boucle: true, parFace: true });
  return f.sphere(0.034 * e, '#fff8ec', 0.235 * e + x, 0.62 * e, z, undefined, 1);
}
