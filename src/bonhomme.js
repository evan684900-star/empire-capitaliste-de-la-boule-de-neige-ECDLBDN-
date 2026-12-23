import * as THREE from 'three';
import { ETOFFE } from './couture.js';
import { coudre, dessinerVisage, tenueValide } from './gardeRobe.js';

const mix = THREE.MathUtils.lerp, borne = THREE.MathUtils.clamp;

// Poses du mode photo. bras et coudes : [gauche, droite], chacun en rotation (x, z).
export const POSES = {
  pousse: null, // l'attitude normale du jeu
  salut: { nom: 'Salut', buste: 0, bras: [[0.1, -0.2], [0, 2.35]], coudes: [[-0.25, 0.1], [0, 0.45]], agite: true, humeur: 'joie' },
  triomphe: { nom: 'Triomphe', buste: -0.1, bras: [[0, -2.45], [0, 2.45]], coudes: [[0, -0.35], [0, 0.35]], humeur: 'joie', jambes: 0.16 },
  patron: { nom: 'Patron', buste: -0.06, bras: [[0.2, -0.95], [0.2, 0.95]], coudes: [[-0.3, 1.5], [-0.3, -1.5]], humeur: 'ruse', jambes: 0.14 },
  orateur: { nom: 'Discours', buste: 0.08, bras: [[-0.55, -0.25], [-2.35, 0.25]], coudes: [[-1.5, 0.5], [-0.35, 0]], humeur: 'cri', jambes: 0.1 },
  trone: { nom: 'Trône', buste: -0.05, bras: [[0, -1.95], [0, 1.95]], coudes: [[0, -0.8], [0, 0.8]], trone: true, humeur: 'joie' },
  repos: { nom: 'Vitrine', buste: 0, bras: [[0, -0.24], [0, 0.24]], coudes: [[-0.28, 0.08], [-0.28, -0.08]] },
};

// Humeurs : yeux, bouche, sourcils (hauteur, inclinaison)
const HUMEURS = {
  neutre: { yeux: 'yeux', bouche: 'sourire', haut: 0, incl: 0.1 },
  joie: { yeux: 'ris', bouche: 'rire', haut: 0.012, incl: 0.16 },
  effort: { yeux: 'yeux', bouche: 'effort', haut: -0.008, incl: -0.3 },
  peine: { yeux: 'serres', bouche: 'effort', haut: -0.004, incl: -0.3 },
  surprise: { yeux: 'yeux', bouche: 'oh', haut: 0.016, incl: 0.25 },
  cri: { yeux: 'yeux', bouche: 'rire', haut: 0.004, incl: -0.32 },
  ruse: { yeux: 'yeux', bouche: 'rictus', haut: 0.002, incl: -0.12 },
};
const HAUT_YEUX = 0.132, HAUT_SOURCILS = 0.187;

/** Ressort amorti : sert à tout ce qui pend, flotte ou rebondit. */
class Ressort {
  v = 0; vit = 0;
  constructor(raideur, frein) { this.k = raideur; this.f = frein; }
  maj(cible, dt) {
    for (let r = Math.min(dt, 0.1); r > 1e-5; r -= 1 / 90) {
      const h = Math.min(r, 1 / 90);
      this.vit += ((cible - this.v) * this.k - this.vit * this.f) * h;
      this.v += this.vit * h;
    }
    return this.v;
  }
}

/** Petit bonhomme habillé par la garde-robe, environ 1,2 m. L'avant est +z. */
export class Bonhomme {
  /** @param options { materiau, cheveux, humeur } : pour la statue et le concurrent. */
  constructor(tenue, { materiau = ETOFFE, cheveux, humeur = 'neutre' } = {}) {
    Object.assign(this, { materiau, cheveux, humeurBase: humeur });
    this.groupe = new THREE.Group();
    const noeud = (x, y, z, parent) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
    this.buste = noeud(0, 0.38, 0, this.groupe);
    this.tete = noeud(0, 0.43, 0, this.buste); // à part : elle se redresse quand le buste se penche
    this.tete.scale.setScalar(1.1);
    this.bras = [-1, 1].map((s) => noeud(s * 0.18, 0.33, 0, this.buste));
    this.coudes = this.bras.map((b) => noeud(0, -0.15, 0, b));
    this.jambes = [-1, 1].map((s) => noeud(s * 0.09, 0.38, 0, this.groupe));
    this.genoux = this.jambes.map((j) => noeud(0, -0.17, 0, j));
    this.souples = {
      pointe: { noeud: noeud(0, 0, 0, this.tete), x: new Ressort(110, 7), z: new Ressort(95, 6) },
      pans: { noeud: noeud(0, 0, 0, this.buste), x: new Ressort(60, 7), z: new Ressort(50, 6) },
      voile: { noeud: noeud(0, 0, 0, this.buste), x: new Ressort(45, 7), z: new Ressort(45, 7) },
    };
    this.phase = this.lisse = this.souffle = this.vent = this.repos = this.roulis = 0;
    this.cligne = 2;
    this.reaction = null;
    this.pose = 'pousse';
    this.meshes = [];

    this.face = {};
    for (const [nom, a] of Object.entries(dessinerVisage(cheveux))) this.face[nom] = a.geometrie();
    const trait = (g, parent = this.tete) => { const m = new THREE.Mesh(g, materiau); parent.add(m); return m; };
    this.sourcils = [-1, 1].map((s) => trait(this.face.sourcil, noeud(s * 0.063, HAUT_SOURCILS, 0.146, this.tete)).parent);
    delete this.face.sourcil;
    for (const [nom, g] of Object.entries(this.face)) {
      this.face[nom] = trait(g);
      if (['yeux', 'ris', 'serres'].includes(nom)) this.face[nom].position.y = HAUT_YEUX;
    }
    this.exprimer(humeur);
    this.habiller(tenue);
  }

