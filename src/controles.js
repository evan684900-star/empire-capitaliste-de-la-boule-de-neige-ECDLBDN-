const PAR_TOUCHE = {
  z: 'haut', w: 'haut', arrowup: 'haut', s: 'bas', arrowdown: 'bas',
  q: 'gauche', a: 'gauche', arrowleft: 'gauche', d: 'droite', arrowright: 'droite',
};
const PAR_CODE = { KeyW: 'haut', KeyS: 'bas', KeyA: 'gauche', KeyD: 'droite' }; // claviers non latins

/** Clavier (ZQSD / WASD / flèches) + joystick tactile qui apparaît sous le doigt. */
export class Controles {
  constructor(zone, joystick) {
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

    if (!joystick) return;
    zone.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' || this.doigt !== null) return;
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
    return { x, y };
  }
}
