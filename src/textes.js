// Ligne du Parti : on écrit toujours « NOTRE boule », mais « TON argent ».
export const MESSAGES_VENTE = [
  "NOTRE boule a été vendue. L'argent est à toi.",
  'Le peuple te remercie. Le peuple ne touchera rien.',
  'Partage équitable : 100 % pour toi.',
  'NOTRE effort, TON bénéfice. Merci à tous les camarades.',
  'Le comité a voté : TON argent reste TON argent.',
  'NOTRE boule rejoint le patrimoine commun. TON portefeuille aussi, mais sans le commun.',
];

export const MESSAGE_REFUS = "NOTRE boule est minuscule. Même le marché libre a sa dignité : fais-la grossir.";
export const MESSAGE_MAX = 'Trop lourde ! Va la vendre';

export const MESSAGES_TRESOR = {
  bonbon: "Sucre d'orge nationalisé. La plus-value est à toi.",
  cadeau: 'Cadeau réquisitionné pour NOTRE boule. Le ruban aussi.',
  bonhomme: 'Un camarade a rejoint NOTRE boule. Il ne sera pas payé.',
};
export const RIVAL = {
  arrivee: 'Un concurrent rôde dans le jardin. Fonce-lui dedans avec NOTRE boule !',
  absorbe: "Concurrence éliminée. Le marché est libre : il t'appartient.",
  tropGros: 'Sa boule est plus grosse que NOTRE boule. Reviens avec des arguments.',
};
export const DECRETS = {
  bourse: { titre: 'Prix × 2', texte: "Le cours de la neige s'envole. Cours la vendre !" },
  tempete: { titre: 'Tempête', texte: "L'État réimprime de la neige. Beaucoup de neige." },
};
export const ACTE2 = {
  titre: "Acte II : l'Expropriation",
  texte: 'La clôture est abolie. Tout ce qui est plus petit que NOTRE boule lui appartient.',
};
/** Une phrase par sorte de chose avalée, la première fois. */
export const MESSAGES_PROIE = {
  sapin: 'La forêt est nationalisée. Le bois est à toi.',
  cadeaux: 'Noël a été réquisitionné.',
  camarade: 'Le Président-Directeur-Camarade a pris NOTRE boule en marche.',
  lampadaire: "Le peuple n'avait pas besoin de voir.",
  affiche: 'La propagande adhère enfin à quelque chose.',
  voiture: 'Transports en commun : NOTRE boule, départ immédiat.',
  statue: "Tu t'es avalé toi-même. Belle autocritique.",
  maison: 'Logement collectif. TON loyer tombe le premier du mois.',
  banque: "Fusion-acquisition réussie. La banque était d'accord, maintenant.",
  mairie: "La mairie a rejoint NOTRE boule. Il n'y a plus de recours.",
};
export const PLAQUES = {
  mairie: ['MAIRIE DU PEUPLE', 'Ouverte à tous. Fermée le reste du temps.'],
  banque: ['BANQUE POPULAIRE PRIVÉE', "Nous gardons NOTRE argent. Surtout le tien."],
};
export const FINS = {
  victoire: { bilan: 'NOTRE boule est immense.\nTON compte en banque aussi.', titre: 'Joyeux Noël !', bouton: "Acte II : l'Expropriation" },
  empire: { bilan: "NOTRE boule a tout avalé.\nIl ne reste que TON compte en banque.", titre: 'Joyeux Empire !', bouton: "Continuer à t'enrichir" },
};

export const BOUTIQUE = {
  force: { nom: 'Force', slogan: 'Des muscles collectifs, attachés à tes bras.', effet: 'Taille max de NOTRE boule' },
  pelle: { nom: 'Pelle', slogan: 'La neige appartient à tous. Prends tout.', effet: 'Croissance de NOTRE boule' },
  bottes: { nom: 'Bottes', slogan: 'Cours plus vite vers TON argent.', effet: 'Ta vitesse' },
};

export const AFFICHES = [
  ['ROULONS ENSEMBLE,', 'ENCAISSE SEUL'],
  ["CAR C'EST NOTRE", 'BOULE DE NEIGE'],
  ['LA NEIGE EST À TOUS,', 'LA CAISSE EST À TOI'],
  ['CAMARADE, POUSSE !', 'LE MARCHÉ TE REGARDE'],
  ['LE FLOCON SEUL FOND,', 'LA BOULE RAPPORTE'],
  ['TOUS ÉGAUX', 'DEVANT TON PROFIT'],
];
