// Tests des règles de sécurité sur un Firestore de simulation (émulateur).
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import * as fs from "firebase/firestore";
import { passerCommande } from "../../arena-commande/src/shared/commander.js";
import { MENU_DEPART, CRENEAUX_DEPART, LIVRAISON_DEPART } from "../../arena-commande/src/shared/menuDepart.js";
import { prochainsCreneaux } from "../../arena-commande/src/shared/creneaux.js";
import { faireLigne } from "../../arena-commande/src/shared/prix.js";
import { inscrireClub, CLUB_DEPART, csvClub, vcardsClub } from "../../arena-commande/src/shared/club.js";
import { FIDELITE_DEPART, cadeauxDispo, prochainPalier, apresAchat } from "../../arena-commande/src/shared/fidelite.js";
import { chercherCarte, creerCarte, crediterCarte, crediterCommande } from "../../arena-commande/src/shared/fideliteCaisse.js";

const { doc, getDoc, setDoc, updateDoc, getDocs, collection, query, where, deleteDoc, Timestamp, serverTimestamp, runTransaction, writeBatch } = fs;
let env;
const CAISSE = { email: "caisse@arenacafe.sn", firebase: { sign_in_provider: "password" } };

// Un créneau toujours ouvert dans 3 heures, quel que soit le moment du test.
function configTest(max = 25) {
  const dans3h = new Date(Date.now() + 3 * 3600000);
  const minutes = dans3h.getUTCHours() * 60 + (dans3h.getUTCMinutes() - (dans3h.getUTCMinutes() % 30));
  return { ...CRENEAUX_DEPART, creneaux: { ...CRENEAUX_DEPART.creneaux, ctest: { code: "T", minutes, max, actif: true } } };
}
function creneauTest(cfg) {
  return prochainsCreneaux(cfg).find((c) => c.id === "ctest");
}
const art = MENU_DEPART.articles.find((a) => a.id === "omelette_poulet");
const ligne = faireLigne(MENU_DEPART, art, { formule: true, boissonId: "cafe_lait", fromage: true, sauce: "Mayo" }, 2);
const commandeOk = (creneau) => ({ prenom: "Awa", telephone: "771234567", lignes: [ligne], total: ligne.prixUnitaire * 2, creneau });

async function preparer(cfg = configTest(), livraison = null) {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "config/menu"), MENU_DEPART);
    await setDoc(doc(db, "config/creneaux"), cfg);
    if (livraison) await setDoc(doc(db, "config/livraison"), livraison);
  });
  return cfg;
}

before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-arena-commande",
    firestore: { rules: readFileSync(new URL("../firestore.rules", import.meta.url), "utf8"), host: "127.0.0.1", port: 8080 },
  });
});
after(async () => { await env.cleanup(); });
beforeEach(async () => { await env.clearFirestore(); });

test("prix : omelette poulet fromage + café au lait = 1100 + 300 + 250", () => {
  assert.equal(ligne.prixUnitaire, 1650);
});

test("un élève lit le menu et les créneaux, pas sans connexion aux commandes", async () => {
  await preparer();
  const anon = env.unauthenticatedContext().firestore();
  await assertSucceeds(getDoc(doc(anon, "config/menu")));
  await assertSucceeds(getDoc(doc(anon, "config/creneaux")));
  await assertFails(getDocs(collection(anon, "commandes_en_ligne")));
  await assertFails(getDoc(doc(anon, "config/autre")));
});

test("un élève passe une commande valide et reçoit le numéro T1", async () => {
  const cfg = await preparer();
  const db = env.authenticatedContext("eleve1").firestore();
  const r = await passerCommande(fs, db, "eleve1", commandeOk(creneauTest(cfg)));
  assert.equal(r.code, "T1");
  const snap = await assertSucceeds(getDoc(doc(db, "commandes_en_ligne", r.id)));
  assert.equal(snap.data().statut, "recue");
  assert.match(snap.data().codeRetrait, /^[0-9]{4}$/);
});

