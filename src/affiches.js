import * as THREE from 'three';

const ROUGE = '#b3161b', FONCE = '#7d0c14', OR = '#f5bf3d', CREME = '#fff5de';
const L = 512, H = 720;

function toile(l, h) {
  const c = document.createElement('canvas');
  c.width = l; c.height = h;
  return [c, c.getContext('2d')];
}
function texture(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
/** Écrit une ligne en ajustant le corps à la largeur voulue. */
function ligne(g, texte, x, y, largeur, corpsMax, couleur) {
  g.font = `700 100px Oswald, sans-serif`;
  const corps = Math.min(corpsMax, (largeur / g.measureText(texte).width) * 100);
  g.font = `700 ${corps}px Oswald, sans-serif`;
  g.fillStyle = couleur;
  g.fillText(texte, x, y);
}

/** Affiche de propagande : boule de neige rayonnante sur soleil rouge et or. */
export function textureAffiche([haut, bas]) {
  const [c, g] = toile(L, H);
  const cx = L / 2, cy = 330;
  g.fillStyle = ROUGE; g.fillRect(0, 0, L, H);
  const n = 18;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, d = Math.PI / n / 2;
    g.fillStyle = i % 2 ? OR : '#d8352b';
    g.beginPath(); g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(a - d) * 900, cy + Math.sin(a - d) * 900);
    g.lineTo(cx + Math.cos(a + d) * 900, cy + Math.sin(a + d) * 900);
    g.fill();
  }
  // Collines de neige et petite foule qui pousse
  g.fillStyle = CREME; g.beginPath(); g.ellipse(cx, 640, 420, 130, 0, 0, 7); g.fill();
  // La boule
  g.fillStyle = OR; g.beginPath(); g.arc(cx, cy, 168, 0, 7); g.fill();
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx, cy, 150, 0, 7); g.fill();
  g.save(); g.clip();
  g.fillStyle = '#b9d0ee'; g.beginPath(); g.arc(cx, cy, 150, 0, 7); g.arc(cx - 34, cy - 34, 150, 0, 7, true); g.fill();
  for (const [x, y, r] of [[-60, -40, 13], [30, -75, 9], [-15, 35, 16], [70, 5, 10], [-85, 40, 8]]) {
    g.beginPath(); g.arc(cx + x, cy + y, r, 0, 7); g.fill();
  }
  g.restore();
  for (const [x, s] of [[cx - 175, 1.15], [cx - 112, 0.9], [cx + 175, -1.15], [cx + 112, -0.9]]) {
    g.save(); g.translate(x, 540); g.scale(s, Math.abs(s));
    g.fillStyle = FONCE;
    g.beginPath(); g.moveTo(-24, 40); g.lineTo(-10, -32); g.lineTo(14, -32); g.lineTo(18, 40); g.fill();
    g.beginPath(); g.moveTo(0, -28); g.lineTo(44, -52); g.lineTo(46, -40); g.lineTo(8, -8); g.fill();
    g.beginPath(); g.arc(4, -46, 13, 0, 7); g.fill();
    g.beginPath(); g.moveTo(-11, -52); g.lineTo(-4, -84); g.lineTo(19, -52); g.fill();
    g.restore();
  }
  // Bandeaux
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = FONCE; g.fillRect(0, 22, L, 84); g.fillRect(0, 590, L, 108);
  ligne(g, haut, cx, 66, L - 80, 56, CREME);
  ligne(g, bas, cx, 645, L - 76, 82, OR);
  g.strokeStyle = OR; g.lineWidth = 12; g.strokeRect(14, 14, L - 28, H - 28);
  return texture(c);
}

export function textureEnseigne() {
  const [c, g] = toile(1024, 220);
  g.fillStyle = ROUGE; g.fillRect(0, 0, 1024, 220);
  g.strokeStyle = OR; g.lineWidth = 12; g.strokeRect(10, 10, 1004, 200);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  ligne(g, 'COMPTOIR DU PEUPLE', 512, 88, 900, 104, OR);
  ligne(g, 'Ici, on achète NOTRE boule. La caisse est à toi.', 512, 172, 900, 40, CREME);
  return texture(c);
}

/** Plaque de bâtiment : un titre, une précision mesquine. */
export function texturePlaque(titre, detail) {
  const [c, g] = toile(1024, 200);
  g.fillStyle = FONCE; g.fillRect(0, 0, 1024, 200);
  g.strokeStyle = OR; g.lineWidth = 10; g.strokeRect(9, 9, 1006, 182);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  ligne(g, titre, 512, 80, 900, 92, OR);
  ligne(g, detail, 512, 156, 900, 38, CREME);
  return texture(c);
}

/** Halo doux pour les ampoules et les particules. */
export function textureHalo() {
  const [c, g] = toile(64, 64);
  const d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(0.25, 'rgba(255,255,255,.55)'); d.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = d; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
