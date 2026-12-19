// Impression des tickets sur l'imprimante thermique 80 mm du terminal Z100 (Android).
// La caisse fabrique le ticket en commandes ESC/POS (le langage des imprimantes de caisse)
// et l'envoie à l'appli Android gratuite RawBT, qui le passe à l'imprimante intégrée.
// Le ticket reprend exactement ce qui a été tapé dans la caisse.
//
// Modes (réglage par appareil, dans 📊 Bilan → 🖨️ Imprimante) :
//  - "rawbt"      : Z100 / Android, via l'appli RawBT (par défaut sur Android)
//  - "navigateur" : fenêtre d'impression du navigateur (ordinateur, par défaut ailleurs)

const CLE_MODE = "gg3-imprimante";
const CLE_TIROIR = "gg3-imprimante-tiroir";
const CLE_ACCENTS = "gg3-imprimante-accents";
const CLE_LIEN = "gg3-imprimante-lien";
const lire = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
const ecrire = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

export const estAndroid = () => typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent || "");
export const modeImpression = () => lire(CLE_MODE, estAndroid() ? "rawbt" : "navigateur");
export const reglerModeImpression = (m) => ecrire(CLE_MODE, m);
export const tiroirAuto = () => lire(CLE_TIROIR, "1") === "1";
export const reglerTiroirAuto = (v) => ecrire(CLE_TIROIR, v ? "1" : "0");
export const accentsActifs = () => lire(CLE_ACCENTS, "1") === "1";
export const reglerAccents = (v) => ecrire(CLE_ACCENTS, v ? "1" : "0");
// Façon d'ouvrir RawBT : "rawbt" = lien direct rawbt:base64,… (marche avec Fully Kiosk),
// "intent" = lien Android intent:… (pour Chrome).
export const lienRawBT = () => lire(CLE_LIEN, "rawbt");
export const reglerLienRawBT = (v) => ecrire(CLE_LIEN, v);

const LARGEUR = 48; // caractères par ligne sur un rouleau de 80 mm (police normale)

// ── Texte → octets (page de code PC850, accents français) ──
const CP850 = { "Ç": 0x80, "ü": 0x81, "é": 0x82, "â": 0x83, "ä": 0x84, "à": 0x85, "ç": 0x87, "ê": 0x88, "ë": 0x89, "è": 0x8a, "ï": 0x8b, "î": 0x8c, "Ä": 0x8e, "É": 0x90, "ô": 0x93, "ö": 0x94, "û": 0x96, "ù": 0x97, "Ö": 0x99, "Ü": 0x9a, "°": 0xf8, "·": 0xfa, "«": 0xae, "»": 0xaf, "×": 0x9e, "À": 0xb7, "Â": 0xb6, "Ê": 0xd2, "È": 0xd4, "Î": 0xd7, "Ô": 0xe2, "Û": 0xea, "Ù": 0xeb };
const REMPLACE = { "œ": "oe", "Œ": "OE", "’": "'", "‘": "'", "“": '"', "”": '"', "–": "-", "—": "-", "…": "...", "\u202f": " ", "\u00a0": " ", "€": "E" };
export function sansAccents(s) {
  return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[×]/g, "x");
}
function octetsTexte(s) {
  const out = [];
  let t = String(s);
  for (const [a, b] of Object.entries(REMPLACE)) t = t.split(a).join(b);
  if (!accentsActifs()) t = sansAccents(t);
  for (const ch of t) {
    const c = ch.codePointAt(0);
    if (c >= 0x20 && c < 0x7f) out.push(c);
    else if (ch === "\n") out.push(0x0a);
    else if (CP850[ch] != null) out.push(CP850[ch]);
    else { const base = sansAccents(ch); if (base && base.codePointAt(0) < 0x7f) out.push(base.codePointAt(0)); /* emoji & co : ignorés */ }
  }
  return out;
}

