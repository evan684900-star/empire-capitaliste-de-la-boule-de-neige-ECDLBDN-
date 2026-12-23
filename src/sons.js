/** Tous les sons sont fabriqués avec Web Audio : aucun fichier. */
export class Sons {
  constructor(actif = true) { this.actif = actif; this.parcouru = 0; }

  /** À appeler depuis un geste de l'utilisateur (règle des navigateurs). */
  demarrer() {
    if (!this.ctx) {
      const Ctx = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.sortie = this.ctx.createGain();
      this.sortie.gain.value = this.actif ? 0.8 : 0;
      this.sortie.connect(this.ctx.createDynamicsCompressor()).connect(this.ctx.destination);
      const n = this.ctx.sampleRate;
      this.bruitBlanc = this.ctx.createBuffer(1, n, n);
      const d = this.bruitBlanc.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  basculer(actif) {
    this.actif = actif;
    this.sortie?.gain.setTargetAtTime(actif ? 0.8 : 0, this.ctx.currentTime, 0.02);
  }

  get pret() { return this.actif && this.ctx?.state === 'running'; }

  note(freq, quand, duree, volume, type = 'sine', vers = freq) {
    if (!this.pret) return;
    const t = this.ctx.currentTime + quand, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (vers !== freq) o.frequency.exponentialRampToValueAtTime(vers, t + duree);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(volume, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    o.connect(g).connect(this.sortie);
    o.start(t); o.stop(t + duree + 0.02);
  }

  souffle(freq, q, quand, duree, volume, type = 'bandpass') {
    if (!this.pret) return;
    const t = this.ctx.currentTime + quand, s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = this.bruitBlanc;
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(volume, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    s.connect(f).connect(g).connect(this.sortie);
    s.start(t, Math.random() * Math.max(0, 1 - duree), duree + 0.02);
  }

  /** Crissement : de petits grains de bruit rythmés par la distance, plus graves si la boule est grosse. */
  crisser(distance, diametre, fraicheur) {
    this.parcouru += distance;
    if (this.parcouru < 0.34) return;
    this.parcouru = Math.random() * 0.08;
    const grave = 1 / (1 + diametre * 0.35);
    const v = (0.05 + 0.16 * fraicheur) * (1 + diametre * 0.08);
    this.souffle((1500 + Math.random() * 900) * grave, 1.6, 0, 0.09, v);
    this.souffle((3200 + Math.random() * 1500) * grave, 3, 0.03, 0.06, v * 0.6);
    if (diametre > 1.5) this.souffle(130, 0.8, 0, 0.16, Math.min(0.35, diametre * 0.06), 'lowpass');
  }

  ding() {
    this.souffle(2500, 1, 0, 0.05, 0.2);
    for (const [f, t] of [[1319, 0.02], [1976, 0.13]]) {
      this.note(f, t, 1.1, 0.26); this.note(f * 2.76, t, 0.45, 0.07); this.note(f * 2, t, 0.7, 0.08);
    }
  }
  achat() { [523, 659, 784, 1047].forEach((f, i) => this.note(f, i * 0.065, 0.22, 0.16, 'triangle')); }
  refus() { this.note(196, 0, 0.14, 0.13, 'square'); this.note(147, 0.13, 0.24, 0.13, 'square'); }
  lourd() { this.note(165, 0, 0.35, 0.3, 'triangle', 82); }
  fusee() { this.note(380, 0, 0.7, 0.035, 'sine', 1500); }
  explosion() { this.souffle(260, 0.5, 0, 0.9, 0.55, 'lowpass'); this.souffle(3800, 0.8, 0.12, 0.7, 0.06); }

  /** Refrain de « Vive le vent » (Jingle Bells, 1857, domaine public). */
  noel() {
    const mi = 659, fa = 698, sol = 784, re = 587, do_ = 523, n = 0.23;
    let t = 0.5;
    for (const [f, d] of [[mi, 1], [mi, 1], [mi, 2], [mi, 1], [mi, 1], [mi, 2], [mi, 1], [sol, 1], [do_, 1.5], [re, 0.5], [mi, 4],
      [fa, 1], [fa, 1], [fa, 1.5], [fa, 0.5], [fa, 1], [mi, 1], [mi, 1], [mi, 0.5], [mi, 0.5], [sol, 1], [sol, 1], [fa, 1], [re, 1], [do_, 4]]) {
      this.note(f * 2, t, 0.8, 0.11); this.note(f * 4, t, 0.4, 0.035); this.note(f / 2, t, d * n, 0.06, 'triangle');
      t += d * n;
    }
  }
}
