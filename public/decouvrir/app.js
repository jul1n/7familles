// Page : la partie, la fiche et le quiz marchent sans la 3D ; la scène vient ensuite montrer la même chose.
import { Partie, famille } from "./partie.js";
const $ = (q, o = document) => o.querySelector(q), $$ = (q, o = document) => [...o.querySelectorAll(q)];
const el = (t, a = {}, ...e) => { const n = document.createElement(t); for (const [k, v] of Object.entries(a)) k.startsWith("on") ? n.addEventListener(k.slice(2), v) : n.setAttribute(k, v); n.append(...e); return n; };
const racine = document.documentElement, mouv = matchMedia("(prefers-reduced-motion: reduce)"), site = "../";
racine.classList.add("js");

/* ---------- Les textes sont lus dans la liste des 42 cartes, plus bas dans la page ---------- */
const familles = $$("#cartes details").map((d) => ({ id: d.dataset.id, nom: d.dataset.nom, texte: $("summary span", d).textContent }));
const cartes = $$("#cartes li").map((l, k) => ({ k, id: l.dataset.id, titre: $("h4", l).textContent, court: l.dataset.court ?? $("h4", l).textContent, lieu: l.dataset.lieu ?? "", phrase: $(".phrase", l).textContent, bref: $(".bref", l), f: Math.floor(k / 6) }));
const image = (k, c = "carte") => el("span", { class: c, style: `--f:url(cartes-${Math.floor(k / 6) + 1}.webp);--c:${k % 6 % 3};--r:${Math.floor(k % 6 / 3)}` });

/* ---------- Thème ---------- */
const CLE = "vitrine-7familles-theme", bTheme = $("#theme");
const montrerTheme = () => { const s = racine.dataset.theme === "sombre"; bTheme.setAttribute("aria-pressed", s); $('meta[name="theme-color"]').content = s ? "#10134f" : "#ffc83d"; };
bTheme.hidden = false; bTheme.addEventListener("click", () => { racine.dataset.theme = racine.dataset.theme === "sombre" ? "clair" : "sombre"; try { localStorage.setItem(CLE, racine.dataset.theme); } catch { /* choix non retenu */ } montrerTheme(); }); montrerTheme();

/* ---------- La partie ---------- */
let scene = null, partie = new Partie(), fam = null, demande = null, vue = null, occupe = false;
const barre = $("#barre"), phrase = $("#phrase"), dit = $("#dit"), choix = $("#choix"), main2d = $("#main2d");
$("#jeu").hidden = false; $("#score").hidden = false;
const nomF = (f) => familles[f].nom, laCarte = (k) => `la carte ${cartes[k].court}`;
const pose = (l, qui) => l.map((f) => ` ${qui} la famille ${nomF(f)} complète !`).join("");
const bouton = (texte, onclick, cl = "") => el("button", { type: "button", class: `jeton ${cl}`, onclick }, texte);

