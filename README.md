# Échecs & Vidéo — Prototype

Ceci est un **premier squelette de code**, pas encore le produit final. Son seul but : vérifier que l'idée centrale du projet fonctionne réellement dans un navigateur — enregistrer une vidéo de l'échiquier (et non d'une webcam) avec le commentaire audio du joueur par-dessus.

Pour le contexte complet du projet (objectifs, parcours utilisateur, architecture cible), voir la note de cadrage rédigée en amont.

## Ce qui fonctionne déjà

- Un échiquier jouable (règles complètes gérées par [chess.js](https://github.com/jhlywa/chess.js)), dessiné sur un `<canvas>`
- Clic pour sélectionner une pièce, clic pour jouer un coup légal
- Liste des coups au format algébrique, mise à jour en direct
- **Enregistrement** : un clic sur « Démarrer l'enregistrement » demande l'accès au micro (pas à la caméra), capture le flux vidéo du canvas (`canvas.captureStream()`) et le combine avec l'audio dans un seul fichier, via `MediaRecorder`
- À la fin de la partie : téléchargement du fichier vidéo (`.webm`) et du fichier PGN de la partie

## Ce qui n'est volontairement pas encore fait

- **Pas de synchronisation entre deux joueurs** : pour l'instant, la partie se joue à deux sur le même écran, en se passant le clavier/la souris (« pass-and-play »). La synchronisation en temps réel entre deux navigateurs différents (via Firebase) est la prochaine étape, une fois ce socle validé.
- **Pas de lien de partie partageable** : conséquence directe du point précédent.
- **Pas d'hébergement** : à faire tourner en local pour l'instant.

## Comment le lancer

Ouvrir directement `index.html` dans un navigateur peut suffire, mais certains navigateurs bloquent l'accès au micro depuis un simple fichier local (`file://`). Le plus sûr est de servir le dossier via un petit serveur local, par exemple :

```bash
# Avec Python (déjà installé sur la plupart des systèmes)
python3 -m http.server 8000

# Ou avec Node.js
npx serve .
```

Puis ouvrir `http://localhost:8000` (ou le port indiqué) dans Chrome, Edge ou Firefox récents.

## Structure du projet

```
chess-video-mvp/
├── index.html        Structure de la page
├── style.css          Mise en forme
├── app.js             Logique du jeu, rendu du plateau, enregistrement
├── vendor/
│   └── chess.esm.js   Bibliothèque chess.js, copiée localement (pas de dépendance CDN)
└── README.md
```

Aucune installation n'est nécessaire (pas de `npm install`, pas de build) : ce sont des fichiers statiques purs, ce qui correspond à l'architecture cible (déploiement sur Firebase Hosting).

## Prochaine étape suggérée

Brancher Firebase Firestore pour synchroniser les coups entre deux navigateurs distincts, et remplacer le mode « pass-and-play » par la création de partie + lien de partie unique décrits dans la note de cadrage.
