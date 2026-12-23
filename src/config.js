// Tous les réglages d'équilibrage du jeu. Distances en mètres, durées en secondes.
export const CONFIG = {
  jardin: { taille: 60 },

  boule: {
    diametreDepart: 0.2,
    croissanceParMetre: 0.04, // m de diamètre gagnés par mètre roulé sur neige fraîche
    diametreMinVente: 0.25, // en dessous, le stand refuse (sinon on revendrait la boule neuve)
  },

  neige: {
    resolution: 320, // cases par côté de la grille
    dureeRepousse: 60,
  },

  vente: {
    prixBase: 60, // prix = prixBase × diamètre^prixExposant
    prixExposant: 2.3,
  },

  ameliorations: {
    force: {
      couts: [25, 120, 500, 2000, 8000],
      tailleMax: [0.6, 1, 1.6, 2.5, 4, 6],
    },
    pelle: {
      couts: [40, 180, 700, 2500, 9000],
      multiplicateur: 1.4, // croissance × 1,4 par niveau
    },
    bottes: {
      couts: [30, 150, 600, 2200, 8500],
      multiplicateur: 1.15, // vitesse +15 % par niveau (cumulés)
    },
  },

  // Objets à ramasser : chacun ajoute un pourcentage au prix de la prochaine vente.
  tresors: {
    retour: 40, // secondes avant qu'un objet ramassé réapparaisse ailleurs
    types: {
      bonbon: { nombre: 10, tailleMin: 0.3, rayon: 0.2, bonus: 0.05 },
      cadeau: { nombre: 7, tailleMin: 0.9, rayon: 0.35, bonus: 0.1 },
      bonhomme: { nombre: 4, tailleMin: 2.2, rayon: 0.5, bonus: 0.2 },
    },
  },

  // Le concurrent : on absorbe sa boule si la nôtre est plus grosse.
  rival: {
    arrivee: 20, // secondes de jeu après l'achat du premier niveau de Force
    retour: 30,
    vitesse: 2.6,
    vitesseFuite: 6.5,
    croissance: 0.07,
    tailleRelative: 0.6, // sa taille max, par rapport à la nôtre
    tailleMax: 2.6,
    bonus: 0.3,
  },

  // Décrets surprise, bourse et tempête en alternance.
  decrets: {
    premier: 50,
    intervalle: [40, 65],
    bourse: { duree: 30, facteur: 2 },
    tempete: { duree: 8, repousse: 9 }, // la neige revient 9 fois plus vite
  },

  // Une mission du Parti à la fois ; récompense = part du prix de la plus grosse boule possible.
  missions: {
    premiere: 1, // proposée après cette vente
    recompense: 0.35,
    recompenseMin: 10,
    margeChrono: 2.1, // temps accordé, par rapport au temps idéal
  },

  // Prix des tenues en € (absent = offerte, ou gagnée par un succès).
  tenues: {
    teteNue: 5, bonnetVert: 15, casquette: 40, beret: 60, fete: 80, cacheOreilles: 90, chantier: 120, toque: 150, seau: 180, lapin: 250,
    chapka: 300, sapin: 400, cadeau: 500, renne: 600, sorcier: 900, sombrero: 1200, viking: 2000, hautDeForme: 5000, couronne: 25000,
    ouvrier: 50, pull: 90, lutin: 140, raye: 220, doudoune: 300, noel: 450, pingouin: 600, renneHabit: 700, neige: 800, pdg: 1500, smoking: 2500,
    general: 3500, sapinHabit: 5000, royal: 15000,
    moustache: 20, nezRouge: 35, carotte: 60, lunettes: 80, soleil: 250, relief: 300, ski: 450, monocle: 3000,
    couNu: 5, echarpeRouge: 15, echarpeBleue: 15, supporter: 70, noeud: 120, grelots: 200, guirlande: 350, fraise: 1800,
    cape: 160, sac: 200, cartable: 240, drapeau: 380, cle: 700, cadeauDos: 900, ailes: 2200, fusee: 8000,
  },

  joueur: {
    vitesse: 4,
    acceleration: 9, // réactivité de la vitesse
    rayon: 0.32,
    virage: 9, // rad/s avec une boule minuscule
    virageLourdeur: 0.62, // plus c'est grand, plus une grosse boule tourne lentement
  },

  stand: {
    position: { x: 0, z: -14 },
    zone: { x: 0, z: -9.5, rayon: 3 },
    fermetureBoutique: 9.5, // la boutique se ferme au-delà de cette distance
  },

  maison: { x: -14, z: -23.5 },

  statue: { x: 0, z: 19, rayon: 1.6 }, // offerte après la victoire

  depart: { x: 0, z: 5, cap: Math.PI }, // cap π = vers le stand

  camera: {
    champ: 55,
    distance: 4.3,
    distanceParMetre: 2.3,
    hauteur: 3.4,
    hauteurParMetre: 1.55,
    suivi: 1.7, // vitesse à laquelle la caméra se replace derrière la boule
  },

  victoire: { diametre: 6 },
  sauvegarde: { cle: 'empire-boule-de-neige', intervalle: 5 },
};
