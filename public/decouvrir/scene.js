// La table de jeu en 3D, avec les vraies images des 42 cartes et de la boîte.
// Chaque carte a une seule règle : sa place « voulue » dépend de la partie et de l'avancée du défilement ;
// ce qui change de place y va en douceur. L'image n'est recalculée que si quelque chose bouge.
import * as THREE from "./vendor/three.module.min.js";

const H = 1144 / 801, FOC = 32, TAN = Math.tan((FOC * Math.PI) / 360), RAD = Math.PI / 180;
const B = { l: 1.09, h: 1.55, p: 0.3 };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const X = V(1), Y = V(0, 1), Z = V(0, 0, 1);
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const doux = (x) => { x = borne(x); return x * x * x * (x * (6 * x - 15) + 10); };
const mel = (a, b, t) => a + (b - a) * t;
const A_PLAT = Q().setFromAxisAngle(X, -Math.PI / 2), DOS = Q().setFromAxisAngle(Y, Math.PI);

function geoCarte(u0, v0, u1, v1) {
  const r = 0.055, e = 0.0035, bord = [], pos = [], uv = [], nor = [], idx = [];
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sy], c) => { for (let i = 0; i <= 5; i++) { const t = ((c + i / 5) * Math.PI) / 2; bord.push([sx * (0.5 - r) + r * Math.cos(t), sy * (H / 2 - r) + r * Math.sin(t)]); } });
  const n = bord.length, pt = (x, y, z, u, v, nz) => { pos.push(x, y, z); uv.push(u, v); nor.push(0, 0, nz); };
  for (const [x, y] of [[0, 0], ...bord]) pt(x, y, e, mel(u0, u1, x + 0.5), mel(v0, v1, y / H + 0.5), 1);
  for (let i = 0; i < n; i++) idx.push(0, 1 + i, 1 + ((i + 1) % n));
  const face = idx.length, d = n + 1;
  for (const [x, y] of [[0, 0], ...bord]) pt(x, y, -e, 0.5 - x, y / H + 0.5, -1);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(d, d + 1 + j, d + 1 + i, 1 + i, d + 1 + i, d + 1 + j, 1 + i, d + 1 + j, 1 + j); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx); g.addGroup(0, face, 0); g.addGroup(face, idx.length - face, 1);
  return g;
}