test("code secret de retrait : 4 chiffres exigés, et la caisse ne peut pas le changer", async () => {
  const cfg = await preparer();
  const c = creneauTest(cfg);
  for (const [u, mauvais] of [["m1", "12a4"], ["m2", "123"], ["m3", 1234]])
    await assert.rejects(passerCommande(fs, env.authenticatedContext(u).firestore(), u, { ...commandeOk(c), codeRetrait: mauvais }));
  const r = await passerCommande(fs, env.authenticatedContext("e1").firestore(), "e1", { ...commandeOk(c), codeRetrait: "0042" });
  const caisse = env.authenticatedContext("caisseUid", CAISSE).firestore();
  assert.equal((await getDoc(doc(caisse, "commandes_en_ligne", r.id))).data().codeRetrait, "0042");
  await assertFails(updateDoc(doc(caisse, "commandes_en_ligne", r.id), { codeRetrait: "1111" }));
});

test("un élève ne peut pas lire la commande d'un autre, ni lister toutes les commandes", async () => {
  const cfg = await preparer();
  const db1 = env.authenticatedContext("eleve1").firestore();
  const r = await passerCommande(fs, db1, "eleve1", commandeOk(creneauTest(cfg)));
  const db2 = env.authenticatedContext("eleve2").firestore();
  await assertFails(getDoc(doc(db2, "commandes_en_ligne", r.id)));
  await assertFails(getDocs(collection(db2, "commandes_en_ligne")));
  await assertSucceeds(getDocs(query(collection(db1, "commandes_en_ligne"), where("uid", "==", "eleve1"))));
});

test("un élève ne peut ni modifier le menu, ni changer le statut, ni supprimer", async () => {
  const cfg = await preparer();
  const db = env.authenticatedContext("eleve1").firestore();
  const r = await passerCommande(fs, db, "eleve1", commandeOk(creneauTest(cfg)));
  await assertFails(setDoc(doc(db, "config/menu"), { articles: [] }));
  await assertFails(updateDoc(doc(db, "commandes_en_ligne", r.id), { statut: "recuperee" }));
  await assertFails(deleteDoc(doc(db, "commandes_en_ligne", r.id)));
  // Un faux compte avec un autre email n'est pas la caisse
  const faux = env.authenticatedContext("pirate", { email: "pirate@x.com", firebase: { sign_in_provider: "password" } }).firestore();
  await assertFails(getDocs(collection(faux, "commandes_en_ligne")));
});

test("écriture directe sans passer par le compteur : refusée", async () => {
  const cfg = await preparer();
  const c = creneauTest(cfg);
  const db = env.authenticatedContext("eleve1").firestore();
  await assertFails(setDoc(doc(db, "commandes_en_ligne/x1"), {
    uid: "eleve1", prenom: "A", telephone: "771234567", lignes: [ligne], total: 100, statut: "recue",
    paiement: { mode: "retrait", statut: "a_payer" }, createdAt: serverTimestamp(), venteEnregistree: false,
    creneauId: "ctest", creneauCode: "T", retraitAt: Timestamp.fromDate(c.retraitAt), numero: 1, code: "T1",
  }));
});

test("champs invalides refusés : téléphone, statut, champ en trop", async () => {
  const cfg = await preparer();
  const c = creneauTest(cfg);
  const db = env.authenticatedContext("eleve1").firestore();
  await assert.rejects(passerCommande(fs, db, "eleve1", { ...commandeOk(c), telephone: "123" }));
  await env.clearFirestore(); await preparer(cfg);
  await assert.rejects(passerCommande(fs, db, "eleve1", { ...commandeOk(c), lignes: [] }));
  await env.clearFirestore(); await preparer(cfg);
  await assert.rejects(passerCommande(fs, db, "eleve1", { ...commandeOk(c), total: 0 }));
});

