// Menu de départ (petit-déjeuner 7h-10h30), prix en FCFA.
// Il est copié une seule fois dans Firestore (config/menu) depuis la caisse,
// puis modifié uniquement depuis la caisse. Ce fichier ne sert plus ensuite.

// Carte des boissons (affiche A3 d'octobre 2026), prix en FCFA.
// La caisse l'ajoute une seule fois au menu en ligne (migration v3 dans src/enligne/veille.js).
export const CARTE_BOISSONS = [
  { id: "b_touba", famille: "cafes", nom: "Café Touba", description: "Le café épicé sénégalais", prix: 100, emoji: "☕" },
  { id: "b_maxi_touba", famille: "cafes", nom: "Maxi café Touba", description: "Grand format", prix: 250, emoji: "☕" },
  { id: "b_cafe_citron", famille: "cafes", nom: "Café citron", description: "Café, citron", prix: 200, emoji: "🍋" },
  { id: "b_cafe_lait", famille: "cafes", nom: "Café au lait", description: "Café, lait chaud", prix: 400, emoji: "☕" },
  { id: "b_choco_lait", famille: "cafes", nom: "Chocolat au lait", description: "Chocolat chaud", prix: 500, emoji: "🍫" },
  { id: "b_the", famille: "thes", nom: "Thé", description: "Petit verre", prix: 100, emoji: "🍵" },
  { id: "b_maxi_the", famille: "thes", nom: "Maxi thé", description: "Grand format", prix: 250, emoji: "🍵" },
  { id: "b_attaya", famille: "thes", nom: "Attaya", description: "Thé vert à la menthe, à la sénégalaise", prix: 100, emoji: "🫖" },
  { id: "b_wahss_gingembre", famille: "thes", nom: "Wahss gingembre", description: "Gingembre, citron, menthe", prix: 200, emoji: "🍋" },
  { id: "b_wahss_bouye", famille: "thes", nom: "Wahss bouye", description: "Au bouye (pain de singe)", prix: 250, emoji: "🌳" },
  { id: "b_cappuccino", famille: "gourmand", nom: "Cappuccino chantilly", description: "Café, lait mousseux, chantilly", prix: 1200, emoji: "☕" },
  { id: "b_cafe_frappe", famille: "gourmand", nom: "Café frappé", description: "Café glacé, chantilly", prix: 1200, emoji: "🧋" },
  { id: "b_lait_framboise", famille: "gourmand", nom: "Lait framboise frappé", description: "Lait framboise glacé, chantilly", prix: 1500, emoji: "🍓" },
  { id: "b_bissap", famille: "jus_locaux", nom: "Bissap", description: "Fleur d'hibiscus", prix: 300, emoji: "🌺" },
  { id: "b_bissap_blanc", famille: "jus_locaux", nom: "Bissap blanc", description: "Hibiscus blanc", prix: 300, emoji: "🌸" },
  { id: "b_tamarin", famille: "jus_locaux", nom: "Tamarin", description: "Dakhar", prix: 300, emoji: "🟤" },
  { id: "b_bouye", famille: "jus_locaux", nom: "Bouye", description: "Pain de singe (baobab)", prix: 300, emoji: "🌳" },
  { id: "b_ditakh", famille: "jus_locaux", nom: "Ditakh", description: "Jus de ditakh", prix: 300, emoji: "🟢" },
  { id: "b_jus_orange", famille: "jus_locaux", nom: "Jus d'orange", description: "Orange pressée", prix: 300, emoji: "🍊" },
  { id: "b_pressea_ananas_coco", famille: "jus_pressea", nom: "Presséa ananas coco", description: "Ananas, noix de coco", prix: 400, emoji: "🍍" },
  { id: "b_pressea_goyave", famille: "jus_pressea", nom: "Presséa goyave", description: "", prix: 400, emoji: "🍈" },
  { id: "b_pressea_orange", famille: "jus_pressea", nom: "Presséa orange", description: "", prix: 400, emoji: "🍊" },
  { id: "b_coca", famille: "sodas", nom: "Coca-Cola", description: "", prix: 500, emoji: "🥤" },
  { id: "b_fanta", famille: "sodas", nom: "Fanta", description: "", prix: 500, emoji: "🥤" },
  { id: "b_sprite", famille: "sodas", nom: "Sprite", description: "", prix: 500, emoji: "🥤" },
  { id: "b_energy", famille: "sodas", nom: "Cocktail energy drink", description: "", prix: 1000, emoji: "⚡" },
  { id: "b_eau_bouteille", famille: "eaux", nom: "Bouteille d'eau", description: "", prix: 100, emoji: "💧" },
  { id: "b_eau_sachet", famille: "eaux", nom: "Sachet d'eau", description: "", prix: 50, emoji: "💧" },
];

