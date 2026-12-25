// Scène 3D : la boîte s'ouvre, les 42 cartes se rangent en sept éventails, on choisit et on retourne.
// L'image n'est recalculée que lorsqu'une chose bouge : au repos, la scène ne consomme rien.
import * as THREE from "./vendor/three.module.min.js";
import { dessinerCarte, dessinerDos, POLICE } from "./cartes.js";

const HAUT = 1.4, PENTE = (57 * Math.PI) / 180, FOCALE = 32, TAN = Math.tan((FOCALE * Math.PI) / 360);
const BOITE = { l: 1.12, h: 1.52, p: 0.46 };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const tourne = (axe, angle) => new THREE.Quaternion().setFromAxisAngle(axe, angle);
const X = V(1), Y = V(0, 1), Z = V(0, 0, 1);
const A_PLAT = tourne(X, -Math.PI / 2);
const doux = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
const pause = () => new Promise((r) => setTimeout(r));

function toile(l, h) { const c = document.createElement("canvas"); c.width = l; c.height = h; return [c, c.getContext("2d")]; }
function texture(c, lissage) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = lissage; return t; }

// Carte à coins arrondis : la face lit une case de l'image de sa famille ; le dos et la tranche partagent l'image du dos
function geometrie(l, h, r, e, [u0, v0, u1, v1]) {
  const bord = [], pos = [], uv = [], nor = [], idx = [];
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sy], c) => {
    for (let i = 0; i <= 4; i++) { const t = ((c + i / 4) * Math.PI) / 2; bord.push([sx * (l / 2 - r) + r * Math.cos(t), sy * (h / 2 - r) + r * Math.sin(t)]); }
  });
  const n = bord.length;
  const point = (x, y, z, u, v, nx, ny, nz) => { pos.push(x, y, z); uv.push(u, v); nor.push(nx, ny, nz); };
  for (const [x, y] of [[0, 0], ...bord]) point(x, y, e, u0 + (x / l + 0.5) * (u1 - u0), v0 + (y / h + 0.5) * (v1 - v0), 0, 0, 1);
  for (let i = 0; i < n; i++) idx.push(0, 1 + i, 1 + ((i + 1) % n));
  const face = idx.length, d = n + 1;
  for (const [x, y] of [[0, 0], ...bord]) point(x, y, -e, 0.5 - x / l, y / h + 0.5, 0, 0, -1);
  for (let i = 0; i < n; i++) idx.push(d, d + 1 + ((i + 1) % n), d + 1 + i);
  const s = 2 * d;
  bord.forEach(([x, y], i) => { const t = ((Math.floor(i / 5) + (i % 5) / 4) * Math.PI) / 2; for (const z of [e, -e]) point(x, y, z, 0.5, 0.012, Math.cos(t), Math.sin(t), 0); });
  for (let i = 0; i < n; i++) { const p = s + 2 * i, q = s + 2 * ((i + 1) % n); idx.push(p, p + 1, q + 1, p, q + 1, q); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx); g.addGroup(0, face, 0); g.addGroup(face, idx.length - face, 1);
  return g;
}

