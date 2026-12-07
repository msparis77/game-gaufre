// Photos des produits (site + caisse).
// Pour ajouter une photo : déposer le fichier dans ce dossier photos/ en le
// nommant avec l'identifiant de l'article (ex. « ff_tacos_poulet.webp »).
// Elle s'affiche alors toute seule sur le site, la page livraison et la caisse.
// Une adresse mise dans le champ `photo` de l'article (Menu & prix) passe avant.
const fichiers = import.meta.glob("./photos/*.{webp,jpg,jpeg,png}", { eager: true, query: "?url", import: "default" });

export const PHOTOS = {};
for (const [chemin, url] of Object.entries(fichiers)) PHOTOS[chemin.split("/").pop().replace(/\.[a-z]+$/i, "")] = url;

export const photoDe = (article) => (article && (article.photo || PHOTOS[article.id])) || "";