// v14 : boissons gourmandes retirées de la carte (gardées « non dispo », on peut les remettre dans Menu & prix).
export const BOISSONS_RETIREES = ["b_cappuccino", "b_cafe_frappe", "b_lait_framboise"];

// Carte crêpes, gaufres, beignets et glaces (affiche A3 d'octobre 2026), prix unique en FCFA.
// La caisse l'ajoute une seule fois au menu en ligne (migration v6 dans src/enligne/veille.js).
// Catégories marquées prixUnique : pas de formule, pas de pain, ajout direct au panier.
export const CATEGORIES_CREPES = [
  { id: "formules_crepes", nom: "Formules sucrées", emoji: "🥤", prixUnique: true },
  { id: "crepes_sucrees", nom: "Crêpes sucrées", emoji: "🥞", prixUnique: true },
  { id: "gaufres", nom: "Gaufres", emoji: "🧇", prixUnique: true },
  { id: "crepes_salees", nom: "Crêpes salées", emoji: "🧀", prixUnique: true },
  { id: "douceurs", nom: "Beignets & glaces", emoji: "🍨", prixUnique: true },
];
export const CARTE_CREPES = [
  // choixJus : le client choisit son jus local (« jus local » dans le nom est remplacé par le jus choisi).
  { id: "c_formule_crepe_nutella", categorie: "formules_crepes", nom: "Formule crêpe Nutella + jus local", description: "Crêpe Nutella et un jus local au choix", prix: 1700, choixJus: true, emoji: "🍫" },
  { id: "c_formule_gaufre_nutella", categorie: "formules_crepes", nom: "Formule gaufre Nutella + jus local", description: "Gaufre Nutella et un jus local au choix", prix: 1700, choixJus: true, emoji: "🧇" },
  { id: "c_formule_beignets", categorie: "formules_crepes", nom: "Formule beignets + jus local", description: "Beignets bubble Nutella et un jus local au choix", prix: 1000, choixJus: true, emoji: "🍩" },
  // caisseSeulement : vendu au café uniquement, pas sur le site des lycéens.
  { id: "c_formule_gaming", categorie: "formules_crepes", nom: "Formule gaming 1 h PS + crêpe Nutella + jus local", description: "1 heure de PlayStation, crêpe Nutella et un jus local au choix", prix: 3500, choixJus: true, caisseSeulement: true, emoji: "🎮" },
  { id: "c_crepe_sucre", categorie: "crepes_sucrees", nom: "Crêpe sucre", description: "", prix: 1000, emoji: "🍬" },
  { id: "c_crepe_nutella", categorie: "crepes_sucrees", nom: "Crêpe Nutella", description: "", prix: 1500, emoji: "🍫" },
  { id: "c_crepe_nutella_chantilly", categorie: "crepes_sucrees", nom: "Crêpe Nutella chantilly", description: "", prix: 1800, emoji: "🍦" },
  { id: "c_crepe_nutella_banane", categorie: "crepes_sucrees", nom: "Crêpe Nutella banane", description: "", prix: 2000, emoji: "🍌" },
  { id: "c_crepe_nutella_banane_chantilly", categorie: "crepes_sucrees", nom: "Crêpe Nutella banane chantilly", description: "", prix: 2500, emoji: "🍨" },
  { id: "c_crepe_lait_concentre", categorie: "crepes_sucrees", nom: "Crêpe lait concentré", description: "Lait concentré sucré", prix: 1000, emoji: "🥛" },
  { id: "c_gaufre_sucre", categorie: "gaufres", nom: "Gaufre sucre", description: "", prix: 1000, emoji: "🍬" },
  { id: "c_gaufre_nutella", categorie: "gaufres", nom: "Gaufre Nutella", description: "", prix: 1500, emoji: "🍫" },
  { id: "c_gaufre_nutella_chantilly", categorie: "gaufres", nom: "Gaufre Nutella chantilly", description: "", prix: 1800, emoji: "🍦" },
  { id: "c_gaufre_nutella_banane", categorie: "gaufres", nom: "Gaufre Nutella banane", description: "", prix: 2000, emoji: "🍌" },
  { id: "c_gaufre_nutella_banane_chantilly", categorie: "gaufres", nom: "Gaufre Nutella banane chantilly", description: "", prix: 2500, emoji: "🍨" },
  { id: "c_crepe_jambon", categorie: "crepes_salees", nom: "Crêpe jambon fromage", description: "Jambon, fromage", prix: 2000, emoji: "🥓" },
  { id: "c_crepe_jambon_oeuf", categorie: "crepes_salees", nom: "Crêpe jambon fromage œuf", description: "Jambon, fromage, œuf", prix: 2500, emoji: "🥓" },
  { id: "c_crepe_thon", categorie: "crepes_salees", nom: "Crêpe thon fromage", description: "Thon, fromage", prix: 2000, emoji: "🐟" },
  { id: "c_crepe_thon_oeuf", categorie: "crepes_salees", nom: "Crêpe thon fromage œuf", description: "Thon, fromage, œuf", prix: 2500, emoji: "🐟" },
  { id: "c_crepe_viande", categorie: "crepes_salees", nom: "Crêpe viande hachée fromage", description: "Viande hachée, fromage", prix: 2500, emoji: "🥩" },
  { id: "c_crepe_viande_oeuf", categorie: "crepes_salees", nom: "Crêpe viande hachée fromage œuf", description: "Viande hachée, fromage, œuf", prix: 3000, emoji: "🥩" },
  { id: "c_crepe_poulet", categorie: "crepes_salees", nom: "Crêpe poulet fromage", description: "Poulet, fromage", prix: 2000, emoji: "🍗" },
  { id: "c_crepe_poulet_oeuf", categorie: "crepes_salees", nom: "Crêpe poulet fromage œuf", description: "Poulet, fromage, œuf", prix: 2500, emoji: "🍗" },
  { id: "c_crepe_saucisson", categorie: "crepes_salees", nom: "Crêpe saucisson fromage", description: "Saucisson, fromage", prix: 2500, emoji: "🌭" },
  { id: "c_crepe_saucisson_oeuf", categorie: "crepes_salees", nom: "Crêpe saucisson fromage œuf", description: "Saucisson, fromage, œuf", prix: 3000, emoji: "🌭" },
  { id: "c_beignets_nutella", categorie: "douceurs", nom: "Beignets bubble Nutella", description: "", prix: 300, emoji: "🍩" },
  { id: "c_sorbet_bissap", categorie: "douceurs", nom: "Sorbet bissap chantilly", description: "Sorbet bissap, chantilly", prix: 300, emoji: "🌺" },
  { id: "c_sorbet_pasteque", categorie: "douceurs", nom: "Sorbet orange chantilly", description: "Sorbet orange, chantilly", prix: 300, emoji: "🍊" },
];

