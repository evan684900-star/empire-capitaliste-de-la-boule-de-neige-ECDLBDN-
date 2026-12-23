import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/** Rendu final : éclat autour des lumières (débrayable) et finesse qui s'adapte à la machine. */
export class Image {
  constructor(toile, scene, cam) {
    this.rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true, powerPreference: 'high-performance' });
    this.rendu.shadowMap.enabled = true;
    this.rendu.shadowMap.type = THREE.PCFShadowMap;
    this.rendu.toneMapping = THREE.NeutralToneMapping; // garde les rouges et les ors bien francs
    this.scene = scene;
    this.cam = cam;
    this.finesse = Math.min(devicePixelRatio, 2);
    this.eclat = !matchMedia('(pointer: coarse)').matches; // les téléphones s'en passent
    this.fige = false;
    this.mesure = this.images = 0;

    const cible = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    this.chaine = new EffectComposer(this.rendu, cible);
    this.chaine.addPass(new RenderPass(scene, cam));
    // Seuil > 1 : seules les vraies sources de lumière débordent, pas la neige.
    this.chaine.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.42, 0.55, 1.25));
    this.chaine.addPass(new OutputPass());
  }

  redimensionner(l, h) {
    this.l = l; this.h = h;
    this.rendu.setPixelRatio(this.finesse);
    this.rendu.setSize(l, h, false);
    this.chaine.setPixelRatio(this.finesse);
    this.chaine.setSize(l, h);
  }

  /** Si la machine peine : d'abord on coupe l'éclat, puis on baisse la finesse. */
  surveiller(dt) {
    if (this.fige) return false;
    if (dt > 0.2) { this.mesure = this.images = 0; return false; } // onglet en veille
    this.mesure += dt; this.images++;
    if (this.mesure < 2.5) return false;
    const lent = this.images / this.mesure < 50;
    this.mesure = this.images = 0;
    if (!lent || (!this.eclat && this.finesse <= 0.75)) return false;
    if (this.eclat) this.eclat = false;
    else this.finesse = Math.max(0.75, this.finesse * 0.8);
    this.redimensionner(this.l, this.h);
    return true;
  }

  dessiner() {
    if (this.eclat) this.chaine.render();
    else this.rendu.render(this.scene, this.cam);
  }
}
