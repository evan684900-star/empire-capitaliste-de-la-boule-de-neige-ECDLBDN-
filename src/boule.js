import * as THREE from 'three';

const BRUIT = `
  varying vec3 vBoule;
  uniform float uRayon;
  float h3(vec3 p) { p = fract(p * vec3(.1031, .1130, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
  float b3(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }`;

/** Boule de rayon 1 mise à l'échelle ; bosselée et tachetée pour que la rotation se voie. */
export class Boule {
  constructor(teinte = '#ffffff') {
    const g = new THREE.SphereGeometry(1, 56, 36);
    const pos = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const n = Math.sin(v.x * 4.1 + 1) * Math.sin(v.y * 3.7 + 2) * Math.sin(v.z * 4.5 + 0.5);
      v.multiplyScalar(0.985 + n * 0.055);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    this.rayon = { value: 1 };
    const mat = new THREE.MeshLambertMaterial({ color: teinte });
    mat.onBeforeCompile = (s) => {
      s.uniforms.uRayon = this.rayon;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vBoule;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBoule = position + 10.;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\n${BRUIT}`)
        .replace('#include <map_fragment>', `
          float paquet = b3(vBoule * 3.2), grain = b3(vBoule * 13.);
          float herbe = smoothstep(.8, .87, b3(vBoule * 5.5 + 4.)) * smoothstep(.35, .6, grain);
          float brindille = smoothstep(.93, .96, b3(vBoule * vec3(20., 6., 20.)));
          diffuseColor.rgb *= mix(vec3(.7, .81, .98), vec3(1.), smoothstep(.25, .65, paquet));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.24, .34, .12), herbe * .85);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.27, .17, .09), brindille * .7);`)
        .replace('#include <normal_fragment_maps>', `
          float relief = (paquet * .1 + grain * .016 - herbe * .02) * uRayon;
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1);
          normal = normalize(abs(det) * normal - sign(det) * (dFdx(relief) * r1 + dFdy(relief) * r2));`);
    };
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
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
    this.rayon.value = rayon;
    this.mesh.position.set(x, rayon, z);
    this.mesh.scale.setScalar(Math.max(0.001, rayon * rebond));
  }
}