// Sandwichs ajoutés sur la carte du petit-déjeuner (octobre 2026), migration v8.
export const SANDWICHS_AJOUTES = [
  { id: "thon", apres: "essentiel", categorie: "sandwichs", nom: "Sandwich Thon", nomWolof: "", description: "Pain thon", prixFormule: 500, omelette: false, emoji: "🐟" },
  { id: "poulet_mayo", apres: "saucisson_pimentaise", categorie: "sandwichs", nom: "Sandwich Poulet mayonnaise", nomWolof: "", description: "Poulet, œuf au plat, pommes de terre, mayonnaise", prixFormule: 1000, omelette: false, emoji: "🥪" },
  { id: "merguez_frites", apres: "poulet_mayo", categorie: "sandwichs", nom: "Sandwich Merguez frites", nomWolof: "", description: "Merguez, frites", prixFormule: 1000, omelette: false, emoji: "🌭" },
];

// Carte du poulet braisé (affiche A3 d'octobre 2026), migration v8.
// `plats` : onglet 🍗 Poulet de la caisse. `accompagnements` : nombre d'accompagnements à choisir.
// v14 : demi et entier vendus sans accompagnement.
export const PRIX_POULET_ENTIER = 7500;
export const CATEGORIES_POULET = [
  { id: "poulet", nom: "Poulet braisé", emoji: "🍗", prixUnique: true, plats: true },
];
export const ACCOMPAGNEMENTS = ["Vermicelle", "Riz rouge", "Riz blanc", "Couscous", "Attiéké", "Pommes de terre", "Légumes du moment", "Macaroni au fromage"];
export const CARTE_POULET = [
  { id: "p_quart", categorie: "poulet", nom: "Formule quart de poulet", description: "¼ de poulet braisé, 1 accompagnement au choix, sauce oignon & piment", prix: 2500, accompagnements: 1, emoji: "🍗" },
  { id: "p_demi", categorie: "poulet", nom: "Demi-poulet braisé", description: "½ poulet braisé, sauce oignon & piment (accompagnement en plus)", prix: 3500, accompagnements: 0, emoji: "🍗" },
  { id: "p_entier", categorie: "poulet", nom: "Poulet entier braisé", description: "1 poulet entier braisé, sauce oignon & piment (accompagnement en plus)", prix: PRIX_POULET_ENTIER, accompagnements: 0, emoji: "🍗" },
  { id: "p_accompagnement", categorie: "poulet", nom: "Accompagnement", description: "Seul ou en plus de ta formule", prix: 700, accompagnements: 1, emoji: "🍚" },
  { id: "p_pain", categorie: "poulet", nom: "Pain", description: "En plus", prix: 100, emoji: "🥖" },
];

