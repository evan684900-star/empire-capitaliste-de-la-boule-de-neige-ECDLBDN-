import { TYPES, NIVEAU_MAX } from './economie.js';

// s : statistiques de toute la carrière ; e : événement en cours ; v : ses données.
const vente = (f) => (s, e, v) => e === 'vente' && f(v);
const objectif = (stat, n) => ({ quand: (s) => s[stat] >= n, avance: (s) => [s[stat], n] });

export const SUCCES = {
  premiere: { nom: 'Première plus-value', texte: 'Vends NOTRE boule une première fois.', ...objectif('ventes', 1) },
  stakhanov: { nom: 'Ouvrier modèle', texte: 'Vends 25 boules.', ...objectif('ventes', 25) },
  cent: { nom: 'A refusé de partager 100 fois', texte: 'Vends 100 boules sans rien donner au peuple.', ...objectif('ventes', 100) },
  metre: { nom: 'Classe moyenne', texte: "Vends NOTRE boule à 1 m ou plus.", quand: vente((v) => v.diametre >= 1) },
  bourgeoise: { nom: 'Boule bourgeoise', texte: 'Vends NOTRE boule à 2,5 m ou plus.', quand: vente((v) => v.diametre >= 2.5) },
  victoire: { nom: "Boule d'État", texte: 'Vends NOTRE boule à 6 m.', quand: vente((v) => v.victoire) },
  rapide: { nom: 'Plan quinquennal en 20 minutes', texte: 'Vends la première boule de 6 m en moins de 20 minutes.', quand: vente((v) => v.premiereVictoire && v.temps < 1200) },
  empire: { nom: 'L\'Empire', texte: 'Vends NOTRE boule à 20 m.', quand: vente((v) => v.empire) },
  foret: { nom: 'Politique forestière', texte: 'Avale 50 sapins.', ...objectif('foret', 50) },
  immobilier: { nom: 'Magnat de l\'immobilier', texte: 'Avale 10 maisons.', ...objectif('maisons', 10) },
  banque: { nom: 'Fusion-acquisition', texte: 'Avale la banque.', quand: (s, e, v) => e === 'avale' && v.genre === 'banque' },
  mairie: { nom: 'Séparation des pouvoirs', texte: 'Avale la mairie.', quand: (s, e, v) => e === 'avale' && v.genre === 'mairie' },
  autocritique: { nom: 'Autocritique', texte: 'Avale TA propre statue.', quand: (s, e, v) => e === 'avale' && v.genre === 'statue' },
  naine: { nom: 'Vente à perte', texte: 'Vends NOTRE boule à moins de 30 cm.', quand: vente((v) => v.diametre < 0.3) },
  refus: { nom: 'La dignité du marché', texte: 'Fais refuser une boule minuscule au stand.', quand: (s, e) => e === 'refus' },
  riche1: { nom: 'Petit épargnant', texte: 'Possède 1 000 € d\'un coup.', quand: (s, e, v) => v.argent >= 1000 },
  riche2: { nom: 'Grand capital', texte: 'Possède 10 000 € d\'un coup.', quand: (s, e, v) => v.argent >= 10000 },
  riche3: { nom: 'Le un pour cent', texte: 'Possède 50 000 € d\'un coup.', quand: (s, e, v) => v.argent >= 50000 },
  riche4: { nom: 'Trop gros pour fondre', texte: 'Possède 1 000 000 € d\'un coup.', quand: (s, e, v) => v.argent >= 1e6 },
  initie: { nom: "Délit d'initié", texte: 'Vends pendant que le prix double.', quand: vente((v) => v.bourse) },
  bonus: { nom: 'Boule à tout faire', texte: 'Vends NOTRE boule avec +100 % de bonus.', quand: vente((v) => v.bonus >= 0.995) },
  opa: { nom: 'OPA hostile', texte: 'Absorbe le concurrent.', ...objectif('absorptions', 1) },
  monopole: { nom: 'Monopole', texte: 'Absorbe 10 concurrents.', ...objectif('absorptions', 10) },
  glaces: { nom: 'Lutte des glaces', texte: 'Fonce dans un concurrent plus gros que toi.', quand: (s, e) => e === 'tropGros' },
  objets: { nom: 'Réquisition générale', texte: 'Ramasse 50 objets.', ...objectif('objets', 50) },
  camarades: { nom: 'Regroupement de camarades', texte: 'Colle 3 bonshommes de neige sur la même boule.', quand: (s, e, v) => e === 'ramasse' && v.bonshommes >= 3 },
  sapins: { nom: 'Bûcheron amateur', texte: 'Percute 20 sapins.', ...objectif('sapins', 20) },
  distance1: { nom: 'Marche populaire', texte: 'Roule 1 km.', ...objectif('distance', 1000) },
  distance10: { nom: 'La longue roulade', texte: 'Roule 10 km.', ...objectif('distance', 10000) },
  equipe: { nom: 'Appareil productif complet', texte: 'Achète toutes les améliorations.', quand: (s, e, v) => e === 'achat' && TYPES.every((t) => v.niveaux[t] >= NIVEAU_MAX) },
  mission1: { nom: 'Bon élément', texte: 'Accomplis une mission du Parti.', ...objectif('missions', 1) },
  mission10: { nom: 'Héros du travail', texte: 'Accomplis 10 missions du Parti.', ...objectif('missions', 10) },
  greve: { nom: 'Grève surprise', texte: 'Ne fais rien pendant 45 secondes.', quand: (s, e, v) => e === 'repos' && v.duree >= 45 },
  photo: { nom: 'Culte de la personnalité', texte: 'Prends une photo de toi.', ...objectif('photos', 1) },
  coquet: { nom: 'Garde-robe du peuple', texte: 'Possède 15 pièces de tenue.', quand: (s, e, v) => v.pieces >= 15 },
  luxe: { nom: 'Le luxe pour tous, surtout toi', texte: 'Possède 40 pièces de tenue.', quand: (s, e, v) => v.pieces >= 40 },
};
export const STATS = ['ventes', 'absorptions', 'objets', 'sapins', 'distance', 'missions', 'photos', 'foret', 'maisons'];
