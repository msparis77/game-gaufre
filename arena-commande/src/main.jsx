import { render } from "preact";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { doc, getDoc, setDoc, onSnapshot, collection, runTransaction, serverTimestamp, Timestamp, writeBatch } from "firebase/firestore";
import { db, utilisateur } from "./firebase.js";
import { fcfa, faireLigne, prixUnitaire, estBoisson, prixSimple, aChoixPain, painsDuMenu, aChoixJus, jusDuMenu, nbAccomps, accompsDuMenu, supPain } from "./shared/prix.js";
import { boissonsParFamille, iconeBoisson } from "./shared/boissons.js";
import { photoDe } from "./shared/photos.js";
import { parRubrique } from "./shared/rubriques.js";
import { prochainsCreneaux, hhmm, compteurId } from "./shared/creneaux.js";
import { passerCommande, nettoyerTelephone, telephoneValide } from "./shared/commander.js";
import { PROFILS, CLUB_DEPART, inscrireClub, vcard, telecharger } from "./shared/club.js";
import { reglages as reglagesFidelite, carteCfg, cadeauxDispo, prochainPalier, palierMax, pourcent } from "./shared/fidelite.js";
import { MOYENS, moyensOuverts, moyenCommande, estMobile, estPaye, lienPaiement, formatNumero } from "./shared/paiement.js";
import { activerAlertes, alerterPrete, notificationsPossibles, enregistrerSW } from "./alerte.js";
import "./style.css";

const fs = { doc, setDoc, collection, runTransaction, serverTimestamp, Timestamp, writeBatch };

// ─── Petits outils de stockage local (jamais bloquants) ───
const lire = (k, def) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } };
const ecrire = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

