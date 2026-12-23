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
