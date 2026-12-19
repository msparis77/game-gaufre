import React, { useState } from "react";
import { estBoisson, prixSimple, prixUnitaire, nomLigne, fcfa, aChoixPain, painsDuMenu, aChoixJus, jusDuMenu, nbAccomps, accompsDuMenu, supPain } from "../../arena-commande/src/shared/prix.js";
import { boissonsParFamille, iconeBoisson } from "../../arena-commande/src/shared/boissons.js";

import { photoDe } from "../../arena-commande/src/shared/photos.js";
import { useMenuSite } from "./menuSite.js";

// Photo du produit en haut du bouton (ou son emoji s'il n'a pas encore de photo).
// Produit marqué « Indisponible » (onglet 🌐 → 🚦) : bandeau rouge, la vente au comptoir reste possible.
function Vignette({ a, icone, h = 64 }) {
  if (a.indispo) return <div style={{ position: "relative", opacity: 0.5 }}><VignetteSimple a={a} icone={icone} h={h} />
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 4, background: "#FF5252", color: "#000", fontSize: 10, fontWeight: 800, borderRadius: 4 }}>⛔ INDISPO</div></div>;
  return <VignetteSimple a={a} icone={icone} h={h} />;
}
function VignetteSimple({ a, icone, h = 64 }) {
  const src = photoDe(a);
  if (src) return <img src={src} alt="" loading="lazy" style={{ display: "block", width: "100%", height: h, objectFit: h > 64 ? "cover" : "contain", background: "#fff8ec", borderRadius: h > 64 ? 14 : 8 }} />;
  return <div style={{ height: h, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30 }}>{icone}</div>;
}
export { useMenuSite }; // gardé pour CoutRevient.jsx

// Ligne de panier : même id pour les mêmes choix, pour que la quantité s'additionne.
function ligne(menu, a, choix) {
  const cle = [a.id, choix.formule ? "f_" + choix.boissonId : "seul", choix.fromage ? "fromage" : "", choix.sauce || "", aChoixPain(menu, a) ? choix.pain || "" : "", aChoixJus(a) ? choix.jus || "" : "", (choix.accomps || []).join("+")].join("|");
  return { id: "menu:" + cle, name: nomLigne(menu, a, choix), price: prixUnitaire(menu, a, choix), cat: "menu", emoji: a.emoji || "🥖" };
}

