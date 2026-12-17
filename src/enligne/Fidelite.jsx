import React, { useEffect, useState } from "react";
import * as fs from "firebase/firestore";
import { db, auth } from "./firebaseCaisse.js";
import { nettoyerTelephone, telephoneValide } from "../../arena-commande/src/shared/commander.js";
import { reglages, carteCfg, cadeauxDispo, prochainPalier, lienCarte, messageCarte, FIDELITE_DEPART, TYPES_CARTE, pourcent } from "../../arena-commande/src/shared/fidelite.js";
import { chercherCarte, creerCarte, crediterCarte, crediterCommande } from "../../arena-commande/src/shared/fideliteCaisse.js";
import QRCode from "qrcode";

const { doc, collection, onSnapshot, setDoc } = fs;
const fmt = (n) => Number(n || 0).toLocaleString("fr-FR") + " F";

// Réglages en direct (config/fidelite), avec les valeurs de départ tant qu'ils ne sont pas enregistrés.
export function useReglagesFidelite() {
  const [cfg, setCfg] = useState(undefined);
  useEffect(() => onSnapshot(doc(db, "config/fidelite"), (s) => setCfg(s.exists() ? s.data() : null), () => setCfg(null)), []);
  return cfg;
}

// ─── File d'attente : si internet coupe au moment de la vente, l'achat est ajouté plus tard ───
const FILE = "gg3-fidelite-a-envoyer";
const lireFile = () => { try { return JSON.parse(localStorage.getItem(FILE) || "[]"); } catch (e) { return []; } };
const ecrireFile = (l) => { try { localStorage.setItem(FILE, JSON.stringify(l)); } catch (e) {} };
export async function envoyerFileFidelite(cfg) {
  const l = lireFile();
  if (!l.length || !auth.currentUser) return;
  const reste = [];
  for (const a of l) {
    try { await crediterCarte(fs, db, a.cle, cfg, a); }
    catch (e) { if (e.code === "unavailable" || e.code === "deadline-exceeded" || !navigator.onLine) reste.push(a); }
  }
  ecrireFile(reste);
}

// Ajoute l'achat à la carte après la vente. Renvoie la carte à jour (ou null si mis en attente).
export async function crediterApresVente(fid, cfg, { montant, ticket }) {
  const a = { cle: fid.cle, montant, palier: fid.palier || null, ticket };
  try { return await crediterCarte(fs, db, fid.cle, cfg, a); }
  catch (e) {
    if (e.code === "unavailable" || e.code === "deadline-exceeded" || !navigator.onLine) { ecrireFile([...lireFile(), a]); return null; }
    throw e;
  }
}

// Commande en ligne récupérée / livrée : ajoutée automatiquement à la carte du numéro de la commande.
export async function crediterCommandeEnLigne(cfg, cmd, montant) {
  if (!reglages(cfg).actif || !cmd.telephone || !auth.currentUser) return null;
  const a = { telephone: cmd.telephone, montant, ticket: "WEB-" + cmd.id };
  try { return await crediterCommande(fs, db, cfg, a); }
  catch (e) { return null; }
}

function QR({ texte, taille = 150 }) {
  const [src, setSrc] = useState("");
  useEffect(() => { QRCode.toDataURL(texte, { margin: 1, width: taille * 2 }).then(setSrc).catch(() => {}); }, [texte]);
  return src ? <img src={src} width={taille} height={taille} alt="QR de la carte" style={{ background: "#fff", borderRadius: 8, padding: 4 }} /> : null;
}

// Lien WhatsApp pour envoyer la carte au client
const lienWhatsApp = (carte, cle, cfg) => `https://wa.me/221${carte.telephone}?text=${encodeURIComponent(messageCarte(carte, cle, cfg))}`;

