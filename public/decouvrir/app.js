// Interface : elle marche sans la 3D. Les textes des cartes sont lus dans la page, section « Les 42 cartes ».
import { dessinerCarte, POLICE } from "./cartes.js";

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const creer = (nom, attrs = {}, ...enfants) => { const e = document.createElement(nom); for (const [k, v] of Object.entries(attrs)) k === "class" ? (e.className = v) : e.setAttribute(k, v); e.append(...enfants); return e; };
const mouvement = matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- Thème : clair par défaut, choix retenu ---------- */
const racine = document.documentElement, boutonTheme = $("#theme");
const montrerTheme = () => { const sombre = racine.dataset.theme === "sombre"; boutonTheme.setAttribute("aria-pressed", sombre); $('meta[name="theme-color"]').content = sombre ? "#15191b" : "#f7f5f0"; scene?.theme(); };
let scene = null;
boutonTheme.hidden = false;
boutonTheme.addEventListener("click", () => {
  racine.dataset.theme = racine.dataset.theme === "sombre" ? "clair" : "sombre";
  try { localStorage.setItem("vitrine-7familles-theme", racine.dataset.theme); } catch { /* stockage refusé : le choix vaut pour cette visite */ }
  montrerTheme();
});

/* ---------- Données ---------- */
const familles = $$("#cartes details").map((d) => {
  const st = getComputedStyle(d);
  return {
    id: d.dataset.id, nom: d.dataset.nom, couleur: st.getPropertyValue("--c").trim(), badge: st.getPropertyValue("--b").trim(), texte: st.getPropertyValue("--t").trim(),
    cartes: $$("li", d).map((li, i) => ({ id: li.dataset.id, num: i + 1, nom: $("h4", li).textContent, court: li.dataset.court || $("h4", li).textContent, phrase: $(".phrase", li).textContent, bref: $(".bref", li).innerHTML, lieu: li.dataset.lieu || "", lien: $("a", li).href })),
  };
});
const etat = { vue: mouvement.matches ? "table" : "boite", fam: null, carte: null, vues: new Set() };
let vise = null, touche = false;

/* ---------- Commandes ---------- */
const plateau = $("#plateau"), phrase = $("#phrase"), choixFam = $("#choix-familles"), choixCartes = $("#choix-cartes"), fiche = $("#fiche"), image2d = $("#image2d");
$("#demande").hidden = false; plateau.tabIndex = 0;
for (const [k, v] of [["role", "application"], ["aria-label", "Table de jeu : les sept familles"], ["aria-describedby", "aide"]]) plateau.setAttribute(k, v);
familles.forEach((f, i) => {
  const b = creer("button", { type: "button", class: `puce f-${f.id}`, "aria-pressed": "false" }, creer("span", { class: "pastille", "aria-hidden": "true" }), f.nom, creer("span", { class: "compte" }));
  b.addEventListener("click", () => actions.famille(i)); choixFam.append(b);
});
for (let i = 0; i < 6; i++) { const b = creer("button", { type: "button", class: "puce", "aria-pressed": "false" }); b.addEventListener("click", () => actions.carte(i)); choixCartes.append(b); }
$("#suivante").addEventListener("click", () => actions.suivante());
$("#retour").addEventListener("click", () => changer({ vue: "table", fam: null, carte: null }, etat.vue === "boite" ? "ouvrir" : "choix"));
$("#boite").addEventListener("click", () => actions.boite());

function changer(suite, raison) {
  if (raison !== "auto") touche = true;
  const fermee = etat.vue === "boite";
  Object.assign(etat, suite); vise = null;
  if (etat.carte !== null) etat.vues.add(etat.fam * 6 + etat.carte);
  afficher();
  scene?.aller(etat, fermee && etat.vue !== "boite" ? "ouvrir" : !fermee && etat.vue === "boite" ? "ranger" : "choix");
}
const actions = {
  famille(i) { if (etat.vue !== "famille" || etat.fam !== i) changer({ vue: "famille", fam: i, carte: null }, "choix"); else changer({ carte: null }, "choix"); },
  carte(i) { if (etat.fam === null) return; changer({ carte: etat.carte === i ? null : i }, "choix"); },
  suivante(pas = 1) {
    if (etat.fam === null) return changer({ vue: "famille", fam: 0, carte: 0 }, "choix");
    const n = etat.carte === null ? etat.fam * 6 + (pas > 0 ? 0 : 5) : (etat.fam * 6 + etat.carte + pas + 42) % 42;
    changer({ vue: "famille", fam: Math.floor(n / 6), carte: n % 6 }, "choix");
  },
  glisser(pas) { actions.suivante(pas); },
  boite() { changer({ vue: etat.vue === "boite" ? "table" : "boite", fam: null, carte: null }, "choix"); },
  enVue() { if (scene && !touche && etat.vue === "boite") { touche = true; changer({ vue: "table" }, "auto"); } },
  perdu() { scene = null; plateau.classList.remove("en3d"); $("canvas:not(#image2d)", plateau)?.remove(); sansScene(); },
};