test("créneau plein : la commande suivante est refusée", async () => {
  const cfg = await preparer(configTest(2));
  const c = creneauTest(cfg);
  for (const u of ["e1", "e2"]) await passerCommande(fs, env.authenticatedContext(u).firestore(), u, commandeOk(c));
  // même en contournant la vérification du téléphone (max ignoré), les règles refusent
  await assert.rejects(passerCommande(fs, env.authenticatedContext("e3").firestore(), "e3", commandeOk({ ...c, max: 99 })));
});

test("créneau qui ferme dans moins de 15 minutes : refusé", async () => {
  const bientot = new Date(Date.now() + 10 * 60000);
  const cfg = await preparer({ ...CRENEAUX_DEPART, creneaux: { cb: { code: "Z", minutes: bientot.getUTCHours() * 60 + bientot.getUTCMinutes(), max: 5, actif: true } } });
  const at = new Date(Date.UTC(bientot.getUTCFullYear(), bientot.getUTCMonth(), bientot.getUTCDate(), bientot.getUTCHours(), bientot.getUTCMinutes()));
  const db = env.authenticatedContext("e1").firestore();
  await assert.rejects(passerCommande(fs, db, "e1", commandeOk({ id: "cb", code: "Z", max: 5, retraitAt: at })));
});

test("commandes fermées depuis la caisse : refusé", async () => {
  const cfg = await preparer({ ...configTest(), ouvert: false });
  const c = prochainsCreneaux({ ...cfg, ouvert: true }).find((x) => x.id === "ctest");
  await assert.rejects(passerCommande(fs, env.authenticatedContext("e1").firestore(), "e1", commandeOk(c)));
});

test("anti-abus : deux commandes en moins de 2 minutes du même téléphone", async () => {
  const cfg = await preparer();
  const c = creneauTest(cfg);
  const db = env.authenticatedContext("e1").firestore();
  await passerCommande(fs, db, "e1", commandeOk(c));
  await assert.rejects(passerCommande(fs, db, "e1", commandeOk(c)), /2 minutes/);
});