// ─── Bloc « Carte fidélité » dans le ticket de caisse ───
// valeur = { cle, carte, palier } ou null ; onChange la remonte au ticket.
export function BlocFidelite({ S, total, valeur, onChange }) {
  const cfg = useReglagesFidelite();
  const [tel, setTel] = useState("");
  const [etat, setEtat] = useState("");
  const [carte, setCarte] = useState(null); // { cle, ...données }
  const [absent, setAbsent] = useState(false);
  const [montrerQR, setMontrerQR] = useState(false);
  const r = reglages(cfg);
  if (cfg === undefined) return null;
  if (!r.actif) return null;
  const numero = nettoyerTelephone(tel);
  const btn = (c, t = "#000") => ({ background: c, color: t, border: "none", borderRadius: 8, padding: "8px 10px", fontWeight: 800, fontSize: 12, cursor: "pointer" });

  const chercher = async () => {
    if (!telephoneValide(numero)) return setEtat("Numéro invalide (9 chiffres, ex. 77 123 45 67)");
    if (!auth.currentUser) return setEtat("Caisse pas connectée à internet (onglet 🌐) : carte indisponible");
    setEtat("Recherche…"); setAbsent(false); setCarte(null); onChange(null);
    try {
      const c = await chercherCarte(fs, db, numero);
      if (c) { setCarte(c); onChange({ cle: c.cle, carte: c, palier: null }); setEtat(""); }
      else { setAbsent(true); setEtat(""); }
    } catch (e) { setEtat("Pas de connexion : carte indisponible pour ce ticket"); }
  };
  const creer = async (type) => {
    setEtat("Création…");
    try {
      const c = await creerCarte(fs, db, numero, type);
      setCarte(c); setAbsent(false); setMontrerQR(true); onChange({ cle: c.cle, carte: c, palier: null }); setEtat("");
    } catch (e) { setEtat("❌ Impossible de créer la carte : " + (e.code || e.message)); }
  };
  const vider = () => { setTel(""); setCarte(null); setAbsent(false); setEtat(""); setMontrerQR(false); onChange(null); };

  const cc = carte ? carteCfg(carte, cfg) : null;
  const dispo = carte ? cadeauxDispo(carte, cfg) : [];
  const suivant = carte ? prochainPalier(carte, cfg) : null;
  const pris = valeur?.palier;
  const apres = carte ? (pris ? 0 : carte.cumul) + Math.max(0, total - (pris ? Math.min(pris.cadeau, total) : 0)) : 0;

  return (
    <div style={{ background: S.card2, border: `1px solid ${S.gold}`, borderRadius: 10, padding: 10, marginBottom: 12 }}>
      <div style={{ fontSize: 11, fontWeight: 800, color: S.gold, marginBottom: 6 }}>⭐ CARTE FIDÉLITÉ <span style={{ color: S.muted, fontWeight: 600 }}>(numéro du client)</span></div>
      {!carte && <div style={{ display: "flex", gap: 6 }}>
        <input value={tel} onChange={(e) => setTel(e.target.value)} onKeyDown={(e) => e.key === "Enter" && chercher()} inputMode="tel" placeholder="77 123 45 67"
          style={{ flex: 1, minWidth: 0, background: S.card, border: `1px solid ${S.border}`, color: S.text, borderRadius: 8, padding: "8px 10px", fontSize: 14 }} />
        <button onClick={chercher} style={btn(S.gold)}>🔍 Carte</button>
      </div>}
      {etat && <div style={{ fontSize: 11, color: S.orange, marginTop: 6 }}>{etat}</div>}
      {absent && <div style={{ marginTop: 8 }}>
        <div style={{ fontSize: 12, marginBottom: 6 }}>Pas encore de carte pour <b>{numero}</b>. Le client choisit sa carte :</div>
        <div style={{ display: "flex", gap: 6 }}>
          {TYPES_CARTE.map((t) => r.cartes[t]).filter((c) => c.actif && c.paliers.length).map((c) =>
            <button key={c.type} onClick={() => (c.type !== "etudiant" || window.confirm("Carte Étudiant : réservée aux élèves et étudiants. Le client est bien élève / étudiant ?")) && creer(c.type)}
              style={{ ...btn(c.type === "etudiant" ? "#4f8fe0" : S.green), flex: 1 }}>{c.emoji} {c.nom}</button>)}
        </div>
      </div>}
      {carte && <div style={{ marginTop: 2 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 13 }}><b>{carte.prenom || "Client"}</b> <span style={{ color: S.muted }}>{carte.telephone}</span><div style={{ fontSize: 11, color: S.muted }}>{cc.emoji} {cc.nom}</div></div>
          <div style={{ textAlign: "right" }}><div style={{ fontSize: 16, fontWeight: 900, color: S.gold }}>{fmt(carte.cumul)}</div><button onClick={vider} style={{ background: "transparent", border: "none", color: S.muted, fontSize: 11, cursor: "pointer" }}>✕ changer</button></div>
        </div>
        {dispo.length > 0 ? <div style={{ marginTop: 6 }}>
          <div style={{ fontSize: 11, color: S.green, fontWeight: 800, marginBottom: 4 }}>🎁 CADEAU DISPONIBLE : le client choisit (puis la carte repart à 0)</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {dispo.map((p) => { const on = pris && pris.seuil === p.seuil; return (
              <button key={p.seuil} onClick={() => onChange({ cle: carte.cle, carte, palier: on ? null : p })} style={{ ...btn(on ? S.green : S.card3, on ? "#000" : S.text), border: `2px solid ${S.green}`, flex: 1 }}>
                {on ? "✓ " : ""}−{fmt(p.cadeau)}</button>); })}
          </div>
          {!pris && suivant && <div style={{ fontSize: 10, color: S.muted, marginTop: 4 }}>Ou il continue jusqu'à {fmt(suivant.seuil)} pour gagner {fmt(suivant.cadeau)}.</div>}
          {pris && pris.cadeau > total && <div style={{ fontSize: 10, color: S.orange, marginTop: 4 }}>⚠️ Le cadeau dépasse le ticket : seuls {fmt(total)} sont offerts.</div>}
        </div> : suivant && <div style={{ fontSize: 11, color: S.muted, marginTop: 4 }}>Encore {fmt(Math.max(0, suivant.seuil - carte.cumul))} pour gagner {fmt(suivant.cadeau)}.</div>}
        <div style={{ fontSize: 11, color: S.muted, marginTop: 6 }}>Après ce ticket : <b style={{ color: S.text }}>{fmt(apres)}</b> sur la carte</div>
        <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
          <button onClick={() => setMontrerQR(!montrerQR)} style={{ ...btn(S.card3, S.text), flex: 1 }}>📱 QR de la carte</button>
          <a href={lienWhatsApp(carte, carte.cle, cfg)} target="_blank" rel="noopener" style={{ ...btn("#25D366", "#fff"), flex: 1, textAlign: "center", textDecoration: "none" }}>💬 WhatsApp</a>
        </div>
        {montrerQR && <div style={{ textAlign: "center", marginTop: 8 }}><QR texte={lienCarte(carte.cle)} /><div style={{ fontSize: 10, color: S.muted }}>Le client scanne pour garder sa carte sur son téléphone</div></div>}
      </div>}
    </div>
  );
}

// ─── Onglet ⭐ Fidélité (patron) : cartes des clients et réglages ───
export default function FideliteAdmin({ S, Btn, Inp, Card, showToast }) {
  const cfg = useReglagesFidelite();
  const [cartes, setCartes] = useState(null);
  const [cherche, setCherche] = useState("");
  const [qr, setQr] = useState(null);
  useEffect(() => onSnapshot(collection(db, "fidelite"), (s) => setCartes(s.docs.map((d) => ({ cle: d.id, ...d.data() }))), () => setCartes([])), []);
  if (!cartes || cfg === undefined) return <div style={{ color: S.muted }}>Chargement…</div>;
  const q = cherche.trim().toLowerCase().replace(/\s/g, "");
  const vus = cartes.filter((c) => !q || (c.prenom || "").toLowerCase().includes(q) || c.telephone.includes(q))
    .sort((a, b) => (b.totalAchats || 0) - (a.totalAchats || 0));
  const offert = cartes.reduce((s, c) => s + (c.totalOffert || 0), 0);
  const achats = cartes.reduce((s, c) => s + (c.totalAchats || 0), 0);
  const aGagne = cartes.filter((c) => cadeauxDispo(c, cfg).length).length;
  const copier = async (c) => { try { await navigator.clipboard.writeText(lienCarte(c.cle)); showToast("✓ Lien copié"); } catch (e) { window.prompt("Lien de la carte :", lienCarte(c.cle)); } };

  return <>
    <div style={Card(S.gold)}>
      <div style={{ fontSize: 15, fontWeight: 800, color: S.gold, marginBottom: 6 }}>⭐ Cartes de fidélité</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 6, textAlign: "center" }}>
        {[["Cartes", cartes.length], ["Achats cumulés", fmt(achats)], ["Déjà offert", fmt(offert)], ["Cadeau à prendre", aGagne]].map(([l, v]) =>
          <div key={l} style={{ background: S.card2, borderRadius: 8, padding: 8 }}><div style={{ fontSize: 15, fontWeight: 900, color: S.green }}>{v}</div><div style={{ fontSize: 10, color: S.muted }}>{l}</div></div>)}
      </div>
      <div style={{ fontSize: 11, color: S.muted, marginTop: 8, lineHeight: 1.5 }}>Le client crée sa carte en s'inscrivant au Club (QR du Club), ou à la caisse au moment du ticket. À chaque achat, tapez son numéro dans le ticket.</div>
    </div>
    <input value={cherche} onChange={(e) => setCherche(e.target.value)} placeholder="🔍 Prénom ou numéro" style={{ ...Inp(), marginBottom: 8 }} />
    {!vus.length && <div style={{ color: S.muted, fontSize: 12, padding: 10 }}>{cartes.length ? "Personne ne correspond." : "Pas encore de carte."}</div>}
    {vus.slice(0, 100).map((c) => { const cc = carteCfg(c, cfg); const d = cadeauxDispo(c, cfg); return (
      <div key={c.cle} style={{ ...Card(d.length ? S.green : S.border), padding: 10, marginBottom: 6 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700 }}>{cc.emoji} {c.prenom || "Client"} <span style={{ color: S.blue, fontSize: 12 }}>{c.telephone}</span></div>
            <div style={{ fontSize: 10, color: S.muted }}>{cc.nom} · {c.nbAchats || 0} achats · {fmt(c.totalAchats)} au total · {fmt(c.totalOffert)} offerts</div>
          </div>
          <div style={{ textAlign: "right" }}><div style={{ fontWeight: 900, color: S.gold }}>{fmt(c.cumul)}</div>{d.length > 0 && <div style={{ fontSize: 10, color: S.green }}>🎁 {fmt(d[d.length - 1].cadeau)} à prendre</div>}</div>
        </div>
        <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
          <button onClick={() => setQr(qr === c.cle ? null : c.cle)} style={{ ...Btn(S.card3, S.text), padding: "5px 8px", fontSize: 11 }}>📱 QR</button>
          <button onClick={() => copier(c)} style={{ ...Btn(S.card3, S.text), padding: "5px 8px", fontSize: 11 }}>📋 Lien</button>
          <a href={lienWhatsApp(c, c.cle, cfg)} target="_blank" rel="noopener" style={{ ...Btn("#25D366", "#fff"), padding: "5px 8px", fontSize: 11, textDecoration: "none" }}>💬 Envoyer sa carte</a>
        </div>
        {qr === c.cle && <div style={{ textAlign: "center", marginTop: 8 }}><QR texte={lienCarte(c.cle)} /></div>}
      </div>); })}
    <ReglagesFidelite {...{ S, Btn, Inp, Card, cfg, showToast }} />
  </>;
}