function tourPage() { // la page demande ; à vous de répondre
  if (partie.finie || partie.tour !== "page") return;
  if (!partie.preparer()) return partie.passer();
  if (partie.finie) return;
  demande = partie.choixPage(); fam = null;
}
function suite(message) {
  fam = null; demande = null;
  if (!partie.finie) { if (partie.tour === "moi" && !partie.preparer()) partie.passer(); if (partie.tour === "page") tourPage(); if (partie.tour === "moi" && !partie.finie) partie.preparer(); }
  dit.textContent = message; montrer();
}
function choisirFamille(f) { if (partie.tour !== "moi" || partie.voulue !== null || partie.finie || occupe) return; fam = f; dit.textContent = ""; montrer(); }
function demander(k) {
  const r = partie.demander(k);
  if (r.donnee) return suite(`La page vous donne ${laCarte(k)}.${pose(r.faites, "Vous posez")} Rejouez.`);
  if (partie.voulue === null) return suite(`La page n’a pas ${laCarte(k)}, et la pioche est vide.`);
  dit.textContent = ""; montrer();
}
function piocher() {
  if (partie.tour !== "moi" || partie.voulue === null || occupe) return;
  const r = partie.piocher();
  suite(r.bonne ? `Bonne pioche : ${laCarte(r.carte)} !${pose(r.faites, "Vous posez")} Rejouez.` : `Vous piochez ${laCarte(r.carte)}.${pose(r.faites, "Vous posez")}`);
}
function repondre() {
  const k = demande, r = partie.demander(k);
  if (r.donnee) return suite(`Vous donnez ${laCarte(k)}.${pose(r.faites, "La page pose")} Elle rejoue.`);
  if (partie.voulue === null) return suite("La page passe : la pioche est vide.");
  const p = partie.piocher();
  suite(p.bonne ? `Bonne pioche pour la page !${pose(p.faites, "Elle pose")} Elle rejoue.` : `La page pioche et garde sa carte.${pose(p.faites, "Elle pose")}`);
}
function montrer(options) {
  const focus = choix.contains(document.activeElement), b = [];
  if (vue !== null) { phrase.textContent = cartes[vue].titre; dit.textContent = "Faites glisser la carte pour la tourner."; b.push(bouton("Retourner", () => scene.retourner(), "fort"), bouton("Lire sa fiche", () => { const k = vue; voir(null); ouvrirFiche(k); }), bouton("Reposer", () => voir(null))); }
  else if (partie.finie) {
    const [m, p] = [partie.posees.moi.length, partie.posees.page.length];
    phrase.textContent = m > p ? `Gagné, ${m} familles à ${p} !` : `La page gagne, ${p} familles à ${m}.`; b.push(bouton("Battre les cartes", rebattre, "fort"));
  } else if (demande !== null) {
    phrase.replaceChildren("La page : « Dans la famille ", el("b", {}, nomF(famille(demande))), ", je voudrais ", el("b", {}, cartes[demande].court), ". »");
    b.push(partie.mains.moi.includes(demande) ? bouton(`Donner ${cartes[demande].court}`, repondre, "fort") : bouton("Je ne l’ai pas : pioche !", repondre, "fort"));
  } else if (partie.voulue !== null) { phrase.textContent = `La page n’a pas ${laCarte(partie.voulue)}. Pioche !`; b.push(bouton("Piocher une carte", piocher, "fort")); }
  else if (fam === null) { phrase.textContent = "À vous : touchez une carte de votre main."; for (const f of partie.familles("moi")) b.push(bouton(nomF(f), () => choisirFamille(f), `f${f}`)); }
  else {
    phrase.replaceChildren("« Dans la famille ", el("b", {}, nomF(fam)), ", je voudrais… »");
    for (const k of partie.manquantes("moi", fam)) b.push(bouton(cartes[k].court, () => demander(k), `f${fam}`));
    if (scene) b.push(bouton("Regarder ma carte", () => voir(partie.mains.moi.find((k) => famille(k) === fam)), "discret"));
    b.push(bouton("Autre famille", () => { fam = null; montrer(); }, "discret"));
  }
  choix.replaceChildren(...b); if (focus) choix.firstElementChild?.focus({ preventScroll: true });
  $("#score").replaceChildren(el("span", {}, "Vous ", el("b", {}, String(partie.posees.moi.length))), el("span", {}, "La page ", el("b", {}, String(partie.posees.page.length))), el("span", {}, "Pioche ", el("b", {}, String(partie.pioche.length))));
  if (scene) scene.montrer(partie, fam ?? (demande !== null && partie.mains.moi.includes(demande) ? famille(demande) : null), options);
  else main2d.replaceChildren(...partie.mains.moi.map((k, i) => { const n = image(k); n.style.setProperty("--i", i - (partie.mains.moi.length - 1) / 2); if (fam === famille(k)) n.classList.add("levee"); return n; }));
}
async function rebattre() {
  if (occupe) return; occupe = true; if (vue !== null) voir(null);
  if (scene) await scene.battre(); partie = new Partie(); fam = demande = null; occupe = false; dit.textContent = "Sept cartes chacun. La page a distribué, vous commencez."; montrer({ pas: 70 });
}
function voir(k) { vue = k; if (k === null) fam = null; dit.textContent = ""; scene.voir(k); montrer(); }
$("#battre").addEventListener("click", rebattre); $("#battre").hidden = false;
addEventListener("keydown", (e) => { if (e.key !== "Escape") return; if (vue !== null) voir(null); else if (fam !== null) { fam = null; montrer(); } });