  habiller(tenue) {
    for (const m of this.meshes) { m.removeFromParent(); m.geometry.dispose(); }
    const p = coudre(tenueValide(tenue), { cheveux: this.cheveux });
    const poser = (parent, geometrie) => {
      const m = new THREE.Mesh(geometrie, this.materiau);
      m.castShadow = m.receiveShadow = true;
      parent.add(m);
      return m;
    };
    this.meshes = [poser(this.buste, p.buste.geometrie()), poser(this.tete, p.tete.geometrie())];
    for (const [noeuds, a] of [[this.bras, p.bras], [this.coudes, p.avantBras], [this.jambes, p.cuisse], [this.genoux, p.tibia]]) {
      const g = a.geometrie();
      for (const n of noeuds) this.meshes.push(poser(n, g));
    }
    for (const [nom, s] of Object.entries(this.souples)) {
      if (!p[nom]) continue;
      s.noeud.position.copy(p[nom].pivot);
      this.meshes.push(poser(s.noeud, p[nom].geometrie()));
    }
  }

  /** Humeur passagère : « joie », « surprise », « peine »… pendant quelques secondes. */
  reagir(humeur, duree) { this.reaction = { humeur, duree, reste: duree }; }

  exprimer(nom, dt = 0) {
    const h = HUMEURS[nom];
    if (nom !== this.humeur) {
      this.humeur = nom;
      for (const [cle, m] of Object.entries(this.face)) m.visible = cle === h.yeux || cle === h.bouche;
    }
    const k = dt ? Math.min(1, dt * 14) : 1;
    for (const [i, s] of this.sourcils.entries()) {
      s.position.y += (HAUT_SOURCILS + h.haut - s.position.y) * k;
      s.rotation.z += ((i ? -1 : 1) * h.incl - s.rotation.z) * k;
    }
    // Clignement
    this.cligne -= dt;
    if (this.cligne < -0.13) this.cligne = 1.5 + Math.random() * 3.5;
    this.face.yeux.scale.y = this.cligne < 0 ? 0.12 : nom === 'surprise' ? 1.15 : 1;
  }

  /** Pompon, écharpe et cape : ils traînent derrière et rebondissent à chaque pas. */
  flotter(dt, elan, rebond, cote) {
    this.vent += dt;
    const brise = Math.sin(this.vent * 1.9) + Math.sin(this.vent * 3.1 + 1) * 0.6, fremit = Math.sin(this.vent * 13) * elan;
    const { pointe, pans, voile } = this.souples;
    pointe.noeud.rotation.set(borne(pointe.x.maj(-elan * 0.28 - rebond * 0.5 + brise * 0.02, dt), -0.7, 0.4), 0, borne(pointe.z.maj(cote * 0.9 + brise * 0.04, dt), -0.6, 0.6));
    pans.noeud.rotation.set(borne(pans.x.maj(elan * 0.75 + rebond * 0.5 + fremit * 0.1 + brise * 0.025 + 0.04, dt), 0, 1.5), 0, borne(pans.z.maj(cote * 1.2 + brise * 0.05 + fremit * 0.06, dt), -0.6, 0.6));
    voile.noeud.rotation.set(borne(voile.x.maj(elan * 0.4 + rebond * 0.2 + fremit * 0.05 + brise * 0.02, dt), -0.02, 0.9), 0, borne(voile.z.maj(cote * 0.5 + brise * 0.015, dt), -0.3, 0.3));
  }

  /** Immobile dans une pose, tourné vers « cap ». */
  poser(jeu, dt, cap) {
    const p = POSES[this.pose];
    this.souffle += dt;
    const r = Math.sin(this.souffle * 2.4), assis = p.trone && jeu.diametre > 0.8;
    if (p.trone) this.groupe.position.set(jeu.x, jeu.diametre * 0.985 - (assis ? 0.31 : 0), jeu.z); else this.groupe.position.set(jeu.jx, 0, jeu.jz);
    this.groupe.rotation.set(0, cap, 0);
    this.buste.rotation.set(p.buste, 0, 0);
    this.buste.scale.y = 1 + r * 0.015;
    this.tete.rotation.set(-p.buste + r * 0.012, Math.sin(this.souffle * 0.8) * 0.07, Math.sin(this.souffle * 1.1) * 0.035);
    for (const [i, [x, z]] of p.bras.entries()) this.bras[i].rotation.set(x, 0, z + (p.agite && i ? Math.sin(this.souffle * 7) * 0.12 : r * 0.03 * Math.sign(z)));
    for (const [i, [x, z]] of p.coudes.entries()) this.coudes[i].rotation.set(x, 0, z + (p.agite && i ? Math.sin(this.souffle * 7) * 0.35 : 0));
    for (const [i, j] of this.jambes.entries()) {
      j.rotation.set(assis ? -1.25 : 0, 0, (i ? 1 : -1) * (assis ? 0.2 : p.jambes ?? 0.08));
      this.genoux[i].rotation.set(assis ? 0.45 + Math.sin(this.souffle * 3 + i * Math.PI) * 0.12 : 0, 0, 0);
    }
    this.exprimer(p.humeur ?? this.humeurBase, dt);
    this.flotter(dt, 0, 0, 0);
  }