test("la caisse voit tout, change le statut, modifie le menu et les créneaux", async () => {
  const cfg = await preparer();
  const r = await passerCommande(fs, env.authenticatedContext("e1").firestore(), "e1", commandeOk(creneauTest(cfg)));
  const caisse = env.authenticatedContext("caisseUid", CAISSE).firestore();
  await assertSucceeds(getDocs(collection(caisse, "commandes_en_ligne")));
  await assertSucceeds(updateDoc(doc(caisse, "commandes_en_ligne", r.id), { statut: "preparation", majAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(caisse, "commandes_en_ligne", r.id), { statut: "nimporte" }));
  await assertFails(updateDoc(doc(caisse, "commandes_en_ligne", r.id), { total: 1 }));
  await assertSucceeds(setDoc(doc(caisse, "config/menu"), MENU_DEPART));
  await assertSucceeds(setDoc(doc(caisse, "config/creneaux"), cfg));
});

const LIV_ON = { ...LIVRAISON_DEPART, actif: true, minimum: 1000, zones: { ...LIVRAISON_DEPART.zones, z2: { nom: "Pikine", frais: 700, actif: false } } };
const livOk = { zone: "z1", nom: "Guédiawaye", adresse: "Cité Sotiba, près de la mosquée", frais: 500 };

test("livraison désactivée : commande en livraison refusée, retrait toujours possible", async () => {
  const cfg = await preparer(configTest(), LIVRAISON_DEPART);
  const c = creneauTest(cfg);
  await assert.rejects(passerCommande(fs, env.authenticatedContext("e1").firestore(), "e1", { ...commandeOk(c), livraison: livOk }));
  await assertSucceeds(passerCommande(fs, env.authenticatedContext("e2").firestore(), "e2", commandeOk(c)));
  // Sans aucun réglage de livraison, le retrait marche aussi
  await env.clearFirestore(); await preparer(cfg);
  await assertSucceeds(passerCommande(fs, env.authenticatedContext("e3").firestore(), "e3", commandeOk(c)));
});

test("livraison activée : zone, frais, adresse et minimum vérifiés", async () => {
  const cfg = await preparer(configTest(), LIV_ON);
  const c = creneauTest(cfg);
  const r = await passerCommande(fs, env.authenticatedContext("ok").firestore(), "ok", { ...commandeOk(c), livraison: livOk });
  const d = (await getDoc(doc(env.authenticatedContext("ok").firestore(), "commandes_en_ligne", r.id))).data();
  assert.deepEqual(d.paiement, { mode: "livraison", statut: "a_payer" });
  assert.equal(d.livraison.frais, 500);
  const mauvais = [
    { ...livOk, frais: 0 },                                   // frais trichés
    { ...livOk, zone: "z2", nom: "Pikine", frais: 700 },      // zone fermée
    { ...livOk, zone: "zz" },                                 // zone inconnue
    { ...livOk, adresse: "ici" },                             // adresse trop courte
    { ...livOk, nom: "Autre" },                               // nom de zone faux
  ];
  for (const [i, l] of mauvais.entries())
    await assert.rejects(passerCommande(fs, env.authenticatedContext("m" + i).firestore(), "m" + i, { ...commandeOk(c), livraison: l }));
  // Sous le minimum de commande
  const petit = faireLigne(MENU_DEPART, MENU_DEPART.articles.find((a) => a.id === "b_touba"), {}, 1);
  await assert.rejects(passerCommande(fs, env.authenticatedContext("p").firestore(), "p", { ...commandeOk(c), lignes: [petit], total: petit.prixUnitaire, livraison: livOk }));
});

test("la caisse passe une livraison en route puis livrée, et règle la livraison", async () => {
  const cfg = await preparer(configTest(), LIV_ON);
  const r = await passerCommande(fs, env.authenticatedContext("e1").firestore(), "e1", { ...commandeOk(creneauTest(cfg)), livraison: livOk });
  const caisse = env.authenticatedContext("caisseUid", CAISSE).firestore();
  await assertSucceeds(updateDoc(doc(caisse, "commandes_en_ligne", r.id), { statut: "en_route", livreur: "Ibou", livreurTel: "781112233", majAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(caisse, "commandes_en_ligne", r.id), { livreur: 12 }));
  await assertFails(updateDoc(doc(caisse, "commandes_en_ligne", r.id), { livreurTel: "123" }));
  // L'élève voit le numéro de son livreur
  assert.equal((await getDoc(doc(env.authenticatedContext("e1").firestore(), "commandes_en_ligne", r.id))).data().livreurTel, "781112233");
  await assertSucceeds(updateDoc(doc(caisse, "commandes_en_ligne", r.id), { statut: "livree", venteEnregistree: true }));
  await assertFails(updateDoc(doc(caisse, "commandes_en_ligne", r.id), { livraison: { ...livOk, frais: 0 } }));
  await assertSucceeds(setDoc(doc(caisse, "config/livraison"), LIV_ON));
  const eleve = env.authenticatedContext("e9").firestore();
  await assertSucceeds(getDoc(doc(eleve, "config/livraison")));
  await assertFails(setDoc(doc(eleve, "config/livraison"), { ...LIV_ON, minimum: 0 }));
  // La liste des livreurs (avec leurs numéros) : seulement la caisse
  await assertSucceeds(setDoc(doc(caisse, "config/livreurs"), { liste: [{ nom: "Ibou", tel: "781112233" }] }));
  await assertSucceeds(getDoc(doc(caisse, "config/livreurs")));
  await assertFails(getDoc(doc(eleve, "config/livreurs")));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), "config/livreurs")));
});

// ─── Paiement Wave / Orange Money ───
const PAIE_ON = { wave: { actif: true, numero: "771112233", lien: "" }, orange: { actif: false, numero: "", lien: "" } };
async function preparerPaiement(paie) {
  await env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), "config/paiement"), paie); });
}

