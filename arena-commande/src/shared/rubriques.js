// Les grandes rubriques, dans le même ordre que les onglets de la caisse et les cartes imprimées.
// Chaque catégorie du menu se range dans une rubrique selon ses marques (petitDej, plats, fastFood…).
export const RUBRIQUES = [
  { id: "petit_dej", nom: "Petit-déj", emoji: "🥖" },
  { id: "crepes", nom: "Crêpes & gaufres", emoji: "🧇" },
  { id: "poulet", nom: "Poulet braisé", emoji: "🍗" },
  { id: "fastfood", nom: "Fast-food", emoji: "🍔" },
  { id: "boissons", nom: "Boissons", emoji: "☕" },
];

export function rubriqueDe(cat) {
  if (cat.id === "boissons") return "boissons";
  if (cat.plats) return "poulet";
  if (cat.fastFood) return "fastfood";
  if (cat.petitDej || cat.id === "sandwichs") return "petit_dej";
  return "crepes";
}

// [{ rubrique, categories: [cat…] }] sans les rubriques vides.
export function parRubrique(categories) {
  return RUBRIQUES.map((r) => ({ rubrique: r, categories: categories.filter((c) => rubriqueDe(c) === r.id) }))
    .filter((g) => g.categories.length);
}
