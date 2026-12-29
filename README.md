# Home Assistant — Dashboards 3D

Trois cartes Lovelace interactives en vue éclatée : serveur, Freebox et NAS Synology. Les onglets affichent les mesures et les historiques de vos propres entités Home Assistant.

![Serveur en vue éclatée](nuc/assets/nuc-exploded-transparent-v1.png)

Les cartes consultent les états et les statistiques dans la session Home Assistant déjà ouverte. Aucun jeton, serveur externe, service de commande ou automatisation n'est nécessaire. Les seuils sont des indicateurs de présentation lorsque la carte est ouverte, pas un système d'alerte permanent.

## Prérequis et limites

- Un tableau de bord Home Assistant autorisant les cartes JavaScript personnalisées.
- Vos propres capteurs : System Monitor ou équivalents pour le serveur, intégration Freebox pour la box, intégration Synology DSM pour le NAS.
- Recorder et des statistiques disponibles pour les courbes. Une mesure actuelle peut fonctionner sans historique.
- Installation manuelle ; ce dépôt n'est pas un paquet HACS.

Les identifiants d'entités sont configurables dans chaque carte. Renseignez vos propres capteurs avec les unités et les états attendus, décrits ci-dessous. Changer un identifiant ne traduit pas les états d'une intégration différente.

Les illustrations représentent des modèles de référence (NUC, Freebox Pop et DS216play). Le NAS affiche deux disques et un volume ; la Freebox affiche trois ports Ethernet. La configuration ne change pas cette disposition. Une image personnalisée est possible, mais les points interactifs gardent leurs positions. Les informations matérielles imprimées dans l'image ne sont pas des mesures de votre équipement.

## Installation manuelle

1. Téléchargez ce dépôt. Les dossiers `dist` sont déjà construits : Node.js n'est pas nécessaire pour installer les cartes.
2. Dans le dossier de configuration de **votre Home Assistant**, créez `www/ha-3d/`, puis copiez :

   | Dossier du dépôt | Destination dans Home Assistant |
   | --- | --- |
   | Contenu de `nuc/dist/` | `www/ha-3d/nuc/` |
   | Contenu de `freebox/dist/` | `www/ha-3d/freebox/` |
   | Contenu de `nas/dist/` | `www/ha-3d/nas/` |

   Vous pouvez installer une seule carte. Conservez tous les fichiers, `shared/` et `assets/` compris, dans son dossier.

3. Ajoutez les ressources JavaScript de type **module** dans la configuration des ressources des tableaux de bord. Pour une gestion YAML des ressources, voir [examples/resources.yaml](examples/resources.yaml).

   ```yaml
   - url: /local/ha-3d/nuc/nuc-server-card.js?v=0.1.0
     type: module
   - url: /local/ha-3d/freebox/freebox-card.js?v=0.1.0
     type: module
   - url: /local/ha-3d/nas/synology-nas-card.js?v=0.1.0
     type: module
   ```

4. Retrouvez vos entités dans les outils de développement de Home Assistant. Copiez l'un des exemples dans une carte manuelle de votre tableau de bord et remplacez les identifiants d'exemple :

   - [Serveur](examples/nuc.yaml)
   - [Freebox](examples/freebox.yaml)
   - [NAS](examples/nas.yaml)
   - [Tableau de bord avec les trois cartes](examples/dashboard.yaml)

5. Rechargez la page. Pour un meilleur rendu, prévoyez une vue large. Une entité absente reste indiquée comme indisponible ; aucune mesure fictive n'est affichée.

Si le dossier `www` vient d'être créé, un redémarrage de votre Home Assistant peut être nécessaire pour qu'il soit servi.

## Configuration

Toutes les cartes acceptent `title`, `image` et `entities`. `image` peut être une URL `/local/...` de votre installation. Le serveur et la Freebox acceptent aussi `logo`. Les noms exacts de toutes les clés et les identifiants de repli figurent dans [docs/ENTITIES.md](docs/ENTITIES.md).

Les exemples utilisent des identifiants fictifs. Pour le serveur, renseignez les entités utiles et laissez les autres absentes. Pour Freebox/NAS, une valeur `null` dans `entities` désactive explicitement une correspondance ; une clé omise utilise l'identifiant de repli documenté. Plusieurs cartes du même type peuvent utiliser des correspondances différentes.

La Freebox accepte `ssid` comme texte d'affichage : aucun SSID n'est détecté automatiquement. `tracker_entities: []` est la valeur conseillée par défaut. Ajoutez uniquement les `device_tracker` que vous souhaitez voir ; le registre global des appareils n'est pas interrogé. Avec plusieurs Freebox, choisissez les appareils de la box concernée.

Le NAS accepte `update_entities: []` pour ajouter les entités de mises à jour des logiciels de **ce NAS**. L'entité DSM est configurée séparément avec `entities.dsm`.

Le serveur accepte aussi des seuils, par exemple :

```yaml
thresholds:
  temperature:
    warning: 70
    critical: 85
    warningSeconds: 60
    criticalSeconds: 30
```

Adaptez ces seuils à votre matériel. Les seuils Freebox et NAS sont définis dans leurs fichiers `src/model.js` ; leur modification nécessite de reconstruire les cartes, comme indiqué dans le [guide de développement](docs/DEVELOPMENT.md).

### Unités et états attendus

| Carte | Mesures / états |
| --- | --- |
| Serveur | Charge et RAM en `%`, température en `°C` ou `°F`, stockage et mémoire avec unité d'information (GB/GiB…), débits avec unité reconnue (MB/s, Mbit/s…), démarrage et sauvegardes en date ISO. Mises à jour `on`/`off` avec attributs de version. |
| Freebox | Températures `°C`, ventilateur `rpm`, débits actuels `kB/s`, capacités et ports `Mbit/s`. Connexion `up`/`down`/`going_up`/`going_down`, Wi-Fi et liens `on`/`off`, trackers `home`/`not_home`. La carte ne convertit pas les unités des mesures actuelles. |
| NAS | CPU/RAM/occupation `%`, températures `°C`, débits actuels `kB/s`. Stockage/mémoire avec unité d'information. Disques/volume `normal` pour l'état sain, sécurité `off` pour aucun problème, mises à jour `on`/`off`, ventilation `quiet`/`cool`/`full_speed`. La carte ne convertit pas les températures ou débits actuels. |

Pour les historiques, les requêtes demandent des unités normalisées à Recorder. Des capteurs sans statistiques compatibles n'affichent pas de courbe. Pour une autre intégration, préparez au besoin des capteurs de conversion dans votre installation avant de les associer.

## Mise à jour

Après une mise à jour, recopiez **tout** le dossier `dist` concerné et rechargez complètement le navigateur (vider le cache si les modules importés restent anciens).

## Confidentialité

Les cartes affichent les noms et valeurs des entités configurées aux utilisateurs de votre tableau de bord. Avant de partager une capture ou de signaler un problème, masquez vos informations personnelles et les noms de vos appareils.

## Licence

Le code, la documentation et les visuels sont distribués sous licence **GNU Affero General Public License, version 3 (AGPL-3.0-only)**. Le texte complet est disponible dans [LICENSE](LICENSE).

Les marques Home Assistant, Free, Intel et Synology appartiennent à leurs titulaires respectifs. La licence du projet ne confère aucun droit sur ces marques. Ce projet est indépendant de ces entreprises et organisations.
