import React, { useEffect, useState } from "react";

// Caisse tactile « Arena Café » (déc. 2026), pensée pour le terminal Z100 :
// grand écran = menu à gauche, produits au centre, ticket toujours visible à droite.
// Sur téléphone, la caisse garde sa mise en page en une colonne.

export const FONT_TITRE = "'Archivo Black',Montserrat,system-ui,sans-serif";
export const FONT_PRIX = "Anton,Montserrat,system-ui,sans-serif";
// Fond noir (choix de Moussa, 19 déc.) avec le vert et le jaune du logo.
export const VERT = "#1F5C3B", VERT2 = "#2E9E5B", JAUNE = "#F2B705", CREME = "#0E1210", CREME2 = "#1E2521", ENCRE = "#F4F4F2", OMBRE = "#000000", CARTE = "#181D1A", GRIS = "#8E9A92", PRIX = "#3DDC84";

// Couleur de chaque rubrique (onglets de l'encaissement).
export const RUBRIQUES_CAISSE = [
  { id: "formules", nom: "Petit-déj", ic: "🥖", c: "#F2A007" },
  { id: "menuCrepes", nom: "Crêpes", ic: "🧇", c: "#E85D8A" },
  { id: "menuPoulet", nom: "Poulet", ic: "🍗", c: "#E8622A" },
  { id: "menuFastFood", nom: "Fast-food", ic: "🍔", c: "#D9412E" },
  { id: "menuBoissons", nom: "Boissons", ic: "🥤", c: "#1E9FB0" },
  { id: "jeux", nom: "Consoles", ic: "🎮", c: "#6A4FD8" },
  { id: "snacks", nom: "Autres", ic: "➕", c: GRIS },
];

export const fcfa = (n) => Number(n || 0).toLocaleString("fr-FR").replace(/\u202f|\u00a0/g, " ") + " F";