  maj(jeu, dt, cap) {
    if (POSES[this.pose]) return this.poser(jeu, dt, cap);
    this.groupe.position.set(jeu.jx, 0, jeu.jz);
    const avant = this.groupe.rotation.y;
    this.groupe.rotation.y = Math.atan2(jeu.x - jeu.jx, jeu.z - jeu.jz);

    const allure = Math.min(1, jeu.vitesse / 3), l = this.lisse += (allure - this.lisse) * Math.min(1, dt * 10);
    this.phase += jeu.vitesse * dt * 3.6;
    const pas = Math.sin(this.phase), elance = Math.cos(this.phase);
    for (const [i, s] of [1, -1].entries()) {
      this.jambes[i].rotation.set(s * pas * 0.75 * l - Math.max(0, -s * elance) * 0.35 * l, 0, 0);
      this.genoux[i].rotation.set(Math.max(0, -s * elance) * 1.05 * l + 0.05, 0, 0); // le genou plie quand la jambe revient
    }
    this.groupe.position.y = Math.abs(elance) * 0.045 * l;

    // Il se penche dans les virages.
    const d = dt > 0 ? (this.groupe.rotation.y - avant) / dt : 0, virage = Math.abs(d) < 12 ? borne(d * 0.06, -0.22, 0.22) * l : 0;
    this.roulis += (virage - this.roulis) * Math.min(1, dt * 8);

    // Petite boule : plié en deux, bras vers le sol. Grosse boule : bras tendus devant.
    const t = borne(jeu.diametre / 1.1, 0, 1), lourd = borne((jeu.diametre - 1.6) / 2.5, 0, 1);
    const pench = mix(0.95, 0.3, t) * mix(0.75, 1, l) + lourd * 0.12 * l;
    this.souffle += dt * (1 + lourd * l);
    this.buste.scale.y = 1 + Math.sin(this.souffle * 2.4) * 0.015 * (1 - l * (1 - lourd)); // il respire
    this.buste.rotation.set(pench, pas * 0.09 * l, pas * 0.05 * l - this.roulis);

    // À l'arrêt, il finit par regarder autour de lui.
    this.repos = jeu.vitesse > 0.1 ? 0 : this.repos + dt;
    const curieux = borne((this.repos - 1.5) * 0.8, 0, 1);
    this.tete.rotation.set(-pench * 0.75, Math.sin(this.souffle * 0.9) * 0.65 * curieux - pas * 0.06 * l + this.roulis * 1.6, 0);

    const angle = mix(0.75, 1.75, t), pli = 0.45 - t * 0.12;
    for (const [i, s] of [1, -1].entries()) {
      this.bras[i].rotation.set(-angle - pench + pli * 0.55 + s * pas * 0.12 * l, 0, 0);
      this.coudes[i].rotation.set(-pli, 0, 0);
    }

    // Humeur : une réaction passagère, sinon l'effort quand la boule est lourde.
    let humeur = lourd > 0.25 && l > 0.5 ? 'effort' : this.humeurBase;
    const r = this.reaction;
    if (r) {
      r.reste -= dt;
      humeur = r.humeur;
      if (r.humeur === 'joie') { // bras au ciel et petit saut
        const e = 1 - r.reste / r.duree, k = borne(Math.min(e * 7, (1 - e) * 5), 0, 1);
        for (const [i, b] of this.bras.entries()) { b.rotation.x = mix(b.rotation.x, -pench, k); b.rotation.z = (i ? 1 : -1) * 2.5 * k; this.coudes[i].rotation.x *= 1 - k; }
        this.buste.rotation.x = mix(pench, -0.05, k);
        for (const b of this.bras) b.rotation.x = mix(b.rotation.x, 0, k);
        this.tete.rotation.x = mix(this.tete.rotation.x, 0, k);
        this.groupe.position.y += Math.abs(Math.sin(e * Math.PI * 3)) * 0.2 * k;
      }
      if (r.reste <= 0) this.reaction = null;
    }
    this.exprimer(humeur, dt);
    this.flotter(dt, l * Math.min(1.35, 0.6 + jeu.vitesse * 0.09), (Math.abs(elance) - 0.64) * l, this.roulis + pas * 0.1 * l);
  }
}