// ── Petit constructeur de ticket ESC/POS ──
export class Ticket {
  constructor() { this.b = [0x1b, 0x40, 0x1b, 0x74, 2]; } // initialise + page de code PC850
  texte(s) { this.b.push(...octetsTexte(s)); return this; }
  ligne(s = "") { return this.texte(s + "\n"); }
  centre(on = true) { this.b.push(0x1b, 0x61, on ? 1 : 0); return this; }
  gras(on = true) { this.b.push(0x1b, 0x45, on ? 1 : 0); return this; }
  taille(l = 1, h = 1) { this.b.push(0x1d, 0x21, ((l - 1) << 4) | (h - 1)); return this; }
  tirets() { return this.ligne("-".repeat(LARGEUR)); }
  // « 2 x Crêpe Nutella ....... 4 000 F » (le nom passe à la ligne s'il est long)
  colonnes(gauche, droite, largeur = LARGEUR) {
    gauche = String(gauche); droite = String(droite);
    const place = largeur - droite.length - 1;
    const mots = gauche.split(" "); const lignes = []; let cur = "";
    for (const m of mots) { if ((cur + " " + m).trim().length > place && cur) { lignes.push(cur); cur = m; } else cur = (cur + " " + m).trim(); }
    lignes.push(cur);
    lignes.forEach((l, i) => this.ligne(i === lignes.length - 1 ? l + " ".repeat(Math.max(1, largeur - l.length - droite.length)) + droite : l));
    return this;
  }
  avance(n = 4) { this.b.push(0x1b, 0x64, n); return this; }
  couper() { this.avance(4); this.b.push(0x1d, 0x56, 66, 0); return this; }
  tiroir() { this.b.push(0x1b, 0x70, 0, 25, 250); return this; } // impulsion tiroir-caisse (prise RJ11)
  octets() { return new Uint8Array(this.b); }
}

const prix = (n) => Number(n || 0).toLocaleString("fr-FR").replace(/\u202f|\u00a0/g, " ") + " F";

function base64(u8) {
  let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}

// Envoie les octets à RawBT (lien « intent » Android, ouvert par Chrome ou Fully Kiosk).
export function envoyerRawBT(u8) {
  const b64 = base64(u8);
  const url = lienRawBT() === "intent"
    ? "intent:base64," + b64 + "#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;"
    : "rawbt:base64," + b64;
  try { window.location.href = url; return true; } catch (e) { return false; }
}

// Version « page HTML » du ticket, pour la fenêtre d'impression du navigateur.
function imprimerHTML(titre, corpsHTML) {
  const f = document.createElement("iframe");
  f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  document.body.appendChild(f);
  const d = f.contentWindow.document;
  d.open(); d.write(`<html><head><title>${titre}</title><style>@page{margin:0}body{font-family:monospace;font-size:12px;width:270px;margin:0;padding:8px}h2{text-align:center;font-size:16px;margin:4px 0}hr{border:0;border-top:1px dashed #000}td{padding:2px 0;vertical-align:top}.r{text-align:right;white-space:nowrap}.c{text-align:center}</style></head><body>${corpsHTML}</body></html>`); d.close();
  setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) {} setTimeout(() => f.remove(), 2000); }, 250);
}
const esc = (s) => String(s ?? "").replace(/[&<>]/g, (x) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[x]));

