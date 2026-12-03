
// Récupérer les données d'une route API
async function recupererJSON(url, options) {
    const reponse = await fetch(url, options);
    const donnees = await reponse.json();

    if (!reponse.ok) {
        throw new Error(donnees.erreur || "Erreur du serveur.");
    }

    return donnees;
}

// Afficher un message
function afficherMessage(id, texte, succes) {
    const message = document.getElementById(id);

    message.textContent = texte;
    message.style.color = succes ? "green" : "red";
}

// Charger le tableau de bord
async function chargerTableauDeBord() {

    const donnees = await recupererJSON("/api/tableau-de-bord");

    document.getElementById("total-souhaits").textContent =
        donnees.totalSouhaits;

    document.getElementById("nombre-jouets").textContent =
        donnees.quantiteCollectee + " / " + donnees.totalSouhaits;

    // Classement des produits
    const produits = await recupererJSON("/api/besoins/produits");

    const listeProduits =
        document.getElementById("produits-populaires");

    listeProduits.innerHTML = "";

    produits.forEach((produit) => {
        const element = document.createElement("li");

        element.textContent =
            produit.produit + " : " + produit.nombre + " demandes";

        listeProduits.appendChild(element);
    });

    // Classement des catégories
    const categories = await recupererJSON("/api/besoins/categories");

    const listeCategories =
        document.getElementById("categories-populaires");

    listeCategories.innerHTML = "";

    const selectCategorie = document.getElementById("categorie");
    const filtreCategorie = document.getElementById("filtre-categorie");

    const filtreActuel = filtreCategorie.value;
    const categorieActuelle = selectCategorie.value;

    selectCategorie.innerHTML =
        '<option value="">Choisir une catégorie</option>';

    filtreCategorie.innerHTML =
        '<option value="">Toutes les catégories</option>';

    categories.forEach((categorie) => {
        const element = document.createElement("li");

        element.textContent =
            categorie.categorie + " : " + categorie.nombre + " demandes";

        listeCategories.appendChild(element);

        // Catégorie dans le formulaire
        const option = document.createElement("option");

        option.value = categorie.categorie;
        option.textContent = categorie.categorie;

        selectCategorie.appendChild(option);

        // Catégorie dans le filtre
        const optionFiltre = document.createElement("option");

        optionFiltre.value = categorie.categorie;
        optionFiltre.textContent = categorie.categorie;

        filtreCategorie.appendChild(optionFiltre);
    });

    filtreCategorie.value = filtreActuel;
    selectCategorie.value = categorieActuelle;
}

// Charger la liste des dons
async function chargerDons() {
    const categorie =
        document.getElementById("filtre-categorie").value;

    const tableau = document.getElementById("liste-dons");
    const message = document.getElementById("message-liste-dons");

    let url = "/api/dons";

    if (categorie) {
        url += "?categorie=" + encodeURIComponent(categorie);
    }

    try {
        const dons = await recupererJSON(url);

        tableau.innerHTML = "";
        message.textContent = "";

        // Aucun don trouvé
        if (dons.length === 0) {
            const ligne = document.createElement("tr");
            const cellule = document.createElement("td");

            cellule.colSpan = 6;
            cellule.textContent = "Aucun don trouvé.";

            ligne.appendChild(cellule);
            tableau.appendChild(ligne);

            return;
        }

        // Afficher les dons
        dons.forEach((don) => {
            const ligne = document.createElement("tr");

            const date = don.dateReception
                ? new Date(don.dateReception).toLocaleDateString("fr-FR")
                : "";

            const valeurs = [
                don.donneur,
                don.produit,
                don.categorie,
                don.quantite,
                date
            ];

            valeurs.forEach((valeur) => {
                const cellule = document.createElement("td");

                cellule.textContent = valeur ?? "";

                ligne.appendChild(cellule);
            });

            // Colonne Actions
            const celluleActions = document.createElement("td");

            // Bouton Modifier
            const boutonModifier = document.createElement("button");

            boutonModifier.textContent = "Modifier";

            boutonModifier.addEventListener("click", () => {
                modifierDon(don);
            });

            // Bouton Supprimer
            const boutonSupprimer = document.createElement("button");

            boutonSupprimer.textContent = "Supprimer";
            boutonSupprimer.style.marginLeft = "5px";
            boutonSupprimer.style.color = "red";

            boutonSupprimer.addEventListener("click", () => {
                supprimerDon(don);
            });

            celluleActions.appendChild(boutonModifier);
            celluleActions.appendChild(boutonSupprimer);

            ligne.appendChild(celluleActions);
            tableau.appendChild(ligne);
        });

    } catch (erreur) {
        tableau.innerHTML = "";
        message.textContent = "Impossible de charger les dons.";
        throw erreur;
    }
}