/* ---------- La fiche de la carte choisie ---------- */
let courante = 38, son = null;
const fiche = $("#fiche"), sel = $("#quelle"), ecouter = $("#ecouter"), imgFiche = $("#image-fiche");
for (const [f, x] of familles.entries()) sel.append(el("optgroup", { label: x.nom }, ...cartes.slice(f * 6, f * 6 + 6).map((c) => el("option", { value: c.k }, c.titre))));
$("#outils-fiche").hidden = false; sel.value = courante;
function taire() { if (son) { son.pause(); son = null; } ecouter.textContent = "Écouter la narration"; ecouter.setAttribute("aria-pressed", "false"); }
function changer(k) {
  k = (k + 42) % 42; courante = k; sel.value = k; taire(); const c = cartes[k];
  $("h2", fiche).textContent = c.titre; $("#f-lieu").textContent = [`Famille ${nomF(c.f)}`, c.lieu].filter(Boolean).join(", "); $("#f-phrase").textContent = c.phrase; $("#f-bref").replaceChildren(...[...c.bref.childNodes].map((n) => n.cloneNode(true)));
  $("#f-lien").href = `${site}carte/${c.id}/`; if (!racine.classList.contains("anime")) imgFiche.src = `${site}cards/${c.id}.webp`; scene?.choisir(k);
}
sel.addEventListener("change", () => changer(+sel.value)); $("#avant").addEventListener("click", () => changer(courante - 1)); $("#apres").addEventListener("click", () => changer(courante + 1));
$("#tourner").addEventListener("click", () => { if (racine.classList.contains("anime")) return scene.retourner(); const d = /card-back/.test(imgFiche.src); imgFiche.src = d ? `${site}cards/${cartes[courante].id}.webp` : `${site}cards/card-back.webp`; });
ecouter.addEventListener("click", async () => {
  if (son) return taire(); const a = son = new Audio(`${site}audio/${cartes[courante].id}.mp3`); ecouter.textContent = "Arrêter la narration"; ecouter.setAttribute("aria-pressed", "true"); a.addEventListener("ended", taire);
  try { await a.play(); } catch { if (son === a) { taire(); ecouter.textContent = "Narration indisponible, réessayer"; } }
});
const recit = $("#recit");
function ouvrirFiche(k) { changer(k); if (racine.classList.contains("anime")) scrollTo({ top: recit.offsetTop + $("#scene").clientHeight * 4.15, behavior: "smooth" }); else fiche.scrollIntoView({ behavior: mouv.matches ? "auto" : "smooth" }); }
for (const a of $$("#rangees a")) a.addEventListener("click", (e) => { if (e.ctrlKey || e.metaKey) return; e.preventDefault(); ouvrirFiche(+a.dataset.k); });
for (const l of $$("#cartes li")) { const k = cartes.findIndex((c) => c.id === l.dataset.id); l.append(el("button", { type: "button", class: "lien", onclick: () => ouvrirFiche(k), "aria-label": `Prendre la carte ${cartes[k].court}` }, "Prendre cette carte")); }