export async function creerScene(hote, { ids, calme, surFamille, surPioche, surVue, surChoix }) {
  const rendu = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  rendu.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFShadowMap;
  const lis = Math.min(8, rendu.capabilities.getMaxAnisotropy());
  const charge = async (u) => { const t = await new THREE.TextureLoader().setCrossOrigin(undefined).loadAsync(u); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = lis; return t; };
  const [dos, ...reste] = await Promise.all(["dos.webp", ...[1, 2, 3, 4, 5, 6, 7].map((i) => `cartes-${i}.webp`), ...["front", "back", "left", "right", "top"].map((n) => `boite-${n}.webp`)].map(charge));
  const planches = reste.slice(0, 7), tb = reste.slice(7);
  const mat = (o) => new THREE.MeshLambertMaterial(o);
  const monde = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOC, 1, 0.1, 90);
  monde.add(new THREE.HemisphereLight(0xffffff, 0xfff1d8, 2.25));
  const soleil = new THREE.DirectionalLight(0xffffff, 1.15); soleil.position.set(-5, 14, 6); soleil.castShadow = true;
  soleil.shadow.mapSize.set(2048, 2048); soleil.shadow.radius = 5; soleil.shadow.bias = -0.0008;
  Object.assign(soleil.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 40 }); monde.add(soleil);
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.26, color: 0x3a1d00 }));
  sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; monde.add(sol);

  /* Cartes */
  const matDos = mat({ map: dos }), matF = planches.map((map) => mat({ map })), pleine = geoCarte(0, 0, 1, 1);
  const cases = [0, 1, 2, 3, 4, 5].map((i) => { const c = i % 3, r = Math.floor(i / 3); return geoCarte(c / 3, 1 - (r + 1) / 2, (c + 1) / 3, 1 - r / 2); });
  const cartes = ids.map((id, k) => {
    const m = new THREE.Mesh(cases[k % 6], [matF[Math.floor(k / 6)], matDos]); m.castShadow = true; m.userData.k = k; monde.add(m);
    return { k, m, id, zone: "pioche", rang: k, n: 42, sel: false, p: V(), q: Q(), s: 1, dp: V(), dq: Q(), ds: 1, t0: -1, dur: 0, arc: 0, ordre: (k * 17) % 42, nette: false };
  });
  async function nette(c) { // image pleine définition du jeu, chargée seulement pour la carte regardée
    if (c.nette) return; c.nette = true;
    try {
      const im = new Image(); im.src = `../cards/${c.id}.webp`; await im.decode();
      const t = document.createElement("canvas"); t.width = im.naturalWidth; t.height = im.naturalHeight;
      const x = t.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, t.width, t.height); x.drawImage(im, 0, 0);
      const tx = new THREE.CanvasTexture(t); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = lis;
      c.m.geometry = pleine; c.m.material = [mat({ map: tx }), matDos]; bouger();
    } catch { c.nette = false; }
  }

  /* Boîte : cinq côtés et un couvercle à charnière, avec les images des faces de la vraie boîte */
  const boite = new THREE.Group(), couv = new THREE.Group(), carton = mat({ color: 0xf4efe2 }), bleu = mat({ color: 0x3fc3f5 }), [tf, tk, tl, tr, tt] = tb.map((map) => mat({ map })), e = 0.012;
  const pan = (l, h, p, m, x, y, z, ou = boite) => { const o = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), m); o.position.set(x, y, z); o.castShadow = true; ou.add(o); return o; };
  const w = carton;
  pan(B.l, B.h, e, [w, w, w, w, tf, w], 0, 0, B.p / 2); pan(B.l, B.h, e, [w, w, w, w, w, tk], 0, 0, -B.p / 2);
  pan(e, B.h, B.p, [w, tl, w, w, w, w], -B.l / 2, 0, 0); pan(e, B.h, B.p, [tr, w, w, w, w, w], B.l / 2, 0, 0); pan(B.l, e, B.p, bleu, 0, -B.h / 2, 0);
  couv.position.set(0, B.h / 2, -B.p / 2); boite.add(couv); pan(B.l + 0.01, e, B.p, [w, w, tt, w, w, w], 0, e / 2, B.p / 2, couv); pan(B.l - 0.03, 0.2, e, w, 0, -0.1, B.p - 0.01, couv);
  monde.add(boite);

  /* Caméras : table de jeu, boîte vue de face, table vue de haut */
  let L = 1, HT = 1, asp = 1, D0 = 13, etroit = false, bas = 700, haut = 120, sV = 0, s = 0, fixe = calme, vue = null, choisie = 38, survol = -1, poigne = null, dep = null;
  const etatsCam = [];
  const quatCam = (pit) => Q().setFromAxisAngle(X, -pit);
  const posCam = (c) => V(c.x, c.y + Math.sin(c.pit) * c.D, Math.cos(c.pit) * c.D);
  // Point de l'écran (pixels) -> place tenue face à la caméra c, à la largeur voulue
  function tenu(c, x, y, large, rot = 0, i = 0) {
    const d = HT / (2 * large * TAN) - i * 0.02, q = quatCam(c.pit);
    const p = V((x / L * 2 - 1) * TAN * asp * d, (1 - y / HT * 2) * TAN * d, -d).applyQuaternion(q).add(posCam(c));
    return { p, q: q.multiply(Q().setFromAxisAngle(Z, rot)), s: 1 };
  }
  // … ou place posée à plat sur la table, à la hauteur h
  function pose(c, x, y, large, h, rot = 0) {
    const o = posCam(c), r = V((x / L * 2 - 1) * TAN * asp, (1 - y / HT * 2) * TAN, -1).applyQuaternion(quatCam(c.pit)), t = (h - o.y) / r.y;
    return { p: o.addScaledVector(r, t), q: Q().setFromAxisAngle(Y, rot).multiply(A_PLAT), s: (large * 2 * t * TAN) / HT };
  }
  const largeurs = () => {
    const main = etroit ? Math.min(92, L * 0.25) : Math.min(180, HT * 0.185), page = etroit ? 54 : Math.min(104, HT * 0.115);
    return { main, page, pile: etroit ? 66 : Math.min(112, HT * 0.115), fam: etroit ? 34 : 62 };
  };
  const reperes = () => { const g = largeurs(), yMain = bas - g.main * H * 0.5 - (etroit ? 14 : 48), yPage = haut + g.page * H * (etroit ? 0.5 : 0.36); return { yMain, yPage, yPile: (yPage + g.page * H * 0.5 + yMain - g.main * H * 0.5) / 2 }; };
  function eventail(c) { // place dans la main du visiteur
    const g = largeurs(), pas = Math.min(g.main * 0.74, (L * (etroit ? 0.96 : 0.8) - g.main) / Math.max(1, c.n - 1)), i = c.rang - (c.n - 1) / 2, a = i * Math.min(3.4, 26 / c.n);
    return { x: L / 2 + i * pas, y: reperes().yMain + (1 - Math.cos(a * RAD)) * g.main * 6 + (etroit ? 4 : 0), a: -a * RAD, l: g.main, pas };
  }
  function placeJeu(c) {
    const C = etatsCam[0], g = largeurs(), r = reperes();
    if (c.k === vue) { const l = Math.min(L * 0.72, (bas - 80) / H * 0.96, 460), v = tenu(C, L / 2, (bas + 70) / 2, l, 0); return tourner(v); }
    if (c.zone === "main") {
      const v = eventail(c), leve = c.k === survol ? 30 : 0;
      if (dep?.k === c.k && dep.glisse) return tenu(C, dep.x, dep.y, v.l * 1.05, borne(dep.vx * 0.02, -0.4, 0.4), 60);
      return tenu(C, v.x, v.y - leve - (c.sel ? (etroit ? 16 : 34) : 0), v.l, v.a, c.rang + (c.k === survol ? 0.6 : 0));
    }
    if (c.zone === "page") { const i = c.rang - (c.n - 1) / 2, pas = Math.min(g.page * 0.52, L * (etroit ? 0.5 : 0.36) / Math.max(1, c.n - 1)), v = tenu(C, L / 2 + i * pas, r.yPage - Math.abs(i) * (etroit ? 0.8 : 1.6), g.page, i * 0.045, c.rang); v.q.multiply(DOS); return v; }
    if (c.zone === "pioche") { const v = pose(C, L / 2, r.yPile, g.pile, 0.01 + c.rang * 0.011, (((c.k * 7) % 11) - 5) * 0.012); v.q.multiply(DOS); return v; }
    if (c.zone === "tas") { const v = pose(C, L / 2 + c.cote * g.pile * 0.85, r.yPile, g.pile, 0.02 + c.rang * 0.02, c.cote * 0.12); v.q.multiply(DOS); return v; }
    const moi = c.zone === "poseMoi", i = c.k % 6, bord = etroit ? 26 : 70, d = c.rangF * (etroit ? 9 : 34); // familles complètes, posées face visible
    return pose(C, moi ? bord + i * (etroit ? 8 : 19) : L - bord - (5 - i) * (etroit ? 8 : 19), (etroit ? r.yPile - 34 : HT * 0.56) + d, g.fam, 0.02 + c.rangF * 0.06 + i * 0.01, 0);
  }
  const tour = { x: 0, y: 0, vx: 0, vy: 0, tenu: false }, tourB = { y: 0, vy: 0, tenu: false };
  const tourner = (v) => { v.q.multiply(Q().setFromAxisAngle(Y, tour.y)).multiply(Q().setFromAxisAngle(X, tour.x)); return v; };

  /* Colonnes par famille, comme à la réussite */
  function placeFamille(c) {
    const C = etatsCam[2], f = Math.floor(c.k / 6), i = c.k % 6; let x, y, l;
    if (etroit) { const r = f < 4 ? 0 : 1, n = r ? 3 : 4, j = r ? f - 4 : f, h = (HT - 226) / 2; l = Math.min(L / 4 - 8, (h - 20) / (H + 5 * 0.29)); x = L / 2 + (j - (n - 1) / 2) * (l + 8); y = 214 + r * h + l * H / 2 + i * l * 0.29; }
    else { const g = L * 0.31, dispo = HT - 170; l = Math.min((L * 0.97 - g) / 7 - 10, dispo / (H + 5 * 0.36)); const st = borne((dispo - l * H) / (5 * l), 0.3, 0.6), w7 = 7 * (l + 10); x = g + (L * 0.97 - g - w7) / 2 + (f + 0.5) * (l + 10); y = (HT - l * (H + 5 * st)) / 2 + 26 + l * H / 2 + i * l * st; }
    const v = pose(C, x, y, l, 0.012 + i * 0.03, 0);
    if (c.k === survol && s > 2.3 && s < 3.4) { v.p.y += 0.35; v.s *= 1.12; }
    return v;
  }
  function placeGrande() {
    const l = etroit ? Math.min(L * 0.62, HT * 0.44 / H) : Math.min(L * 0.36, (HT - 150) / H);
    return tenu(etatsCam[2], etroit ? L / 2 : L * 0.27, etroit ? 62 + l * H / 2 : HT * 0.52, l, 0);
  }
  const mix = (a, b, t) => ({ p: a.p.clone().lerp(b.p, t), q: a.q.clone().slerp(b.q, t), s: mel(a.s, b.s, t) });
  const parBec = (a, bec, b, t) => { const p = a.p.clone().lerp(bec, t).lerp(bec.clone().lerp(b.p, t), t); return { p, q: a.q.clone().slerp(b.q, t), s: mel(a.s, b.s, t) }; };
  function voulu(c) {
    const t1 = doux((s - 0.22 - c.ordre * 0.009) / 0.32); c.cache = false;
    if (t1 <= 0) return placeJeu(c);
    const dans = { p: boite.localToWorld(V(0, -0.03, -0.12 + c.ordre * 0.0058)), q: boite.quaternion.clone(), s: 1 }, bec = boite.localToWorld(V(0, B.h * 1.5, 0));
    const t2 = doux((s - 1.72 - c.ordre * 0.013) / 0.34);
    if (t2 <= 0) { c.cache = t1 >= 1 && s > 0.98 && s < 1.6; return t1 < 1 ? parBec(placeJeu(c), bec, dans, t1) : dans; }
    let v = placeFamille(c); if (t2 < 1) v = parBec(dans, bec, v, t2);
    const t3 = doux((s - 3.3) / 0.55); if (t3 <= 0) return v;
    if (c.k === choisie) { const g = placeGrande(); g.q.multiply(Q().setFromAxisAngle(Y, tour.y + (1 - t3) * Math.PI * 2)).multiply(Q().setFromAxisAngle(X, tour.x)); const r = mix(v, g, t3); if (t3 < 1) r.q = v.q.clone().slerp(quatCam(etatsCam[2].pit), t3).multiply(Q().setFromAxisAngle(Y, t3 * Math.PI * 2)); return r; }
    const d = v.p.clone().sub(etatsCam[2].centre); d.y = 0; if (d.lengthSq() < 0.01) d.set(1, 0, 0); v.p.addScaledVector(d.normalize(), t3 * t3 * 16); v.q.premultiply(Q().setFromAxisAngle(Y, t3 * ((c.k % 5) - 2) * 0.5)); c.cache = t3 >= 1; return v;
  }

  /* Image par image */
  let actif = false, rafId = 0, vu = true, prec = 0, souris = { x: 0, y: 0 }, vis = { x: 0, y: 0 }, encore = 0;
  function bouger(ms = 60) { encore = Math.max(encore, performance.now() + ms); if (!actif && vu && !document.hidden) { actif = true; prec = performance.now(); rafId = requestAnimationFrame(image); } }
  function image(t) {
    const dt = Math.min(0.05, (t - prec) / 1000 || 0.016); prec = t; let vivant = performance.now() < encore;
    const ds = sV - s; if (Math.abs(ds) > 0.0004 && !fixe) { s += ds * (1 - Math.exp(-dt * 11)); vivant = true; } else s = fixe ? 0 : sV;
    for (const a of ["x", "y"]) { const d = souris[a] - vis[a]; if (Math.abs(d) > 0.002) { vis[a] += d * (1 - Math.exp(-dt * 5)); vivant = true; } }
    if (!tour.tenu) { // la carte lâchée finit sur la face la plus proche
      const but = Math.round((tour.y + tour.vy * 0.25) / Math.PI) * Math.PI;
      if (Math.abs(but - tour.y) + Math.abs(tour.x) > 0.002) { const k = calme ? 1 : 1 - Math.exp(-dt * 6); tour.y += (but - tour.y) * k; tour.x -= tour.x * k; vivant = true; } else { tour.y = but; tour.x = 0; } tour.vy *= Math.exp(-dt * 4);
    }
    if (!tourB.tenu && Math.abs(tourB.vy) > 0.02) { tourB.y += tourB.vy * dt; tourB.vy *= Math.exp(-dt * 2.2); vivant = true; }
    // caméra
    const a = doux((s - 0.05) / 0.75), b = doux((s - 1.66) / 0.75), [c0, c1, c2] = etatsCam, m = (n) => mel(mel(c0[n], c1[n], a), c2[n], b);
    const pit = m("pit"), c = { pit, D: m("D"), x: m("x"), y: m("y") };
    cam.position.copy(posCam(c)); cam.quaternion.copy(quatCam(pit));
    if (!calme) { cam.position.x += vis.x * 0.35; cam.position.y -= vis.y * 0.15; cam.rotateY(vis.x * 0.35 / c.D); }
    // boîte
    const arr = doux((s - 0.05) / 0.35), dpt = doux((s - 2.45) / 0.4), tr = doux((s - 1.0) / 0.62);
    boite.visible = s > 0.05 && s < 2.86; boite.position.set((1 - arr) * 5 - dpt * 6, B.h / 2, dpt * -1);
    boite.rotation.y = -0.38 + (1 - arr) * 2.2 + tr * Math.PI * 2 + tourB.y;
    couv.rotation.x = -2.1 * (1 - doux((s - 0.86) / 0.14) + doux((s - 1.58) / 0.14)); boite.updateMatrixWorld(true);
    // cartes
    for (const k of cartes) {
      const v = voulu(k);
      if (k.t0 >= 0) {
        const u = (t - k.t0) / k.dur;
        if (u >= 1) k.t0 = -1; else { vivant = true; const e = doux(u), p = v.p.clone(); v.p.copy(k.dp).lerp(p, e); v.p.y += Math.sin(Math.PI * e) * k.arc; v.q = k.dq.clone().slerp(v.q, e); v.s = mel(k.ds, v.s, e); }
      }
      k.p.copy(v.p); k.q.copy(v.q); k.s = v.s; k.m.position.copy(v.p); k.m.quaternion.copy(v.q); k.m.scale.setScalar(v.s); k.m.visible = !k.cache;
      k.m.castShadow = s > 3.55 ? k.k !== choisie : s > 0.2 || !(k.t0 < 0 && (k.zone === "main" || k.zone === "page" || k.k === vue));
    }
    rendu.render(monde, cam);
    if (tour.tenu || tourB.tenu || dep?.glisse) vivant = true;
    if (vivant && vu && !document.hidden) rafId = requestAnimationFrame(image); else actif = false;
  }
  function glisser(c, dur = 620, delai = 0, arc = 0.6) { c.dp.copy(c.p); c.dq.copy(c.q); c.ds = c.s; if (calme) { c.t0 = -1; return bouger(); } c.t0 = performance.now() + delai; c.dur = dur; c.arc = arc; bouger(delai + dur + 80); }
  // tant que le délai n'est pas écoulé, u est négatif : doux() le ramène à 0 et la carte attend à sa place de départ

  function cadrer() {
    L = Math.max(1, hote.clientWidth); HT = Math.max(1, hote.clientHeight); asp = L / HT; etroit = L < 760;
    rendu.setSize(L, HT, false); cam.aspect = asp; cam.updateProjectionMatrix();
    D0 = HT / (2 * largeurs().pile * TAN); const Db = B.h / (2 * (etroit ? 0.4 : 0.56) * TAN), dx = etroit ? 0 : 0.36 * TAN * asp * Db;
    etatsCam[0] = { pit: 60 * RAD, D: D0, x: 0, y: 0 }; etatsCam[1] = { pit: 13 * RAD, D: Db, x: -dx, y: B.h * (etroit ? 1.12 : 0.46) }; etatsCam[2] = { pit: 80 * RAD, D: D0, x: 0, y: 0, centre: V() };
    bouger();
  }

  /* Gestes : la main se vise en pixels, le reste par rayon */
  const rayon = new THREE.Raycaster(), souri = new THREE.Vector2(), T = hote.querySelector("canvas") ?? hote.appendChild(rendu.domElement);
  const enMain = () => cartes.filter((c) => c.zone === "main").sort((a, b) => a.rang - b.rang);
  function vise(x, y) {
    if (vue !== null) return { quoi: "vue", k: vue };
    if (s < 0.2) {
      const g = largeurs(), r = reperes(); let k = -1;
      if (y > r.yMain - g.main * H * 0.5 - 34 && y < bas + 6) for (const c of enMain()) { const v = eventail(c); if (x > v.x - v.l / 2 && x < v.x + v.l / 2) k = c.k; }
      if (k >= 0) return { quoi: "main", k };
      if (Math.abs(x - L / 2) < g.pile * 0.7 && Math.abs(y - r.yPile) < g.pile * 0.85) return { quoi: "pioche" };
      return null;
    }
    if (s > 0.5 && s < 2.3) return { quoi: "boite" };
    souri.set(x / L * 2 - 1, 1 - y / HT * 2); rayon.setFromCamera(souri, cam);
    const t = rayon.intersectObjects(cartes.filter((c) => c.m.visible).map((c) => c.m))[0]; if (!t) return null;
    return { quoi: s < 3.35 ? "famille" : "grande", k: t.object.userData.k };
  }
  const ici = (ev) => { const r = hote.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
  T.addEventListener("pointermove", (ev) => {
    const [x, y] = ici(ev);
    if (ev.pointerType === "mouse") { souris = { x: x / L * 2 - 1, y: y / HT * 2 - 1 }; bouger(); }
    if (poigne) {
      const dx = x - poigne.x, dy = y - poigne.y; poigne.x = x; poigne.y = y; poigne.long += Math.abs(dx) + Math.abs(dy);
      const dt = Math.max(8, ev.timeStamp - poigne.t) / 1000; poigne.t = ev.timeStamp;
      if (["vue", "grande"].includes(poigne.quoi)) { tour.y += dx * 0.011; tour.x = borne(tour.x + dy * 0.008, -0.9, 0.9); tour.vy = dx * 0.011 / dt; }
      else if (poigne.quoi === "boite") { tourB.y += dx * 0.011; tourB.vy = borne(dx * 0.011 / dt, -9, 9); }
      else if (dep) { dep.x += dx; dep.y += dy; dep.vx = mel(dep.vx, dx, 0.3); if (poigne.long > 8) dep.glisse = true; }
      return bouger();
    }
    if (ev.pointerType !== "mouse") return;
    const v = vise(x, y), k = v && (v.quoi === "main" || v.quoi === "famille") ? v.k : -1; T.style.cursor = !v ? "" : ["vue", "boite", "grande"].includes(v.quoi) ? "grab" : "pointer";
    if (k !== survol) { for (const o of [survol, k]) if (o >= 0) glisser(cartes[o], 180, 0, 0); survol = k; }
  });
  T.addEventListener("pointerleave", () => { souris = { x: 0, y: 0 }; if (survol >= 0 && !poigne) { glisser(cartes[survol], 200, 0, 0); survol = -1; } });
  T.addEventListener("pointerdown", (ev) => {
    if (ev.button) return; const [x, y] = ici(ev), v = vise(x, y); if (!v) return;
    poigne = { ...v, x, y, long: 0, t: ev.timeStamp }; T.setPointerCapture(ev.pointerId);
    if (v.quoi === "main") { const p = eventail(cartes[v.k]); dep = { k: v.k, x: p.x, y: p.y, vx: 0, glisse: false }; }
    if (["vue", "grande"].includes(v.quoi)) { tour.tenu = true; T.style.cursor = "grabbing"; } if (v.quoi === "boite") { tourB.tenu = true; T.style.cursor = "grabbing"; }
  });
  const lacher = (ev) => {
    if (!poigne) return; const g = poigne, annule = ev.type === "pointercancel", court = g.long < 9; poigne = null; tour.tenu = tourB.tenu = false; T.style.cursor = "";
    if (g.quoi === "main") {
      const d = dep, c = cartes[g.k]; if (d?.glisse) glisser(c, 380, 0, 0.1); dep = null;
      if (annule) return bouger();
      if (court) surFamille(g.k, "touche"); else if (d.y < reperes().yMain - largeurs().main * 0.7) surFamille(g.k, "table");
      else { const m = enMain(), sans = m.filter((o) => o !== c), i = sans.findIndex((o) => eventail(o).x > d.x), avant = i < 0 ? sans.length : i; for (const o of m) if (o !== c) glisser(o, 300, 0, 0); sans.splice(avant, 0, c); sans.forEach((o, n) => (o.rang = n)); }
    } else if (court && !annule) {
      if (g.quoi === "pioche") surPioche(); if (g.quoi === "famille") surChoix(g.k); if (["vue", "grande"].includes(g.quoi)) retourner();
    }
    bouger();
  };
  T.addEventListener("pointerup", lacher); T.addEventListener("pointercancel", lacher);
  function retourner() { if (calme) tour.y += Math.PI; else tour.vy = 0, anim(tour.y + Math.PI); bouger(); }
  function anim(but) { tour.tenu = true; const d = tour.y, t0 = performance.now(); (function pas() { const u = borne((performance.now() - t0) / 620); tour.y = mel(d, but, doux(u)); bouger(); if (u < 1 && !poigne) requestAnimationFrame(pas); else tour.tenu = !!poigne; })(); }

  new ResizeObserver(cadrer).observe(hote);
  new IntersectionObserver(([e]) => { vu = e.isIntersecting; if (vu) bouger(); }).observe(hote);
  document.addEventListener("visibilitychange", () => bouger());
  rendu.domElement.setAttribute("aria-hidden", "true"); cadrer();

  /* Place chaque carte d'après l'état de la partie ; celles qui changent voyagent, dans l'ordre */
  function montrer(partie, sel, { delai = 0, pas = 55, dur = 640 } = {}) {
    const avant = cartes.map((c) => [c.zone, c.rang, c.n, c.sel].join()), z = [["main", partie.mains.moi], ["page", partie.mains.page], ["pioche", partie.pioche]];
    for (const [zone, l] of z) {
      let ordre = l; // on respecte le rangement fait à la main par le visiteur
      if (zone === "main") { const ici = cartes.filter((c) => c.zone === "main" && l.includes(c.k)).sort((a, b) => a.rang - b.rang).map((c) => c.k); if (ici.length) { ordre = [...ici]; for (const k of l) if (!ici.includes(k)) { let i = ordre.findLastIndex((o) => Math.floor(o / 6) === Math.floor(k / 6)); ordre.splice(i < 0 ? ordre.length : i + 1, 0, k); } } }
      ordre.forEach((k, i) => Object.assign(cartes[k], { zone, rang: i, n: l.length, sel: zone === "main" && sel !== null && Math.floor(k / 6) === sel }));
    }
    for (const j of ["moi", "page"]) partie.posees[j].forEach((f, r) => { for (let i = 0; i < 6; i++) Object.assign(cartes[f * 6 + i], { zone: j === "moi" ? "poseMoi" : "posePage", rang: i, rangF: r, n: 6, sel: false }); });
    let n = 0; const bougent = cartes.filter((c, k) => avant[k] !== [c.zone, c.rang, c.n, c.sel].join() && !(c.zone === "pioche" && avant[k].startsWith("pioche")));
    for (const c of bougent.sort((a, b) => a.rang - b.rang)) { const loin = !avant[c.k].startsWith(c.zone); glisser(c, loin ? dur : 320, delai + (loin ? n++ * pas : 0), loin ? 1.1 : 0); }
    bouger();
  }
  // Battre : tout revient au centre, deux tas s'écartent puis s'entremêlent
  async function battre() {
    if (calme) { for (const c of cartes) Object.assign(c, { zone: "pioche", rang: c.k, sel: false }); return bouger(); }
    const at = (ms) => new Promise((r) => setTimeout(r, ms)), o = [...cartes].sort((a, b) => a.ordre - b.ordre);
    o.forEach((c, i) => { Object.assign(c, { zone: "pioche", rang: i, sel: false }); glisser(c, 420, i * 7, 0.5); }); await at(740);
    for (let tours = 0; tours < 2; tours++) {
      o.forEach((c, i) => { Object.assign(c, { zone: "tas", cote: i % 2 ? 1 : -1, rang: i >> 1 }); glisser(c, 260, 0, 0.3); }); await at(290);
      o.forEach((c, i) => { Object.assign(c, { zone: "pioche", rang: i }); glisser(c, 210, i * 9, 0.7); }); await at(620);
    }
  }
  return {
    montrer, battre, retourner, cadrer,
    zones: (b, h) => { bas = b; haut = h; bouger(); },
    defiler: (v) => { sV = v; bouger(); },
    figer: (v) => { fixe = v; bouger(); },
    calmer: (v) => { calme = v; bouger(); },
    voir: (k) => { const a = vue; vue = k; survol = -1; tour.x = tour.y = tour.vy = 0; for (const c of [a, k]) if (c !== null) glisser(cartes[c], 520, 0, 0.3); if (k !== null) nette(cartes[k]); surVue(k); bouger(); },
    choisir: (k) => { if (k === choisie) return nette(cartes[k]); const a = choisie; choisie = k; tour.x = tour.y = tour.vy = 0; if (s > 3.2) { for (const c of cartes) if (c.k === a || c.k === k) { if (c.k === k) c.p.copy(tenu(etatsCam[2], L * 0.3, HT * 1.7, 120).p); c.m.visible = true; glisser(c, 640, 0, 0.4); } } nette(cartes[k]); bouger(); },
    preparer: () => nette(cartes[choisie]),
    etat: () => ({ s, choisie, vue, angle: tour.y, tourB: tourB.y, actif, main: enMain().map((c) => ({ k: c.k, x: eventail(c).x, y: eventail(c).y })), pioche: [L / 2, reperes().yPile], ecran: (k) => { const p = cartes[k].p.clone().project(cam); return [(p.x + 1) / 2 * L, (1 - p.y) / 2 * HT]; } }),
  };
}
