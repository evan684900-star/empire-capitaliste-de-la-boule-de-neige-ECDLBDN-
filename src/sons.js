// De vrais enregistrements en domaine public : origines dans sons/CREDITS.md.
const FICHIERS = Object.fromEntries(
  Object.entries(import.meta.glob('./sons/*.mp3', { eager: true, query: '?url', import: 'default' }))
    .map(([chemin, url]) => [chemin.slice(7, -4), url]),
);
const VOLUME = 0.85;
const hasard = (a, b) => a + Math.random() * (b - a);

export class Sons {
  constructor(actif = true) {
    this.actif = actif;
    this.parcouru = 0;
    this.sons = {};
    this.derniers = {};
    this.voixLibre = 0;
    this.essoufflement = 14;
    // Téléchargement dès l'accueil ; un son manquant reste muet, le jeu continue.
    this.telecharges = Object.entries(FICHIERS).map(async ([nom, url]) => {
      try { const r = await fetch(url); if (r.ok) return [nom, await r.arrayBuffer()]; } catch { /* hors ligne */ }
      return null;
    });
  }

  /** À appeler depuis un geste de l'utilisateur (règle des navigateurs). */
  demarrer() {
    if (!this.ctx) {
      const Ctx = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.sortie = this.ctx.createGain();
      this.sortie.gain.value = this.actif ? VOLUME : 0;
      this.sortie.connect(this.ctx.createDynamicsCompressor()).connect(this.ctx.destination);
      this.chargement = Promise.all(this.telecharges.map(async (p) => {
        const fichier = await p;
        if (!fichier) return;
        const [nom, donnees] = fichier;
        try { this.sons[nom] = await this.ctx.decodeAudioData(donnees); } catch { return; }
        if (nom === 'vent') this.jouer('vent', { volume: 0.16, boucle: true });
        if (nom === 'grelots') this.jouer('grelots', { volume: 0.3 });
      }));
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  basculer(actif) {
    this.actif = actif;
    this.sortie?.gain.setTargetAtTime(actif ? VOLUME : 0, this.ctx.currentTime, 0.02);
  }

  jouer(nom, { volume = 1, dans = 0, vitesse = 1, boucle = false } = {}) {
    const son = this.sons[nom];
    if (!son || (!this.actif && !boucle && son.duration < 10)) return null;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = son;
    s.playbackRate.value = vitesse;
    g.gain.value = volume;
    if (boucle) { s.loop = true; s.loopStart = 0.06; s.loopEnd = son.duration - 0.06; }
    s.connect(g).connect(this.sortie);
    s.start(this.ctx.currentTime + dans);
    return { source: s, gain: g };
  }

  /** Une variante au hasard, jamais deux fois la même de suite. */
  varier(nom, nombre, options) {
    let i;
    do i = 1 + Math.floor(Math.random() * nombre); while (i === this.derniers[nom]);
    this.derniers[nom] = i;
    return this.jouer(nom + i, options);
  }

  /** Une seule voix à la fois, sinon le peuple devient bavard. */
  dire(nom, { volume = 0.8, dans = 0, repos = 5 } = {}) {
    if (!this.ctx || this.ctx.currentTime < this.voixLibre) return;
    this.voixLibre = this.ctx.currentTime + dans + repos;
    this.jouer(nom, { volume, dans });
  }

  /** Pas dans la neige, rythmés par la distance ; plus graves et plus lourds avec une grosse boule. */
  crisser(distance, diametre, fraicheur) {
    this.parcouru += distance;
    if (this.parcouru < 0.95 + diametre * 0.08) return;
    this.parcouru = 0;
    const neige = 0.3 + 0.7 * fraicheur;
    this.varier('pas', 8, { volume: 0.42 * neige, vitesse: hasard(0.92, 1.1) });
    if (diametre > 1.2) this.varier('lourd', 4, { volume: Math.min(0.6, diametre * 0.12) * neige, vitesse: hasard(0.75, 0.95) - diametre * 0.04 });
    if (diametre > 2 && --this.essoufflement < 0) {
      this.essoufflement = hasard(9, 18);
      if (this.ctx?.currentTime > this.voixLibre) this.varier('effort', 4, { volume: 0.35 });
    }
  }

  vente(prix, victoire) {
    this.jouer('caisse', { volume: 0.8 });
    this.jouer('pieces', { volume: Math.min(0.65, 0.15 + Math.log10(prix + 1) * 0.14), dans: 0.55 });
    if (prix >= 400 && !victoire) this.jouer('foule', { volume: 0.4, dans: 0.3 });
    if (Math.random() < 0.3) this.dire('merci', { dans: 0.9, repos: 20 });
  }
  achat(type) {
    this.jouer('grelot', { volume: 0.5 });
    if (type === 'force') this.varier('effort', 4, { volume: 0.6, dans: 0.15 });
    else this.dire(type === 'pelle' ? 'allez' : 'vite', { dans: 0.15, repos: 1.5 });
  }
  ramasser(type, rang) {
    this.jouer('grelot', { volume: 0.4, vitesse: Math.min(1.8, 0.9 + rang * 0.06) }); // de plus en plus aigu
    if (type === 'bonhomme') { this.varier('choc', 2, { volume: 0.5 }); this.varier('effort', 4, { volume: 0.4, vitesse: 1.35, dans: 0.05 }); }
  }
  absorber() {
    this.jouer('choc2', { volume: 0.9, vitesse: 0.8 });
    this.varier('effort', 4, { volume: 0.5, vitesse: 1.25, dans: 0.05 });
    this.jouer('foule', { volume: 0.3, dans: 0.25 });
  }
  decret(nom) {
    if (nom === 'bourse') { this.jouer('caisse', { volume: 0.4 }); this.dire('vite', { dans: 0.6 }); }
    else { this.jouer('vent', { volume: 0.6 }); this.jouer('grelots', { volume: 0.2 }); }
  }
  succes() {
    if (!this.ctx || this.ctx.currentTime < (this.succesLibre ?? 0)) return; // plusieurs succès d'un coup : un seul carillon
    this.succesLibre = this.ctx.currentTime + 1;
    [0, 0.13, 0.26].forEach((dans, i) => this.jouer('grelot', { volume: 0.4, vitesse: 1 + i * 0.28, dans }));
  }
  mission() { this.jouer('pieces', { volume: 0.4 }); this.jouer('foule', { volume: 0.3, dans: 0.1 }); }
  habit() { this.jouer('grelot', { volume: 0.25, vitesse: hasard(1.2, 1.5) }); }
  photo() { this.jouer('pas3', { volume: 0.8, vitesse: 2.4 }); this.jouer('pas5', { volume: 0.8, vitesse: 2.8, dans: 0.09 }); }
  refus() { this.dire('non', { repos: 0.7 }); }
  tropLourd() { this.jouer('effort4', { volume: 0.65 }); }
  choc(diametre) {
    this.varier('choc', 2, { volume: Math.min(0.9, 0.35 + diametre * 0.12), vitesse: Math.max(0.6, 1.1 - diametre * 0.08) });
  }
  fusee() { this.jouer('fusee', { volume: 0.16, vitesse: hasard(0.9, 1.25) }); }
  explosion() { this.varier('feu', 3, { volume: hasard(0.25, 0.42), vitesse: hasard(0.85, 1.1), dans: 0.08 }); }

  /** Fin : foule, Père Noël, « Joyeux Noël » et « Mon beau sapin » au symphonion. */
  noel(complet) {
    this.jouer('foule', { volume: 0.6, dans: 0.4 });
    this.voixLibre = 0;
    this.dire('hoho', { dans: 1.2, volume: 0.9, repos: 6 });
    if (!complet || !this.ctx) return;
    this.jouer('noel', { volume: 0.95, dans: 3.7 });
    this.jouer('grelots', { volume: 0.25, dans: 3.2 });
    this.musique = this.jouer('sapin', { volume: 0.5, dans: 4.6 });
  }
  finNoel() {
    if (!this.musique) return;
    this.musique.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.4);
    this.musique.source.stop(this.ctx.currentTime + 2);
    this.musique = null;
  }
}