export default function MenuCaisse({ vue, S, Btn, ajouter, grand }) {
  const menu = useMenuSite();
  const [choix, setChoix] = useState(null); // { article, formule, boissonId, fromage, sauce }
  const dispo = (menu.articles || []).filter((a) => a.dispo !== false);
  const o = menu.options || {};
  // Grand écran (Z100) : cartes blanches avec grande photo, 4 par ligne ou plus.
  const tuile = grand
    ? { background: S.card, border: "none", borderRadius: 20, padding: 8, cursor: "pointer", color: S.text, textAlign: "left", width: "100%", boxShadow: `0 3px 0 ${S.border}`, display: "flex", flexDirection: "column" }
    : { background: S.card2, border: `1px solid ${S.border}`, borderRadius: 12, padding: 6, cursor: "pointer", color: S.text, textAlign: "center", width: "100%" };
  const grille = grand
    ? { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(170px,1fr))", gap: 12, marginBottom: 16 }
    : { display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8, marginBottom: 12 };
  const H = grand ? 110 : 64;
  const nomS = grand ? { fontSize: 14, fontWeight: 700, margin: "8px 4px 4px", lineHeight: 1.2, minHeight: 34 } : { fontSize: 12, fontWeight: 600, margin: "4px 0 2px", lineHeight: 1.2 };
  const prixS = grand ? { fontSize: 21, fontFamily: "Anton,Montserrat,sans-serif", color: S.gold, margin: "auto 4px 2px" } : { fontSize: 14, fontWeight: 800, color: S.gold };
  const puce = (on) => ({ background: on ? S.gold : S.card3, color: on ? S.bg : S.text, border: `1px solid ${on ? S.gold : S.border}`, borderRadius: 10, padding: "10px 8px", cursor: "pointer", fontSize: 13, fontWeight: 700 });

  if (vue === "boissons") {
    return <>{boissonsParFamille(dispo.filter(estBoisson)).map(({ famille, articles }) => <div key={famille.id}>
      <div style={{ fontSize: 12, fontWeight: 700, color: S.muted, letterSpacing: 1, margin: "4px 0 8px" }}>{famille.icone} {famille.nom.toUpperCase()}</div>
      <div style={grille}>{articles.map((a) => (
        <button key={a.id} style={tuile} onClick={() => ajouter({ ...ligne(menu, a, {}), emoji: iconeBoisson(a) })}>
          <Vignette a={a} icone={iconeBoisson(a)} h={H} />
          <div style={nomS}>{a.nom}</div>
          <div style={prixS}>{fcfa(a.prix)}</div>
        </button>))}</div>
    </div>)}</>;
  }

  // Poulet braisé (onglet 🍗) : formules avec accompagnements au choix.
  // Fast-food (onglet 🍔) : même affichage, ajout direct au panier.
  if (vue === "poulet" || vue === "fastfood") {
    const cats = (menu.categories || []).filter((c) => vue === "poulet" ? c.plats : c.fastFood);
    const art = choix && choix.article;
    const n = nbAccomps(art);
    const acc = (choix && choix.accomps) || [];
    const ok = art && acc.length === n && acc.every(Boolean);
    const choisir = (i, x) => { const a = [...acc]; a[i] = x; setChoix({ ...choix, accomps: a }); };
    return <>{art && <div role="dialog" style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.75)", zIndex: 300, display: "flex", alignItems: "flex-end", justifyContent: "center" }} onClick={() => setChoix(null)}>
      <div style={{ background: S.card, borderRadius: "16px 16px 0 0", padding: 16, width: "100%", maxWidth: 560, maxHeight: "90vh", overflowY: "auto", border: `1px solid ${S.gold}` }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div style={{ fontSize: 17, fontWeight: 800 }}>{art.emoji} {art.nom} · {fcfa(art.prix)}</div>
          <button onClick={() => setChoix(null)} style={{ background: "transparent", border: "none", color: S.muted, fontSize: 22, cursor: "pointer" }}>✕</button>
        </div>
        {Array.from({ length: n }, (_, i) => <div key={i}>
          <div style={{ fontSize: 12, color: S.muted, marginBottom: 6 }}>Accompagnement{n > 1 ? " " + (i + 1) : ""}</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 12 }}>
            {accompsDuMenu(menu).map((x) => <button key={x} style={puce(acc[i] === x)} onClick={() => choisir(i, x)}>{x}</button>)}
          </div>
        </div>)}
        <button disabled={!ok} onClick={() => { ajouter(ligne(menu, art, choix)); setChoix(null); }} style={{ ...Btn(ok ? S.green : S.card3, ok ? S.bg : S.muted), width: "100%", fontSize: 16, padding: 14 }}>
          {ok ? `＋ Ajouter au panier · ${fcfa(art.prix)}` : "Choisis les accompagnements"}
        </button>
      </div>
    </div>}{cats.map((cat) => {
      const liste = dispo.filter((a) => a.categorie === cat.id && prixSimple(a));
      if (!liste.length) return null;
      return <div key={cat.id}>
        <div style={{ fontSize: 12, fontWeight: 700, color: S.muted, letterSpacing: 1, margin: "4px 0 8px" }}>{cat.emoji} {cat.nom.toUpperCase()}</div>
        <div style={grille}>{liste.map((a) => (
          <button key={a.id} style={tuile} onClick={() => nbAccomps(a) ? setChoix({ article: a, accomps: Array(nbAccomps(a)).fill("") }) : ajouter(ligne(menu, a, {}))}>
            <Vignette a={a} icone={a.emoji || "🍗"} h={H} />
            <div style={nomS}>{a.nom}</div>
            <div style={prixS}>{fcfa(a.prix)}</div>
          </button>))}</div>
      </div>;
    })}</>;
  }

  // Crêpes, gaufres, glaces… : prix unique, ajout direct au panier (onglet 🧇).
  if (vue === "crepes") {
    const catsSimples = (menu.categories || []).filter((c) => c.id !== "boissons" && !c.plats && !c.petitDej && !c.fastFood);
    const artJus = choix && choix.article;
    return <>{artJus && <div role="dialog" style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.75)", zIndex: 300, display: "flex", alignItems: "flex-end", justifyContent: "center" }} onClick={() => setChoix(null)}>
      <div style={{ background: S.card, borderRadius: "16px 16px 0 0", padding: 16, width: "100%", maxWidth: 560, maxHeight: "90vh", overflowY: "auto", border: `1px solid ${S.gold}` }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div style={{ fontSize: 17, fontWeight: 800 }}>{artJus.emoji} {artJus.nom} · {fcfa(artJus.prix)}</div>
          <button onClick={() => setChoix(null)} style={{ background: "transparent", border: "none", color: S.muted, fontSize: 22, cursor: "pointer" }}>✕</button>
        </div>
        <div style={{ fontSize: 12, color: S.muted, marginBottom: 6 }}>Jus local (touche pour ajouter au panier)</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
          {jusDuMenu(menu).map((j) => (
            <button key={j} style={{ ...puce(false), padding: 14 }} onClick={() => { ajouter(ligne(menu, artJus, { jus: j })); setChoix(null); }}>{j}</button>))}
        </div>
      </div>
    </div>}{catsSimples.map((cat) => {
      const liste = dispo.filter((a) => a.categorie === cat.id && prixSimple(a));
      if (!liste.length) return null;
      return <div key={cat.id}>
        <div style={{ fontSize: 12, fontWeight: 700, color: S.muted, letterSpacing: 1, margin: "4px 0 8px" }}>{cat.emoji} {cat.nom.toUpperCase()}</div>
        <div style={grille}>{liste.map((a) => (
          <button key={a.id} style={tuile} onClick={() => aChoixJus(a) ? setChoix({ article: a }) : ajouter(ligne(menu, a, {}))}>
            <Vignette a={a} icone={a.emoji || "🧇"} h={H} />
            <div style={nomS}>{a.nom}</div>
            <div style={prixS}>{fcfa(a.prix)}</div>
          </button>))}</div>
      </div>;
    })}</>;
  }

  const cats = (menu.categories || []).filter((c) => c.id !== "boissons");
  const c = choix;
  const art = c && c.article;
  const prix = art ? prixUnitaire(menu, art, c) : null;
  const choixPain = aChoixPain(menu, art);
  const ok = art && prix != null && (!choixPain || !!c.pain);
  const valider = () => { if (!ok) return; ajouter(ligne(menu, art, c)); setChoix(null); };

  return <>
    {cats.filter((cat) => cat.petitDej).map((cat) => {
      const liste = dispo.filter((a) => a.categorie === cat.id && prixSimple(a));
      if (!liste.length) return null;
      return <div key={cat.id}>
        <div style={{ fontSize: 12, fontWeight: 700, color: S.muted, letterSpacing: 1, margin: "4px 0 8px" }}>{cat.emoji} {cat.nom.toUpperCase()}</div>
        <div style={grille}>{liste.map((a) => (
          <button key={a.id} style={tuile} onClick={() => ajouter(ligne(menu, a, {}))}>
            <Vignette a={a} icone={a.emoji || "🥖"} h={H} />
            <div style={nomS}>{a.nom}</div>
            <div style={prixS}>{fcfa(a.prix)}</div>
          </button>))}</div>
      </div>;
    })}
    {cats.map((cat) => {
      const liste = dispo.filter((a) => a.categorie === cat.id && !prixSimple(a));
      if (!liste.length) return null;
      return <div key={cat.id}>
        <div style={{ fontSize: 12, fontWeight: 700, color: S.muted, letterSpacing: 1, margin: "4px 0 8px" }}>{cat.emoji} {cat.nom.toUpperCase()} · <span style={{ color: S.gold }}>FORMULE = SANDWICH + BOISSON</span></div>
        <div style={grille}>{liste.map((a) => (
          <button key={a.id} style={{ ...tuile, border: `1px solid ${art && art.id === a.id ? S.gold : S.border}` }}
            onClick={() => setChoix({ article: a, formule: true, boissonId: (o.boissonsFormule || [])[0]?.id || "", fromage: false, sauce: "", pain: "" })}>
            <Vignette a={a} icone={a.emoji} h={H} />
            <div style={{ fontSize: 12, fontWeight: 600, margin: "4px 0 2px", lineHeight: 1.2 }}>{a.nom.replace(/^Sandwich /, "")}</div>
            <div style={{ display: "inline-block", background: S.gold, color: S.bg, fontSize: 10, fontWeight: 900, borderRadius: 5, padding: "1px 6px", margin: "2px 0" }}>🥤 FORMULE</div>
            <div style={{ fontSize: 13, fontWeight: 800, color: S.gold }}>{fcfa(a.prixFormule)}</div>
          </button>))}</div>
      </div>;
    })}

    {art && <div role="dialog" style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.75)", zIndex: 300, display: "flex", alignItems: "flex-end", justifyContent: "center" }} onClick={() => setChoix(null)}>
      <div style={{ background: S.card, borderRadius: "16px 16px 0 0", padding: 16, width: "100%", maxWidth: 560, maxHeight: "90vh", overflowY: "auto", border: `1px solid ${S.gold}` }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div style={{ fontSize: 17, fontWeight: 800 }}>{art.emoji} {art.nom}</div>
          <button onClick={() => setChoix(null)} style={{ background: "transparent", border: "none", color: S.muted, fontSize: 22, cursor: "pointer" }}>✕</button>
        </div>
        <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          <button style={{ ...puce(c.formule), flex: 1 }} onClick={() => setChoix({ ...c, formule: true })}>🥤 Formule (sandwich + boisson)</button>
          <button style={{ ...puce(!c.formule), flex: 1 }} onClick={() => setChoix({ ...c, formule: false })}>Seul · {fcfa(art.prixFormule - (o.remiseSansBoisson || 0))}</button>
        </div>
        {choixPain && <>
          <div style={{ fontSize: 12, color: S.muted, marginBottom: 6 }}>Pain (obligatoire)</div>
          <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
            {painsDuMenu(menu).map((p) => (
              <button key={p} style={{ ...puce(c.pain === p), flex: 1 }} onClick={() => setChoix({ ...c, pain: p })}>{p === "Baguette" ? "🥖 " : "🍞 "}{p}{supPain(menu, p) ? ` +${supPain(menu, p)}` : ""}</button>))}
          </div>
        </>}
        {c.formule && <>
          <div style={{ fontSize: 12, color: S.muted, marginBottom: 6 }}>Boisson de la formule</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 12 }}>
            {(o.boissonsFormule || []).map((b) => (
              <button key={b.id} style={puce(c.boissonId === b.id)} onClick={() => setChoix({ ...c, boissonId: b.id })}>{b.nom}{b.sup ? ` +${b.sup}` : ""}</button>))}
          </div>
        </>}
        <button style={{ ...puce(c.fromage), width: "100%", marginBottom: 12 }} onClick={() => setChoix({ ...c, fromage: !c.fromage })}>🧀 Version fromage +{o.supplementFromage || 0}</button>
        {art.omelette && <>
          <div style={{ fontSize: 12, color: S.muted, marginBottom: 6 }}>Sauce</div>
          <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
            {(o.sauces || []).map((sc) => (
              <button key={sc} style={{ ...puce(c.sauce === sc), flex: 1 }} onClick={() => setChoix({ ...c, sauce: c.sauce === sc ? "" : sc })}>{sc}</button>))}
          </div>
        </>}
        <button disabled={!ok} onClick={valider} style={{ ...Btn(ok ? S.green : S.card3, ok ? S.bg : S.muted), width: "100%", fontSize: 16, padding: 14 }}>
          {ok ? `＋ Ajouter au panier · ${fcfa(prix)}` : "Choisis le pain"}
        </button>
      </div>
    </div>}
  </>;
}