// ─── Navigation par #/page ───
function useRoute() {
  const [h, setH] = useState(location.hash || "#/");
  useEffect(() => {
    const f = () => { setH(location.hash || "#/"); window.scrollTo(0, 0); };
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  return h.slice(1).split("/").filter(Boolean);
}
const aller = (p) => { location.hash = p; };

// ─── Menu et créneaux en temps réel (avec copie locale pour s'afficher vite en 3G) ───
function useDoc(chemin, cle) {
  const [val, setVal] = useState(() => lire(cle, null));
  const [erreur, setErreur] = useState(false);
  useEffect(() =>
    onSnapshot(doc(db, chemin), (s) => {
      const d = s.exists() ? s.data() : null;
      setVal(d); ecrire(cle, d); setErreur(false);
    }, () => setErreur(true)), [chemin]);
  return [val, erreur];
}

const STATUTS = [
  { id: "recue", nom: "Reçue", detail: "La boutique a bien reçu ta commande." },
  { id: "preparation", nom: "En préparation", detail: "On prépare ta commande." },
  { id: "prete", nom: "Prête", detail: "Ta commande t'attend au comptoir !" },
  { id: "recuperee", nom: "Récupérée", detail: "Bon appétit !" },
];
const STATUTS_LIVRAISON = [
  { id: "recue", nom: "Reçue", detail: "La boutique a bien reçu ta commande." },
  { id: "preparation", nom: "En préparation", detail: "On prépare ta commande." },
  { id: "en_route", nom: "En route", detail: "Ton livreur arrive !" },
  { id: "livree", nom: "Livrée", detail: "Bon appétit !" },
];
// Zones de livraison ouvertes, dans l'ordre (z1, z2…)
// Livraison limitée au fast-food (+ boissons) tant que fastFoodSeulement n'est pas décoché dans la caisse
const categoriesLivrables = (menu, liv) => liv?.fastFoodSeulement === false ? null
  : new Set([...menu.categories.filter((c) => c.fastFood).map((c) => c.id), "boissons"]);
const livrable = (menu, liv, panier) => {
  const cats = categoriesLivrables(menu, liv);
  if (!cats) return true;
  return panier.every((l) => { const a = menu.articles.find((x) => x.id === l.articleId); return a && cats.has(a.categorie); });
};
const zonesOuvertes = (liv) => Object.entries(liv?.zones || {}).filter(([, z]) => z.actif).sort(([a], [b]) => a.localeCompare(b, "fr", { numeric: true })).map(([id, z]) => ({ id, ...z }));

function Entete({ nbCommandes, carte }) {
  return (
    <header class="entete">
      <a href="#/" class="marque">
        <img src="/logo-256.webp" width="52" height="52" alt="Arena Café" />
        <div>
          <div class="nom">ARENA CAFÉ</div>
          <div class="slogan">PLAY • EAT • CHILL</div>
        </div>
      </a>
      <div style="display:flex;gap:6px">
        {carte && <a class="mes" href={"#/carte/" + carte}>⭐ Ma carte</a>}
        {nbCommandes > 0 && <a class="mes" href="#/commandes">Mes commandes</a>}
      </div>
    </header>
  );
}

function Photo({ article, grande }) {
  const src = photoDe(article);
  if (src) return <img class={grande ? "photo grande" : "photo"} src={src} alt="" loading="lazy" />;
  return <div class={grande ? "photo grande ph" : "photo ph"} aria-hidden="true">{estBoisson(article) ? iconeBoisson(article) : article.emoji || "🍽️"}</div>;
}

// ─── Page menu ───
function PageMenu({ menu, panier, setPanier, ouvert, livraison }) {
  const [choisi, setChoisi] = useState(null);
  // Page « livraison » : seulement ce qui peut être livré
  const cats = livraison ? categoriesLivrables(menu, livraison) : null;
  const articles = menu.articles.filter((a) => a.dispo !== false && !a.caisseSeulement && (!cats || cats.has(a.categorie)));
  const zones = livraison ? zonesOuvertes(livraison) : [];
  const groupes = parRubrique(menu.categories.filter((c) => articles.some((a) => a.categorie === c.id)));
  const [rubChoisie, setRub] = useState(null);
  const rub = groupes.some((g) => g.rubrique.id === rubChoisie) ? rubChoisie : groupes[0]?.rubrique.id;
  return (
    <main>
      {livraison && <div class="bandeau-livraison">
        <b>🛵 Fast-food livré chez toi</b>
        <span>{livraison.actif && zones.length ? <>Livraison {zones.map((z) => `${z.nom} (+${fcfa(z.frais)})`).join(", ")}{livraison.minimum > 0 ? ` · dès ${fcfa(livraison.minimum)}` : ""}</> : "La livraison n'est pas encore ouverte. Tu peux commander à emporter."}</span>
      </div>}
      {!ouvert && <div class="bandeau">Les commandes sont fermées pour le moment. Tu peux regarder le menu.</div>}
      <nav class="cats">
        {groupes.map(({ rubrique: r }) => (
          <a key={r.id} href={"#rub-" + r.id} class={rub === r.id ? "on" : ""}
             onClick={(e) => { e.preventDefault(); setRub(r.id); document.getElementById("rub-" + r.id)?.scrollIntoView({ behavior: "smooth" }); }}>
            {r.emoji} {r.nom}
          </a>
        ))}
      </nav>
      {groupes.map(({ rubrique: r, categories }) => (
        <section key={r.id} id={"rub-" + r.id} class="section">
          <h2 class="rubrique">{r.emoji} {r.nom}</h2>
          {categories.flatMap((c) => c.id === "boissons"
            ? boissonsParFamille(articles.filter((a) => a.categorie === c.id)).map((g) => ({ id: "f_" + g.famille.id, titre: `${g.famille.icone} ${g.famille.nom}`, liste: g.articles }))
            : [{ id: c.id, titre: `${c.emoji} ${c.nom}`, liste: articles.filter((a) => a.categorie === c.id) }]
          ).filter((g) => g.liste.length).map((g) => (
            <div key={g.id} class="sous-rubrique">
              <h3>{g.titre}</h3>
              {g.liste.some((a) => !prixSimple(a)) && <p class="formule-info"><span class="tag-formule">🥤 FORMULE</span> = sandwich + boisson (café Touba ou thé inclus). Sandwich seul : {menu.options.remiseSansBoisson} F de moins.</p>}
              {g.liste.map((a) => (
                <button key={a.id} class={a.indispo ? "carte off" : "carte"} disabled={!!a.indispo} onClick={() => !a.indispo && setChoisi(a)}>
                  <Photo article={a} />
                  <div class="infos">
                    <div class="titre">{a.nom}</div>
                    {a.nomWolof && <div class="wolof">{a.nomWolof}</div>}
                    {a.description && <div class="desc">{a.description}</div>}
                    <div class="prix">
                      {prixSimple(a) ? fcfa(a.prix) : <><span class="tag-formule">🥤 FORMULE</span> {fcfa(a.prixFormule)} <span>· seul {fcfa(a.prixFormule - menu.options.remiseSansBoisson)}</span></>}
                    </div>
                  </div>
                  {a.indispo ? <span class="indispo">Indisponible</span> : <span class="plus" aria-hidden="true">+</span>}
                </button>
              ))}
            </div>
          ))}
        </section>
      ))}
      {choisi && <FicheArticle menu={menu} article={choisi} fermer={() => setChoisi(null)}
        ajouter={(ligne) => { setPanier([...panier, ligne]); setChoisi(null); }} />}
    </main>
  );
}

// ─── Fenêtre de choix d'un article ───
function FicheArticle({ menu, article, fermer, ajouter }) {
  const o = menu.options;
  const boisson = prixSimple(article);
  const [formule, setFormule] = useState(true);
  const [boissonId, setBoissonId] = useState(o.boissonsFormule[0]?.id);
  const [fromage, setFromage] = useState(false);
  const [sauce, setSauce] = useState("");
  const [pain, setPain] = useState("");
  const [jus, setJus] = useState("");
  const nAcc = nbAccomps(article);
  const [accomps, setAccomps] = useState(() => Array(nAcc).fill(""));
  const [qte, setQte] = useState(1);
  const choix = { formule, boissonId, fromage, sauce, pain, jus, accomps };
  const pu = prixUnitaire(menu, article, choix);
  const choixPain = aChoixPain(menu, article);
  const manquePain = choixPain && !pain;
  const manqueSauce = article.omelette && !sauce;
  const manqueJus = aChoixJus(article) && !jus;
  const manqueAccomp = nAcc > 0 && accomps.some((x) => !x);
  const choisirAccomp = (i, x) => setAccomps(accomps.map((y, j) => (j === i ? x : y)));
  return (
    <div class="voile" onClick={fermer}>
      <div class="fiche" role="dialog" aria-label={article.nom} onClick={(e) => e.stopPropagation()}>
        <button class="fermer" onClick={fermer} aria-label="Fermer">×</button>
        <Photo article={article} grande />
        <h3>{article.nom}</h3>
        {article.nomWolof && <div class="wolof">{article.nomWolof}</div>}
        {article.description && <p class="desc">{article.description}</p>}

        {aChoixJus(article) && (
          <div class="groupe">
            <div class="label">Ton jus local <em>(obligatoire)</em></div>
            {jusDuMenu(menu).map((j) => (
              <label key={j} class="radio">
                <input type="radio" name="jus" checked={jus === j} onChange={() => setJus(j)} />
                <span>{j}</span><b>inclus</b>
              </label>
            ))}
          </div>
        )}

        {nAcc > 0 && accomps.map((a, i) => (
          <div class="groupe" key={i}>
            <div class="label">{nAcc > 1 ? `Accompagnement ${i + 1}` : "Ton accompagnement"} <em>(obligatoire)</em></div>
            <div class="puces">
              {accompsDuMenu(menu).map((x) => (
                <button key={x} class={a === x ? "on" : ""} onClick={() => choisirAccomp(i, x)}>{x}</button>
              ))}
            </div>
          </div>
        ))}

        {!boisson && (
          <>
            <div class="groupe">
              <div class="label">Comment tu le veux ?</div>
              <div class="choix2">
                <button class={formule ? "on" : ""} onClick={() => setFormule(true)}>🥤 Formule<br /><small>sandwich + boisson</small></button>
                <button class={!formule ? "on" : ""} onClick={() => setFormule(false)}>Sandwich seul<br /><small>−{o.remiseSansBoisson} F</small></button>
              </div>
            </div>
            {choixPain && (
              <div class="groupe">
                <div class="label">Ton pain <em>(obligatoire)</em></div>
                {painsDuMenu(menu).map((p) => (
                  <label key={p} class="radio">
                    <input type="radio" name="pain" checked={pain === p} onChange={() => setPain(p)} />
                    <span>{p === "Baguette" ? "🥖 " : "🍞 "}{p}</span><b>{supPain(menu, p) ? "+" + fcfa(supPain(menu, p)) : "inclus"}</b>
                  </label>
                ))}
              </div>
            )}
            {formule && (
              <div class="groupe">
                <div class="label">Ta boisson</div>
                {o.boissonsFormule.map((b) => (
                  <label key={b.id} class="radio">
                    <input type="radio" name="boisson" checked={boissonId === b.id} onChange={() => setBoissonId(b.id)} />
                    <span>{b.nom}</span><b>{b.sup ? "+" + fcfa(b.sup) : "inclus"}</b>
                  </label>
                ))}
              </div>
            )}
            <div class="groupe">
              <label class="radio">
                <input type="checkbox" checked={fromage} onChange={(e) => setFromage(e.currentTarget.checked)} />
                <span>Version fromage</span><b>+{fcfa(o.supplementFromage)}</b>
              </label>
            </div>
            {article.omelette && (
              <>
                <div class="groupe">
                  <div class="label">Ta sauce <em>(obligatoire)</em></div>
                  {o.sauces.map((s) => (
                    <label key={s} class="radio">
                      <input type="radio" name="sauce" checked={sauce === s} onChange={() => setSauce(s)} />
                      <span>{s}</span>
                    </label>
                  ))}
                </div>
              </>
            )}
          </>
        )}

        <div class="qte">
          <button onClick={() => setQte(Math.max(1, qte - 1))} aria-label="Moins">−</button>
          <b>{qte}</b>
          <button onClick={() => setQte(Math.min(10, qte + 1))} aria-label="Plus">+</button>
        </div>
        <button class="gros" disabled={manquePain || manqueSauce || manqueJus || manqueAccomp || pu == null}
          onClick={() => ajouter(faireLigne(menu, article, choix, qte))}>
          {manquePain ? "Choisis ton pain" : manqueJus ? "Choisis ton jus" : manqueAccomp ? "Choisis ton accompagnement" : manqueSauce ? "Choisis ta sauce" : `Ajouter · ${fcfa(pu * qte)}`}
        </button>
      </div>
    </div>
  );
}

// ─── Page panier + infos + créneau ───
function PagePanier({ menu, config, livraisonCfg, paiementCfg, panier, setPanier, ajouterCommande }) {
  const [prenom, setPrenom] = useState(() => lire("ac-prenom", ""));
  const [tel, setTel] = useState(() => lire("ac-tel", ""));
  const [creneauId, setCreneauId] = useState(null);
  const zones = zonesOuvertes(livraisonCfg);
  const livraisonOuverte = !!livraisonCfg?.actif && zones.length > 0;
  const livraisonPossible = livraisonOuverte && livrable(menu, livraisonCfg, panier);
  const [mode, setMode] = useState(() => lire("ac-mode", "retrait"));
  const moyens = moyensOuverts(paiementCfg);
  const [moyenChoisi, setMoyen] = useState(() => lire("ac-moyen", "especes"));
  const moyen = moyens.includes(moyenChoisi) ? moyenChoisi : "especes";
  const [zoneId, setZoneId] = useState(() => lire("ac-zone", ""));
  const [adresse, setAdresse] = useState(() => lire("ac-adresse", ""));
  const [places, setPlaces] = useState({});
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const [maintenant, setMaintenant] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setMaintenant(new Date()), 30000); return () => clearInterval(t); }, []);
  const creneaux = useMemo(() => prochainsCreneaux(config, maintenant), [config, maintenant]);

  // Places restantes par créneau
  useEffect(() => {
    let fini = false;
    Promise.all(creneaux.map((c) =>
      getDoc(doc(db, "compteurs", compteurId(c.id, c.retraitAt)))
        .then((s) => [c.id, c.max - (s.exists() ? s.data().count : 0)])
        .catch(() => [c.id, null])))
      .then((r) => { if (!fini) setPlaces(Object.fromEntries(r)); });
    return () => { fini = true; };
  }, [creneaux.map((c) => c.id + c.retraitAt.getTime()).join()]);

  const total = panier.reduce((s, l) => s + l.prixUnitaire * l.qte, 0);
  const telNet = nettoyerTelephone(tel);
  const creneau = creneaux.find((c) => c.id === creneauId);
  const livrer = livraisonPossible && mode === "livraison";
  const zone = livrer ? zones.find((z) => z.id === zoneId) : null;
  const frais = zone ? zone.frais : 0;
  const minimum = livraisonCfg?.minimum || 0;
  const plusDispo = (l) => { const a = menu.articles.find((x) => x.id === l.articleId); return !!a && (a.indispo || a.dispo === false); };
  const indispos = panier.filter(plusDispo);
  const changerQte = (i, d) => setPanier(panier.map((l, j) => (j === i ? { ...l, qte: l.qte + d } : l)).filter((l) => l.qte > 0));

  if (!panier.length)
    return <main class="vide"><p>Ton panier est vide.</p><a class="gros" href="#/">Voir le menu</a></main>;

  const valider = async () => {
    setErreur("");
    if (indispos.length) return setErreur(`Plus disponible pour le moment : ${indispos.map((l) => l.nom).join(", ")}. Retire-le du panier (touche −).`);
    if (!prenom.trim()) return setErreur("Écris ton prénom.");
    if (!telephoneValide(telNet)) return setErreur("Numéro de téléphone invalide (ex. 77 123 45 67).");
    if (livrer && !zone) return setErreur("Choisis ta zone de livraison.");
    if (livrer && adresse.trim().length < 5) return setErreur("Écris ton adresse de livraison (quartier, rue, un repère).");
    if (livrer && total < minimum) return setErreur(`Minimum ${fcfa(minimum)} de commande pour la livraison.`);
    if (!creneau) return setErreur(livrer ? "Choisis une heure de livraison." : "Choisis une heure de retrait.");
    setEnvoi(true);
    try {
      ecrire("ac-prenom", prenom.trim()); ecrire("ac-tel", tel);
      if (livrer) { ecrire("ac-zone", zone.id); ecrire("ac-adresse", adresse.trim()); }
      ecrire("ac-moyen", moyen);
      activerAlertes(); // son + notification pour « Prête » (profite du geste de l'élève)
      const u = await utilisateur();
      const r = await passerCommande(fs, db, u.uid, { prenom, telephone: telNet, lignes: panier, total, creneau, moyen: moyens.length > 1 ? moyen : undefined,
        livraison: livrer ? { zone: zone.id, nom: zone.nom, adresse, frais: zone.frais } : null });
      ajouterCommande(r);
      setPanier([]);
      aller("/suivi/" + r.id);
    } catch (e) {
      setErreur(e.message || "Erreur, réessaie.");
    }
    setEnvoi(false);
  };

  return (
    <main class="panier">
      <h2>Ton panier</h2>
      {panier.map((l, i) => (
        <div class="ligne" key={i}>
          {photoDe({ id: l.articleId }) && <img class="mini" src={photoDe({ id: l.articleId })} alt="" />}
          <div class="nomligne">{l.nom}{plusDispo(l) && <span class="indispo petit">Indisponible</span>}</div>
          <div class="qte petit">
            <button onClick={() => changerQte(i, -1)} aria-label="Moins">−</button>
            <b>{l.qte}</b>
            <button onClick={() => changerQte(i, 1)} aria-label="Plus">+</button>
          </div>
          <div class="pl">{fcfa(l.prixUnitaire * l.qte)}</div>
        </div>
      ))}
      {livrer && zone && <div class="ligne"><div class="nomligne">🛵 Livraison · {zone.nom}</div><div class="pl">{fcfa(frais)}</div></div>}
      <div class="total"><span>Total</span><b>{fcfa(total + frais)}</b></div>
      <a href="#/" class="lien">+ Ajouter autre chose</a>

      <h2>Tes infos</h2>
      <label class="champ">Prénom
        <input value={prenom} maxLength={30} autocomplete="given-name" onInput={(e) => setPrenom(e.currentTarget.value)} />
      </label>
      <label class="champ">Téléphone
        <input value={tel} type="tel" inputMode="numeric" placeholder="77 123 45 67" autocomplete="tel"
          onInput={(e) => setTel(e.currentTarget.value)} />
      </label>

      {livraisonOuverte && !livraisonPossible && <p class="aide">🛵 Pour l'instant, on livre seulement le fast-food et les boissons. Retire les autres articles pour être livré, ou viens chercher ta commande.</p>}
      {livraisonPossible && <>
        <h2>Retrait ou livraison ?</h2>
        <div class="modes">
          <button class={mode === "retrait" ? "on" : ""} onClick={() => { setMode("retrait"); ecrire("ac-mode", "retrait"); }}><b>🏃 Je viens chercher</b><small>au comptoir</small></button>
          <button class={mode === "livraison" ? "on" : ""} onClick={() => { setMode("livraison"); ecrire("ac-mode", "livraison"); }}><b>🛵 Livraison</b><small>chez toi</small></button>
        </div>
        {livrer && <>
          <div class="zones">
            {zones.map((z) => <button key={z.id} class={zoneId === z.id ? "on" : ""} onClick={() => setZoneId(z.id)}><b>{z.nom}</b><small>+ {fcfa(z.frais)}</small></button>)}
          </div>
          <label class="champ">Adresse de livraison
            <textarea value={adresse} maxLength={200} rows={2} placeholder="Quartier, rue, maison… et un repère (ex. près de la pharmacie)" onInput={(e) => setAdresse(e.currentTarget.value)} />
          </label>
          {minimum > 0 && <p class="aide">Minimum {fcfa(minimum)} de commande pour la livraison.</p>}
        </>}
      </>}

      <h2>{livrer ? "Heure de livraison" : "Heure de retrait"}</h2>
      {!creneaux.length && <p class="bandeau">Aucun créneau ouvert pour le moment.</p>}
      <div class="creneaux">
        {creneaux.map((c) => {
          const p = places[c.id];
          const complet = p != null && p <= 0;
          return (
            <button key={c.id} disabled={complet} class={creneauId === c.id ? "on" : ""} onClick={() => setCreneauId(c.id)}>
              <b>{hhmm(c.minutes)}</b>
              <small>{c.demain ? "demain" : "aujourd'hui"}</small>
              <small>{complet ? "complet" : p != null && p <= 5 ? `${p} place${p > 1 ? "s" : ""}` : ""}</small>
            </button>
          );
        })}
      </div>
      <p class="aide">Les commandes ferment {config?.delaiFermetureMin ?? 15} min avant chaque créneau.</p>

      <h2>Paiement</h2>
      {moyens.length > 1 && <div class="moyens">
        {moyens.map((m) => <button key={m} class={moyen === m ? "on" : ""} onClick={() => setMoyen(m)}><b>{MOYENS[m].emoji} {MOYENS[m].nom}</b></button>)}
      </div>}
      <div class="paiement">{moyen === "especes"
        ? (livrer ? "💵 Paiement en espèces au livreur, à la livraison." : "💵 Paiement sur place, au retrait de ta commande.")
        : `${MOYENS[moyen].emoji} Après avoir commandé, tu paies ${fcfa(total + frais)} par ${MOYENS[moyen].nom}. La boutique vérifie et lance ta commande.`}</div>

      {erreur && <div class="erreur" role="alert">{erreur}</div>}
      <button class="gros" disabled={envoi} onClick={valider}>
        {envoi ? "Envoi…" : `Commander · ${fcfa(total + frais)}`}
      </button>
    </main>
  );
}