// ── Ticket client (vente au comptoir) ──
// v = { boutique, ticketNo, employe, lignes:[{name,qty,price}], total, paiement, recu, date }
export function imprimerTicketVente(v) {
  const date = v.date || new Date();
  const quand = date.toLocaleDateString("fr-FR") + " " + date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  const rendu = v.paiement === "especes" && v.recu > v.total ? v.recu - v.total : 0;
  const nomPaiement = { especes: "Espèces", wave: "Wave", orange: "Orange Money" }[v.paiement] || v.paiement || "";
  if (modeImpression() === "rawbt") {
    const t = new Ticket().centre().gras().taille(2, 2).ligne("ARENA CAFÉ").taille().gras(false)
      .ligne("Play · Eat · Chill").ligne(v.boutique || "").centre(false).tirets()
      .ligne(`Ticket n° ${v.ticketNo}`).ligne(quand).ligne(`Servi par : ${v.employe || ""}`).tirets();
    v.lignes.forEach((l) => t.colonnes(`${l.qty} x ${l.name}`, prix(l.price * l.qty)));
    t.tirets().gras().taille(1, 2).colonnes("TOTAL", prix(v.total)).taille().gras(false)
      .colonnes("Paiement", nomPaiement);
    if (v.paiement === "especes" && v.recu > 0) t.colonnes("Reçu", prix(v.recu)).colonnes("Rendu", prix(rendu));
    t.tirets().centre().ligne("Merci pour votre visite !").ligne("arena-commande.vercel.app").centre(false);
    t.couper();
    if (v.paiement === "especes" && tiroirAuto()) t.tiroir();
    return envoyerRawBT(t.octets());
  }
  imprimerHTML("Ticket " + esc(v.ticketNo), `<h2>ARENA CAFÉ</h2><p class="c" style="margin:2px">${esc(v.boutique)}</p><hr/>
<p style="margin:2px">Ticket n° ${esc(v.ticketNo)} · ${esc(quand)}<br/>Servi par : ${esc(v.employe)}</p><hr/>
<table width="100%">${v.lignes.map((l) => `<tr><td>${l.qty} × ${esc(l.name)}</td><td class="r">${prix(l.price * l.qty)}</td></tr>`).join("")}</table><hr/>
<table width="100%"><tr><td><b>TOTAL</b></td><td class="r"><b>${prix(v.total)}</b></td></tr><tr><td>Paiement</td><td class="r">${esc(nomPaiement)}</td></tr>${v.paiement === "especes" && v.recu > 0 ? `<tr><td>Reçu</td><td class="r">${prix(v.recu)}</td></tr><tr><td>Rendu</td><td class="r">${prix(rendu)}</td></tr>` : ""}</table><hr/>
<p class="c">Merci pour votre visite !</p>`);
  return true;
}

// ── Ticket cuisine / bon de livraison (commandes en ligne) ──
// t = données de veille.js (donneesTicket / donneesBonLivraison)
export function imprimerTicketCommande(t, { titre = "COMMANDE EN LIGNE", lignesEnPlus = [] } = {}) {
  const tk = new Ticket().centre().gras().ligne("ARENA CAFÉ · " + titre).taille(3, 3).ligne(t.ticketNo).taille()
    .gras(false);
  if (t.codeRetrait) tk.gras().taille(2, 2).ligne("CODE " + t.codeRetrait).taille().gras(false);
  tk.ligne(`${t.client || ""} · +221 ${t.telephone || ""}`).centre(false).tirets();
  if (t.retrait) tk.ligne(`${t.livraison ? "LIVRAISON" : "Retrait"} : ${t.retrait}`);
  if (t.livraison) tk.ligne(t.livraison);
  if (t.adresse) tk.ligne("Adresse : " + t.adresse);
  if (t.livreur) tk.ligne("Livreur : " + t.livreur);
  tk.tirets().taille(1, 2);
  t.items.forEach((l) => tk.colonnes(`${l.qty} x ${l.name}`, prix(l.qty * l.price)));
  tk.taille().tirets().gras().colonnes("TOTAL", prix(t.total)).ligne(t.paiement || "").gras(false);
  lignesEnPlus.forEach((l) => tk.ligne(l));
  tk.couper();
  return envoyerRawBT(tk.octets());
}

