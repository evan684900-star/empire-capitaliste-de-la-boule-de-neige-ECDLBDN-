const PAR_TOUCHE = {
  z: 'haut', w: 'haut', arrowup: 'haut', s: 'bas', arrowdown: 'bas',
  q: 'gauche', a: 'gauche', arrowleft: 'gauche', d: 'droite', arrowright: 'droite',
};
const PAR_CODE = { KeyW: 'haut', KeyS: 'bas', KeyA: 'gauche', KeyD: 'droite' }; // claviers non latins

/** Clavier (ZQSD / WASD / flèches), manette, et joystick tactile qui apparaît sous le doigt. */
export class Controles {
  constructor(zone, joystick, tournerCamera) {
    this.touches = new Map(); // code physique → action, pour ne jamais « coller » une touche
    this.joy = { x: 0, y: 0 };
    this.doigt = null;
    this.el = joystick;
    this.manette = joystick?.firstElementChild;

    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const action = PAR_TOUCHE[e.key.toLowerCase()] ?? PAR_CODE[e.code];
      if (!action) return;
      if (e.key.startsWith('Arrow')) e.preventDefault();
      this.touches.set(e.code, action);
    });
    addEventListener('keyup', (e) => this.touches.delete(e.code));
    addEventListener('blur', () => this.relacher());

    // Menu et photo : tout glissement (souris ou doigt) est confié à « studio », le pincement zoome.
    this.studio = null; // { glisser(dx, dy), zoomer(facteur) }
    const doigts = new Map();
    const ecart = () => { const [a, b] = [...doigts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    zone.addEventListener('pointerdown', (e) => { if (this.studio) { doigts.set(e.pointerId, { x: e.clientX, y: e.clientY }); zone.setPointerCapture(e.pointerId); } });
    zone.addEventListener('pointermove', (e) => {
      const d = doigts.get(e.pointerId);
      if (!d) return;
      const avant = doigts.size === 2 ? ecart() : 0, dx = e.clientX - d.x, dy = e.clientY - d.y;
      d.x = e.clientX; d.y = e.clientY;
      if (avant) this.studio?.zoomer?.(avant / Math.max(1, ecart())); else this.studio?.glisser(dx, dy);
    });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(n, (e) => doigts.delete(e.pointerId));
    zone.addEventListener('wheel', (e) => { if (this.studio) { e.preventDefault(); this.studio.zoomer?.(Math.exp(e.deltaY * 0.001)); } }, { passive: false });

    // Souris : glisser fait tourner la caméra.
    zone.addEventListener('pointerdown', (e) => { if (!this.studio && e.pointerType === 'mouse' && e.button === 0) { this.souris = e.clientX; zone.setPointerCapture(e.pointerId); } });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || this.souris === undefined) return;
      if (!e.buttons) { this.souris = undefined; return; }
      tournerCamera?.((this.souris - e.clientX) * 0.005);
      this.souris = e.clientX;
    });
    zone.addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') this.souris = undefined; });

    if (!joystick) return;
    zone.addEventListener('pointerdown', (e) => {
      if (this.studio || e.pointerType === 'mouse' || this.doigt !== null) return;
      this.doigt = e.pointerId;
      zone.setPointerCapture(e.pointerId);
      this.origine = { x: e.clientX, y: e.clientY };
      this.el.style.left = `${e.clientX}px`;
      this.el.style.top = `${e.clientY}px`;
      this.el.classList.add('visible');
      this.bouger(e);
    });
    zone.addEventListener('pointermove', (e) => { if (e.pointerId === this.doigt) this.bouger(e); });
    const fin = (e) => { if (e.pointerId === this.doigt) this.relacherJoystick(); };
    zone.addEventListener('pointerup', fin);
    zone.addEventListener('pointercancel', fin);
    zone.addEventListener('lostpointercapture', fin);
  }

  bouger(e) {
    const course = 52;
    let x = (e.clientX - this.origine.x) / course, y = (e.clientY - this.origine.y) / course;
    const n = Math.hypot(x, y);
    if (n > 1) { x /= n; y /= n; }
    this.joy.x = x; this.joy.y = -y;
    this.manette.style.transform = `translate(${x * course}px, ${y * course}px)`;
  }
  relacherJoystick() {
    this.doigt = null;
    this.joy.x = this.joy.y = 0;
    this.el?.classList.remove('visible');
  }
  relacher() { this.touches.clear(); this.relacherJoystick(); }

  /** x : droite, y : avant, norme ≤ 1. */
  lire() {
    if (this.doigt !== null) return this.joy;
    const a = new Set(this.touches.values());
    let x = a.has('droite') - a.has('gauche'), y = a.has('haut') - a.has('bas');
    if (x && y) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
    if (!x && !y) {
      for (const m of navigator.getGamepads?.() ?? []) {
        if (!m || m.axes.length < 2) continue;
        const [mx, my] = m.axes, n = Math.hypot(mx, my);
        if (n > 0.2) return { x: mx / Math.max(1, n), y: -my / Math.max(1, n) };
      }
    }
    return { x, y };
  }
}
