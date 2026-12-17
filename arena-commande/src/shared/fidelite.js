// Carte de fidélité virtuelle Arena Café.
// Code partagé entre le site (carte du client), la caisse (crédit à chaque achat) et les tests.
//
// Principe :
// - Le numéro de téléphone du client est sa carte : la caisse le tape à chaque achat.
// - Deux cartes au choix (Étudiant Petit-déj, Club Fast-Food), chacune avec ses paliers.
// - Chaque achat s'ajoute au compteur. Aux paliers (ex. 5 000 F), le client a droit
//   à un cadeau (ex. 500 F de réduction). Il peut le prendre tout de suite, ou
//   attendre le palier suivant pour un plus gros cadeau.
// - Les cadeaux ne s'additionnent pas : quand le client en prend un, son compteur repart à 0.
// - Le client voit sa carte sur son téléphone avec un lien secret (#/carte/<clé>),
//   reçu à l'inscription au Club ou envoyé par la caisse sur WhatsApp.
//
// Document Firestore fidelite/<clé> (clé = 12 caractères au hasard, c'est le « secret » du lien).

export const SITE = "https://arena-commande.vercel.app";
export const lienCarte = (cle) => SITE + "/#/carte/" + cle;

// Deux cartes au choix. Le client choisit sa carte une seule fois et la garde.
// Réglages par défaut (document config/fidelite, modifiable dans la caisse).
export const TYPES_CARTE = ["etudiant", "fastfood"];
export const FIDELITE_DEPART = {
  actif: true,
  cartes: {
    etudiant: {
      nom: "Carte Étudiant Petit-déj",
      emoji: "🎓",
      detail: "Réservée aux élèves et étudiants. Idéale pour le petit-déjeuner.",
      actif: true,
      paliers: [{ seuil: 5000, cadeau: 500 }],
    },
    fastfood: {
      nom: "Carte Club Fast-Food",
      emoji: "🍔",
      detail: "Pour tout le monde. Plus tu achètes, plus le cadeau est gros.",
      actif: true,
      paliers: [{ seuil: 5000, cadeau: 500 }, { seuil: 12000, cadeau: 1500 }, { seuil: 25000, cadeau: 3000 }],
    },
  },
};

const paliersPropres = (l) => (Array.isArray(l) ? l : [])
  .map((p) => ({ seuil: Math.round(Number(p.seuil) || 0), cadeau: Math.round(Number(p.cadeau) || 0) }))
  .filter((p) => p.seuil > 0 && p.cadeau > 0)
  .sort((a, b) => a.seuil - b.seuil);

// Réglages propres : chaque carte avec ses paliers valides, triés du plus petit au plus grand.
export function reglages(cfg) {
  const c = cfg || {};
  const cartes = {};
  for (const t of TYPES_CARTE) {
    const d = FIDELITE_DEPART.cartes[t];
    const x = { ...d, ...((c.cartes || {})[t] || {}) };
    cartes[t] = { ...x, type: t, actif: x.actif !== false, paliers: paliersPropres(x.paliers) };
  }
  return { actif: c.actif !== false, cartes };
}
// Réglages de la carte d'un client (selon son type ; anciennes cartes sans type = Fast-Food)
export const typeDe = (carte) => (TYPES_CARTE.includes(carte?.type) ? carte.type : "fastfood");
export const carteCfg = (carte, cfg) => reglages(cfg).cartes[typeDe(carte)];

// Cadeaux que le client peut prendre maintenant (paliers atteints).
export const cadeauxDispo = (carte, cfg) => carteCfg(carte, cfg).paliers.filter((p) => (carte?.cumul || 0) >= p.seuil);
// Prochain palier à atteindre (null si le plus grand est déjà atteint).
export const prochainPalier = (carte, cfg) => carteCfg(carte, cfg).paliers.find((p) => (carte?.cumul || 0) < p.seuil) || null;
export const palierMax = (carte, cfg) => { const p = carteCfg(carte, cfg).paliers; return p[p.length - 1] || null; };
// Pourcentage offert d'un palier, pour l'affichage (ex. 10 %)
export const pourcent = (p) => Math.round((p.cadeau / p.seuil) * 1000) / 10;

// Clé secrète du lien de la carte (sans caractères qui se confondent : 0/O, 1/l/I).
const ALPHA = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function nouvelleCle() {
  const t = new Uint8Array(12);
  globalThis.crypto.getRandomValues(t);
  return Array.from(t, (x) => ALPHA[x % ALPHA.length]).join("");
}
export const cleValide = (c) => typeof c === "string" && /^[A-Za-z0-9]{12}$/.test(c);

// Carte vide (création par le client au Club, ou par la caisse).
export function carteNeuve({ type, telephone, prenom, source, uid, serverTimestamp }) {
  const d = {
    type,
    telephone,
    prenom: String(prenom || "").trim().slice(0, 30),
    cumul: 0,
    totalAchats: 0,
    totalOffert: 0,
    nbAchats: 0,
    historique: [],
    source,
    createdAt: serverTimestamp(),
    majAt: serverTimestamp(),
  };
  if (uid) d.uid = uid;
  return d;
}

// Nouvel état de la carte après un achat payé `montant` F, avec ou sans cadeau pris.
// Le cadeau est gagné par les achats d'avant : on le retire, le compteur repart à 0,
// puis l'achat du jour compte pour la nouvelle carte.
export function apresAchat(carte, cfg, { montant, palier, ticket, quand = Date.now() }) {
  const m = Math.max(0, Math.round(Number(montant) || 0));
  let cumul = carte.cumul || 0;
  let offert = 0;
  if (palier) {
    const ok = cadeauxDispo(carte, cfg).find((p) => p.seuil === palier.seuil && p.cadeau === palier.cadeau);
    if (!ok) throw new Error("Ce cadeau n'est plus disponible sur la carte.");
    offert = ok.cadeau;
    cumul = 0;
  }
  const h = [{ t: quand, m, ...(offert ? { o: offert } : {}), ...(ticket ? { n: String(ticket) } : {}) },
    ...(carte.historique || [])].slice(0, 20);
  return {
    cumul: cumul + m,
    totalAchats: (carte.totalAchats || 0) + m,
    totalOffert: (carte.totalOffert || 0) + offert,
    nbAchats: (carte.nbAchats || 0) + 1,
    historique: h,
  };
}

// Message WhatsApp pour envoyer au client le lien de sa carte.
export const messageCarte = (carte, cle, cfg) =>
  `Bonjour ${carte.prenom || ""} ! Voici ta ${carteCfg(carte, cfg).nom} Arena Café ⭐\n` +
  `Tu as ${(carte.cumul || 0).toLocaleString("fr-FR")} F sur ta carte.\n` +
  `Ouvre ce lien pour la voir à tout moment (garde-le, c'est ta carte) :\n${lienCarte(cle)}`;