// Sandwichs du petit déj' à prix unique (flyer d'octobre 2026), migration v10.
// Ils remplacent pour l'instant les formules sandwich (passées « non dispo ») ; les sandwichs omelette restent.
// `petitDej` : affichés dans l'onglet 🥪 Sandwichs de la caisse.
export const CATEGORIE_PETIT_DEJ = { id: "petit_dej", nom: "Sandwichs du petit déj'", emoji: "🥖", prixUnique: true, petitDej: true };
export const CARTE_PETIT_DEJ = [
  { id: "pd_thon", categorie: "petit_dej", nom: "Pain thon", description: "Le bon plan des lycéens", prix: 300, emoji: "🐟" },
  { id: "pd_dambe", categorie: "petit_dej", nom: "Pain dambé", description: "Le bon plan des lycéens", prix: 300, emoji: "🫘" },
  { id: "pd_oeuf_mayo", categorie: "petit_dej", nom: "Pain œuf mayonnaise", description: "Le bon plan des lycéens", prix: 400, emoji: "🥚" },
  { id: "pd_corned_beef", categorie: "petit_dej", nom: "Pain corned beef", description: "Le bon plan des lycéens", prix: 400, emoji: "🥩" },
  { id: "pd_viande_hachee", categorie: "petit_dej", nom: "Pain viande hachée", description: "Le bon plan des lycéens", prix: 800, emoji: "🍖" },
  { id: "pd_petit_pois_viande", categorie: "petit_dej", nom: "Pain petits pois viande", description: "Le bon plan des lycéens", prix: 500, emoji: "🫛" },
];

