# YearProgress

Le temps qui passe, en temps réel. YearProgress est une application statique en français qui affiche la progression du jour, de la semaine, du mois et de l’année. Les informations astronomiques sont calculées sur l’appareil avec [Astronomy Engine](https://github.com/cosinekitty/astronomy) (licence MIT, incluse dans `lib/`). La ville, le thème et les autres préférences restent dans le stockage local du navigateur ; aucune coordonnée n’est envoyée par l’application.

## Essayer localement

Depuis le dossier du projet :

```sh
python3 -m http.server 4173
```

Ouvrir ensuite <http://localhost:4173/>. Un serveur local est nécessaire pour tester le service worker ; ouvrir directement `index.html` ne suffit pas. Les tests de calcul s’exécutent avec Node.js :

```sh
node --test tests/*.test.js
```

La géolocalisation native utilise le fuseau horaire configuré sur l’appareil. Si celui-ci ne correspond pas à votre position physique, choisissez une ville dans la liste pour obtenir son fuseau horaire correct. La base locale comprend une sélection de villes, pas toutes les villes du monde. Les heures de lever et coucher sont des estimations astronomiques tenant compte d’une réfraction atmosphérique standard ; la météo et le relief peuvent modifier les observations réelles.

## Langue

Dans les paramètres, choisir **Français** ou **English**. Le choix reste enregistré sur l’appareil ; les dates, les heures, les pourcentages et les métadonnées de partage suivent la langue choisie.

La typographie utilise les polices système déjà présentes sur l’appareil. L’application ne télécharge aucune police et ne dépend d’aucun serveur de polices.

## Thème

Choisir **Auto**, **Sombre** ou **Clair** dans les paramètres. Le mode **Auto** suit le lever et le coucher du soleil pour la ville sélectionnée, y compris les jours et nuits polaires ; un double-clic ou double-tap sur le logo sablier ou le bouton de thème l’active. Le bouton de thème affiche les deux astres en Auto, le soleil en Clair et le croissant en Sombre.

## Installer et utiliser hors connexion

Après une première visite complète en HTTPS, le navigateur peut conserver les fichiers pour les visites hors connexion. Le service worker sert le cache hors connexion et remplace les anciennes versions quand le numéro de cache change. Sur iPhone, utiliser **Partager → Sur l’écran d’accueil** ; sur Android, utiliser l’option d’installation du navigateur. Les possibilités d’installation, de plein écran et de maintien de l’écran allumé dépendent du navigateur et du système.

## Publier sur GitHub Pages

Après validation du rendu :

1. Envoyer les fichiers sur la branche `main` du dépôt `colonnam/yearprogress`.
2. Dans **Settings → Pages**, sélectionner **GitHub Actions** comme source de publication.
3. L’action `.github/workflows/pages.yml` publie ensuite chaque mise à jour de `main`. L’adresse du site est <https://colonnam.github.io/yearprogress/>.

Aucune publication n’est nécessaire pour utiliser l’aperçu local. Le dépôt est public. La recherche couvre une sélection de villes ; pour les autres emplacements, le bouton de géolocalisation utilise la position fournie par le navigateur sans l’envoyer à un serveur.

## Futures mises à jour

Modifier et tester les fichiers localement, puis créer un commit et l’envoyer sur `main` après validation. À chaque nouvelle version, changer la constante `CACHE` dans `sw.js` (par exemple `yearprogress-v2`) afin que les appareils installés remplacent l’ancien cache. Le déploiement est ensuite automatique si GitHub Pages est configuré avec GitHub Actions.