function sansScene() { // pas de 3D : l'image fixe et la carte dessinée à plat prennent le relais
  if (etat.vue === "boite") etat.vue = "table";
  $("#boite").hidden = true; $("#aide").textContent = "Choisissez une famille, puis une carte. La vue 3D n’est pas disponible sur cet appareil."; afficher();
}
const nbVues = (f) => familles[f].cartes.filter((_, i) => etat.vues.has(f * 6 + i)).length;
function afficher() {
  const f = familles[etat.fam], c = f?.cartes[etat.carte];
  $$("button", choixFam).forEach((b, i) => { const n = nbVues(i); b.setAttribute("aria-pressed", i === etat.fam); $(".compte", b).textContent = n ? ` ${n}/6` : ""; });
  choixCartes.hidden = !f; choixCartes.className = f ? `puces f-${f.id}` : "puces"; choixCartes.setAttribute("aria-label", f ? `Cartes de la famille ${f.nom}` : "Cartes");
  if (f) $$("button", choixCartes).forEach((b, i) => { b.replaceChildren(creer("span", { class: "num" }, String(i + 1)), f.cartes[i].court); b.setAttribute("aria-pressed", i === etat.carte); b.classList.toggle("vue", etat.vues.has(etat.fam * 6 + i)); });
  $("#boite").textContent = etat.vue === "boite" ? "Ouvrir la boîte" : "Ranger dans la boîte";

  const complete = f && nbVues(etat.fam) === 6;
  phrase.className = f ? `f-${f.id}` : "";
  if (c) phrase.replaceChildren("Dans la famille ", creer("mark", {}, f.nom), ", je voudrais la carte ", creer("mark", {}, c.court), ".", complete ? " Famille complète !" : "");
  else if (f) phrase.replaceChildren("Dans la famille ", creer("mark", {}, f.nom), ", je voudrais… choisissez une carte.");
  else phrase.textContent = etat.vue === "boite" && touche ? "Les 42 cartes sont dans la boîte." : "Choisissez une famille.";

  fiche.className = c ? `fiche f-${f.id}` : "fiche vide";
  if (c) {
    const bref = creer("p", { class: "bref" }); bref.innerHTML = c.bref; // texte de cette même page
    fiche.replaceChildren(creer("p", { class: "rang" }, `Famille ${f.nom}, carte ${c.num} sur 6`), creer("h3", {}, c.nom), ...(c.lieu ? [creer("p", { class: "lieu" }, c.lieu)] : []), creer("p", { class: "accroche" }, c.phrase), bref, creer("p", {}, creer("a", { href: c.lien }, `Lire la fiche complète : ${c.court}`)));
  } else fiche.replaceChildren(creer("p", {}, f ? "Les cartes sont face cachée. Demandez-en une : elle se retourne et son texte s’affiche ici." : "Le texte de la carte choisie s’affichera ici."));

  image2d.hidden = !!scene || !c;
  if (!image2d.hidden) dessinerCarte(image2d.getContext("2d"), c, f, 5);
}

/* ---------- Clavier dans la scène ---------- */
function viser(n, total) {
  vise = (n + total) % total; scene?.survoler(vise);
  const f = familles[etat.vue === "famille" ? etat.fam : vise];
  phrase.className = `f-${f.id}`;
  phrase.replaceChildren(etat.vue === "famille" ? "Carte visée : " : "Famille visée : ", creer("mark", {}, etat.vue === "famille" ? f.cartes[vise].court : f.nom), ". Entrée pour ", etat.vue === "famille" ? "la retourner." : "l’ouvrir.");
}
plateau.addEventListener("keydown", (e) => {
  if (e.target !== plateau || e.ctrlKey || e.metaKey || e.altKey) return;
  const pas = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 2, ArrowUp: -2 }[e.key];
  if (pas) {
    e.preventDefault();
    if (etat.vue === "boite") return;
    if (etat.vue === "famille" && etat.carte !== null) return changer({ carte: (etat.carte + Math.sign(pas) + 6) % 6 }, "choix");
    const total = etat.vue === "famille" ? 6 : 7, saut = Math.abs(pas) === 1 ? pas : Math.sign(pas) * (etat.vue === "famille" ? 3 : scene?.colonnes() ?? 1);
    viser(vise === null ? (pas > 0 ? 0 : total - 1) : vise + saut, total);
  } else if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    if (etat.vue === "boite") actions.boite(); else if (etat.vue === "table") actions.famille(vise ?? 0); else actions.carte(etat.carte ?? vise ?? 0);
  } else if (e.key === "Escape" && etat.vue === "famille") { e.preventDefault(); changer(etat.carte !== null ? { carte: null } : { vue: "table", fam: null }, "choix"); }
});
plateau.addEventListener("blur", () => { if (vise !== null) { vise = null; scene?.survoler(null); afficher(); } });