// Actualiser toutes les données
async function actualiser() {
    await chargerTableauDeBord();
    await chargerDons();
}

// Modifier un don
async function modifierDon(don) {

    const nouveauDonneur = prompt(
        "Modifier le nom du donneur :",
        don.donneur
    );

    if (nouveauDonneur === null) {
        return;
    }

    if (nouveauDonneur.trim() === "") {
        alert("Le donneur est obligatoire.");
        return;
    }

    const nouvelleQuantite = prompt(
        "Modifier la quantité :",
        don.quantite
    );

    if (nouvelleQuantite === null) {
        return;
    }

    const quantite = Number(nouvelleQuantite);

    if (!Number.isInteger(quantite) || quantite <= 0) {
        alert("La quantité doit être un entier positif.");
        return;
    }

    try {
        await recupererJSON("/api/dons/" + don._id, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                donneur: nouveauDonneur.trim(),
                quantite: quantite
            })
        });

    } catch (erreur) {
        afficherMessage(
            "message-action",
            erreur.message,
            false
        );
        return;
    }

    afficherMessage(
        "message-action",
        "Don modifié avec succès !",
        true
    );

    try {
        await actualiser();
    } catch (erreur) {
        afficherMessage(
            "message-action",
            "Don modifié, mais actualisation impossible.",
            false
        );
    }
}

// Supprimer un don
async function supprimerDon(don) {

    const confirmation = confirm(
        "Voulez-vous vraiment supprimer le don de "
        + don.donneur + " ?"
    );

    if (!confirmation) {
        return;
    }

    try {
        await recupererJSON("/api/dons/" + don._id, {
            method: "DELETE"
        });

    } catch (erreur) {
        afficherMessage(
            "message-action",
            erreur.message,
            false
        );
        return;
    }

    afficherMessage(
        "message-action",
        "Don supprimé avec succès !",
        true
    );

    try {
        await actualiser();
    } catch (erreur) {
        afficherMessage(
            "message-action",
            "Don supprimé, mais actualisation impossible.",
            false
        );
    }
}

// Actualiser la liste lorsque le filtre change
document.getElementById("filtre-categorie")
    .addEventListener("change", () => {
        chargerDons().catch(console.error);
    });

// Enregistrer un nouveau don
document.getElementById("formulaire-don")
    .addEventListener("submit", async (event) => {

        event.preventDefault();

        const bouton = event.target.querySelector("button");

        const don = {
            donneur: document.getElementById("donneur").value,
            produit: document.getElementById("produit").value,
            categorie: document.getElementById("categorie").value,
            quantite: Number(document.getElementById("quantite").value)
        };

        bouton.disabled = true;

        try {
            await recupererJSON("/api/dons", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(don)
            });

            afficherMessage(
                "message-don",
                "Don enregistré avec succès !",
                true
            );

            document.getElementById("formulaire-don").reset();

            // Actualiser après la création
            try {
                await actualiser();
            } catch (erreur) {
                afficherMessage(
                    "message-don",
                    "Don enregistré, mais actualisation impossible.",
                    false
                );
            }

        } catch (erreur) {
            afficherMessage(
                "message-don",
                erreur.message,
                false
            );

        } finally {
            bouton.disabled = false;
        }
    });

// Chargement initial
actualiser().catch(console.error);