// Carte Fast-Food (octobre 2026), migration v11 : prix unique, ajout direct au panier.
// `fastFood` : affichées dans l'onglet 🍔 Fast-food de la caisse.
export const CATEGORIES_FAST_FOOD = [
  { id: "plat_du_jour", nom: "Plat du jour", emoji: "🍲", prixUnique: true, fastFood: true },
  { id: "ff_tacos", nom: "Tacos & galettes", emoji: "🌯", prixUnique: true, fastFood: true },
  { id: "ff_burgers", nom: "Burgers", emoji: "🍔", prixUnique: true, fastFood: true },
  { id: "ff_shawarma", nom: "Shawarma", emoji: "🥙", prixUnique: true, fastFood: true },
  { id: "ff_sandwichs", nom: "Sandwichs fast-food", emoji: "🥪", prixUnique: true, fastFood: true },
  { id: "ff_pain_local", nom: "Pain local", emoji: "🥖", prixUnique: true, fastFood: true },
];
export const CARTE_FAST_FOOD = [
  // v13 : nom du plat à écrire chaque jour dans la description (🌐 → Menu & prix)
  { id: "plat_du_jour", categorie: "plat_du_jour", nom: "Plat du jour", description: "Change chaque jour", prix: 1500, emoji: "🍲" },
  { id: "ff_tacos_poulet", categorie: "ff_tacos", nom: "Tacos poulet", description: "", prix: 2000, emoji: "🌯" },
  { id: "ff_tacos_viande_hachee", categorie: "ff_tacos", nom: "Tacos viande hachée", description: "", prix: 2500, emoji: "🌯" },
  { id: "ff_tacos_norvegien", categorie: "ff_tacos", nom: "Tacos norvégien", description: "", prix: 2000, emoji: "🌯" },
  { id: "ff_galette_poulet", categorie: "ff_tacos", nom: "Galette poulet fromage", description: "Poulet, fromage", prix: 1500, emoji: "🫓" },
  { id: "ff_galette_viande_oeuf", categorie: "ff_tacos", nom: "Galette viande hachée fromage œuf", description: "Viande hachée, fromage, œuf", prix: 2500, emoji: "🫓" },
  { id: "ff_galette_jambon_oeuf", categorie: "ff_tacos", nom: "Galette jambon œuf fromage", description: "Jambon, œuf, fromage", prix: 2500, emoji: "🫓" },
  { id: "ff_burger_1_steak", categorie: "ff_burgers", nom: "Hamburger 1 steak", description: "", prix: 1500, emoji: "🍔" },
  { id: "ff_burger_2_steaks", categorie: "ff_burgers", nom: "Hamburger 2 steaks", description: "", prix: 2500, emoji: "🍔" },
  { id: "ff_shawarma_poulet", categorie: "ff_shawarma", nom: "Shawarma poulet", description: "Servi avec frites", prix: 1800, emoji: "🥙" },
  { id: "ff_shawarma_viande", categorie: "ff_shawarma", nom: "Shawarma viande", description: "Servi avec frites", prix: 2500, emoji: "🥙" },
  { id: "ff_sandwich_poulet", categorie: "ff_sandwichs", nom: "Sandwich poulet", description: "", prix: 1000, emoji: "🥪" },
  { id: "ff_sandwich_viande", categorie: "ff_sandwichs", nom: "Sandwich viande", description: "", prix: 1500, emoji: "🥪" },
  { id: "ff_fataya_complet", categorie: "ff_sandwichs", nom: "Fataya complet", description: "", prix: 1000, emoji: "🥟" },
  { id: "ff_local_poulet", categorie: "ff_pain_local", nom: "Local poulet", description: "En pain local", prix: 1000, emoji: "🥖" },
  { id: "ff_local_viande_hachee", categorie: "ff_pain_local", nom: "Local viande hachée", description: "En pain local", prix: 1500, emoji: "🥖" },
];

