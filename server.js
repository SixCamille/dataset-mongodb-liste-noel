
const express = require("express");
const { MongoClient, ObjectId } = require("mongodb");
const path = require("path");

const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const client = new MongoClient("mongodb://localhost:27017");

async function demarrer() {
    await client.connect();
    console.log("MongoDB connecté");

    const db = client.db("noel_solidaire");
    const lettres = db.collection("lettres");
    const dons = db.collection("dons");

    // Route de test
    app.get("/api/test", (req, res) => {
        res.json({ message: "Serveur disponible" });
    });

    // Nombre de lettres
    app.get("/api/lettres/nombre", async (req, res) => {
        const nombre = await lettres.countDocuments();
        res.json({ nombre: nombre });
    });

    // Tableau de bord
    app.get("/api/tableau-de-bord", async (req, res) => {
        const resultat = await lettres.aggregate([
            { $unwind: "$souhaits" },
            { $count: "total" }
        ]).toArray();

        const jouets = await dons.aggregate([
            {
                $group: {
                    _id: null,
                    total: { $sum: "$quantite" }
                }
            }
        ]).toArray();

        res.json({
            totalSouhaits: resultat[0]?.total || 0,
            quantiteCollectee: jouets[0]?.total || 0
        });
    });

    // Les 10 produits les plus demandés
    app.get("/api/besoins/produits", async (req, res) => {
        const produits = await lettres.aggregate([
            { $unwind: "$souhaits" },
            {
                $match: {
                    "souhaits.produit": { $nin: [null, ""] }
                }
            },
            {
                $group: {
                    _id: "$souhaits.produit",
                    nombre: { $sum: 1 }
                }
            },
            { $sort: { nombre: -1, _id: 1 } },
            { $limit: 10 },
            {
                $project: {
                    _id: 0,
                    produit: "$_id",
                    nombre: 1
                }
            }
        ]).toArray();

        res.json(produits);
    });

    // Classement des catégories
    app.get("/api/besoins/categories", async (req, res) => {
        const categories = await lettres.aggregate([
            { $unwind: "$souhaits" },
            {
                $match: {
                    "souhaits.categorie": { $nin: [null, ""] }
                }
            },
            {
                $group: {
                    _id: "$souhaits.categorie",
                    nombre: { $sum: 1 }
                }
            },
            { $sort: { nombre: -1, _id: 1 } },
            {
                $project: {
                    _id: 0,
                    categorie: "$_id",
                    nombre: 1
                }
            }
        ]).toArray();

        res.json(categories);
    });

    // Consulter les dons
    app.get("/api/dons", async (req, res) => {
        try {
            const filtre = {};

            if (typeof req.query.categorie === "string"
                && req.query.categorie.trim() !== "") {
                filtre.categorie = req.query.categorie.trim();
            }

            const listeDons = await dons.find(filtre)
                .sort({ dateReception: -1 })
                .toArray();

            res.json(listeDons);

        } catch (erreur) {
            console.error(erreur);

            res.status(500).json({
                erreur: "Impossible de récupérer les dons."
            });
        }
    });

    // Créer un don
    app.post("/api/dons", async (req, res) => {
        try {
            const donnees = req.body || {};

            const donneur = typeof donnees.donneur === "string"
                ? donnees.donneur.trim() : "";

            const produit = typeof donnees.produit === "string"
                ? donnees.produit.trim() : "";

            const categorie = typeof donnees.categorie === "string"
                ? donnees.categorie.trim() : "";

            const quantite = donnees.quantite;

            if (!donneur || !produit || !categorie) {
                return res.status(400).json({
                    erreur: "Tous les champs sont obligatoires."
                });
            }

            if (!Number.isInteger(quantite) || quantite <= 0) {
                return res.status(400).json({
                    erreur: "La quantité doit être un entier positif."
                });
            }

            const categorieExiste = await lettres.findOne({
                "souhaits.categorie": categorie
            });

            if (!categorieExiste) {
                return res.status(400).json({
                    erreur: "Catégorie invalide."
                });
            }

            const don = {
                donneur: donneur,
                produit: produit,
                categorie: categorie,
                quantite: quantite,
                dateReception: new Date()
            };

            const resultat = await dons.insertOne(don);

            res.status(201).json({
                ...don,
                _id: resultat.insertedId
            });

        } catch (erreur) {
            console.error(erreur);

            res.status(500).json({
                erreur: "Impossible d'enregistrer le don."
            });
        }
    });

    // Modifier un don
    app.put("/api/dons/:id", async (req, res) => {
        try {
            const id = req.params.id;

            // Vérifier l'identifiant MongoDB
            if (!/^[a-fA-F0-9]{24}$/.test(id)) {
                return res.status(400).json({
                    erreur: "Identifiant invalide."
                });
            }

            const donnees = req.body || {};

            const donneur = typeof donnees.donneur === "string"
                ? donnees.donneur.trim() : "";

            const quantite = donnees.quantite;

            // Vérifier le donneur
            if (!donneur) {
                return res.status(400).json({
                    erreur: "Le donneur est obligatoire."
                });
            }

            // Vérifier la quantité
            if (!Number.isInteger(quantite) || quantite <= 0) {
                return res.status(400).json({
                    erreur: "La quantité doit être un entier positif."
                });
            }

            // Modifier le document
            const resultat = await dons.updateOne(
                { _id: new ObjectId(id) },
                {
                    $set: {
                        donneur: donneur,
                        quantite: quantite
                    }
                }
            );

            // Vérifier si le don existe
            if (resultat.matchedCount === 0) {
                return res.status(404).json({
                    erreur: "Don introuvable."
                });
            }

            const donModifie = await dons.findOne({
                _id: new ObjectId(id)
            });

            res.json(donModifie);

        } catch (erreur) {
            console.error(erreur);

            res.status(500).json({
                erreur: "Impossible de modifier le don."
            });
        }
    });

    // Supprimer un don
    app.delete("/api/dons/:id", async (req, res) => {
        try {
            const id = req.params.id;

            // Vérifier l'identifiant
            if (!/^[a-fA-F0-9]{24}$/.test(id)) {
                return res.status(400).json({
                    erreur: "Identifiant invalide."
                });
            }

            const resultat = await dons.deleteOne({
                _id: new ObjectId(id)
            });

            // Vérifier si le don existe
            if (resultat.deletedCount === 0) {
                return res.status(404).json({
                    erreur: "Don introuvable."
                });
            }

            res.json({
                message: "Don supprimé avec succès."
            });

        } catch (erreur) {
            console.error(erreur);

            res.status(500).json({
                erreur: "Impossible de supprimer le don."
            });
        }
    });

    // Démarrage du serveur
    app.listen(3000, () => {
        console.log("Serveur : http://localhost:3000");
    });
}

demarrer().catch(console.error);
