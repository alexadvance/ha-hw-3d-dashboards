# Vérification de la distribution

Vérifications locales réalisées le 29 décembre 2026, sans connexion à Home Assistant.

- Construction des trois cartes depuis les sources, avec Node.js 24.
- 11 tests fonctionnels réussis : correspondances indépendantes, ports et tracker Freebox, appareils sélectionnés, états absents et déconnexion, requêtes d'historique et résultats, disques NAS, mises à jour sélectionnées, validation, conversions et seuils.
- Audit des fichiers de la distribution : imports résolus, visuels présents dans les paquets construits, absence de métadonnées PNG textuelles/EXIF et de motifs courants de secrets, adresses locales ou chemins personnels.
- Contrôle dans Edge avec Playwright et des données entièrement synthétiques : chargement des trois cartes construites, images, navigation entre tous les onglets, courbes associées aux entités configurées, changement de configuration, vue mobile de 390 pixels et déconnexion.
- Aucune erreur JavaScript, réponse HTTP en erreur ou requête externe pendant ce contrôle. Seules des requêtes de statistiques simulées ont été utilisées.

La copie publique corrige aussi le rafraîchissement des courbes lorsqu'on revient sur un onglet dont l'historique est déjà en cache.

Les tests Node et l'audit sont reproductibles avec les commandes du [guide de développement](DEVELOPMENT.md). Le contrôle navigateur a été effectué avec l'outillage local de préparation ; il n'est pas inclus dans `npm test`.

Cette vérification ne constitue pas un test sur toutes les versions de Home Assistant, tous les matériels ou toutes les intégrations. Les unités, les états, l'accès aux statistiques et la disposition de référence doivent être compatibles avec l'installation destinataire. Une validation dans une installation tierce reste nécessaire.
