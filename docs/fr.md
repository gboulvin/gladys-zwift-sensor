# Zwift Sensor

Activité Zwift : en ligne, puissance, fréquence cardiaque, vitesse, altitude et progression.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Zwift Sensor** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Zwift n'a pas d'API publique. Comme l'intégration Home Assistant [zwift_hass](https://github.com/snicker/zwift_hass), cette intégration se connecte avec un compte Zwift et lit l'état en direct d'un coureur via le cloud Zwift (accès internet requis, pas de canal local). Un compte Zwift dédié est recommandé.

Renseignez l'onglet **Configuration** :

- **E-mail Zwift** et **Mot de passe Zwift** : le compte Zwift (le mot de passe est conservé comme secret par Gladys).
- **Identifiant du joueur** : l'id du coureur à suivre, le nombre dans l'URL du profil Zwift.
- **Intervalle de rafraîchissement** : fréquence de lecture de Zwift (60 secondes minimum).

Utilisez **Tester la connexion Zwift** pour vérifier les réglages, puis ouvrez l'onglet **Découverte** et ajoutez le coureur.

## Utilisation

L'appareil du coureur expose : en ligne, puissance (W), fréquence cardiaque, cadence, vitesse (km/h), altitude (m), distance (km) et niveau Zwift. Quand le coureur n'est pas dans le jeu, « en ligne » vaut 0 ainsi que les valeurs en direct.

## Scènes et tableaux de bord

- **Déclencheurs** : _Le coureur est sur Zwift_, _Le coureur a quitté Zwift_ (variable `distance`) et _Le coureur gagne un niveau_ (variable `level`). Chacun part une fois par changement, jamais à la première lecture après un démarrage.
- **Action** : _Lire le coureur maintenant_ lit Zwift immédiatement et renvoie `online`, `power`, `heart_rate` et `speed` aux actions suivantes.
- **Widget** : _Coureur Zwift_ affiche puissance, cardio et vitesse en direct, l'état en ligne, le niveau, la distance et un bouton de rafraîchissement.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-zwift-sensor/issues).