// Écran large (Z100, tablette en paysage, ordinateur) : 1000 px et plus.
export function useGrandEcran() {
  const test = () => typeof window !== "undefined" && window.innerWidth >= 1000;
  const [grand, setGrand] = useState(test);
  useEffect(() => {
    const f = () => setGrand(test());
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);
  return grand;
}

// Menu vertical vert à gauche (grand écran).
export function NavLaterale({ onglets, actif, choisir, quitter }) {
  return <div style={{ position: "fixed", left: 0, top: 0, bottom: 0, width: 104, background: VERT, display: "flex", flexDirection: "column", alignItems: "center", padding: "12px 0", gap: 6, zIndex: 150, overflowY: "auto" }}>
    <img src="/logo-arena.png" alt="Arena Café" style={{ width: 66, height: 66, borderRadius: "50%", border: `3px solid ${JAUNE}`, marginBottom: 6, flex: "none" }} />
    {onglets.map(([id, ic, nom, badge]) => {
      const on = id === actif;
      return <button key={id} onClick={() => choisir(id)} style={{ flex: "none", width: 84, minHeight: 70, borderRadius: 20, border: "none", background: on ? JAUNE : "transparent", color: on ? "#1B2A22" : "#d5e7dc", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 3, fontWeight: 700, fontSize: 12, cursor: "pointer", position: "relative", padding: "6px 2px" }}>
        <span style={{ fontSize: 26, lineHeight: 1 }}>{ic}</span>{nom}
        {badge > 0 && <span style={{ position: "absolute", top: 4, right: 8, background: "#D9412E", color: "#fff", borderRadius: 12, fontSize: 12, fontWeight: 800, padding: "1px 7px" }}>{badge}</span>}
      </button>;
    })}
    <button onClick={quitter} style={{ flex: "none", marginTop: "auto", width: 84, minHeight: 66, borderRadius: 20, border: "none", background: "transparent", color: "#d5e7dc", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 3, fontWeight: 700, fontSize: 12, cursor: "pointer" }}>
      <span style={{ fontSize: 24 }}>🔒</span>Quitter
    </button>
  </div>;
}

// Bandeau du haut (grand écran) : bonjour + objectif du jour en anneau.
export function EnTeteGrand({ user, boutique, changerBoutique, ca, objectif, pct, sousTitre, droite }) {
  return <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "16px 22px 10px" }}>
    <div style={{ minWidth: 0 }}>
      <div style={{ fontFamily: FONT_TITRE, fontSize: 24, color: ENCRE, whiteSpace: "nowrap" }}>Bonjour {user.name} 👋</div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 2 }}>
        <span style={{ color: GRIS, fontWeight: 600, fontSize: 14 }}>{sousTitre}</span>
        <button onClick={changerBoutique} style={{ background: CARTE, border: `1px solid ${OMBRE}`, color: GRIS, borderRadius: 10, padding: "3px 10px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>{boutique.emoji} {boutique.name.split("—")[1]?.trim() || boutique.name} ▾</button>
      </div>
    </div>
    <div style={{ marginLeft: "auto", background: CARTE, borderRadius: 18, padding: "8px 16px", display: "flex", alignItems: "center", gap: 12, boxShadow: `0 2px 0 ${OMBRE}` }}>
      <div style={{ width: 50, height: 50, borderRadius: "50%", background: `conic-gradient(${pct >= 100 ? JAUNE : VERT2} 0 ${pct}%, #2a322d ${pct}% 100%)`, display: "flex", alignItems: "center", justifyContent: "center", flex: "none" }}>
        <div style={{ width: 38, height: 38, borderRadius: "50%", background: CARTE, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 12, color: JAUNE }}>{pct}%</div>
      </div>
      <div>
        <div style={{ fontSize: 11, color: GRIS, fontWeight: 800, letterSpacing: .5 }}>{pct >= 100 ? "🎉 OBJECTIF ATTEINT" : "OBJECTIF DU JOUR"}</div>
        <div style={{ fontFamily: FONT_PRIX, fontSize: 22, color: ENCRE, whiteSpace: "nowrap" }}>{fcfa(ca).replace(" F", "")} <span style={{ color: GRIS, fontSize: 15 }}>/ {fcfa(objectif)}</span></div>
      </div>
      <div style={{ fontSize: 24 }}>{pct >= 100 ? "🏆" : pct >= 50 ? "🔥" : "💪"}</div>
    </div>
    {droite}
  </div>;
}

// Boutons de rubrique en haut de l'encaissement.
export function ChipsRubriques({ actif, choisir, nbConsoles }) {
  return <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
    {RUBRIQUES_CAISSE.map((r) => {
      const on = actif === r.id || (r.id === "snacks" && actif === "boissons");
      return <button key={r.id} onClick={() => choisir(r.id)} style={{ display: "flex", alignItems: "center", gap: 7, padding: "7px 14px 7px 7px", borderRadius: 40, border: "none", background: on ? r.c : CARTE, color: on ? "#fff" : ENCRE, fontWeight: 800, fontSize: 15, boxShadow: `0 2px 0 ${on ? "transparent" : OMBRE}`, cursor: "pointer", whiteSpace: "nowrap" }}>
        <span style={{ width: 38, height: 38, borderRadius: "50%", background: on ? "rgba(255,255,255,.22)" : r.c + "22", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>{r.ic}</span>
        {r.nom}{r.id === "jeux" && nbConsoles > 0 ? ` (${nbConsoles})` : ""}
      </button>;
    })}
  </div>;
}

// Le panier, présenté comme un vrai ticket, toujours visible à droite.
export function PanierTicket({ cart, total, ticketNo, user, updQty, vider, encaisser, photoDe }) {
  const nb = cart.reduce((s, i) => s + i.qty, 0);
  const bouton = (txt, onClick, off) => <button disabled={off} onClick={onClick} style={{ width: 40, height: 40, borderRadius: 13, border: "none", background: CREME2, color: ENCRE, fontWeight: 900, fontSize: 22, cursor: "pointer", opacity: off ? .3 : 1, flex: "none" }}>{txt}</button>;
  return <div style={{ position: "sticky", top: 0, height: "100vh", width: 390, flex: "none", background: "#0A0D0B", padding: "16px 16px 14px", display: "flex", flexDirection: "column" }}>
    <div style={{ background: CARTE, borderRadius: "18px 18px 0 0", padding: "16px 16px 8px", flex: 1, minHeight: 0, display: "flex", flexDirection: "column", position: "relative" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontFamily: FONT_TITRE, fontSize: 20, color: ENCRE }}>Ticket n° {ticketNo}</div>
        {cart.length > 0 && <button onClick={vider} style={{ background: "transparent", border: "none", color: "#D9412E", fontWeight: 800, fontSize: 13, cursor: "pointer" }}>✕ Vider</button>}
      </div>
      <div style={{ fontSize: 12, color: GRIS, fontWeight: 600, margin: "2px 0 6px" }}>{new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "short" })} · {user.name}</div>
      <div style={{ flex: 1, overflowY: "auto", minHeight: 0 }}>
        {cart.length === 0 && <div style={{ textAlign: "center", color: GRIS, padding: "60px 10px", fontWeight: 600 }}><div style={{ fontSize: 46, marginBottom: 8 }}>🧾</div>Touche un produit pour l'ajouter</div>}
        {cart.map((it) => {
          const src = photoDe && photoDe(it);
          return <div key={it.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 0", borderBottom: `1px dashed ${OMBRE}` }}>
            {src ? <img src={src} alt="" style={{ width: 42, height: 42, borderRadius: 10, objectFit: "cover", flex: "none", background: CREME }} /> : <div style={{ width: 42, height: 42, borderRadius: 10, background: CREME, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, flex: "none" }}>{it.emoji}</div>}
            <div style={{ flex: 1, minWidth: 0, fontWeight: 700, fontSize: 13, lineHeight: 1.2, color: ENCRE }}>{it.name}<div style={{ fontFamily: FONT_PRIX, fontSize: 15, fontWeight: 400, color: PRIX, marginTop: 2 }}>{fcfa(it.price * it.qty)}</div></div>
            {bouton("−", () => updQty(it.id, -1))}
            <div style={{ fontFamily: FONT_PRIX, fontSize: 20, minWidth: 22, textAlign: "center", color: ENCRE }}>{it.qty}</div>
            {bouton("+", () => updQty(it.id, +1), it.cat === "gaming")}
          </div>;
        })}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", paddingTop: 10 }}>
        <span style={{ fontWeight: 800, color: GRIS, fontSize: 14 }}>TOTAL · {nb} article{nb > 1 ? "s" : ""}</span>
        <span style={{ fontFamily: FONT_PRIX, fontSize: 40, color: JAUNE }}>{fcfa(total)}</span>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: -14, height: 14, background: "radial-gradient(circle at 10px -2px, transparent 12px, #181D1A 13px) -10px 0/20px 14px repeat-x" }} />
    </div>
    <button disabled={!cart.length} onClick={encaisser} style={{ marginTop: 26, height: 86, borderRadius: 24, border: "none", background: cart.length ? VERT : "#2a322d", color: "#fff", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 24px", boxShadow: `0 6px 0 ${cart.length ? "#133b26" : "#111"}`, cursor: "pointer", flex: "none" }}>
      <span style={{ fontFamily: FONT_TITRE, fontSize: 26 }}>Encaisser</span>
      <span style={{ width: 52, height: 52, borderRadius: "50%", background: JAUNE, color: VERT, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, fontWeight: 900 }}>→</span>
    </button>
  </div>;
}

// Monnaie à rendre, découpée en billets et pièces de francs CFA.
const COUPURES = [10000, 5000, 2000, 1000, 500, 200, 100, 50, 25, 10, 5];
export function decoupeMonnaie(montant) {
  const res = []; let r = Math.max(0, Math.round(montant));
  for (const c of COUPURES) { const n = Math.floor(r / c); if (n) { res.push([c, n]); r -= n * c; } }
  return res;
}
// Billets que le client donne probablement, pour un total donné.
export function billetsProposes(total) {
  const s = new Set();
  [500, 1000, 2000, 5000, 10000].forEach((b) => { const v = Math.ceil(total / b) * b; if (v > total) s.add(v); });
  [5000, 10000, 20000].forEach((v) => { if (v > total) s.add(v); });
  return [...s].sort((a, b) => a - b).slice(0, 5);
}

// Écran d'ouverture : on choisit son nom, puis son code sur un grand pavé.
export function EcranCode({ emps, boutique, changerBoutique, objectif, essayer, erreur }) {
  const [qui, setQui] = useState(null);
  const [code, setCode] = useState("");
  const taper = (k) => {
    if (k === "⌫") { setCode((c) => c.slice(0, -1)); return; }
    const n = code + k; setCode(n);
    if (n.length === 4) { essayer(n, qui); setCode(""); }
  };
  const couleurs = ["#F2A007", "#1E9FB0", "#E85D8A", "#6A4FD8", "#E8622A", "#2E7D50", "#D9412E", "#1C7ED6"];
  const heure = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  return <div style={{ minHeight: "100vh", display: "flex", flexWrap: "wrap", background: CREME, fontFamily: "Montserrat,system-ui,sans-serif" }}>
    <div style={{ flex: "1 1 420px", minHeight: 300, background: VERT, color: "#fff", padding: "40px 44px", display: "flex", flexDirection: "column", position: "relative", overflow: "hidden" }}>
      <div style={{ position: "absolute", right: -120, bottom: -120, width: 420, height: 420, borderRadius: "50%", background: "#27734A" }} />
      <div style={{ position: "absolute", right: 60, bottom: 150, width: 90, height: 90, borderRadius: "50%", background: JAUNE }} />
      <img src="/logo-arena.png" alt="Arena Café" style={{ width: 110, height: 110, borderRadius: "50%", border: `5px solid ${JAUNE}`, position: "relative" }} />
      <div style={{ fontFamily: FONT_TITRE, fontSize: 40, lineHeight: 1.08, marginTop: 26, position: "relative" }}>Prêt pour<br />une belle journée ?</div>
      <div style={{ fontSize: 17, marginTop: 12, color: "#cfe3d6", fontWeight: 600, position: "relative", textTransform: "capitalize" }}>{heure}</div>
      <button onClick={changerBoutique} style={{ alignSelf: "flex-start", marginTop: 10, background: "rgba(255,255,255,.12)", border: "none", color: "#fff", borderRadius: 12, padding: "6px 12px", fontWeight: 700, fontSize: 13, cursor: "pointer", position: "relative" }}>{boutique.emoji} {boutique.name} ▾</button>
      <div style={{ marginTop: "auto", paddingTop: 24, position: "relative" }}>
        <div style={{ background: "rgba(255,255,255,.1)", borderRadius: 22, padding: "16px 22px", maxWidth: 340 }}>
          <div style={{ fontWeight: 800, fontSize: 14, color: JAUNE }}>🎯 OBJECTIF DU JOUR</div>
          <div style={{ fontFamily: FONT_PRIX, fontSize: 40 }}>{fcfa(objectif)}</div>
        </div>
      </div>
    </div>
    <div style={{ flex: "1 1 520px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20, padding: "30px 16px" }}>
      <div style={{ fontFamily: FONT_TITRE, fontSize: 24, color: ENCRE }}>Qui ouvre la caisse ?</div>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center", maxWidth: 640 }}>
        {emps.map((e, i) => {
          const on = qui === e.id;
          return <button key={e.id} onClick={() => { setQui(on ? null : e.id); setCode(""); }} style={{ background: CARTE, border: "none", borderRadius: 20, padding: "12px 8px", width: 104, textAlign: "center", boxShadow: `0 3px 0 ${OMBRE}`, outline: on ? `4px solid ${JAUNE}` : "none", cursor: "pointer" }}>
            <div style={{ width: 54, height: 54, borderRadius: "50%", background: e.role === "patron" ? VERT : couleurs[i % couleurs.length], color: "#fff", margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 24, position: "relative" }}>
              {(e.name || "?")[0].toUpperCase()}
              {e.role === "patron" && <span style={{ position: "absolute", right: -8, top: -10, fontSize: 18 }}>👑</span>}
              {e.role === "gerant" && <span style={{ position: "absolute", right: -8, top: -10, fontSize: 18 }}>⭐</span>}
            </div>
            <div style={{ fontWeight: 800, marginTop: 7, fontSize: 13, color: ENCRE, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.name}</div>
          </button>;
        })}
      </div>
      <div style={{ display: "flex", gap: 14, height: 22, alignItems: "center" }}>
        {erreur ? <span style={{ color: "#D9412E", fontWeight: 800 }}>❌ Code incorrect</span> : [0, 1, 2, 3].map((i) => <div key={i} style={{ width: 20, height: 20, borderRadius: "50%", background: code.length > i ? JAUNE : "transparent", border: code.length > i ? "none" : "3px solid #3a443e" }} />)}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,100px)", gap: 12 }}>
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map((k, i) => k === "" ? <div key={i} /> :
          <button key={i} onClick={() => taper(k)} style={{ height: 80, borderRadius: 22, border: "none", background: CARTE, boxShadow: `0 3px 0 ${OMBRE}`, fontFamily: FONT_PRIX, fontSize: k === "⌫" ? 28 : 34, color: ENCRE, cursor: "pointer" }}>{k}</button>)}
      </div>
    </div>
  </div>;
}
