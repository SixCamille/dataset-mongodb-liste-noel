# Noël solidaire

## Présentation du projet

Cette application permet à Patricia de gérer une collecte
de jouets pour Noël à partir des souhaits des enfants.

Elle utilise Node.js, Express, MongoDB, HTML et JavaScript.

## Fonctionnalités

- Affichage du nombre total de souhaits.
- Classement des 10 produits les plus demandés.
- Classement des catégories les plus demandées.
- Affichage du nombre de jouets collectés.
- Enregistrement des dons.
- Consultation et filtrage des dons par catégorie.
- Modification du donneur et de la quantité.
- Suppression des dons avec confirmation.
- Actualisation dynamique sans recharger la page.

## Prérequis

- Node.js
- npm
- MongoDB Community Server
- MongoDB Compass

## Installation

Cloner le dépôt Git, puis ouvrir le dossier du projet
dans un terminal.

Installer les dépendances :

```bash
npm install
```

## Configuration de MongoDB

Démarrer le serveur MongoDB local.

Sous Windows, si MongoDB est installé comme service,
il est possible de le démarrer depuis les Services Windows.

Ouvrir MongoDB Compass et se connecter à :

mongodb://localhost:27017

Créer une base de données nommée :

noel_solidaire

Créer les deux collections :

- lettres
- dons

Importer les données de départ dans la collection lettres
à partir du dépôt source fourni dans le TP, en utilisant
son script d'importation.

## Validation de la collection dons

Le fichier schema-dons.json contient la règle de
validation JSON Schema de la collection dons.

Pour appliquer cette règle :

1. Ouvrir MongoDB Compass.
2. Sélectionner la base noel_solidaire.
3. Créer la collection dons si elle n'existe pas.
4. Sélectionner la collection dons.
5. Ouvrir l'onglet Validation.
6. Copier le contenu du fichier schema-dons.json.
7. Choisir Validation Action : Error.
8. Choisir Validation Level : Strict.
9. Enregistrer la règle.

Cette validation vérifie les champs obligatoires,
leurs types et la quantité minimale.

## Lancement de l'application

Dans le terminal, exécuter :

```bash
node server.js
```

Ouvrir ensuite dans un navigateur :

http://localhost:3000

## Routes API

| Méthode | Route                   | Description               |
| ------- | ----------------------- | ------------------------- |
| GET     | /api/test               | Tester le serveur         |
| GET     | /api/lettres/nombre     | Nombre de lettres         |
| GET     | /api/tableau-de-bord    | Indicateurs               |
| GET     | /api/besoins/produits   | Top 10 des produits       |
| GET     | /api/besoins/categories | Classement des catégories |
| GET     | /api/dons               | Consulter les dons        |
| POST    | /api/dons               | Créer un don              |
| PUT     | /api/dons/:id           | Modifier un don           |
| DELETE  | /api/dons/:id           | Supprimer un don          |

Le filtrage des dons est disponible avec :

/api/dons?categorie=construction

## Technologies utilisées

- Node.js
- Express
- MongoDB
- MongoDB Compass
- HTML
- JavaScript
- API REST
- Git et GitHub