test("paiement : espèces toujours possible, Wave seulement s'il est activé, jamais « payé » par le client", async () => {
  const cfg = await preparer(configTest(), LIV_ON);
  const c = creneauTest(cfg);
  // Sans réglage : Wave refusé, espèces OK
  await assert.rejects(passerCommande(fs, env.authenticatedContext("w0").firestore(), "w0", { ...commandeOk(c), moyen: "wave" }));
  await assertSucceeds(passerCommande(fs, env.authenticatedContext("e0").firestore(), "e0", { ...commandeOk(c), moyen: "especes" }));
  await preparerPaiement(PAIE_ON);
  const r = await passerCommande(fs, env.authenticatedContext("w1").firestore(), "w1", { ...commandeOk(c), moyen: "wave", livraison: livOk });
  const d = (await getDoc(doc(env.authenticatedContext("w1").firestore(), "commandes_en_ligne", r.id))).data();
  assert.deepEqual(d.paiement, { mode: "livraison", statut: "a_payer", moyen: "wave" });
  await assert.rejects(passerCommande(fs, env.authenticatedContext("o1").firestore(), "o1", { ...commandeOk(c), moyen: "orange" })); // Orange désactivé
  await assert.rejects(passerCommande(fs, env.authenticatedContext("x1").firestore(), "x1", { ...commandeOk(c), moyen: "bitcoin" }));
  // Le client ne peut pas se déclarer « payé » en écrivant directement
  const eleve = env.authenticatedContext("w1").firestore();
  await assertFails(updateDoc(doc(eleve, "commandes_en_ligne", r.id), { paiement: { mode: "livraison", statut: "paye", moyen: "wave" } }));
  // Réglages : lisibles par tous, modifiables par la caisse seulement
  await assertSucceeds(getDoc(doc(env.unauthenticatedContext().firestore(), "config/paiement")));
  await assertFails(setDoc(doc(eleve, "config/paiement"), PAIE_ON));
  const caisse = env.authenticatedContext("caisseUid", CAISSE).firestore();
  await assertSucceeds(setDoc(doc(caisse, "config/paiement"), PAIE_ON));
});

test("paiement : la caisse confirme « payé » ou passe en espèces, sans changer le mode", async () => {
  const cfg = await preparer(configTest(), LIV_ON);
  await preparerPaiement(PAIE_ON);
  const r = await passerCommande(fs, env.authenticatedContext("w1").firestore(), "w1", { ...commandeOk(creneauTest(cfg)), moyen: "wave" });
  const caisse = env.authenticatedContext("caisseUid", CAISSE).firestore();
  const ref = doc(caisse, "commandes_en_ligne", r.id);
  await assertFails(updateDoc(ref, { paiement: { mode: "livraison", statut: "paye", moyen: "wave" } })); // mode changé
  await assertFails(updateDoc(ref, { paiement: { mode: "retrait", statut: "rembourse", moyen: "wave" } }));
  await assertFails(updateDoc(ref, { paiement: { mode: "retrait", statut: "paye", moyen: "wave", montant: 1 } }));
  await assertSucceeds(updateDoc(ref, { paiement: { mode: "retrait", statut: "a_payer", moyen: "especes" } }));
  await assertSucceeds(updateDoc(ref, { paiement: { mode: "retrait", statut: "paye", moyen: "wave" }, majAt: serverTimestamp() }));
  await assertSucceeds(updateDoc(ref, { statut: "recuperee", venteEnregistree: true }));
});

// ─── Club Arena ───
const membreOk = { prenom: "Awa", telephone: "771234567", profil: "eleve", parrain: "Modou" };
const brut = (uid, extra = {}) => ({ uid, prenom: "Awa", telephone: "771234567", profil: "eleve", consentement: true,
  majeurOuParents: true, source: "qr", createdAt: serverTimestamp(), cadeauDonne: false, ...extra });

