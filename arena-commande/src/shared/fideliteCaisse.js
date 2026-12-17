// Carte de fidélité : opérations de la caisse (chercher, créer, créditer un achat).
// `fs` = le module "firebase/firestore" (passé en paramètre, comme pour le Club, pour les tests).
import { nouvelleCle, carteNeuve, apresAchat } from "./fidelite.js";

// Cherche la carte d'un numéro. Renvoie { cle, ...carte } ou null.
export async function chercherCarte(fs, db, telephone) {
  const { collection, query, where, getDocs } = fs;
  const s = await getDocs(query(collection(db, "fidelite"), where("telephone", "==", telephone)));
  if (s.empty) return null;
  // S'il y en a plusieurs (rare), on garde celle qui a le plus d'achats
  const cartes = s.docs.map((d) => ({ cle: d.id, ...d.data() })).sort((a, b) => (b.totalAchats || 0) - (a.totalAchats || 0));
  return cartes[0];
}

// Crée une carte vide pour ce numéro (client sans carte), du type choisi par le client. Prénom du Club si on le connaît.
export async function creerCarte(fs, db, telephone, type, prenom = "") {
  const { doc, setDoc, getDoc, serverTimestamp } = fs;
  let p = String(prenom || "").trim();
  if (!p) { try { const c = await getDoc(doc(db, "club", telephone)); if (c.exists()) p = c.data().prenom || ""; } catch (e) {} }
  const cle = nouvelleCle();
  const d = carteNeuve({ type, telephone, prenom: p, source: "caisse", serverTimestamp });
  await setDoc(doc(db, "fidelite", cle), d);
  return { cle, ...d, createdAt: null, majAt: null };
}

// Ajoute un achat à la carte (et retire le cadeau pris), en relisant la carte pour ne rien perdre.
export async function crediterCarte(fs, db, cle, cfg, { montant, palier, ticket }) {
  const { doc, runTransaction, serverTimestamp } = fs;
  const ref = doc(db, "fidelite", cle);
  return runTransaction(db, async (tx) => {
    const s = await tx.get(ref);
    if (!s.exists()) throw new Error("Carte introuvable");
    // Commande en ligne déjà comptée (même numéro de ticket) : on ne compte pas deux fois
    if (ticket && String(ticket).startsWith("WEB-") && (s.data().historique || []).some((h) => h.n === String(ticket))) return s.data();
    const n = apresAchat(s.data(), cfg, { montant, palier, ticket });
    tx.update(ref, { ...n, majAt: serverTimestamp() });
    return n;
  });
}

// Commande en ligne récupérée ou livrée : ajoutée toute seule à la carte de ce numéro (s'il en a une).
export async function crediterCommande(fs, db, cfg, { telephone, montant, ticket }) {
  const c = await chercherCarte(fs, db, telephone);
  if (!c) return null;
  return { cle: c.cle, carte: c, apres: await crediterCarte(fs, db, c.cle, cfg, { montant, ticket }) };
}
