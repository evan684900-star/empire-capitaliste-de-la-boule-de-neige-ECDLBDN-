// Tous les réglages d'équilibrage du jeu. Distances en mètres, durées en secondes.
export const CONFIG = {
  jardin: { taille: 60 },

  boule: {
    diametreDepart: 0.2,
    croissanceParMetre: 0.04, // m de diamètre gagnés par mètre roulé sur neige fraîche
    frein: 0.6, // une grosse boule grossit moins vite : croissance ÷ (1 + frein × diamètre)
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

  // Les 5 premiers niveaux font l'Acte I ; les suivants s'ouvrent après la boule de 6 m.
  ameliorations: {
    niveauxActe1: 5,
    force: {
      couts: [25, 150, 800, 4000, 15000, 35000, 100000, 250000, 600000],
      tailleMax: [0.6, 1, 1.6, 2.5, 4, 6, 8, 11, 15, 20],
    },
    pelle: {
      couts: [40, 220, 1100, 4500, 16000, 25000, 70000, 180000, 420000],
      multiplicateur: 1.3, // croissance × 1,3 par niveau
      multiplicateurActe2: 1.3,
    },
    bottes: {
      couts: [30, 180, 900, 3800, 14000, 20000, 60000, 150000, 360000],
      multiplicateur: 1.15, // vitesse +15 % par niveau (cumulés)
      multiplicateurActe2: 1.07,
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

  // Acte II : la clôture tombe et NOTRE boule avale le décor. Bonus ajouté au prix de la prochaine vente.
  acte2: {
    taille: 120,
    resolution: 512,
    victoire: 20,
    retour: 80, // secondes avant qu'une chose avalée soit reconstruite
    proies: {
      sapin: { tailleParEchelle: 4.2, bonus: 0.02 }, // taille nécessaire = 4,2 × échelle du sapin
      cadeaux: { tailleMin: 4.5, bonus: 0.04 },
      camarade: { tailleMin: 4.8, bonus: 0.05 },
      lampadaire: { tailleMin: 4.5, bonus: 0.02 },
      affiche: { tailleMin: 5, bonus: 0.03 },
      voiture: { tailleMin: 6.5, bonus: 0.05 },
      statue: { tailleMin: 8.5, bonus: 0.1 },
      maison: { tailleMin: 10, bonus: 0.1 },
      banque: { tailleMin: 13, bonus: 0.3 },
      mairie: { tailleMin: 16, bonus: 0.4 },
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
    tailleMaxActe2: 7,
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
    teteNue: 40, bonnetVert: 120, casquette: 320, beret: 480, fete: 640, cacheOreilles: 720, chantier: 1900, toque: 2400, seau: 2900, lapin: 4000,
    chapka: 4800, sapin: 6400, cadeau: 8000, renne: 9600, sorcier: 14000, sombrero: 34000, viking: 56000, hautDeForme: 140000, couronne: 1000000,
    ouvrier: 400, pull: 720, lutin: 2200, raye: 3500, doudoune: 4800, noel: 7200, pingouin: 9600, renneHabit: 11000, neige: 13000, pdg: 42000, smoking: 70000,
    general: 98000, sapinHabit: 140000, royal: 600000,
    moustache: 160, nezRouge: 280, carotte: 480, lunettes: 640, soleil: 4000, relief: 4800, ski: 7200, monocle: 84000,
    couNu: 40, echarpeRouge: 120, echarpeBleue: 120, supporter: 560, noeud: 1900, grelots: 3200, guirlande: 5600, fraise: 50000,
    cape: 2600, sac: 3200, cartable: 3800, drapeau: 6100, cle: 11000, cadeauDos: 14000, ailes: 62000, fusee: 220000,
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
