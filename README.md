# Maia Relay 0.2
Prototype de chat, Node.js + Socket.IO. Déploiement Render : npm install, npm start. Remplacer server.js, package.json, README.md, public/index.html et ajouter public/client.js. Les anciens liens 0.1 ne sont pas compatibles.

Le fragment URL contient un secret aléatoire de 256 bits. HKDF SHA-256 dérive séparément une clé AES-256-GCM et un identifiant de salle. Seuls l'identifiant et les enveloppes chiffrées transitent vers le relais. IV aléatoire 96 bits par message. Aucun stockage permanent prévu. HTTPS requis. Le lien donne accès à la session : ne pas le publier. Le relais voit les métadonnées et distribue le code client ; un serveur compromis pourrait modifier ce code. Pas d'identité individuelle authentifiée, révocation, protection complète contre rejeu, historique ou récupération des messages manqués. Prototype non audité, ne pas utiliser de données sensibles.

Tests : deux appareils, lien neuf, messages dans les deux sens, modes polling et websocket, reconnexion, session distincte isolée. Vérifier dans les outils réseau que le message en clair et le secret du fragment ne sont pas envoyés au relais.