/* ---------- Quiz : cinq questions reprises du site ---------- */
const source = $$("#questions > li").map((li) => ({ carte: li.dataset.carte, q: $(".q", li).textContent, juste: $("details p", li).textContent, choix: li.dataset.choix.split("|") }));
const zone = $("#quiz-jeu"); let rang = 0, points = 0;
$("#questions").hidden = true; zone.hidden = false;
function montrerCarte(id) {
  const f = familles.findIndex((x) => x.cartes.some((c) => c.id === id)), c = familles[f].cartes.findIndex((x) => x.id === id);
  changer({ vue: "famille", fam: f, carte: c }, "choix");
  plateau.scrollIntoView({ behavior: mouvement.matches ? "auto" : "smooth", block: "start" }); plateau.focus({ preventScroll: true });
}
function question(focus) {
  if (rang === source.length) {
    const titre = creer("h3", { tabindex: "-1" }, `${points} bonne${points > 1 ? "s" : ""} réponse${points > 1 ? "s" : ""} sur ${source.length}`), encore = creer("button", { type: "button", class: "bouton second" }, "Recommencer");
    encore.addEventListener("click", () => { rang = points = 0; question(true); });
    zone.replaceChildren(titre, creer("p", {}, "Le quiz du site pioche dans 84 questions, deux par carte."), creer("div", { class: "actions" }, creer("a", { class: "bouton", href: "https://jul1n.github.io/7familles/" }, "Essayer le vrai quiz"), encore));
    return titre.focus();
  }
  const d = source[rang], titre = creer("h3", { tabindex: "-1" }, d.q), retour = creer("div", { class: "retour", role: "status" }), suite = creer("div", { class: "actions" }), liste = creer("div", { class: "reponses", role: "group", "aria-label": "Réponses" });
  for (const r of d.choix) {
    const b = creer("button", { type: "button" }, r);
    b.addEventListener("click", () => {
      if (liste.dataset.fini) return; liste.dataset.fini = "1";
      const ok = r === d.juste; points += ok;
      for (const x of liste.children) { x.setAttribute("aria-disabled", "true"); if (x.textContent === d.juste) { x.classList.add("juste"); x.append(creer("span", {}, "Bonne réponse")); } else if (x === b) { x.classList.add("faux"); x.append(creer("span", {}, "Votre réponse")); } }
      retour.textContent = ok ? "Bonne réponse." : `La bonne réponse était : ${d.juste}.`;
      const suivant = creer("button", { type: "button", class: "bouton" }, rang + 1 < source.length ? "Question suivante" : "Voir le résultat"), voir = creer("button", { type: "button", class: "bouton second" }, "Voir la carte");
      suivant.addEventListener("click", () => { rang++; question(true); }); voir.addEventListener("click", () => montrerCarte(d.carte));
      suite.append(suivant, voir);
    });
    liste.append(b);
  }
  zone.replaceChildren(creer("p", { class: "rang" }, `Question ${rang + 1} sur ${source.length}`), titre, liste, retour, suite);
  if (focus) titre.focus();
}
question(false); afficher(); montrerTheme();

/* ---------- La 3D arrive après le texte, quand la scène approche de l'écran ---------- */
async function lancer() {
  try {
    if (!document.createElement("canvas").getContext("webgl2")) return sansScene(); // pas de WebGL : inutile de charger Three.js
    await Promise.race([document.fonts.load(`20px ${POLICE}`, "Aé"), new Promise((r) => setTimeout(r, 2500))]);
    afficher();
    const { creerScene } = await import("./scene.js");
    const s = await creerScene(plateau, { familles, reduit: mouvement.matches, actions });
    scene = s; plateau.classList.add("en3d");
    s.aller(etat, "taille"); afficher();
    mouvement.addEventListener("change", () => scene?.reduire(mouvement.matches));
    const r = plateau.getBoundingClientRect(); if (Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) >= 0.35 * r.height) actions.enVue();
  } catch (e) { console.warn("Scène 3D indisponible, la version simple reste en place.", e); sansScene(); }
}
const guet = new IntersectionObserver(([e]) => { if (e.isIntersecting) { guet.disconnect(); (window.requestIdleCallback ?? setTimeout)(lancer); } }, { rootMargin: "300px" });
if (document.readyState === "complete") guet.observe(plateau); else addEventListener("load", () => guet.observe(plateau));