// ─── Page de suivi en temps réel ───
function PageSuivi({ id, club, paiementCfg }) {
  const [c, setC] = useState(null);
  const [erreur, setErreur] = useState(false);
  const [alerte, setAlerte] = useState(() => notificationsPossibles() && Notification.permission === "granted" ? "granted" : "");
  const avant = useRef(null);
  // Sonnerie + vibration + notification quand la boutique passe la commande à « Prête »
  useEffect(() => {
    if (!c) return;
    if ((c.statut === "prete" || c.statut === "en_route") && avant.current && avant.current !== c.statut) alerterPrete(c);
    avant.current = c.statut;
  }, [c && c.statut]);
  useEffect(() => {
    let stop = () => {};
    utilisateur().then(() => {
      stop = onSnapshot(doc(db, "commandes_en_ligne", id), (s) => setC(s.exists() ? s.data() : false), () => setErreur(true));
    }).catch(() => setErreur(true));
    // Quand l'élève revient sur la page (écran rallumé, retour d'une autre appli),
    // on relit la commande tout de suite : le téléphone a pu mettre la page en pause.
    const relire = () => { if (document.visibilityState === "visible") getDoc(doc(db, "commandes_en_ligne", id)).then((s) => s.exists() && setC(s.data())).catch(() => {}); };
    document.addEventListener("visibilitychange", relire);
    window.addEventListener("focus", relire);
    return () => { stop(); document.removeEventListener("visibilitychange", relire); window.removeEventListener("focus", relire); };
  }, [id]);
  if (erreur) return <main class="vide"><p>Impossible d'afficher cette commande sur ce téléphone.</p><a class="gros" href="#/">Menu</a></main>;
  if (c === null) return <main class="vide"><p>Chargement…</p></main>;
  if (c === false) return <main class="vide"><p>Commande introuvable.</p></main>;
  const at = c.retraitAt.toDate();
  const annulee = c.statut === "annulee";
  const liv = c.livraison;
  const etapes = liv ? STATUTS_LIVRAISON : STATUTS;
  const idx = etapes.findIndex((s) => s.id === c.statut);
  return (
    <main class="suivi">
      {c.statut === "prete" && <div class="prete">
        <b>✅ {c.prenom}, ta commande est prête !</b>
        <span>Tu peux venir la retirer au comptoir{c.codeRetrait ? " avec ton code secret" : ""}.</span>
      </div>}
      {c.statut === "en_route" && <div class="prete">
        <b>🛵 {c.prenom}, ta commande est en route !</b>
        <span>{c.livreur ? `${c.livreur} arrive` : "Le livreur arrive"}. Prépare ton code secret{estPaye(c) ? "" : ` et ${fcfa(c.total + (liv?.frais || 0))}`}.</span>
        {c.livreurTel && <a class="appel" href={"tel:+221" + c.livreurTel}>📞 Appeler {c.livreur || "le livreur"} · {c.livreurTel.replace(/(\d{2})(\d{3})(\d{2})(\d{2})/, "$1 $2 $3 $4")}</a>}
      </div>}
      <p class="merci">Merci {c.prenom} !</p>
      {!annulee && estMobile(c) && <BlocPaiement c={c} cfg={paiementCfg} />}
      <div class="numero">
        <small>Ton numéro de commande</small>
        <b>{c.code}</b>
        <small>{liv ? "Livraison vers" : "Retrait à"} <strong>{hhmm(at.getUTCHours() * 60 + at.getUTCMinutes())}</strong> · {at.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}</small>
      </div>
      {c.codeRetrait && <div class="secret">
        <small>🔑 Ton code secret{liv ? "" : " de retrait"}</small>
        <b>{c.codeRetrait}</b>
        <small>{liv ? "Donne ce code au livreur quand il te remet ta commande." : "Donne ce code au comptoir pour récupérer ta commande."} Ne le partage avec personne.</small>
      </div>}
      {(c.statut === "recue" || c.statut === "preparation") && (alerte
        ? <p class="alerte-ok">🔔 Ton téléphone sonnera quand ta commande sera {liv ? "en route" : "prête"}. Garde cette page ouverte.</p>
        : <button class="gros alerte" onClick={async () => setAlerte(await activerAlertes())}>🔔 Me prévenir quand c'est prêt</button>)}
      {liv && <p class="aide centre">🛵 Livraison à <b>{liv.nom}</b> : {liv.adresse}</p>}
      <p class="aide centre">{liv ? `Donne ton code secret au livreur${c.livreur ? " (" + c.livreur + ")" : ""} quand il arrive.` : `Montre ton numéro ${c.codeRetrait ? "et ton code secret " : ""}au comptoir.`} Garde cette page ouverte : elle se met à jour toute seule.</p>
      {annulee ? <div class="erreur">Cette commande a été annulée par la boutique.</div> : (
        <ol class="etapes">
          {etapes.map((s, i) => (
            <li key={s.id} class={i < idx ? "fait" : i === idx ? "actuel" : ""}>
              <b>{s.nom}</b>{i === idx && <span>{s.detail}</span>}
            </li>
          ))}
        </ol>
      )}
      <div class="recap">
        {c.lignes.map((l, i) => <div key={i} class="ligne"><span>{l.qte} × {l.nom}</span><span>{fcfa(l.prixUnitaire * l.qte)}</span></div>)}
        {liv && <div class="ligne"><span>🛵 Livraison · {liv.nom}</span><span>{fcfa(liv.frais)}</span></div>}
        <div class="total"><span>{estPaye(c) ? `✅ Payé par ${MOYENS[moyenCommande(c)].nom}` : estMobile(c) ? `À payer par ${MOYENS[moyenCommande(c)].nom}` : liv ? "À payer au livreur" : "À payer au retrait"}</span><b>{fcfa(c.total + (liv?.frais || 0))}</b></div>
      </div>
      {club && club.actif && !lire("ac-club", null) && (
        <a class="club-pub" href="#/club"><b>🎁 Rejoins le Club Arena</b><span>{club.cadeau ? club.cadeau + " et nos" : "Nos"} offres sur WhatsApp →</span></a>
      )}
      <a href="#/" class="lien">Retour au menu</a>
    </main>
  );
}

function PageMesCommandes({ ids }) {
  if (!ids.length) return <main class="vide"><p>Aucune commande sur ce téléphone.</p></main>;
  return (
    <main class="panier">
      <h2>Mes commandes</h2>
      {[...ids].reverse().map((c) => (
        <a key={c.id} class="carte lien-cmd" href={"#/suivi/" + c.id}>
          <b>{c.code}</b><span>{new Date(c.le).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}</span><span>Voir →</span>
        </a>
      ))}
    </main>
  );
}

// ─── Club Arena : inscription aux offres WhatsApp (QR « Club ») ───
function PageClub({ club, fideliteCfg }) {
  const cfg = { ...CLUB_DEPART, ...(club || {}) };
  const [inscrit, setInscrit] = useState(() => lire("ac-club", null));
  const [prenom, setPrenom] = useState(() => lire("ac-prenom", ""));
  const [tel, setTel] = useState(() => lire("ac-tel", ""));
  const [profil, setProfil] = useState("");
  const [parrain, setParrain] = useState("");
  const [accord, setAccord] = useState(false);
  const [age, setAge] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const [typeCarte, setTypeCarte] = useState("");
  const numero = nettoyerTelephone(tel);
  const fid = reglagesFidelite(fideliteCfg);
  const cartesOuvertes = fid.actif ? Object.values(fid.cartes).filter((c) => c.actif && c.paliers.length) : [];

  if (inscrit) return <BienvenueClub cfg={cfg} membre={inscrit} />;
  if (club && !club.actif) return <main class="vide"><p>Les inscriptions au Club sont fermées pour le moment.</p><a class="gros" href="#/">Voir le menu</a></main>;

  const valider = async () => {
    setErreur("");
    if (!prenom.trim()) return setErreur("Écris ton prénom.");
    if (!telephoneValide(numero)) return setErreur("Numéro invalide : 9 chiffres, par exemple 77 123 45 67.");
    if (!profil) return setErreur("Choisis qui tu es (élève, parent…).");
    if (cartesOuvertes.length && !typeCarte) return setErreur("Choisis ta carte de fidélité.");
    if (typeCarte === "etudiant" && profil !== "eleve") return setErreur("La carte Étudiant est réservée aux élèves et étudiants. Choisis l'autre carte.");
    if (!accord) return setErreur("Coche la case pour accepter de recevoir nos offres.");
    if (!age) return setErreur("Coche la case sur l'âge ou l'accord de tes parents.");
    setEnvoi(true);
    try {
      const u = await utilisateur();
      const carte = await inscrireClub(fs, db, u.uid, { prenom, telephone: numero, profil, parrain, carte: cartesOuvertes.length ? typeCarte : null });
      const m = { prenom: prenom.trim(), telephone: numero, carte };
      if (carte) ecrire("ac-carte", carte);
      ecrire("ac-club", m); ecrire("ac-prenom", m.prenom); ecrire("ac-tel", numero);
      setInscrit(m);
    } catch (e) {
      if (e.code === "deja") { const m = { prenom: prenom.trim(), telephone: numero, deja: true }; ecrire("ac-club", m); setInscrit(m); }
      else setErreur(e.message || "Erreur, réessaie.");
    }
    setEnvoi(false);
  };

  return (
    <main class="club">
      <div class="club-haut">
        <b>Rejoins le Club Arena</b>
        <span>Reçois nos offres sur WhatsApp{cartesOuvertes.length ? " et ta carte de fidélité : tes achats te rapportent des réductions" : ""}.</span>
        {cfg.cadeau && <span class="club-cadeau">🎁 Cadeau de bienvenue : {cfg.cadeau}</span>}
      </div>
      <label class="champ">Ton prénom
        <input value={prenom} maxLength={30} autocomplete="given-name" onInput={(e) => setPrenom(e.currentTarget.value)} />
      </label>
      <label class="champ">Ton numéro WhatsApp
        <input value={tel} inputMode="tel" autocomplete="tel" placeholder="77 123 45 67" onInput={(e) => setTel(e.currentTarget.value)} />
      </label>
      <div class="label">Tu es…</div>
      <div class="puces" style="margin-bottom:14px">
        {PROFILS.map((p) => <button key={p.id} type="button" class={profil === p.id ? "on" : ""} onClick={() => setProfil(p.id)}>{p.nom}</button>)}
      </div>
      {cartesOuvertes.length > 0 && <>
        <div class="label">Choisis ta carte de fidélité <em>(tu la gardes ensuite)</em></div>
        <div class="fid-choix">
          {cartesOuvertes.map((c) => {
            const bloque = c.type === "etudiant" && profil && profil !== "eleve";
            return <button key={c.type} type="button" disabled={bloque} class={(typeCarte === c.type ? "on " : "") + c.type} onClick={() => setTypeCarte(c.type)}>
              <span class="fid-choix-titre">{c.emoji} {c.nom}</span>
              {c.paliers.map((p) => <span key={p.seuil}><b>{fcfa(p.cadeau)} offerts</b> dès {fcfa(p.seuil)} d'achats</span>)}
              <small>{bloque ? "Réservée aux élèves et étudiants" : c.detail}</small>
            </button>;
          })}
        </div>
      </>}
      <label class="champ">Qui t'a parlé du Club ? <small>(prénom, facultatif)</small>
        <input value={parrain} maxLength={30} onInput={(e) => setParrain(e.currentTarget.value)} />
      </label>
      <label class="coche"><input type="checkbox" checked={accord} onChange={(e) => setAccord(e.currentTarget.checked)} />
        <span>J'accepte de recevoir les offres d'Arena Café sur WhatsApp. Je peux arrêter quand je veux en répondant STOP.</span></label>
      <label class="coche"><input type="checkbox" checked={age} onChange={(e) => setAge(e.currentTarget.checked)} />
        <span>J'ai 18 ans ou plus, ou mes parents sont d'accord.</span></label>
      {erreur && <div class="erreur">{erreur}</div>}
      <button class="gros" disabled={envoi} onClick={valider}>{envoi ? "Inscription…" : "Je m'inscris"}</button>
      <p class="aide centre" style="margin-top:12px">Ton numéro sert seulement à Arena Café pour t'envoyer ses offres. Il n'est jamais donné ni vendu.</p>
    </main>
  );
}

function BienvenueClub({ cfg, membre }) {
  const contact = () => telecharger("Arena-Cafe.vcf", vcard("Arena Café", cfg.telephone, "Play • Eat • Chill"), "text/vcard");
  return (
    <main class="club">
      <div class="club-ok">
        <span>{membre.deja ? "Tu es déjà inscrit" : "Bienvenue au Club"}</span>
        <b>{membre.prenom}</b>
        <span>+221 {membre.telephone}</span>
      </div>
      {cfg.cadeau && (
        <div class="secret">
          <small>🎁 Ton cadeau de bienvenue</small>
          <strong style="font-size:22px;font-weight:900;margin:6px 0">{cfg.cadeau}</strong>
          <small>Montre cet écran au comptoir. Une seule fois par numéro.</small>
        </div>
      )}
      {(membre.carte || lire("ac-carte", null))
        ? <a class="gros vert" href={"#/carte/" + (membre.carte || lire("ac-carte", null))}>⭐ Voir ma carte de fidélité</a>
        : <p class="aide centre">⭐ Ta carte de fidélité : donne ton numéro à la caisse lors de ton prochain achat, on t'enverra le lien sur WhatsApp.</p>}
      {cfg.telephone && <button class="gros vert" onClick={contact}>📇 Enregistrer le numéro d'Arena Café</button>}
      {cfg.telephone && <p class="aide centre">Indispensable pour recevoir nos offres sur WhatsApp.</p>}
      {cfg.lienChaine && <a class="gros whatsapp" href={cfg.lienChaine} target="_blank" rel="noopener">Suivre la Chaîne WhatsApp</a>}
      <a class="gros" href="#/">Voir le menu</a>
    </main>
  );
}

// ─── Paiement Wave / Orange Money : numéro, montant, et confirmation de la boutique ───
function BlocPaiement({ c, cfg }) {
  const m = moyenCommande(c);
  const montant = c.total + (c.livraison?.frais || 0);
  if (estPaye(c)) return <div class="payer paye"><b>✅ Paiement {MOYENS[m].nom} reçu</b><span>Merci ! Tu n'as plus rien à payer{c.livraison ? " au livreur" : ""}.</span></div>;
  const numero = cfg?.[m]?.numero;
  const lien = lienPaiement(cfg, m, montant);
  return <div class={"payer " + m}>
    <b>{MOYENS[m].emoji} Paie maintenant par {MOYENS[m].nom}</b>
    <div class="montant">{fcfa(montant)}</div>
    {numero && <span>au numéro <strong>{formatNumero(numero)}</strong> (Arena Café)</span>}
    {lien && <a class="gros" href={lien} target="_blank" rel="noopener">Payer avec {MOYENS[m].nom}</a>}
    {m === "orange" && !lien && <a class="gros" href="tel:%23144%23">Ouvrir Orange Money (#144#)</a>}
    <small>Écris ton numéro de commande <strong>{c.code}</strong> si l'appli le demande. La boutique vérifie et lance ta commande. Cette page affichera « Paiement reçu ».</small>
  </div>;
}

// ─── Carte de fidélité du client (lien secret #/carte/<clé>) ───
const fmtDate = (t) => new Date(t).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
function PageCarte({ cle, cfg }) {
  const [c, setC] = useState(() => (cle ? lire("ac-carte-" + cle, undefined) : null));
  const [erreur, setErreur] = useState(false);
  useEffect(() => {
    if (!cle) return;
    return onSnapshot(doc(db, "fidelite", cle), (s) => {
      const d = s.exists() ? s.data() : null;
      if (d) { delete d.createdAt; delete d.majAt; }
      setC(d); ecrire("ac-carte-" + cle, d); setErreur(false);
    }, () => setErreur(true));
  }, [cle]);
  if (!cle) return <main class="vide club">
    <p><b>Tu n'as pas encore de carte de fidélité sur ce téléphone.</b></p>
    <p class="aide">Inscris-toi au Club Arena : ta carte est créée tout de suite. Ou donne ton numéro à la caisse lors de ton prochain achat.</p>
    <a class="gros" href="#/club">Rejoindre le Club Arena</a>
  </main>;
  if (c === undefined) return <main class="vide"><p>{erreur ? "Connexion impossible. Vérifie ta connexion internet." : "Chargement de ta carte…"}</p></main>;
  if (c === null) return <main class="vide"><p>Cette carte n'existe pas. Vérifie le lien reçu sur WhatsApp, ou demande-le à la caisse.</p><a class="gros" href="#/">Voir le menu</a></main>;
  const r = carteCfg(c, cfg);
  const dispo = cadeauxDispo(c, cfg);
  const meilleur = dispo[dispo.length - 1];
  const suivant = prochainPalier(c, cfg);
  const max = palierMax(c, cfg);
  const pct = max ? Math.min(100, Math.round((c.cumul / max.seuil) * 100)) : 0;
  return (
    <main class="fid">
      <div class={"fid-carte " + r.type}>
        <div class="fid-haut"><span>{r.emoji} {r.nom.toUpperCase()}</span><span>⭐ Arena Café</span></div>
        <div class="fid-nom">{c.prenom || "Client Arena"}</div>
        <div class="fid-tel">•• •• {c.telephone.slice(5, 7)} {c.telephone.slice(7)}</div>
        <div class="fid-solde"><b>{fcfa(c.cumul)}</b><span>d'achats sur ta carte</span></div>
        <div class="fid-jauge"><i style={{ width: pct + "%" }} />
          {r.paliers.map((p) => <em key={p.seuil} class={c.cumul >= p.seuil ? "on" : ""} style={{ left: Math.round((p.seuil / max.seuil) * 100) + "%" }} />)}
        </div>
      </div>
      {meilleur
        ? <div class="fid-gagne"><b>🎁 Tu as gagné {fcfa(meilleur.cadeau)} de réduction !</b>
            <span>Dis-le à la caisse à ton prochain achat.{suivant ? ` Ou continue jusqu'à ${fcfa(suivant.seuil)} pour gagner ${fcfa(suivant.cadeau)}.` : ""}</span></div>
        : suivant && <div class="bandeau centre">Encore <b>{fcfa(suivant.seuil - c.cumul)}</b> d'achats et tu gagnes {fcfa(suivant.cadeau)} offerts !</div>}
      <div class="fid-paliers">
        {r.paliers.map((p) => {
          const ok = c.cumul >= p.seuil;
          return <div key={p.seuil} class={ok ? "on" : ""}>
            <span>{ok ? "✅" : "🔒"} {fcfa(p.seuil)} d'achats</span>
            <b>{fcfa(p.cadeau)} offerts</b>
          </div>;
        })}
      </div>
      <p class="aide centre">{r.paliers.length > 1 ? "Tu choisis un seul cadeau quand tu veux : prends-le tout de suite, ou attends le palier suivant pour gagner plus. Ensuite ta carte repart à 0 et tu recommences." : "Quand tu prends ton cadeau, ta carte repart à 0 et tu recommences."}</p>
      {c.historique && c.historique.length > 0 && <>
        <h2>Mes derniers passages</h2>
        {c.historique.slice(0, 10).map((h, i) => <div key={i} class="ligne">
          <span class="nomligne">{fmtDate(h.t)}{h.o ? <small style="color:var(--rouge)"> · 🎁 {fcfa(h.o)} offerts</small> : ""}</span>
          <span class="pl">+{fcfa(h.m)}</span>
        </div>)}
      </>}
      <div class="groupe aide" style="margin-top:16px">
        <b>Comment ça marche ?</b><br />
        1. À chaque achat, donne ton numéro à la caisse.<br />
        2. Ton achat s'ajoute ici tout seul.<br />
        3. Garde ce lien : ajoute cette page à l'écran d'accueil de ton téléphone.
      </div>
      <a class="gros" href="#/">Voir le menu</a>
    </main>
  );
}

function App() {
  const route = useRoute();
  const [menu, erreurMenu] = useDoc("config/menu", "ac-menu");
  const [config] = useDoc("config/creneaux", "ac-creneaux");
  const [livraisonCfg] = useDoc("config/livraison", "ac-livraison");
  const [club] = useDoc("config/club", "ac-club-cfg");
  const [paiementCfg] = useDoc("config/paiement", "ac-paiement");
  const [fideliteCfg] = useDoc("config/fidelite", "ac-fidelite-cfg");
  // Carte de fidélité de ce téléphone (gardée dès qu'on ouvre son lien)
  const [carte, setCarte] = useState(() => lire("ac-carte", null));
  const [panier, setPanierBrut] = useState(() => lire("ac-panier", []));
  const [mesCommandes, setMesCommandes] = useState(() => lire("ac-mes-commandes", []));
  const setPanier = (p) => { setPanierBrut(p); ecrire("ac-panier", p); };
  const ajouterCommande = (r) => { const l = [...mesCommandes, { id: r.id, code: r.code, le: Date.now() }].slice(-10); setMesCommandes(l); ecrire("ac-mes-commandes", l); };
  // On prépare l'identifiant anonyme dès l'ouverture, pour gagner du temps au moment de commander.
  useEffect(() => { utilisateur().catch(() => {}); }, []);

  const nb = panier.reduce((s, l) => s + l.qte, 0);
  const total = panier.reduce((s, l) => s + l.prixUnitaire * l.qte, 0);
  const ouvert = prochainsCreneaux(config).length > 0;
  const page = route[0] || "";
  useEffect(() => { if (page === "carte" && route[1] && /^[A-Za-z0-9]{12}$/.test(route[1])) { ecrire("ac-carte", route[1]); setCarte(route[1]); } }, [page, route[1]]);

  let contenu;
  if (page === "suivi" && route[1]) contenu = <PageSuivi id={route[1]} club={club} paiementCfg={paiementCfg} />;
  else if (page === "club") contenu = <PageClub club={club} fideliteCfg={fideliteCfg} />;
  else if (page === "carte") contenu = <PageCarte cle={route[1] || carte} cfg={fideliteCfg} />;
  else if (page === "commandes") contenu = <PageMesCommandes ids={mesCommandes} />;
  else if (!menu) contenu = <main class="vide"><p>{erreurMenu ? "Connexion impossible. Vérifie ta connexion internet." : "Chargement du menu…"}</p></main>;
  else if (page === "panier") contenu = <PagePanier menu={menu} config={config} livraisonCfg={livraisonCfg} paiementCfg={paiementCfg} panier={panier} setPanier={setPanier} ajouterCommande={ajouterCommande} />;
  else if (page === "livraison") contenu = <PageMenu menu={menu} panier={panier} setPanier={setPanier} ouvert={ouvert} livraison={livraisonCfg || { actif: false }} />;
  else contenu = <PageMenu menu={menu} panier={panier} setPanier={setPanier} ouvert={ouvert} />;
  // Arrivé par le lien de livraison : la livraison est choisie d'avance au panier
  useEffect(() => { if (page === "livraison") ecrire("ac-mode", "livraison"); }, [page]);

  return (
    <>
      <Entete nbCommandes={mesCommandes.length} carte={carte} />
      {contenu}
      {nb > 0 && (page === "" || page === "livraison") && (
        <a class="barre" href="#/panier"><span>Voir le panier ({nb})</span><b>{fcfa(total)}</b></a>
      )}
    </>
  );
}

enregistrerSW();
render(<App />, document.getElementById("app"));