/* ---------- Le quiz : la carte se retourne quand on a répondu ---------- */
const zone = $("#quiz-jeu"), source = $$("#questions li").map((l) => ({ k: cartes.findIndex((c) => c.id === l.dataset.carte), choix: l.dataset.choix.split("|"), q: $(".q", l).textContent, juste: $("details p", l).textContent }));
zone.hidden = false; $("#questions").hidden = true; let rang = 0, points = 0;
function question(focus) {
  if (rang === source.length) {
    const t = el("h3", { tabindex: "-1" }, `${points} bonne${points > 1 ? "s" : ""} réponse${points > 1 ? "s" : ""} sur ${source.length}`);
    zone.replaceChildren(el("div", { class: "gagnees" }, ...source.map((d) => image(d.k))), el("div", {}, t, el("p", {}, "Le quiz du site pioche dans 84 questions, deux par carte."), el("div", { class: "actions" }, el("a", { class: "bouton", href: site }, "Continuer sur le site"), el("button", { type: "button", class: "bouton second", onclick: () => { rang = points = 0; question(true); } }, "Recommencer")))); return t.focus();
  }
  const d = source[rang], t = el("h3", { tabindex: "-1" }, d.q), r = el("p", { class: "retour", role: "status" }), a = el("div", { class: "actions" }), l = el("div", { class: "reponses", role: "group", "aria-label": "Réponses" }), v = el("div", { class: "volte", "aria-hidden": "true" }, el("span", { class: "verso" }), image(d.k, "carte recto"));
  for (const x of d.choix) l.append(el("button", { type: "button", onclick(e) {
    if (l.dataset.fini) return; l.dataset.fini = 1; const ok = x === d.juste; points += ok; v.classList.add("vue");
    for (const b of l.children) { b.setAttribute("aria-disabled", "true"); const j = b.textContent === d.juste; if (j) { b.classList.add("juste"); b.append(el("span", {}, "Bonne réponse")); } else if (b === e.currentTarget) { b.classList.add("faux"); b.append(el("span", {}, "Votre réponse")); } }
    r.textContent = ok ? "Bien joué." : `La bonne réponse était : ${d.juste}.`;
    a.append(el("button", { type: "button", class: "bouton", onclick: () => { rang++; question(true); } }, rang + 1 < source.length ? "Question suivante" : "Voir le résultat"), el("button", { type: "button", class: "bouton second", onclick: () => ouvrirFiche(d.k) }, "Prendre la carte"));
  } }, x));
  zone.replaceChildren(v, el("div", {}, el("p", { class: "rang" }, `Question ${rang + 1} sur ${source.length}`), t, l, r, a)); if (focus) t.focus({ preventScroll: true });
}
question(false); montrer(); changer(courante);

/* ---------- La 3D et le récit au défilement ---------- */
const hote = $("#scene");
function avancer() { scene?.defiler((scrollY - recit.offsetTop) / hote.clientHeight); }
function mode() { racine.classList.toggle("anime", !!scene && !mouv.matches); scene?.calmer(mouv.matches); scene?.figer(mouv.matches); mesurer(); avancer(); if (!racine.classList.contains("anime")) imgFiche.src = `${site}cards/${cartes[courante].id}.webp`; }
function mesurer() { if (!scene) return; const h = hote.getBoundingClientRect(), r = recit.getBoundingClientRect(); scene.zones(Math.min(barre.offsetTop, h.height), $("#titre").dataset.sous ? 0 : $("#accueil .haut").offsetTop + $("#accueil .haut").offsetHeight); }
async function lancer() {
  try {
    if (!document.createElement("canvas").getContext("webgl2")) return;
    const { creerScene } = await import("./scene.js");
    scene = await creerScene(hote, { ids: cartes.map((c) => c.id), calme: mouv.matches,
      surFamille: (k) => { if (demande !== null && k === demande) return repondre(); if (fam === famille(k)) return voir(k); choisirFamille(famille(k)); }, surPioche: piocher, surVue() {}, surChoix: ouvrirFiche });
    racine.classList.add("en3d"); mode(); if (courante !== 38) scene.choisir(courante);
    addEventListener("scroll", avancer, { passive: true }); addEventListener("resize", () => { mesurer(); avancer(); }); new ResizeObserver(mesurer).observe(barre); mouv.addEventListener("change", mode);
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); scene.preparer(); } }).observe($("#e-familles"));
    montrer({ delai: 250, pas: 80 }); window.table7 = { scene, etat: () => ({ ...scene.etat(), moi: partie.mains.moi, tour: partie.tour, fam, demande, voulue: partie.voulue }) };
  } catch (e) { console.warn("Scène 3D indisponible, la version simple reste en place.", e); scene = null; racine.classList.remove("en3d", "anime"); montrer(); }
}
if (document.readyState === "complete") lancer(); else addEventListener("load", lancer);
