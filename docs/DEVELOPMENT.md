# Développement

Le code, la documentation et les visuels sont sous licence AGPL-3.0-only. Voir [LICENSE](../LICENSE).

Avec Node.js 22 ou supérieur, depuis la racine du dépôt, sans dépendance npm à installer :

```sh
npm run build
npm test
npm run check
```

`build` construit les trois dossiers `dist` à partir de `src`, `shared` et `assets`, sans connexion Home Assistant. Chaque dossier `dist` contient également le texte complet de la licence.

Les fichiers `layout.js` et `equipment-styles.js` sont les sources autonomes du rendu. Le fichier `equipment.css` sert de référence : si vous le modifiez, répercutez vos changements dans `equipment-styles.js` avant de reconstruire les cartes.

Les tests utilisent des données synthétiques. Ils couvrent les correspondances d'entités, les requêtes d'historique, les états indisponibles, les mises à jour et l'isolation entre équipements. Vérifiez aussi le rendu des cartes modifiées dans votre Home Assistant.

`check` vérifie les imports locaux, les visuels et les métadonnées PNG, et recherche des motifs courants de secrets, adresses et fichiers privés. Cet audit ne détecte pas toute donnée sensible : ne placez pas de jeton ni de configuration personnelle dans le dépôt.