// v15 (cartes A3 avec photos de décembre 2026) : noms, descriptions et prix comme sur les cartes.
// `dispo: false` = retiré de la carte (gardé « non dispo », on peut le remettre dans Menu & prix).
// Le plat du jour n'est pas touché (sa description est écrite chaque jour dans la caisse).
export const CARTES_DECEMBRE = {
  pd_thon: { description: "Demi-baguette garnie de thon émietté, oignons" },
  pd_dambe: { description: "Demi-baguette garnie de dambé (haricots/niébé en sauce)" },
  pd_oeuf_mayo: { description: "Demi-baguette œuf dur tranché + mayonnaise" },
  pd_corned_beef: { description: "Demi-baguette corned beef" },
  pd_viande_hachee: { description: "Demi-baguette viande hachée en sauce" },
  pd_petit_pois_viande: { description: "Demi-baguette petits pois et viande en sauce" },
  c_crepe_sucre: { description: "Crêpe pliée saupoudrée de sucre" },
  c_crepe_nutella: { description: "Crêpe pliée nappée de Nutella" },
  c_crepe_nutella_chantilly: { description: "Crêpe Nutella + chantilly" },
  c_crepe_nutella_banane: { description: "Crêpe Nutella + rondelles de banane" },
  c_crepe_nutella_banane_chantilly: { description: "Crêpe Nutella banane + chantilly" },
  c_crepe_lait_concentre: { description: "Crêpe arrosée de lait concentré sucré" },
  c_gaufre_sucre: { description: "Gaufre au sucre glace" },
  c_gaufre_nutella: { description: "Gaufre nappée de Nutella" },
  c_gaufre_nutella_chantilly: { description: "Gaufre Nutella + chantilly" },
  c_gaufre_nutella_banane: { description: "Gaufre Nutella + banane" },
  c_gaufre_nutella_banane_chantilly: { description: "Gaufre Nutella banane chantilly" },
  c_beignets_nutella: { description: "Petits beignets ronds (bubble) avec Nutella" },
  ff_tacos_poulet: { description: "Tacos (galette pliée grillée) coupé en deux, poulet, frites, fromage fondu" },
  ff_tacos_viande_hachee: { description: "Tacos coupé, viande hachée, frites, fromage fondu" },
  ff_tacos_norvegien: { description: "Tacos coupé, poulet + viande, frites, fromage" },
  ff_galette_poulet: { nom: "Galette poulet pommes de terre œuf fromage", description: "Poulet, pommes de terre, œuf, fromage", prix: 2000 },
  ff_galette_jambon_oeuf: { nom: "Galette jambon pommes de terre œuf fromage", description: "Jambon, pommes de terre, œuf, fromage", prix: 2500 },
  ff_galette_viande_oeuf: { nom: "Galette viande hachée œuf pommes de terre fromage", description: "Viande hachée, œuf, pommes de terre, fromage", prix: 3000 },
  ff_burger_1_steak: { description: "Hamburger 1 steak, salade, tomate, fromage" },
  ff_burger_2_steaks: { description: "Gros hamburger double steak, fromage qui coule" },
  ff_sandwich_poulet: { description: "Baguette garnie poulet, crudités, sauce" },
  ff_sandwich_viande: { description: "Baguette garnie viande, oignons, sauce" },
  ff_fataya_complet: { description: "Fatayas (chaussons frits) avec sauce tomate oignon" },
  ff_local_poulet: { nom: "Local", description: "Pain local (pain rond brioché) garni", prix: 1000 },
  ff_local_viande_hachee: { dispo: false },
};
// Nescafé (carte Boissons de décembre 2026), rangé après le café au lait.
export const NESCAFES = [
  { id: "b_nescafe_petit", famille: "cafes", nom: "Nescafé", description: "Petit format", prix: 100, emoji: "☕" },
  { id: "b_nescafe_moyen", famille: "cafes", nom: "Nescafé moyen", description: "Format moyen", prix: 200, emoji: "☕" },
  { id: "b_nescafe_grand", famille: "cafes", nom: "Nescafé grand", description: "Grand format", prix: 400, emoji: "☕" },
];
const avecCartesDecembre = (a) => ({ ...a, ...(CARTES_DECEMBRE[a.id] || {}) });

