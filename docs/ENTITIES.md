# Correspondances des entités

Les identifiants de repli sont des exemples génériques, pas une détection automatique. Configurez les clés utiles dans `entities`. Les clés sont sensibles à la casse.

## nuc

| Clé dans entities | Identifiant de repli |
| --- | --- |
| `cpu` | `sensor.server_cpu` |
| `temperature` | `sensor.server_temperature` |
| `memory` | `sensor.server_memory` |
| `memoryUsed` | `sensor.server_memory_used` |
| `memoryFree` | `sensor.server_memory_free` |
| `diskTotal` | `sensor.home_assistant_host_disk_total` |
| `diskUsed` | `sensor.home_assistant_host_disk_used` |
| `diskFree` | `sensor.home_assistant_host_disk_free` |
| `rx` | `sensor.server_rx` |
| `tx` | `sensor.server_tx` |
| `received` | `sensor.server_received` |
| `sent` | `sensor.server_sent` |
| `boot` | `sensor.server_boot` |
| `backup` | `sensor.backup_last_successful_automatic_backup` |
| `nextBackup` | `sensor.backup_next_scheduled_automatic_backup` |
| `backupState` | `sensor.backup_backup_manager_state` |
| `coreUpdate` | `update.home_assistant_core_update` |
| `osUpdate` | `update.home_assistant_operating_system_update` |
| `supervisorUpdate` | `update.home_assistant_supervisor_update` |
| `coreCpu` | `sensor.home_assistant_core_cpu_percent` |
| `coreMemory` | `sensor.home_assistant_core_memory_percent` |
| `supervisorCpu` | `sensor.home_assistant_supervisor_cpu_percent` |
| `supervisorMemory` | `sensor.home_assistant_supervisor_memory_percent` |

## freebox

| Clé dans entities | Identifiant de repli |
| --- | --- |
| `cpu` | `sensor.freebox_temperature_cpu_0` |
| `board` | `sensor.freebox_temperature_1` |
| `fan` | `sensor.freebox_ventilateur_1` |
| `down` | `sensor.freebox_vitesse_de_telechargement` |
| `up` | `sensor.freebox_vitesse_d_envoi` |
| `connection` | `sensor.freebox_connection_state` |
| `capacityDown` | `sensor.freebox_download_bandwidth` |
| `capacityUp` | `sensor.freebox_upload_bandwidth` |
| `wifi` | `switch.freebox_wi_fi` |
| `repeater` | `device_tracker.freebox_repeater` |
| `box` | `device_tracker.freebox` |
| `ethernet1Link` | `binary_sensor.freebox_ethernet_1_link` |
| `ethernet1Speed` | `sensor.freebox_ethernet_1_link_speed` |
| `ethernet2Link` | `binary_sensor.freebox_ethernet_2_link` |
| `ethernet2Speed` | `sensor.freebox_ethernet_2_link_speed` |
| `ethernet3Link` | `binary_sensor.freebox_ethernet_3_link` |
| `ethernet3Speed` | `sensor.freebox_ethernet_3_link_speed` |

## nas

| Clé dans entities | Identifiant de repli |
| --- | --- |
| `cpu` | `sensor.nas_utilisation_du_processeur_totale` |
| `cpuUser` | `sensor.nas_utilisation_du_processeur_utilisateur` |
| `cpuSystem` | `sensor.nas_utilisation_du_processeur_systeme` |
| `cpuOther` | `sensor.nas_utilisation_du_processeur_autre` |
| `load1` | `sensor.nas_charge_moyenne_du_processeur_1_min` |
| `load5` | `sensor.nas_charge_moyenne_du_processeur_5_min` |
| `load15` | `sensor.nas_charge_moyenne_du_processeur_15_min` |
| `ram` | `sensor.nas_utilisation_de_la_memoire_reelle` |
| `ramFree` | `sensor.nas_memoire_disponible_reelle` |
| `ramTotal` | `sensor.nas_memoire_totale_reelle` |
| `ramSize` | `sensor.nas_taille_de_la_memoire` |
| `cache` | `sensor.nas_memoire_mise_en_cache` |
| `swapFree` | `sensor.nas_memoire_disponible_espace_d_echange` |
| `swapTotal` | `sensor.nas_memoire_totale_espace_d_echange` |
| `temperature` | `sensor.nas_temperature` |
| `volume` | `sensor.nas_volume_1_etat` |
| `total` | `sensor.nas_volume_1_taille_totale` |
| `used` | `sensor.nas_volume_1_espace_utilise` |
| `occupancy` | `sensor.nas_volume_1_volume_utilise` |
| `diskAverage` | `sensor.nas_volume_1_temperature_moyenne_du_disque` |
| `rx` | `sensor.nas_debit_de_telechargement` |
| `tx` | `sensor.nas_debit_de_televersement` |
| `fan` | `select.nas_mode_de_vitesse_du_ventilateur` |
| `security` | `binary_sensor.nas_etat_de_securite` |
| `dsm` | `update.nas_mise_a_jour_dsm` |
| `disk1State` | `sensor.nas_drive_1_etat` |
| `disk1Smart` | `sensor.nas_drive_1_etat_smart` |
| `disk1Temperature` | `sensor.nas_drive_1_temperature` |
| `disk1BadSectors` | `binary_sensor.nas_drive_1_depassement_du_nombre_maximal_de_secteurs_defectueux` |
| `disk1Life` | `binary_sensor.nas_drive_1_en_dessous_de_la_duree_de_vie_restante_minimale` |
| `disk2State` | `sensor.nas_drive_2_etat` |
| `disk2Smart` | `sensor.nas_drive_2_etat_smart` |
| `disk2Temperature` | `sensor.nas_drive_2_temperature` |
| `disk2BadSectors` | `binary_sensor.nas_drive_2_depassement_du_nombre_maximal_de_secteurs_defectueux` |
| `disk2Life` | `binary_sensor.nas_drive_2_en_dessous_de_la_duree_de_vie_restante_minimale` |

## Attributs particuliers

Freebox : `box` désigne le tracker de la box elle-même, dont les attributs `firmware_version`, `connection_type` et `uptime` alimentent la fiche système. `ethernet1Link` à `ethernet3Link` sont les liens on/off ; `ethernet1Speed` à `ethernet3Speed` leurs vitesses.

NAS : `disk1State`, `disk1Smart`, `disk1Temperature`, `disk1BadSectors`, `disk1Life` et les équivalents `disk2…` sont les deux disques. `security` peut exposer `malware`, `network`, `securitySetting`, `systemCheck`, `userInfo`, `update`. Les entités de mise à jour exposent `installed_version` et `latest_version`.

Serveur : les sauvegardes et mesures Supervisor sont facultatives et dépendent du type d’installation Home Assistant. Un conteneur peut ne pas les fournir. Consultez le README pour les unités.