export async function creerScene(hote, { familles, reduit, actions, moteur }) {
  const rendu = moteur ?? new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  rendu.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 2));
  rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFShadowMap;
  const lissage = Math.min(4, rendu.capabilities?.getMaxAnisotropy?.() ?? 1);
  const monde = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOCALE, 1, 0.1, 80);
  monde.add(new THREE.HemisphereLight(0xffffff, 0xf3e8d6, 1.95));
  const lampe = new THREE.DirectionalLight(0xfffaf0, 1.35);
  lampe.position.set(-5, 15, 7); lampe.castShadow = true; lampe.shadow.mapSize.set(1024, 1024); lampe.shadow.radius = 4;
  Object.assign(lampe.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 });
  monde.add(lampe);
  const table = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.22 }));
  table.rotation.x = -Math.PI / 2; table.receiveShadow = true; monde.add(table);
  const voile = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  voile.visible = false; monde.add(voile);

  /* ---- Images : une par famille (6 cartes), dessinées une à une pour ne pas bloquer la page ---- */
  const couleurs = familles.map((x) => x.couleur), papier = (map) => new THREE.MeshLambertMaterial({ map });
  const [cDos, xDos] = toile(400, 560); dessinerDos(xDos, couleurs, 4);
  const matDos = papier(texture(cDos, lissage));
  const cases = [0, 1, 2, 3, 4, 5].map((i) => { const c = i % 3, r = Math.floor(i / 3); return geometrie(1, HAUT, 0.055, 0.006, [c / 3, 1 - (r + 1) / 2, (c + 1) / 3, 1 - r / 2]); });
  const pleine = geometrie(1, HAUT, 0.055, 0.006, [0, 0, 1, 1]);
  const [cNet, xNet] = toile(720, 1008), tNet = texture(cNet, lissage), matNet = papier(tNet);
  const cartes = [], noms = [];
  const [cNoms, xNoms] = toile(512, 7 * 104);
  for (const [f, fam] of familles.entries()) {
    const [c, x] = toile(900, 840);
    fam.cartes.forEach((k, i) => { x.save(); x.translate((i % 3) * 300, Math.floor(i / 3) * 420); dessinerCarte(x, k, fam, 3); x.restore(); });
    const mat = papier(texture(c, lissage));
    fam.cartes.forEach((k, i) => {
      const m = new THREE.Mesh(cases[i], [mat, matDos]); m.castShadow = true; monde.add(m);
      cartes.push({ m, f, i, geo: cases[i], mat, p: V(), q: new THREE.Quaternion(), s: 1, tour: 0, but: null, an: null });
    });
    xNoms.fillStyle = fam.badge; xNoms.fillRect(0, f * 104, 512, 104);
    xNoms.fillStyle = fam.texte; xNoms.textAlign = "center"; xNoms.textBaseline = "middle"; xNoms.font = `54px ${POLICE}`; xNoms.fillText(fam.nom, 256, f * 104 + 55);
    await pause();
  }
  const matNoms = new THREE.MeshBasicMaterial({ map: texture(cNoms, lissage) });
  familles.forEach((_, f) => { const m = new THREE.Mesh(geometrie(1.72, 0.35, 0.17, 0.004, [0, 1 - (f + 1) / 7, 1, 1 - f / 7]), [matNoms, matNoms]); m.quaternion.copy(A_PLAT); m.userData.f = f; m.visible = false; monde.add(m); noms.push(m); });
  let etiquettes = 0; // secondes écoulées depuis l'ouverture ; négatif : étiquettes rangées

  /* ---- La boîte ---- */
  const boite = { g: new THREE.Group(), p: V(), q: new THREE.Quaternion(), s: 1, tour: 0, but: null, an: null };
  const uni = (c) => new THREE.MeshLambertMaterial({ color: c });
  const [cBoite, xBoite] = toile(500, 700); dessinerDos(xBoite, couleurs, 5, true);
  const bleu = uni("#1b5d78"), couvercle = new THREE.Group();
  const corps = new THREE.Mesh(new THREE.BoxGeometry(BOITE.l, BOITE.h, BOITE.p), [bleu, bleu, uni("#a3967f"), bleu, papier(texture(cBoite, lissage)), matDos]);
  const rabat = new THREE.Mesh(new THREE.BoxGeometry(BOITE.l, 0.018, BOITE.p), [bleu, bleu, bleu, uni("#fffdf8"), bleu, bleu]);
  rabat.position.set(0, 0.009, BOITE.p / 2); couvercle.position.set(0, BOITE.h / 2, -BOITE.p / 2);
  couvercle.add(rabat); boite.g.add(corps, couvercle); monde.add(boite.g);
  let ouverture = 0, anRabat = null;

  /* ---- Cadrage : on garde la disposition (4, 3 ou 2 colonnes) qui montre les cartes le plus grand ---- */
  const avant = V(0, -Math.sin(PENTE), -Math.cos(PENTE)), dessus = V(0, Math.cos(PENTE), -Math.sin(PENTE));
  let largeur = 1, hauteur = 1, aspect = 1, places = [], D = 10, colonnes = 4;
  const vise = V(), base = V(), qCam = new THREE.Quaternion();
  const plan = (col) => Array.from({ length: 8 }, (_, i) => {
    const r = Math.floor(i / col), n = Math.min(col, 8 - r * col), rangs = Math.ceil(8 / col);
    return V(((i % col) - (n - 1) / 2) * 2.62, 0, (r - (rangs - 1) / 2) * 2.35);
  });
  function distance(pl) {
    const pts = pl.flatMap((c) => [[-1.2, -0.95], [1.2, -0.95], [-1.2, 1.12], [1.2, 1.12]].map(([x, z]) => V(c.x + x, 0.1, c.z + z)));
    const mesure = (d) => {
      let zc = 0, mx = 0, my = 0;
      for (let k = 0; k < 6; k++) {
        const o = V(0, 0, zc).addScaledVector(avant, -d); let h = -9, b = 9; mx = 0;
        for (const p of pts) { const r = p.clone().sub(o), z = r.dot(avant), y = r.dot(dessus) / (z * TAN); mx = Math.max(mx, Math.abs(r.x) / (z * TAN * aspect)); h = Math.max(h, y); b = Math.min(b, y); }
        my = (h - b) / 2; zc -= ((h + b) / 2) * d * TAN / Math.sin(PENTE);
      }
      return { zc, ok: mx < 0.97 && my < 0.95 };
    };
    let a = 4, b = 60; for (let k = 0; k < 24; k++) { const m = (a + b) / 2; mesure(m).ok ? (b = m) : (a = m); }
    return { d: b, zc: mesure(b).zc };
  }
  function cadrer() {
    largeur = Math.max(1, hote.clientWidth); hauteur = Math.max(1, hote.clientHeight); aspect = largeur / hauteur;
    rendu.setSize(largeur, hauteur, false); camera.aspect = aspect; camera.updateProjectionMatrix();
    const [col, r] = [4, 3, 2].map((c) => [c, distance(plan(c))]).sort((p, q) => p[1].d - q[1].d)[0];
    colonnes = col; places = plan(col); D = r.d; vise.set(0, 0, r.zc); base.copy(vise).addScaledVector(avant, -D);
    camera.position.copy(base); camera.lookAt(vise); qCam.copy(camera.quaternion);
    noms.forEach((m, f) => { const e = col === 2 ? 1.25 : 1; m.scale.set(e, e, 1); m.position.set(places[f].x, 0.02, places[f].z + 0.93); });
    voile.position.copy(ancre(0, 0, 0.7 * D)); voile.quaternion.copy(qCam);
  }
  const ancre = (x, y, prof) => base.clone().addScaledVector(avant, prof).addScaledVector(dessus, y).add(V(x));

  /* ---- Où va chaque carte, selon l'état ---- */
  let etat = { vue: "boite", fam: null, carte: null, vues: new Set() }, survol = null, net = null;
  const poseBoite = (centre) => {
    if (!centre) return { p: V(places[7].x, BOITE.p / 2, places[7].z + 0.05), q: tourne(Y, 0.14).multiply(A_PLAT), s: 1, tour: 0 };
    const prof = 0.62 * D, hv = 2 * prof * TAN, s = Math.min((0.62 * hv) / BOITE.h, (0.55 * hv * aspect) / BOITE.l);
    return { p: ancre(0, -0.1 * hv, prof), q: qCam.clone().multiply(tourne(X, 0.16)).multiply(tourne(Y, -0.42)), s, tour: 0 };
  };
  const dansBoite = (n) => { const b = poseBoite(true); return { p: b.p.add(V(0, 0, (n / 41 - 0.5) * 0.36).applyQuaternion(b.q).multiplyScalar(b.s)), q: b.q, s: b.s * 0.99, tour: 0, boite: true }; };
  const bouche = () => { const b = poseBoite(true); return b.p.add(V(0, 1.75 * b.s, 0).applyQuaternion(b.q)); };
  function surTable({ f, i }) {
    const leve = survol === f && etat.vue === "table", a = (i - 2.5) * (leve ? 0.225 : 0.178), c = places[f];
    return { p: V(c.x + Math.sin(a) * 1.25, 0.012 + i * 0.02 + (leve ? 0.3 : 0), c.z + 1 - Math.cos(a) * 1.25 + (leve ? 0.06 : 0)), q: tourne(Y, -a).multiply(A_PLAT), s: 1, tour: 0, table: true };
  }
  function enMain({ f, i }) {
    const large = aspect > 1.5, prof = 0.56 * D, hv = 2 * prof * TAN, lv = hv * aspect, j = etat.carte, vue = etat.vues.has(f * 6 + i);
    let x, y, l, pr = prof, roulis = 0;
    if (j === null) {
      if (large) { l = Math.min((lv * 0.94) / 6.6, (hv * 0.74) / HAUT); x = (i - 2.5) * l * 1.09; y = -((i - 2.5) ** 2) * 0.008 * hv + 0.03 * hv; roulis = -(i - 2.5) * 0.025; }
      else { l = Math.min((lv * 0.94) / 3.24, (hv * 0.92) / (2 * HAUT * 1.06)); x = ((i % 3) - 1) * l * 1.08; y = (0.5 - Math.floor(i / 3)) * l * HAUT * 1.06; }
      if (survol === i) { pr = prof * 0.95; y += 0.02 * hv; }
    } else if (large) {
      const grand = Math.min((0.95 * hv) / HAUT, lv * 0.42), cote = (lv - grand) / 2, t = (i - j + 6) % 6, droite = t <= 3, n = droite ? 3 : 2, k = droite ? t : 6 - t; // trois cartes à droite, deux à gauche
      if (i === j) { l = grand; x = y = 0; pr = prof * 0.98; }
      else { l = Math.min((0.52 * hv) / HAUT, cote * 0.62); const pas = n > 1 ? Math.min(l * 1.06, (cote * 0.94 - l) / (n - 1)) : 0; x = (droite ? 1 : -1) * (grand / 2 + cote * 0.04 + l / 2 + (k - 1) * pas); y = -0.05 * hv; pr = prof * (1 + 0.006 * k); if (survol === i) y += 0.03 * hv; }
    } else {
      const petit = Math.min((lv * 0.94) / 5.3, (0.2 * hv) / HAUT), reste = hv * 0.95 - petit * HAUT * 1.12;
      if (i === j) { l = Math.min(reste / HAUT, lv * 0.92); x = 0; y = hv * 0.475 - reste / 2; pr = prof * 0.98; }
      else { const k = i < j ? i : i - 1; l = petit; x = (k - 2) * petit * 1.06; y = -hv * 0.475 + (petit * HAUT) / 2; }
    }
    // Position corrigée pour garder la même taille à l'écran quelle que soit la profondeur
    const e = i === j || survol === i ? 1 : pr / prof;
    return { p: ancre(x * e, y * e, pr), q: qCam.clone().multiply(tourne(Z, roulis)), s: l * e, tour: vue ? 0 : Math.PI };
  }
  const pose = (c, n) => (etat.vue === "boite" ? dansBoite(n) : etat.vue === "famille" && c.f === etat.fam ? enMain(c) : surTable(c));

  /* ---- Mouvements ---- */
  function poser(o) { const m = o.m ?? o.g; m.position.copy(o.p); m.quaternion.copy(o.q); if (o.tour) m.quaternion.multiply(tourne(Y, o.tour)); m.scale.setScalar(o.s); }
  function aller(o, but, duree, delai = 0, passage = null) {
    const b = o.but;
    if (b && b.p.distanceToSquared(but.p) < 1e-8 && Math.abs(b.q.dot(but.q)) > 0.999999 && b.s === but.s && b.tour === but.tour) return;
    o.but = but;
    if (reduit || !duree) { o.p.copy(but.p); o.q.copy(but.q); o.s = but.s; o.tour = but.tour; o.an = null; if (o.m) { o.m.visible = !but.boite; o.m.castShadow = !!but.table; } poser(o); return; }
    if (o.m) { o.m.visible = true; o.m.castShadow = !!but.table; }
    o.an = { t: -delai, duree, passage, p: o.p.clone(), q: o.q.clone(), s: o.s, tour: o.tour };
  }
  function avancer(o, dt) {
    const n = o.an; if (!n) return false;
    n.t += dt; if (n.t < 0) return true;
    const u = Math.min(1, n.t / n.duree), k = doux(u), b = o.but;
    if (n.passage) { // sortie ou retour par l'ouverture de la boîte
      const t = b.boite ? 1 - (1 - k) ** 1.2 : k, w = 1 - t;
      o.p.set(0, 0, 0).addScaledVector(n.p, w * w).addScaledVector(n.passage, 2 * w * t).addScaledVector(b.p, t * t);
      const v = b.boite ? Math.min(1, k / 0.6) : Math.max(0, (k - 0.3) / 0.7);
      o.q.slerpQuaternions(n.q, b.q, v); o.s = n.s + (b.s - n.s) * v; o.tour = n.tour + (b.tour - n.tour) * v;
    } else { o.p.lerpVectors(n.p, b.p, k); o.q.slerpQuaternions(n.q, b.q, k); o.s = n.s + (b.s - n.s) * k; o.tour = n.tour + (b.tour - n.tour) * k; }
    if (u === 1) { o.an = null; if (b.boite) o.m.visible = false; }
    poser(o); return true;
  }
  function detailler() { // la carte choisie reçoit une image plus fine
    const n = etat.vue === "famille" && etat.carte !== null ? etat.fam * 6 + etat.carte : null;
    if (n === net) return;
    if (net !== null) { const c = cartes[net]; c.m.geometry = c.geo; c.m.material = [c.mat, matDos]; }
    net = n;
    if (n !== null) { const c = cartes[n]; xNet.clearRect(0, 0, 720, 1008); dessinerCarte(xNet, familles[c.f].cartes[c.i], familles[c.f], 7.2); tNet.needsUpdate = true; c.m.geometry = pleine; c.m.material = [matNet, matDos]; }
  }
  let voileBut = 0;
  function appliquer(raison) {
    const fixe = raison === "taille", sort = raison === "ouvrir", rentre = raison === "ranger", vite = raison === "survol";
    const par = sort || rentre ? bouche() : null;
    detailler();
    cartes.forEach((c, n) => aller(c, pose(c, n), fixe ? 0 : sort ? 0.9 : rentre ? 0.65 : vite ? 0.22 : 0.62, sort ? 0.45 + n * 0.03 : rentre ? 0.4 + (41 - n) * 0.012 : vite ? 0 : c.i * 0.04, par ?? (c.an?.passage && c.an.t <= 0 ? c.an.passage : null)));
    const ferme = etat.vue === "boite";
    aller(boite, poseBoite(ferme), fixe ? 0 : 0.6, sort ? 1.85 : 0);
    boite.g.traverse((o) => { o.castShadow = !ferme; });
    if (fixe || reduit) { ouverture = ferme ? 0 : 1; anRabat = null; }
    else if (sort || rentre) anRabat = { t: rentre ? -1.45 : 0, de: ouverture, a: ferme ? 0 : 1 };
    couvercle.rotation.x = -2.1 * ouverture;
    if (ferme) etiquettes = -1; else if (fixe || reduit) etiquettes = 9; else if (sort) etiquettes = 0;
    nommer();
    voileBut = etat.vue === "famille" ? 0.9 : 0;
    if (fixe || reduit) voile.material.opacity = voileBut;
    voile.visible = voile.material.opacity > 0 || voileBut > 0;
    demander();
  }

  const nommer = () => noms.forEach((m, f) => { m.visible = etiquettes > 1.2 + f * 0.18; });

  /* ---- Boucle : elle s'arrête d'elle-même quand plus rien ne bouge ---- */
  let image = 0, dernier = 0, visible = true;
  const regard = { x: 0, y: 0, vx: 0, vy: 0 };
  const demander = () => { if (!image && visible && !document.hidden) image = requestAnimationFrame(boucle); };
  function boucle(t) {
    image = 0; const dt = Math.min(0.05, Math.max(0.001, (t - dernier) / 1000)); dernier = t;
    let bouge = avancer(boite, dt);
    for (const c of cartes) bouge = avancer(c, dt) || bouge;
    if (anRabat) { anRabat.t += dt; const k = doux(Math.min(1, Math.max(0, anRabat.t / 0.45))); ouverture = anRabat.de + (anRabat.a - anRabat.de) * k; couvercle.rotation.x = -2.1 * ouverture; if (k === 1) anRabat = null; bouge = true; }
    if (etiquettes >= 0 && etiquettes < 3) { etiquettes += dt; nommer(); bouge = true; }
    const ecart = voileBut - voile.material.opacity;
    if (Math.abs(ecart) > 0.004) { voile.material.opacity += ecart * Math.min(1, dt * 9); bouge = true; } else { voile.material.opacity = voileBut; voile.visible = voileBut > 0; }
    const f = Math.min(1, dt * 7), rx = regard.vx - regard.x, ry = regard.vy - regard.y;
    if (Math.abs(rx) + Math.abs(ry) > 0.002) { regard.x += rx * f; regard.y += ry * f; bouge = true; }
    const ampleur = D * (etat.vue === "famille" ? 0.025 : 0.06);
    camera.position.copy(base).addScaledVector(dessus, regard.y * ampleur * 0.6).add(V(regard.x * ampleur)); camera.lookAt(vise);
    rendu.render(monde, camera);
    if (bouge) demander();
  }

  /* ---- Souris et doigt ---- */
  const el = rendu.domElement, rayon = new THREE.Raycaster(), pt = new THREE.Vector2();
  const lire = (e) => { const r = el.getBoundingClientRect(); return pt.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); };
  function touche(e) { // renvoie { f }, { i } ou { boite }
    rayon.setFromCamera(lire(e), camera);
    if (etat.vue === "famille") { const r = rayon.intersectObjects(cartes.filter((c) => c.f === etat.fam).map((c) => c.m), false)[0]; return r ? { i: cartes.find((c) => c.m === r.object).i } : null; }
    const r = rayon.intersectObjects([...(etat.vue === "table" ? [...cartes.map((c) => c.m), ...noms] : []), corps, rabat], false)[0];
    if (!r) return null;
    if (r.object === corps || r.object === rabat) return { boite: true };
    return { f: r.object.userData.f ?? cartes.find((c) => c.m === r.object).f };
  }
  const survoler = (n) => { if (n === survol || cartes.some((c) => c.an?.passage)) return; survol = n; appliquer("survol"); };
  let appui = null;
  el.addEventListener("pointerdown", (e) => { appui = { x: e.clientX, y: e.clientY, glisse: false }; });
  el.addEventListener("pointermove", (e) => {
    if (appui && Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 9) appui.glisse = true;
    if (!reduit && (e.pointerType === "mouse" || appui)) { const p = lire(e); regard.vx = p.x; regard.vy = p.y; demander(); }
    if (e.pointerType === "mouse" && !appui) { const o = touche(e); el.style.cursor = o ? "pointer" : ""; survoler(o ? o.f ?? o.i ?? null : null); }
  });
  const relacher = () => { appui = null; regard.vx = regard.vy = 0; demander(); };
  el.addEventListener("pointerup", (e) => {
    const a = appui; if (!a) return; if (e.pointerType !== "mouse") relacher(); else appui = null;
    const dx = e.clientX - a.x;
    if (a.glisse) { if (etat.vue === "famille" && Math.abs(dx) > 40 && Math.abs(dx) > 1.5 * Math.abs(e.clientY - a.y)) actions.glisser(dx < 0 ? 1 : -1); return; }
    if (e.button) return;
    const o = touche(e);
    if (o?.boite) actions.boite(); else if (o?.f !== undefined) { survol = null; actions.famille(o.f); } else if (o) { survol = null; actions.carte(o.i); } else if (etat.carte !== null) actions.carte(etat.carte);
  });
  el.addEventListener("pointercancel", relacher);
  el.addEventListener("pointerleave", () => { relacher(); survoler(null); });
  el.addEventListener("webglcontextlost", (e) => { e.preventDefault(); visible = false; actions.perdu(); });

  /* ---- Pause hors de l'écran et onglet caché ---- */
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (e.intersectionRatio >= 0.35) actions.enVue(); demander(); }, { threshold: [0, 0.35] }).observe(hote);
  document.addEventListener("visibilitychange", demander);
  new ResizeObserver(() => { if (hote.clientWidth !== largeur || hote.clientHeight !== hauteur) { cadrer(); appliquer("taille"); } }).observe(hote);

  const api = {
    aller(e, raison) { etat = { ...e }; if (raison !== "survol") survol = null; appliquer(raison); },
    survoler, colonnes: () => colonnes,
    theme() { voile.material.color.setStyle(getComputedStyle(document.documentElement).getPropertyValue("--fond").trim() || "#f7f5f0"); demander(); },
    reduire(v) { reduit = v; if (v) { regard.x = regard.y = regard.vx = regard.vy = 0; appliquer("taille"); } },
  };
  cadrer(); api.theme(); appliquer("taille");
  hote.append(el);
  return api;
}