test("club : un client s'inscrit une seule fois, et personne d'autre que la caisse ne lit la liste", async () => {
  const e1 = env.authenticatedContext("e1").firestore();
  await inscrireClub(fs, e1, "e1", membreOk);
  // Même numéro depuis un autre téléphone : refusé (déjà inscrit)
  await assert.rejects(inscrireClub(fs, env.authenticatedContext("e2").firestore(), "e2", membreOk), (e) => e.code === "deja");
  await assertFails(getDoc(doc(e1, "club", "771234567")));
  await assertFails(getDocs(collection(e1, "club")));
  await assertFails(deleteDoc(doc(e1, "club", "771234567")));
  await assertFails(getDocs(collection(env.unauthenticatedContext().firestore(), "club")));
  const caisse = env.authenticatedContext("caisseUid", CAISSE).firestore();
  const liste = await getDocs(collection(caisse, "club"));
  assert.equal(liste.size, 1);
  const m = liste.docs[0].data();
  assert.equal(m.parrain, "Modou");
  assert.equal(m.consentement, true);
  // Cadeau de bienvenue coché par la caisse, rien d'autre ne change
  await assertSucceeds(updateDoc(doc(caisse, "club", "771234567"), { cadeauDonne: true, majAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(caisse, "club", "771234567"), { prenom: "Autre" }));
  await assertFails(updateDoc(doc(e1, "club", "771234567"), { cadeauDonne: false }));
  // Désinscription (STOP)
  await assertSucceeds(deleteDoc(doc(caisse, "club", "771234567")));
  // Exports
  const csv = csvClub([m]);
  assert.match(csv, /Awa;\+221 771234567;Élève;Modou;/);
  assert.match(vcardsClub([m]), /TEL;TYPE=CELL:\+221771234567/);
});

test("club : inscription refusée sans accord, sans âge, ou mal remplie", async () => {
  const e1 = env.authenticatedContext("e1").firestore();
  const ref = doc(e1, "club", "771234567");
  await assertFails(setDoc(ref, brut("e1", { consentement: false })));
  await assertFails(setDoc(ref, brut("e1", { majeurOuParents: false })));
  await assertFails(setDoc(ref, brut("e1", { profil: "chef" })));
  await assertFails(setDoc(ref, brut("e1", { prenom: "" })));
  await assertFails(setDoc(ref, brut("e1", { cadeauDonne: true })));
  await assertFails(setDoc(ref, brut("autre")));
  await assertFails(setDoc(ref, brut("e1", { telephone: "781234567" })));
  await assertFails(setDoc(ref, brut("e1", { age: 15 })));
  await assertFails(setDoc(doc(e1, "club", "123"), brut("e1", { telephone: "123" })));
  await assertFails(setDoc(doc(env.unauthenticatedContext().firestore(), "club", "771234567"), brut("e1")));
  await assertSucceeds(setDoc(ref, brut("e1")));
});

test("club : réglages lisibles par tous, modifiables par la caisse seulement", async () => {
  const caisse = env.authenticatedContext("caisseUid", CAISSE).firestore();
  await assertSucceeds(setDoc(doc(caisse, "config/club"), { ...CLUB_DEPART, telephone: "771112233" }));
  await assertSucceeds(getDoc(doc(env.unauthenticatedContext().firestore(), "config/club")));
  await assertFails(setDoc(doc(env.authenticatedContext("e1").firestore(), "config/club"), { ...CLUB_DEPART, cadeau: "Tout gratuit" }));
});

test("ventes de la caisse : seule la caisse écrit et lit, personne ne supprime", async () => {
  const vente = { id: "v1", items: [{ id: "x", name: "Crêpe", price: 1500, qty: 1 }], total: 1500, jour: "2026-11-02", paiement: "wave" };
  const caisse = env.authenticatedContext("caisse", CAISSE).firestore();
  const eleve = env.authenticatedContext("eleve1", { firebase: { sign_in_provider: "anonymous" } }).firestore();
  const anon = env.unauthenticatedContext().firestore();
  await assertSucceeds(setDoc(doc(caisse, "boutiques/s1/ventes/v1"), vente));
  await assertSucceeds(setDoc(doc(caisse, "boutiques/s1/ventes/v1"), { annulee: true }, { merge: true }));
  await assertSucceeds(getDocs(query(collection(caisse, "boutiques/s1/ventes"), where("jour", ">=", "2026-11-01"), where("jour", "<=", "2026-11-30"))));
  await assertFails(deleteDoc(doc(caisse, "boutiques/s1/ventes/v1")));
  await assertFails(getDoc(doc(eleve, "boutiques/s1/ventes/v1")));
  await assertFails(setDoc(doc(eleve, "boutiques/s1/ventes/v2"), vente));
  await assertFails(getDocs(collection(anon, "boutiques/s1/ventes")));
});

// ─── Carte de fidélité ───
test("fidélité : calcul des paliers (au choix, puis le compteur repart à 0)", () => {
  const cfg = { ...FIDELITE_DEPART, cartes: { ...FIDELITE_DEPART.cartes, fastfood: { paliers: [{ seuil: 5000, cadeau: 500 }, { seuil: 10000, cadeau: 1000 }, { seuil: 20000, cadeau: 2000 }] } } };
  // Carte étudiant : 500 F dès 5 000 F
  const et = { type: "etudiant", cumul: 5200 };
  assert.deepEqual(cadeauxDispo(et, FIDELITE_DEPART).map((p) => p.cadeau), [500]);
  assert.equal(prochainPalier(et, FIDELITE_DEPART), null);
  let c = { type: "fastfood", cumul: 0, totalAchats: 0, totalOffert: 0, nbAchats: 0, historique: [] };
  c = { ...c, ...apresAchat(c, cfg, { montant: 3000 }) };
  assert.equal(cadeauxDispo(c, cfg).length, 0);
  assert.equal(prochainPalier(c, cfg).seuil, 5000);
  c = { ...c, ...apresAchat(c, cfg, { montant: 2500 }) };
  assert.deepEqual(cadeauxDispo(c, cfg).map((p) => p.cadeau), [500]);
  c = { ...c, ...apresAchat(c, cfg, { montant: 5000 }) };
  assert.equal(c.cumul, 10500);
  assert.deepEqual(cadeauxDispo(c, cfg).map((p) => p.cadeau), [500, 1000]);
  // Il prend 1 000 F : le compteur repart à 0, puis l'achat du jour (payé 1 200) compte
  c = { ...c, ...apresAchat(c, cfg, { montant: 1200, palier: { seuil: 10000, cadeau: 1000 }, ticket: 12 }) };
  assert.equal(c.cumul, 1200);
  assert.equal(c.totalOffert, 1000);
  assert.equal(c.totalAchats, 11700);
  assert.equal(c.nbAchats, 4);
  assert.equal(c.historique[0].o, 1000);
  // Cadeau pas encore atteint : refusé
  assert.throws(() => apresAchat(c, cfg, { montant: 100, palier: { seuil: 5000, cadeau: 500 } }));
});

test("fidélité : inscription au Club avec carte, lecture par le lien, crédit par la caisse", async () => {
  const e1 = env.authenticatedContext("e1").firestore();
  const cle = await inscrireClub(fs, e1, "e1", { ...membreOk, carte: "etudiant" });
  assert.match(cle, /^[A-Za-z0-9]{12}$/);
  // N'importe qui avec le lien lit la carte, mais personne ne voit la liste
  const anonyme = env.unauthenticatedContext().firestore();
  const lue = await assertSucceeds(getDoc(doc(anonyme, "fidelite", cle)));
  assert.equal(lue.data().cumul, 0);
  assert.equal(lue.data().prenom, "Awa");
  await assertFails(getDocs(collection(anonyme, "fidelite")));
  await assertFails(getDocs(query(collection(e1, "fidelite"), where("telephone", "==", "771234567"))));
  // Le client ne peut pas se créditer lui-même
  await assertFails(updateDoc(doc(e1, "fidelite", cle), { cumul: 50000 }));
  // Ni créer une deuxième carte pour un numéro déjà inscrit
  const e2 = env.authenticatedContext("e2").firestore();
  await assert.rejects(inscrireClub(fs, e2, "e2", { ...membreOk, carte: "fastfood" }), (e) => e.code === "deja");
  // Carte Étudiant refusée à un non-élève ; carte Fast-Food acceptée
  await assert.rejects(inscrireClub(fs, e2, "e2", { ...membreOk, telephone: "761234567", profil: "parent", carte: "etudiant" }));
  const cleFF = await inscrireClub(fs, e2, "e2", { ...membreOk, telephone: "761234567", profil: "parent", carte: "fastfood" });
  assert.equal((await getDoc(doc(anonyme, "fidelite", cleFF))).data().type, "fastfood");
  // Ni créer une carte seule (sans inscription au Club), ni une carte déjà remplie
  const base = { type: "fastfood", telephone: "781112233", prenom: "X", cumul: 0, totalAchats: 0, totalOffert: 0, nbAchats: 0, historique: [],
    source: "club", uid: "e2", createdAt: serverTimestamp(), majAt: serverTimestamp() };
  await assertFails(setDoc(doc(e2, "fidelite", "abcdefghjk23"), base));
  const b = writeBatch(e2);
  b.set(doc(e2, "club", "781112233"), brut("e2", { telephone: "781112233", carte: "abcdefghjk24", profil: "parent" }));
  b.set(doc(e2, "fidelite", "abcdefghjk24"), { ...base, cumul: 20000 });
  await assertFails(b.commit());
  // La caisse retrouve la carte par le numéro et ajoute les achats
  const caisse = env.authenticatedContext("caisseUid", CAISSE).firestore();
  const c = await chercherCarte(fs, caisse, "771234567");
  assert.equal(c.cle, cle);
  await crediterCarte(fs, caisse, cle, FIDELITE_DEPART, { montant: 5200, ticket: 7 });
  await assert.rejects(crediterCarte(fs, caisse, cle, FIDELITE_DEPART, { montant: 100, palier: { seuil: 12000, cadeau: 1500 } }));
  const n = await crediterCarte(fs, caisse, cle, FIDELITE_DEPART, { montant: 800, palier: { seuil: 5000, cadeau: 500 }, ticket: 8 });
  // Commande en ligne récupérée : ajoutée toute seule, une seule fois
  const r1 = await crediterCommande(fs, caisse, FIDELITE_DEPART, { telephone: "771234567", montant: 1500, ticket: "WEB-abc" });
  assert.equal(r1.apres.cumul, 2300);
  const r2 = await crediterCommande(fs, caisse, FIDELITE_DEPART, { telephone: "771234567", montant: 1500, ticket: "WEB-abc" });
  assert.equal(r2.apres.cumul, 2300);
  assert.equal(await crediterCommande(fs, caisse, FIDELITE_DEPART, { telephone: "700000000", montant: 1500, ticket: "WEB-x" }), null);
  // La caisse ne peut pas changer le type de carte
  await assertFails(updateDoc(doc(caisse, "fidelite", cle), { type: "fastfood" }));
  assert.equal(n.cumul, 800);
  assert.equal((await getDoc(doc(anonyme, "fidelite", cle))).data().totalOffert, 500);
  // Client sans carte : la caisse la crée (prénom repris du Club s'il existe)
  const nouvelle = await creerCarte(fs, caisse, "709998877", "fastfood", "Modou");
  assert.equal((await getDoc(doc(anonyme, "fidelite", nouvelle.cle))).data().source, "caisse");
  await assertFails(deleteDoc(doc(caisse, "fidelite", cle)));
  // Réglages : lecture publique, écriture caisse seulement
  await assertSucceeds(setDoc(doc(caisse, "config/fidelite"), FIDELITE_DEPART));
  await assertSucceeds(getDoc(doc(anonyme, "config/fidelite")));
  await assertFails(setDoc(doc(e1, "config/fidelite"), { actif: false }));
});