export const MENU_DEPART = {
  version: 15,
  horaires: { debut: "07:00", fin: "10:30" },
  categories: [
    CATEGORIE_PETIT_DEJ,
    { id: "sandwichs", nom: "Formules sandwich", emoji: "🥖" },
    { id: "omelettes", nom: "Sandwichs omelette", emoji: "🍳", prixUnique: true, petitDej: true },
    ...CATEGORIES_CREPES,
    ...CATEGORIES_POULET,
    ...CATEGORIES_FAST_FOOD,
    { id: "boissons", nom: "Boissons", emoji: "☕" },
  ],
  options: {
    // Sandwich seul = prix formule - remiseSansBoisson
    remiseSansBoisson: 50,
    // Version fromage (tous les sandwichs)
    supplementFromage: 300,
    // Boisson comprise dans la formule (sup = supplément)
    boissonsFormule: [
      { id: "touba", nom: "Café Touba (petit)", sup: 0 },
      { id: "the", nom: "Thé (petit)", sup: 0 },
      { id: "maxi_touba", nom: "Maxi café Touba", sup: 150 },
      { id: "maxi_the", nom: "Maxi thé", sup: 150 },
      { id: "jus_orange", nom: "Jus d'orange", sup: 150 },
      { id: "cafe_lait", nom: "Café au lait", sup: 250 },
      { id: "choco_lait", nom: "Chocolat au lait", sup: 350 },
    ],
    sauces: ["Mayo", "Ketchup", "Sauce piquante"],
    // Pain au choix pour chaque sandwich (sauf ceux marqués sansChoixPain, ex. Océan)
    pains: ["Baguette", "Pain local brioché"],
    // Supplément selon le pain choisi
    supplementsPain: { "Pain local brioché": 50 },
    // Accompagnements au choix des formules poulet
    accompagnements: ACCOMPAGNEMENTS,
  },
  articles: [
    ...CARTE_PETIT_DEJ.map((a) => ({ ...a, nomWolof: "", photo: "", dispo: true })),
    { id: "essentiel", categorie: "sandwichs", nom: "Sandwich Essentiel", nomWolof: "Ñebbe", description: "Haricots mijotés, oignons, sauce maison", prixFormule: 500, omelette: false, emoji: "🫘", photo: "", dispo: true },
    { id: "thon", categorie: "sandwichs", nom: "Sandwich Thon", nomWolof: "", description: "Pain thon", prixFormule: 500, omelette: false, emoji: "🐟", photo: "", dispo: true },
    { id: "gourmand", categorie: "sandwichs", nom: "Sandwich Gourmand", nomWolof: "Neex", description: "Beurre, pâte chocolat-noisette", prixFormule: 700, omelette: false, emoji: "🍫", photo: "", dispo: true },
    { id: "ocean", categorie: "sandwichs", nom: "Sandwich Océan", nomWolof: "Géej", description: "Thon, pommes de terre, oignons, mayo", prixFormule: 850, omelette: false, sansChoixPain: true, emoji: "🐟", photo: "", dispo: true },
    { id: "saucisson_pimentaise", categorie: "sandwichs", nom: "Sandwich Saucisson de bœuf pimentaise", nomWolof: "", description: "Saucisson de bœuf, pommes de terre, petits pois, sauce pimentée", prixFormule: 1150, omelette: false, emoji: "🌶️", photo: "", dispo: true },
    { id: "poulet_mayo", categorie: "sandwichs", nom: "Sandwich Poulet mayonnaise", nomWolof: "", description: "Poulet, œuf au plat, pommes de terre, mayonnaise", prixFormule: 1000, omelette: false, emoji: "🥪", photo: "", dispo: true },
    { id: "merguez_frites", categorie: "sandwichs", nom: "Sandwich Merguez frites", nomWolof: "", description: "Merguez, frites", prixFormule: 1000, omelette: false, emoji: "🌭", photo: "", dispo: true },
    { id: "omelette_nature", categorie: "omelettes", nom: "Sandwich Omelette Nature", nomWolof: "", description: "Omelette, oignons", prix: 800, omelette: false, emoji: "🍳", photo: "", dispo: true },
    { id: "omelette_pdt", categorie: "omelettes", nom: "Sandwich Omelette Pommes de terre", nomWolof: "", description: "Omelette, pommes de terre", prix: 900, omelette: false, emoji: "🥔", photo: "", dispo: true },
    { id: "omelette_poulet", categorie: "omelettes", nom: "Sandwich Œuf au plat Poulet", nomWolof: "", description: "Œuf au plat, poulet, oignons, pommes de terre", prix: 1150, omelette: false, emoji: "🍗", photo: "", dispo: true },
    { id: "omelette_saucisson", categorie: "omelettes", nom: "Sandwich Omelette Saucisson", nomWolof: "", description: "Saucisson de bœuf, oignons, pommes de terre", prix: 1150, omelette: false, emoji: "🌭", photo: "", dispo: true },
    { id: "omelette_jambon", categorie: "omelettes", nom: "Sandwich Omelette Jambon", nomWolof: "", description: "Jambon de dinde, oignons", prix: 1150, omelette: false, emoji: "🥓", photo: "", dispo: true },
    ...CARTE_CREPES.map((c) => ({ ...c, nomWolof: "", photo: "", dispo: true })),
    ...CARTE_POULET.map((p) => ({ ...p, nomWolof: "", photo: "", dispo: true })),
    ...CARTE_FAST_FOOD.map((a) => ({ ...a, nomWolof: "", photo: "", dispo: true })),
    ...CARTE_BOISSONS.flatMap((b) => [b, ...(b.id === "b_cafe_lait" ? NESCAFES : [])]).map((b) => ({ ...b, categorie: "boissons", nomWolof: "", photo: "", dispo: !BOISSONS_RETIREES.includes(b.id) })),
  ].map((a) => avecCartesDecembre({ dispo: true, ...a })),
};