// ── Résumé du jour (clôture), pour vérifier ce qui a été vendu ──
// r = { boutique, date, ca, parPaiement:{especes,wave,orange}, produits:[[nom,qte,montant]], employes:[[nom,nb,montant]], nbVentes, gaming }
export function imprimerResumeJour(r) {
  const lignesHTML = [];
  if (modeImpression() === "rawbt") {
    const t = new Ticket().centre().gras().taille(2, 2).ligne("ARENA CAFÉ").taille().ligne("RÉSUMÉ DE LA JOURNÉE").gras(false)
      .ligne(r.boutique || "").ligne(r.date).centre(false).tirets()
      .gras().taille(1, 2).colonnes("TOTAL DU JOUR", prix(r.ca)).taille().gras(false)
      .colonnes("Nombre de ventes", String(r.nbVentes)).tirets()
      .colonnes("Espèces", prix(r.parPaiement.especes)).colonnes("Wave", prix(r.parPaiement.wave)).colonnes("Orange Money", prix(r.parPaiement.orange));
    if (r.gaming) t.colonnes("dont PlayStation", prix(r.gaming));
    t.tirets().gras().ligne("DÉTAIL PAR PRODUIT").gras(false);
    r.produits.forEach(([nom, q, m]) => t.colonnes(`${q} x ${nom}`, prix(m)));
    t.tirets().gras().ligne("PAR EMPLOYÉ").gras(false);
    r.employes.forEach(([nom, n, m]) => t.colonnes(`${nom} (${n} vente${n > 1 ? "s" : ""})`, prix(m)));
    t.tirets().centre().ligne("Imprimé le " + new Date().toLocaleString("fr-FR")).centre(false).couper();
    return envoyerRawBT(t.octets());
  }
  lignesHTML.push(`<h2>RÉSUMÉ DE LA JOURNÉE</h2><p class="c">${esc(r.boutique)}<br/>${esc(r.date)}</p><hr/>`,
    `<table width="100%"><tr><td><b>TOTAL DU JOUR</b></td><td class="r"><b>${prix(r.ca)}</b></td></tr><tr><td>Ventes</td><td class="r">${r.nbVentes}</td></tr>`,
    `<tr><td>Espèces</td><td class="r">${prix(r.parPaiement.especes)}</td></tr><tr><td>Wave</td><td class="r">${prix(r.parPaiement.wave)}</td></tr><tr><td>Orange Money</td><td class="r">${prix(r.parPaiement.orange)}</td></tr></table><hr/>`,
    `<b>DÉTAIL PAR PRODUIT</b><table width="100%">${r.produits.map(([n, q, m]) => `<tr><td>${q} × ${esc(n)}</td><td class="r">${prix(m)}</td></tr>`).join("")}</table><hr/>`,
    `<b>PAR EMPLOYÉ</b><table width="100%">${r.employes.map(([n, c, m]) => `<tr><td>${esc(n)} (${c})</td><td class="r">${prix(m)}</td></tr>`).join("")}</table>`);
  imprimerHTML("Résumé du jour", lignesHTML.join(""));
  return true;
}

// ── Ticket de test ──
export function imprimerTest() {
  if (modeImpression() === "rawbt") {
    const t = new Ticket().centre().gras().taille(2, 2).ligne("ARENA CAFÉ").taille().gras(false)
      .ligne("Test d'impression").ligne(new Date().toLocaleString("fr-FR")).centre(false).tirets()
      .colonnes("2 x Crêpe Nutella banane", prix(4000)).colonnes("1 x Café Touba", prix(100)).tirets()
      .ligne("Accents : é è ê à ç ô û").centre().ligne("Si tu lis ce ticket, l'imprimante marche !").centre(false).couper();
    return envoyerRawBT(t.octets());
  }
  imprimerHTML("Test", `<h2>ARENA CAFÉ</h2><p class="c">Test d'impression<br/>${new Date().toLocaleString("fr-FR")}</p>`);
  return true;
}

// Ouvre seulement le tiroir-caisse (bouton manuel).
export function ouvrirTiroir() { return envoyerRawBT(new Ticket().tiroir().octets()); }