function ReglagesFidelite({ S, Btn, Inp, Card, cfg, showToast }) {
  const [b, setB] = useState(null);
  useEffect(() => { if (!b) setB(reglages(cfg)); }, [cfg, b]);
  if (!b) return null;
  const majCarte = (t, champ, v) => setB({ ...b, cartes: { ...b.cartes, [t]: { ...b.cartes[t], [champ]: v } } });
  const majPalier = (t, i, champ, v) => majCarte(t, "paliers", b.cartes[t].paliers.map((p, j) => (j === i ? { ...p, [champ]: v } : p)));
  const enregistrer = async (actif = b.actif) => {
    const out = { actif: !!actif, cartes: {} };
    for (const t of TYPES_CARTE) {
      const c = b.cartes[t];
      const paliers = c.paliers.map((p) => ({ seuil: Math.round(Number(p.seuil) || 0), cadeau: Math.round(Number(p.cadeau) || 0) }));
      if (paliers.some((p) => p.seuil <= 0 || p.cadeau <= 0 || p.cadeau >= p.seuil)) return showToast(`❌ ${c.nom} : chaque palier doit avoir un montant et un cadeau (plus petit que le montant)`, S.red);
      out.cartes[t] = { nom: String(c.nom || "").trim().slice(0, 40) || FIDELITE_DEPART.cartes[t].nom, emoji: c.emoji, detail: String(c.detail || "").slice(0, 120), actif: !!c.actif, paliers: paliers.sort((x, y) => x.seuil - y.seuil) };
    }
    try { await setDoc(doc(db, "config/fidelite"), out); setB(null); showToast("✓ Réglages fidélité enregistrés"); }
    catch (e) { showToast("❌ " + (e.code || e.message), S.red); }
  };
  return <div style={{ ...Card(), marginTop: 12 }}>
    <div style={{ fontWeight: 800, color: S.gold, marginBottom: 8 }}>⚙️ Réglages des cartes</div>
    <button onClick={() => enregistrer(!b.actif)} style={{ ...Btn(b.actif ? S.green : S.red, S.bg), width: "100%", marginBottom: 10 }}>
      {b.actif ? "✓ Carte fidélité ACTIVE — toucher pour arrêter" : "⛔ Carte fidélité ARRÊTÉE — toucher pour activer"}
    </button>
    {TYPES_CARTE.map((t) => { const c = b.cartes[t]; return (
      <div key={t} style={{ background: S.card2, borderRadius: 10, padding: 10, marginBottom: 10 }}>
        <div style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 6 }}>
          <span style={{ fontSize: 20 }}>{c.emoji}</span>
          <input value={c.nom} onChange={(e) => majCarte(t, "nom", e.target.value)} style={{ ...Inp(), flex: 1 }} />
          <label style={{ fontSize: 11, color: S.muted, whiteSpace: "nowrap" }}><input type="checkbox" checked={c.actif} onChange={(e) => majCarte(t, "actif", e.target.checked)} /> proposée</label>
        </div>
        <input value={c.detail} onChange={(e) => majCarte(t, "detail", e.target.value)} placeholder="Phrase affichée au client" style={{ ...Inp(), marginBottom: 6, fontSize: 12 }} />
        {c.paliers.map((p, i) => <div key={i} style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 4, fontSize: 12 }}>
          <span style={{ color: S.muted }}>Pour</span>
          <input type="number" value={p.seuil} onChange={(e) => majPalier(t, i, "seuil", e.target.value)} style={{ ...Inp(90) }} />
          <span style={{ color: S.muted }}>F achetés →</span>
          <input type="number" value={p.cadeau} onChange={(e) => majPalier(t, i, "cadeau", e.target.value)} style={{ ...Inp(80) }} />
          <span style={{ color: S.muted }}>F offerts{p.seuil > 0 ? ` (${pourcent({ seuil: Number(p.seuil), cadeau: Number(p.cadeau) })} %)` : ""}</span>
          <button onClick={() => majCarte(t, "paliers", c.paliers.filter((_, j) => j !== i))} style={{ background: "transparent", border: "none", color: S.red, cursor: "pointer" }}>✕</button>
        </div>)}
        <button onClick={() => majCarte(t, "paliers", [...c.paliers, { seuil: 0, cadeau: 0 }])} style={{ ...Btn(S.card3, S.text), fontSize: 11, padding: "5px 8px" }}>＋ Palier</button>
      </div>); })}
    <button onClick={() => enregistrer()} style={{ ...Btn(), width: "100%" }}>💾 Enregistrer</button>
    <div style={{ fontSize: 10, color: S.muted, marginTop: 6 }}>Le client prend un seul cadeau, quand il veut, puis sa carte repart à 0.</div>
  </div>;
}
