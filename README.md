# Empire Capitaliste de la Boule de Neige

*Car c'est NOTRE boule de neige.*

Petit jeu 3D de Noël pour le navigateur : pousse NOTRE boule, vends-la au stand, garde TON argent, recommence.

```bash
npm install
npm run dev      # développement
npm run build    # production, dans dist/
npm run preview  # tester le build
```

Commandes : ZQSD, WASD, flèches ou manette ; glisse la souris pour tourner la caméra ; au tactile, glisse le doigt n'importe où. Au stand, clique ou utilise les touches 1, 2, 3 pour acheter. M ouvre le menu (tenues, mission, succès), P le mode photo.

Le jeu a deux actes. **Acte I** : le jardin, jusqu'à vendre une boule de 6 m. **Acte II** : la clôture tombe, le terrain double de côté et NOTRE boule avale sapins, voitures, maisons, banque et mairie, jusqu'à 20 m. Tout se règle dans `config.js` (`ameliorations`, `acte2`, `tenues`).

Sur Vercel, importe le dépôt : Vite est détecté automatiquement (`npm run build`, dossier `dist`).

| Fichier (`src/`) | Rôle |
| --- | --- |
| `config.js` | tous les réglages d'équilibrage |
| `economie.js`, `jeu.js` | prix et règles, simulation sans rendu |
| `neige.js` | grille de neige, traces et repousse |
| `decor.js`, `affiches.js`, `effets.js` | jardin, bourg, propagande, particules |
| `charpente.js`, `nature.js`, `batiments.js` | outils de modelage, sapins et montagnes, maisons et stand |
| `interface.js`, `textes.js` | affichage et slogans |
| `image.js` | rendu final, éclat des lumières, qualité adaptative |
| `rival.js`, `decrets.js` | le concurrent, les événements surprise |
| `tresors.js`, `peuple.js` | objets à ramasser, spectateurs |
| `carriere.js`, `missions.js`, `succes.js` | statistiques, missions et succès |
| `couture.js`, `gardeRobe.js`, `bonhomme.js`, `menu.js` | les tenues, celui qui les porte, le menu |
| `photo.js` | mode photo : poses, filtres, cadres |
| `sons.js`, `sons/` | enregistrements en domaine public ([crédits](src/sons/CREDITS.md)) |
| `controles.js`, `camera.js`, `sauvegarde.js` | le reste du Plan |

En ajoutant un obstacle dans `decor.js`, laisse au moins 6 m de passage, sinon les plus grosses boules restent coincées ; au-delà de la clôture, donne-lui un genre avalable (`acte2.proies`).