// Créneaux de retrait de départ (config/creneaux). `minutes` = heure du
// créneau en minutes depuis minuit, heure de Dakar (= UTC, pas d'heure d'été).
export const CRENEAUX_DEPART = {
  ouvert: true,
  delaiFermetureMin: 15,
  creneaux: {
    c0730: { code: "A", minutes: 7 * 60 + 30, max: 25, actif: true },
    c0800: { code: "B", minutes: 8 * 60, max: 25, actif: true },
    c0830: { code: "C", minutes: 8 * 60 + 30, max: 25, actif: true },
    c0900: { code: "D", minutes: 9 * 60, max: 25, actif: true },
    c0930: { code: "E", minutes: 9 * 60 + 30, max: 25, actif: true },
    c1000: { code: "F", minutes: 10 * 60, max: 25, actif: true },
  },
};

// Livraison : désactivée au départ. Le patron l'active et règle les zones
// dans la caisse (🌐 → 🛵 Livraison).
export const LIVRAISON_DEPART = {
  actif: false,
  minimum: 0,
  fastFoodSeulement: true, // la livraison commence avec le fast-food (+ boissons)
  zones: {
    z1: { nom: "Guédiawaye", frais: 500, actif: true },
  },
};
// Livreurs (config/livreurs, lisible seulement par la caisse) : [{ nom, tel }]

// Paiement Wave / Orange Money (config/paiement, lisible par tous, modifiable par la caisse).
// numero : numéro marchand affiché au client · lien : lien de paiement Wave (pay.wave.com/…)
export const PAIEMENT_DEPART = {
  wave: { actif: false, numero: "", lien: "" },
  orange: { actif: false, numero: "", lien: "" },
};
