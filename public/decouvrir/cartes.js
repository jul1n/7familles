// Dessin des cartes : tout est tracé ici, à la façon d'un papier découpé.
// Aucune illustration du jeu imprimé n'est reprise. Une forme = [couleur, tracé, épaisseur?, place?].

const ENCRE = "#1c1917", NUIT = "#17324d", CIEL = "#bfe3f2", EAU = "#2f9bd6", EAUF = "#1b5d78", ECUME = "#eaf7fb";
const BETON = "#ddd6c8", BETONF = "#a89f8f", VERT = "#3f9a4f", VERTF = "#1f5e3c", VERTC = "#94c973";
const SABLE = "#efcf94", TERRE = "#b0683d", ROCHE = "#7d5a4f", BLANC = "#fffdf8", SOLEIL = "#ffd166", ROUGE = "#d8432f";
const ORANGE = "#e67e22", JAUNE = "#f7b733", VIOLET = "#8e44ad", TEINT1 = "#8d5a3b", TEINT2 = "#f1c6a4", TEINT3 = "#c98d63";

const f = (c, d) => [c, d];
const l = (c, w, d) => [c, d, w];
const rect = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}Z`;
const rond = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const fond = (c) => f(c, rect(-2, -2, 104, 104));
const a = (x, y, e, formes) => formes.map(([c, d, w, t]) => [c, d, w, t ? [x + t[0] * e, y + t[1] * e, t[2] * e] : [x, y, e]]);
// Colline ou nappe d'eau : ligne ondulée fermée vers le bas
const onde = (c, y, h, n = 3, dec = 0, bas = 102) => {
  const p = 104 / n;
  let d = `M-2 ${y}`;
  for (let i = 0; i < n; i++) d += `q${p / 2} ${(i + dec) % 2 ? h : -h} ${p} 0`;
  return f(c, d + `V${bas}H-2Z`);
};
const rides = (c, pts) => pts.map(([x, y, w = 12]) => l(c, 1.6, `M${x} ${y}q${w / 4} -2.4 ${w / 2} 0t${w / 2} 0`));
const soleil = (x, y, r = 8) => f(SOLEIL, rond(x, y, r));
const nuage = (x, y, e = 1, c = BLANC) => a(x, y, e, [f(c, "M-13 6a6 6 0 0 1 1-12a8 8 0 0 1 15-3a7 7 0 0 1 9 15Z")]);
const goutte = (x, y, e = 1, c = EAU) => a(x, y, e, [f(c, "M0-7C4-1 5 1 5 4A5 5 0 0 1-5 4C-5 1-4-1 0-7Z")]);
const arbre = (x, y, e = 1, c = VERTF) => a(x, y, e, [l(ROCHE, 2, "M0 0V-8"), f(c, "M-7-6C-9-14-4-20 0-21C5-20 9-14 7-6Z")]);
const pin = (x, y, e = 1, c = VERTF) => a(x, y, e, [f(c, "M0-20L7-8H4L9 0H-9L-4-8H-7Z")]);
const maison = (x, y, e = 1, toit = ROUGE) => a(x, y, e, [f(BLANC, rect(-6, -8, 12, 8)), f(toit, "M-8-8L0-15L8-8Z"), f(NUIT, rect(-1.6, -5, 3.2, 5))]);
const mont = (c, x, y, w, h) => f(c, `M${x - w / 2} ${y}L${x - w * 0.12} ${y - h * 0.8}L${x} ${y - h}L${x + w * 0.16} ${y - h * 0.68}L${x + w / 2} ${y}Z`);
const neige = (x, y, w, h) => f(BLANC, `M${x - w * 0.15} ${y - h * 0.74}L${x - w * 0.12} ${y - h * 0.8}L${x} ${y - h}L${x + w * 0.14} ${y - h * 0.72}L${x + w * 0.06} ${y - h * 0.76}L${x} ${y - h * 0.66}L${x - w * 0.07} ${y - h * 0.76}Z`);
const peniche = (x, y, e = 1, c = ROUGE) => a(x, y, e, [f(c, "M-18-5H18L15 3H-14Z"), f(BLANC, rect(6, -11, 8, 6)), f(NUIT, rect(-13, -8.5, 16, 3.5))]);
const voile = (x, y, e = 1, c = ORANGE) => a(x, y, e, [f(BLANC, "M1-20L12-3H1Z"), f(c, "M-1-17L-9-3H-1Z"), f(NUIT, "M-11-1H12L8 4H-7Z")]);
const eclair = (x, y, e = 1) => a(x, y, e, [f(SOLEIL, "M3-12L-7 2H-1L-4 12L7-3H1Z")]);
const fleche = (x, y, e, c, haut) => a(x, y, e, [f(c, haut ? "M0-10L8 0H3V10H-3V0H-8Z" : "M0 10L8 0H3V-10H-3V0H-8Z")]);
// Barrage-voûte vu d'aval, entre x1 et x2, crête à y, pied à b
const voute = (x1, x2, y, b, c = BETON, o = BETONF) => {
  const m = (x1 + x2) / 2, w = x2 - x1;
  const r = [f(c, `M${x1} ${y}Q${m} ${y + w * 0.13} ${x2} ${y}L${m + w * 0.2} ${b}Q${m} ${b + w * 0.05} ${m - w * 0.2} ${b}Z`)];
  for (const k of [-0.3, -0.15, 0, 0.15, 0.3]) r.push(l(o, 1.3, `M${m + w * k} ${y + w * 0.09 - Math.abs(k) * w * 0.1 + 3}Q${m + w * k * 0.85} ${(y + b) / 2} ${m + w * k * 0.55} ${b - 5}`));
  r.push(l(BLANC, 2.2, `M${x1} ${y}Q${m} ${y + w * 0.13} ${x2} ${y}`));
  return r;
};
const pers = (x, y, e, { t = TEINT2, h = ENCRE, v = ORANGE, casque, long, moust }) => a(x, y, e, [
  ...(long ? [f(h, "M-11-2C-12-14 12-14 11-2L12 13H-12Z")] : []),
  f(v, "M-21 42C-21 21-13 15 0 15C13 15 21 21 21 42Z"), f(t, "M-4 7H4V16Q0 20-4 16Z"), f(t, rond(0, 0, 9.5)),
  casque ? f(casque, "M-12-2C-12-15 12-15 12-2H15V0.6H-13V-2Z") : f(h, "M-10-1C-12-14 12-14 10-1C8-6 3-7-2-6C-6-6-9-4-10-1Z"),
  f(ENCRE, rond(-3.4, 2, 1.1)), f(ENCRE, rond(3.4, 2, 1.1)),
  moust ? l(h, 2, "M-4 5.6Q0 3.8 4 5.6") : l(ENCRE, 1.1, "M-3 5.4Q0 7.6 3 5.4"),
]);
// Coupe d'un barrage et de son lac, commune à la famille Composants ; la partie nommée est mise en couleur
const coupe = (part) => {
  const v = (n, c) => (part === n ? ORANGE : c);
  return [
    fond(CIEL), ...nuage(76, 16, 0.8), onde(VERTC, 46, 4, 3),
    f(part === "riviere" ? ORANGE : EAU, "M-2 36H42V80H-2Z"), f(part === "riviere" ? ORANGE : EAU, "M60 72Q80 68 102 74V84H60Z"),
    ...rides(ECUME, [[4, 43], [20, 50], [6, 58], [78, 78]]),
    f(v("fondation", ROCHE), "M-2 78H34L40 84H68L74 80H102V102H-2Z"),
    ...(part === "fondation" ? [l(BLANC, 1.4, "M44 86V97"), l(BLANC, 1.4, "M52 86V97"), l(BLANC, 1.4, "M60 86V97")] : [l("#5f4239", 1.4, "M4 90H26M40 94H70M80 90H98")]),
    f(v("corps", BETON), "M40 28H52L70 84H38Z"), l(part === "corps" ? BLANC : BETONF, 1.4, "M45 40V78M51 46L58 78"),
  ];
};

export const DESSINS = {
  "metiers-proprietaire": () => [fond("#f6c667"), f(NUIT, rect(56, 12, 32, 24)), f(CIEL, rect(59, 15, 26, 18)), ...voute(60, 84, 19, 32), ...pers(38, 44, 1.05, { h: "#efe9dc", v: ORANGE, moust: 1 }), f(BLANC, "M34 60L38 70L43 60Z"), l(ROUGE, 2.6, "M38 62V74"), ...a(76, 66, 1.1, [l(NUIT, 3.6, "M-4 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0"), l(NUIT, 3.6, "M2 6V23M2 16H8M2 22H9")]), f("#6e2c1c", rect(-2, 88, 104, 14))],
  "metiers-conceptrice": () => [fond("#f4a64a"), ...pers(36, 38, 1.05, { t: TEINT1, h: "#2c1a12", v: "#a3342a" }), f("#2c1a12", rond(36, 23, 6)), f("#6e2c1c", rect(-2, 78, 104, 24)), a(66, 74, 1, [f(BLANC, "M-24-16L22-22L28 10L-20 16Z")])[0], l(EAUF, 1.8, "M50 66Q66 76 84 60M54 80L82 74M58 70L62 78M68 69L69 77M77 65L77 75"), f(SOLEIL, "M10 82L40 90L39 95L9 87Z"), l(ENCRE, 1, "M16 85V88M22 86.5V89.5M28 88V91M34 89.7V92.7")],
  "metiers-constructeur": () => [fond("#8fd3ea"), onde("#c4532d", 62, 6, 2), l(JAUNE, 4, "M76 78V14"), l(JAUNE, 3.4, "M50 20H96"), l(NUIT, 1.4, "M58 21V38"), f(BETONF, rect(52, 38, 12, 8)), l(NUIT, 1.2, "M76 12L54 20M76 12L94 20"), f("#8a3a20", "M-2 80Q40 70 102 84V102H-2Z"), ...pers(32, 48, 1.05, { t: TEINT2, v: ORANGE, casque: BLANC }), l(BLANC, 3, "M22 68L25 90M42 68L39 90")],
  "metiers-expert-securite": () => [fond("#8c2f39"), f(BETON, "M52-2H102V102H44Z"), l(BETONF, 1.4, "M50 22H102M48 46H102M46 70H102M74-2V22M64 22V46M84 22V46M74 46V70M62 70V102M86 70V102"), l(NUIT, 1.4, "M86 6V50"), f(ROUGE, rond(86, 54, 5)), ...pers(32, 42, 1.08, { t: TEINT1, v: JAUNE, casque: ORANGE }), ...a(64, 66, 1, [f(CIEL, rond(0, 0, 10)), l(NUIT, 3.4, rond(0, 0, 10)), l(NUIT, 5, "M-8 8L-17 18")])],
  "metiers-hydrologue": () => [fond("#7b2436"), ...nuage(70, 20, 1.25), ...goutte(62, 36, 0.6), ...goutte(72, 41, 0.6), ...goutte(82, 35, 0.6), onde(EAU, 74, 4, 3), ...pers(34, 42, 1.05, { h: JAUNE, v: BLANC, long: 1 }), f(BLANC, rect(70, 50, 11, 46)), l(ORANGE, 2, "M70 56H76M70 64H78M70 72H76M70 80H78M70 88H76"), onde(EAUF, 88, 3, 4, 1), ...rides(ECUME, [[8, 95], [50, 94], [84, 96]])],
  "metiers-geologue": () => [fond("#f4b544"), f("#c4532d", "M46 34L102 20V46L46 58Z"), f("#8a3a20", "M46 58L102 46V70L46 78Z"), f("#5b2316", "M-2 84L46 78L102 70V102H-2Z"), l(SABLE, 1.8, "M52 48L98 38M54 69L98 60"), ...pers(30, 42, 1.05, { t: TEINT3, h: "#4a2416", v: BLANC, casque: ORANGE, long: 1 }), l(ROCHE, 4, "M56 84L74 58"), f(NUIT, "M64 52L86 60L83 67L62 58Z")],

  "usages-eau-potable": () => [fond(JAUNE), f(NUIT, "M-2 60Q50 52 102 60V102H-2Z"), f(BLANC, "M102 16H62Q44 16 44 34V42H56V36Q56 30 64 30H102Z"), f(ROUGE, rect(66, 7, 6, 10)), f(ROUGE, rect(58, 4, 22, 6)), ...goutte(50, 53, 0.9), f(CIEL, "M36 62H64L60 96H40Z"), f(EAU, "M37.5 74Q44 71 50 74T62.5 74L60 96H40Z"), l(BLANC, 2, "M42 80L43.5 92")],
  "usages-hydroelectricite": () => [fond("#f5a623"), f(EAU, "M-2 8H16Q34 10 36 34L30 44Q26 24 14 22H-2Z"), ...a(46, 58, 1, [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const t = (i * Math.PI) / 4, c = Math.cos(t), s = Math.sin(t); return f(i % 2 ? NUIT : EAUF, `M${(c * 6).toFixed(1)} ${(s * 6).toFixed(1)}L${(c * 30 - s * 6).toFixed(1)} ${(s * 30 + c * 6).toFixed(1)}Q${(c * 32 + s * 6).toFixed(1)} ${(s * 32 - c * 6).toFixed(1)} ${(c * 25 + s * 11).toFixed(1)} ${(s * 25 - c * 11).toFixed(1)}Z`); })), f(BLANC, rond(46, 58, 8)), ...eclair(84, 26, 1.3), f(EAU, "M-2 92Q50 84 102 92V102H-2Z")],
  "usages-irrigation": () => [fond(CIEL), soleil(80, 18, 9), f(TERRE, "M-2 46Q50 38 102 46V102H-2Z"), l("#7b4326", 3, "M50 44L6 102M50 44L34 102M50 44L66 102M50 44L94 102"), ...[[22, 80, 1.1], [50, 72, 1], [78, 82, 1.1], [40, 58, 0.6], [62, 58, 0.6]].flatMap(([x, y, e]) => a(x, y, e, [l(VERTF, 2, "M0 8V-6"), f(VERT, "M0 0Q-14 0-13-11Q-2-10 0 0Z"), f(VERTC, "M0-4Q13-4 12-15Q1-14 0-4Z")])), ...goutte(20, 28, 0.8), ...goutte(36, 20, 0.8), ...goutte(52, 28, 0.8)],
  "usages-regulation-debit": () => [fond(SABLE), onde(VERTC, 28, 5, 3), f(EAU, "M-2 40H46V102H-2Z"), f("#7cc4e6", "M54 74H102V102H54Z"), f(BETON, "M42 30H60V102H42Z"), f(ROUGE, rect(45, 44, 12, 26)), l(NUIT, 2.4, "M51 20V44M44 20H58"), ...fleche(22, 66, 1.3, BLANC, 1), ...fleche(82, 86, 0.9, BLANC, 0), ...rides(ECUME, [[4, 46], [24, 46], [66, 80], [82, 72]])],
  "usages-transport": () => [fond("#f8c95c"), onde(VERT, 44, 5, 3), f(EAU, "M-2 58H102V102H-2Z"), ...peniche(44, 68, 1.6, ROUGE), f(BETON, rect(82, 40, 20, 62)), f(NUIT, "M78 46H84V96H78Z"), l(SOLEIL, 1.6, "M78 54H84M78 64H84M78 74H84"), ...rides(ECUME, [[6, 82, 16], [34, 88, 16], [56, 82, 14]]), ...arbre(12, 44, 0.8, VERTF), ...arbre(24, 42, 0.65)],
  "usages-tourisme": () => [fond("#9bd8ef"), soleil(20, 18, 9), mont(VERTF, 66, 54, 90, 34), mont(VERT, 20, 54, 60, 22), f(EAU, "M-2 52H102V102H-2Z"), ...voile(66, 66, 1.2), f(SABLE, "M-2 82Q30 70 56 102H-2Z"), l(BLANC, 2, "M20 92V68"), f(ROUGE, "M4 72Q20 50 36 72Q28 68 20 72Q12 68 4 72Z"), ...rides(ECUME, [[36, 78], [76, 84], [60, 92], [14, 60]])],

  "composants-corps": () => coupe("corps"),
  "composants-evacuateur": () => [...coupe(""), f(ORANGE, "M36 28L46 27Q56 32 62 56L71 80L64 84L54 58Q48 38 36 36Z"), l(ECUME, 3, "M38 31Q52 32 58 56L67 80"), ...a(76, 78, 1, [f(ECUME, "M-8 3Q-7-6-1-3Q3-10 7-3Q13-3 11 3Z")])],
  "composants-fondation": () => coupe("fondation"),
  "composants-prise-deau": () => [...coupe(""), f(ORANGE, rect(24, 26, 10, 52)), f(NUIT, rect(26, 54, 6, 10)), l(BLANC, 1, "M28 54V64M30 54V64"), l(ORANGE, 6, "M32 72L62 78H76"), l(ECUME, 2, "M36 73L62 78H74"), f(ORANGE, rect(21, 22, 16, 5))],
  "composants-capteurs": () => [...coupe(""), l(ORANGE, 2, "M47 30V70"), f(ORANGE, rond(47, 72, 4)), ...[[54, 58], [42, 82], [60, 80]].map(([x, y]) => f(ORANGE, rond(x, y, 3))), ...a(80, 38, 1, [f(BLANC, rond(0, 0, 14)), l(ORANGE, 3, rond(0, 0, 14)), l(NUIT, 2.4, "M0 0L7-8"), l(BETONF, 1.6, "M-9 0H-6M9 0H6M0-9V-6"), f(NUIT, rond(0, 0, 2.4))]), l(ORANGE, 1.6, "M57 56L68 46")],
  "composants-riviere": () => [fond(CIEL), onde(VERTC, 26, 5, 3), onde(VERT, 40, 4, 2, 1), f(BETON, "M14 30Q34 38 54 30L50 48Q34 54 18 48Z"), f(ORANGE, "M26 48Q34 52 42 48Q50 58 70 62Q96 68 78 80Q62 88 66 102H22Q22 84 46 78Q58 74 44 68Q24 62 26 48Z"), ...a(44, 90, 1, [f(BLANC, "M-9 0Q0-8 8 0L14-5V5L8 0Q0 8-9 0Z"), f(NUIT, rond(-4, -1, 1.2))]), l(BLANC, 1.6, "M34 58Q44 64 56 66M62 74Q54 80 46 82"), ...arbre(86, 62, 0.8), ...arbre(12, 74, 1), ...arbre(90, 96, 0.9)],

  "types-barrage-remblai": () => [fond("#cfe9dc"), mont(VERTF, 24, 56, 80, 40), mont(VERT, 82, 56, 70, 32), f(EAU, "M-2 50H50V88H-2Z"), f("#c9b48c", "M38 40H52L102 88V102H-2V88Z"), f("#a58f66", "M44 48L52 48L62 88H36Z"), ...[[24, 82], [70, 78], [80, 88], [20, 94], [68, 94], [92, 96], [48, 95], [34, 92]].map(([x, y]) => f("#8d7850", rond(x, y, 2.6))), ...rides(ECUME, [[4, 58], [18, 66]])],
  "types-barrage-poids": () => [fond("#d8ecd0"), onde(VERTC, 40, 6, 3), f(EAU, "M-2 30H40V90H-2Z"), f(BETON, "M38 20H52V32L84 90H38Z"), l(BETONF, 1.4, "M38 38H56M38 54H64M38 70H73M46 20V38M52 38V54M48 54V70M62 70V90M46 70V90"), f(ROCHE, "M-2 88H102V102H-2Z"), ...fleche(60, 74, 1.1, ROUGE, 0), ...rides(ECUME, [[4, 38], [18, 48], [6, 60]])],
  "types-barrage-voute": () => [fond("#cdeadb"), f(EAU, "M-2 36H102V60H-2Z"), f("#8a7361", "M-2 10L16 16L34 60L40 102H-2Z"), f("#8a7361", "M102 8L84 16L66 60L60 102H102Z"), ...voute(12, 88, 34, 88), l(VERTF, 3, "M4 26L10 44M94 26L90 46M8 66L18 84M92 64L84 84"), f(EAU, "M36 90Q50 84 64 90V102H36Z")],
  "types-canaux": () => [fond("#c8e8f2"), f(VERT, rect(-2, 40, 104, 62)), f(EAU, "M46 40H54L88 102H12Z"), f(SABLE, "M42 40H46L12 102H-2Z"), ...arbre(28, 56, 1.1), ...arbre(12, 74, 1.7, "#2b7a45"), ...arbre(70, 56, 1.1), ...arbre(88, 76, 1.8, "#2b7a45"), ...a(51, 76, 1, [f(ROUGE, "M-9-6H9L6 6H-6Z"), f(BLANC, rect(-5, -12, 10, 6))]), ...rides(ECUME, [[34, 92], [54, 94], [48, 54, 6]])],
  "types-digue-protection": () => [fond("#d3e9f4"), ...nuage(24, 16, 0.9, "#a9b9c6"), f(EAU, "M-2 48H46V102H-2Z"), f(VERT, "M30 40H56L80 84H102V102H12Z"), f(SABLE, "M33 38H54V42H33Z"), ...maison(86, 84, 0.95), ...maison(72, 90, 0.8, ORANGE), ...rides(ECUME, [[2, 56], [16, 66], [4, 78], [2, 92]]), ...arbre(43, 38, 0.55)],
  "types-step": () => [fond("#d5ecdd"), f(VERTC, "M-2 58L20 28H62L88 76H102V102H-2Z"), f(VERTF, "M12 28H66L62 38H18Z"), f(EAU, "M18 26H60L56 34H24Z"), l(BETONF, 6, "M58 34L74 76"), l(BLANC, 2, "M58 34L74 76"), f(EAU, "M56 82Q78 76 102 82V102H50Z"), f(BLANC, rect(70, 68, 16, 13)), f(ROUGE, "M68 68L78 61L88 68Z"), ...fleche(40, 60, 1.2, ORANGE, 1), ...fleche(56, 64, 1.2, EAUF, 0), ...eclair(90, 48, 0.9)],

  "monde-itaipu": () => [fond("#bfe6e2"), onde(VERT, 34, 3, 4), f(BETON, "M-2 30H102V68H-2Z"), ...[4, 20, 36, 52, 68, 84].flatMap((x) => [f(BETONF, rect(x, 36, 10, 32)), l(BLANC, 5, `M${x + 5} 38V70`)]), l(NUIT, 2, "M-2 30H102"), f(EAU, "M-2 68H102V102H-2Z"), f(VERTF, "M-2 84Q30 76 48 102H-2Z"), ...rides(ECUME, [[8, 74], [40, 76], [66, 80], [84, 90], [60, 94]])],
  "monde-canal-suez": () => [fond("#f3d8a4"), soleil(80, 16, 9), onde("#e2b873", 34, 4, 3), f(EAU, "M34 32H48L78 102H8Z"), ...a(38, 68, 1.15, [f(NUIT, "M-11-2H11L7 12H-7Z"), f(ROUGE, rect(-9, -9, 6, 7)), f(ORANGE, rect(-3, -9, 6, 7)), f("#16a085", rect(3, -9, 6, 7)), f(BLANC, rect(-6, -16, 12, 7))]), ...a(84, 66, 1, [l(VERTF, 2.4, "M0 14Q2 4 0-6"), l(VERT, 2.6, "M0-6Q-8-10-12-3M0-6Q8-10 12-3M0-6Q-3-14-9-14M0-6Q3-14 9-14")]), ...rides(ECUME, [[20, 94], [52, 92]])],
  "monde-grande-dixence": () => [fond("#c4e6f0"), mont("#6f8794", 22, 50, 70, 42), neige(22, 50, 70, 42), mont("#5a7280", 76, 50, 76, 46), neige(76, 50, 76, 46), f("#5cc0c4", "M-2 42H102V54H-2Z"), f("#7d8f6a", "M-2 40L18 50L38 102H-2Z"), f("#6b7d5a", "M102 38L84 50L62 102H102Z"), f(BETON, "M14 48H86L62 98H38Z"), l(BETONF, 1.4, "M20 60H80M26 72H74M32 84H68"), l(BLANC, 2.4, "M12 48H88")],
  "monde-kariba": () => [fond("#f6c98b"), soleil(18, 18, 8), onde("#c98d4b", 30, 4, 3), f(EAU, "M-2 34H102V50H-2Z"), f("#8a5a3a", "M-2 40L14 46L26 102H-2Z"), f("#8a5a3a", "M102 40L86 46L74 102H102Z"), f(BETON, "M10 44Q50 58 90 44L78 82Q50 90 22 82Z"), ...[34, 45, 56, 67].map((x) => l(ECUME, 4, `M${x} 60Q${x + 1} 78 ${x + (x - 50) * 0.2} 94`)), f(EAUF, "M22 88Q50 80 78 88V102H22Z"), l(BLANC, 2.4, "M10 44Q50 58 90 44"), ...a(88, 34, 0.9, [l(ROCHE, 2, "M0 4V-8"), f(VERTF, "M-12-8Q0-18 12-8Z")])],
  "monde-trois-gorges": () => [fond("#cbe7e4"), mont("#5c8f7b", 18, 44, 60, 34), mont("#417562", 84, 44, 64, 38), f(EAU, "M-2 40H102V52H-2Z"), f(BETON, "M-2 44H102V74H-2Z"), ...[10, 26, 42, 58, 74, 90].map((x) => f(NUIT, rect(x - 3, 50, 6, 7))), ...[26, 42, 58, 74].map((x) => f(ECUME, `M${x - 3} 57H${x + 3}L${x + 7} 82H${x - 7}Z`)), f(EAUF, "M-2 74H18L20 82H80L84 74H102V102H-2Z"), l(ROUGE, 3, "M8 44V34H22V44"), ...eclair(50, 24, 1.1), ...rides(ECUME, [[10, 90], [44, 94], [76, 90]])],
  "monde-hoover-dam": () => [fond("#a9dbe8"), f("#c4693f", "M-2 14L20 20L34 102H-2Z"), f("#a8532f", "M102 10L78 20L66 102H102Z"), f(EAU, "M18 34H80V50H20Z"), ...[30, 42, 58, 70].flatMap((x) => [f(BETON, rect(x - 3, 20, 6, 24)), f(ROUGE, rect(x - 4, 17, 8, 4))]), ...voute(18, 82, 40, 88), l("#8a3f22", 2, "M2 34L14 38M4 54L20 58M8 76L24 78M98 32L86 36M96 52L82 56M94 74L78 78"), f("#167a6c", "M34 90Q50 84 66 90V102H34Z")],

  "france-serre-poncon": () => [fond("#e4d6f0"), mont("#8d7aa6", 24, 44, 66, 30), mont("#77648f", 78, 44, 70, 36), f("#27a5b8", "M-2 42Q50 34 102 42V74H-2Z"), ...voile(26, 56, 0.75, VIOLET), ...a(74, 54, 0.8, [f(VERT, "M-12 6Q0-6 12 6Z"), f(BLANC, rect(-4, -8, 8, 8)), f(ROUGE, "M-5-8L0-14L5-8Z")]), f("#c0ab86", "M14 66H88L102 102H-2Z"), l("#9c8762", 1.6, "M12 76H92M8 88H96"), l(BLANC, 2.2, "M14 66H88")],
  "france-migouelou": () => [fond("#dfe6f6"), mont("#7f8798", 26, 52, 76, 42), neige(26, 52, 76, 42), mont("#697184", 80, 52, 70, 34), f("#2f8fcf", "M-2 48H102V64H-2Z"), ...[4, 21, 38, 55, 72, 89].map((x) => f(BETON, `M${x - 7} 60Q${x} 52 ${x + 7} 60V90H${x - 7}Z`)), ...[-4.5, 12.5, 29.5, 46.5, 63.5, 80.5, 97.5].map((x) => f(BETONF, `M${x - 1.5} 56H${x + 1.5}L${x + 3} 92H${x - 3}Z`)), f("#77806a", "M-2 88Q50 80 102 88V102H-2Z")],
  "france-rance": () => [fond("#cfd9f2"), f(BLANC, rond(78, 18, 9)), f("#cfd9f2", rond(74, 16, 7.5)), onde(VERTF, 40, 4, 3), f("#2a86b8", "M-2 42H102V102H-2Z"), f(BETON, "M-2 50H102V64H-2Z"), ...[10, 26, 42, 58, 74, 90].map((x) => f(NUIT, `M${x - 5} 64V58a5 5 0 0 1 10 0V64Z`)), l(SOLEIL, 1.6, "M-2 52.5H102"), ...a(32, 82, 1, [f(BLANC, "M-16-3H4V-9L16 0L4 9V3H-16Z")]), ...a(72, 88, 1, [f(CIEL, "M16-3H-4V-9L-16 0L-4 9V3H16Z")]), ...rides(ECUME, [[4, 72], [54, 72], [80, 74]])],
  "france-canal-alsace": () => [fond("#dcd3f0"), onde("#6f8f6a", 38, 4, 3), f(VERT, rect(-2, 42, 104, 60)), f(EAU, "M30 42H52L70 102H-2V92Z"), f("#4bb0dd", "M78 42H86L102 74V96Z"), f(BETON, "M24 40H60V50H24Z"), f(BLANC, rect(28, 32, 14, 9)), f(VIOLET, "M26 32L35 25L44 32Z"), l(NUIT, 1.4, "M31 32V41M39 32V41"), ...peniche(34, 76, 1.05, VIOLET), ...arbre(76, 76, 1), ...arbre(84, 94, 1.1), ...rides(ECUME, [[20, 60], [36, 90], [14, 94]])],
  "france-levees-loire": () => [fond("#efe0f0"), soleil(18, 18, 8), f(VERTC, rect(-2, 40, 104, 62)), f(EAU, "M58 40H74Q50 52 58 66Q66 84 36 102H-2V88Q34 82 34 66Q34 50 58 40Z"), f(SABLE, "M34 78Q42 70 46 76Q42 86 32 86Z"), l(VERTF, 7, "M82 40Q62 52 70 68Q76 84 58 102"), l(SABLE, 2.6, "M82 40Q62 52 70 68Q76 84 58 102"), ...maison(90, 66, 0.9), ...maison(88, 90, 1, VIOLET), ...arbre(12, 66, 1), ...arbre(24, 56, 0.7)],
  "france-takamaka": () => [fond("#cdeee6"), f(VERTF, "M-2 8Q18 14 30 40L36 102H-2Z"), f("#2b7a45", "M102 4Q80 14 68 42L62 102H102Z"), f(ROCHE, "M30 58H70V102H30Z"), f(EAU, "M28 34H72V48H28Z"), f(BETON, "M26 42Q50 52 74 42L68 64Q50 70 32 64Z"), l(ECUME, 4, "M14 24V60M86 26V56"), f(NUIT, "M38 98V88a12 9 0 0 1 24 0V98Z"), ...eclair(50, 90, 0.62), l(CIEL, 2, "M50 64V79"), l(VERTC, 2.6, "M4 72Q10 64 18 70M82 74Q90 66 98 72M6 90Q14 82 22 90M80 92Q88 84 96 92")],

  "temps-pont-du-gard": () => [fond("#f8dcb0"), soleil(82, 14, 7), onde(VERT, 62, 5, 3), f("#d79a55", rect(-2, 22, 104, 12)), f("#d79a55", rect(-2, 34, 104, 18)), f("#c98a47", rect(-2, 52, 104, 30)), ...Array.from({ length: 11 }, (_, i) => f("#f8dcb0", `M${i * 9.6 - 1} 33V29a3 3 0 0 1 6 0V33Z`)), ...[0, 1, 2, 3, 4, 5].map((i) => f("#f8dcb0", `M${i * 18 - 3} 52V43a6.5 6.5 0 0 1 13 0V52Z`)), ...[0, 1, 2, 3, 4, 5].map((i) => f("#e9c48b", `M${i * 18 - 3} 84V62a6.5 6.5 0 0 1 13 0V84Z`)), f(EAU, "M-2 80Q50 74 102 80V102H-2Z"), l("#5bb5e6", 2.4, "M-2 21H102"), ...rides(ECUME, [[10, 90], [44, 92], [76, 88]])],
  "temps-canal-du-midi": () => [fond("#f9e3bd"), f("#a9b45c", rect(-2, 44, 104, 58)), f("#3c8f86", "M38 44H62L92 102H8Z"), f("#c98a47", "M16 36Q50 18 84 36V54H70a20 17 0 0 0-40 0H16Z"), l("#9c622b", 1.6, "M30 54a20 17 0 0 1 40 0"), ...arbre(10, 62, 1.7, "#6d8a3a"), ...arbre(92, 62, 1.7, "#6d8a3a"), ...arbre(6, 92, 2, VERT), ...arbre(96, 94, 2, VERT), ...a(50, 82, 0.9, [f("#d35400", "M-9-6H9L6 6H-6Z"), f(BLANC, rect(-5, -12, 10, 6))])],
  "temps-barrage-zola": () => [fond("#fbe0bd"), mont("#d9c3ad", 60, 36, 90, 28), f(EAU, "M10 36H90V52H10Z"), f("#b9764a", "M-2 26L20 38L36 102H-2Z"), f("#a5653c", "M102 24L80 38L64 102H102Z"), f("#e0b683", "M18 42Q50 54 82 42L66 90Q50 96 34 90Z"), l("#b98a55", 1.3, "M22 52Q50 63 78 52M25 62Q50 72 75 62M29 72Q50 81 71 72M32 82Q50 90 68 82M42 48V58M58 48V58M50 59V69M38 57V66M62 57V66M44 68V78M56 68V78"), ...pin(10, 46, 0.9), ...pin(92, 48, 1), ...pin(20, 84, 1), ...pin(86, 88, 1.1)],
  "temps-barrage-dardennes": () => [fond("#f7dcc0"), mont("#b8a58d", 28, 40, 90, 26), onde(VERTF, 40, 5, 3), f(EAU, "M-2 42H58Q40 64 34 102H-2Z"), f("#e6d3b3", "M58 40H72Q62 62 64 102H34Q40 64 58 40Z"), l("#c3ab84", 1.4, "M54 52H67M48 64H64M43 76H63M39 88H63"), f("#8d9c4e", "M72 40H102V102H64Q62 62 72 40Z"), ...pin(82, 62, 1.1), ...pin(94, 80, 1.2), ...pin(78, 92, 1), ...goutte(18, 72, 1.5, BLANC), ...rides(ECUME, [[4, 52], [24, 56], [4, 92]])],
  "temps-barrage-rizzanese": () => [fond("#f9dfc2"), soleil(76, 16, 8), mont("#7f9465", 26, 46, 80, 28), mont("#64794f", 84, 46, 70, 24), f(EAU, "M-2 40H102V50H-2Z"), f(BETON, "M8 44H92L72 92H28Z"), ...[36, 50, 64].map((x) => f(ECUME, `M${x - 4} 48H${x + 4}L${x * 0.8 + 14} 92H${x * 0.8 + 6}Z`)), ...[29, 43, 57, 71].map((x) => f(BETONF, rect(x - 1.5, 38, 3, 14))), l(NUIT, 2, "M8 39H92"), f("#5d7043", "M-2 48L10 46L32 102H-2Z"), f("#5d7043", "M102 48L90 46L68 102H102Z"), f(EAUF, "M26 92Q50 86 74 92V102H26Z")],
  "temps-canal-seine-nord": () => [fond("#fbe4c8"), ...nuage(20, 16, 0.8), onde(VERTC, 48, 3, 3), f(EAU, "M-2 40H102V48H-2Z"), f(BETON, "M-2 46H102V56H-2Z"), ...[12, 38, 64, 90].map((x) => f(BETONF, `M${x - 3} 56H${x + 3}L${x + 4} 86H${x - 4}Z`)), ...peniche(34, 40, 0.95, "#d35400"), f(EAUF, "M-2 82Q50 76 102 82V102H-2Z"), l(JAUNE, 3, "M80 44V12M62 16H98"), l(NUIT, 1.2, "M68 17V28"), f(ROUGE, rect(64, 28, 8, 5)), ...rides(ECUME, [[8, 92], [48, 90], [78, 94]])],
};

// Dos des cartes : un barrage dont les sept plots portent la couleur des sept familles
export function formesDos(couleurs) {
  return [
    [CIEL, rect(-2, -2, 104, 144)], soleil(76, 20, 8), f("#5aa86a", "M-2 40Q24 22 50 38T102 32V70H-2Z"), f(EAU, "M-2 48Q50 42 102 48V84H-2Z"),
    ...rides(ECUME, [[14, 54, 14], [44, 51, 14], [72, 55, 14]]),
    f(BETON, "M4 62Q50 74 96 62L70 122Q50 127 30 122Z"),
    ...couleurs.map((c, i) => { const k = i - 3; return f(c, `M${50 + k * 11 - 3.6} ${70.5 - k * k * 0.55}H${50 + k * 11 + 3.6}L${50 + k * 5.2 + 1.8} 114H${50 + k * 5.2 - 1.8}Z`); }),
    l(BLANC, 3, "M4 62Q50 74 96 62"),
    f(VERTF, "M-2 54Q12 58 18 76Q34 98 34 142H-2Z"), f(VERT, "M102 52Q90 58 84 74Q66 100 66 142H102Z"),
    l(VERTC, 1.8, "M4 74Q14 92 16 112M6 100Q14 116 14 130M94 76Q84 96 82 114M95 104Q88 118 88 130"),
    f(EAUF, "M32 124Q50 116 68 124L70 142H30Z"),
  ];
}
export const SEPT = "M22 20H78V34L52 92H33L56 38H22Z";

/* ---------- Couleurs lisibles : même règle que lib/color.ts du projet (contraste de 4,5:1) ---------- */
const rvb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (h) => rvb(h).map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
export const contraste = (x, y) => { const [h, b] = [lum(x), lum(y)].sort((p, q) => q - p); return (h + 0.05) / (b + 0.05); };
export function lisible(c, surFond, vers = 0) { // fonce (vers = 0) ou éclaircit (vers = 255) jusqu'à 4,6:1
  for (let i = 0; i < 40 && contraste(c, surFond) < 4.6; i++) c = "#" + rvb(c).map((v) => Math.round(v + (vers - v) * 0.07).toString(16).padStart(2, "0")).join("");
  return c;
}

/* ---------- Tracé sur canvas ---------- */
export const POLICE = "Geist, system-ui, sans-serif";
function formes(x, liste, k) {
  for (const [c, d, w, t] of liste) {
    x.save();
    if (t) { x.translate(t[0], t[1]); x.scale(t[2], t[2]); }
    const p = new Path2D(d);
    if (w) { x.strokeStyle = c; x.lineWidth = w; x.lineCap = x.lineJoin = "round"; x.stroke(p); }
    else { // ombre légère sous chaque découpe : l'effet « papier »
      x.shadowColor = "rgba(23,30,40,.32)"; x.shadowBlur = 1.6 * k; x.shadowOffsetY = 0.7 * k;
      x.fillStyle = c; x.fill(p);
    }
    x.restore();
  }
}
const lignes = (x, texte, large) => {
  const r = [""];
  for (const m of texte.split(" ")) { const e = r.at(-1) ? r.at(-1) + " " + m : m; if (x.measureText(e).width > large && r.at(-1)) r.push(m); else r[r.length - 1] = e; }
  return r;
};
const FENETRE = "M12 6H88Q94 6 94 12V80Q88 87 80 83T64 84T48 84T32 84T18 84T6 81V12Q6 6 12 6Z";

// Face d'une carte dans un repère de 100 × 140, à l'échelle k
export function dessinerCarte(x, carte, famille, k) {
  const teinte = lisible(famille.couleur, "#ffffff");
  x.save(); x.scale(k, k);
  x.fillStyle = "#ffffff"; x.fillRect(0, 0, 100, 140);
  x.save(); x.clip(new Path2D(FENETRE)); x.translate(5, 2); x.scale(0.9, 0.9);
  formes(x, DESSINS[carte.id]?.() ?? [fond(famille.couleur)], k); x.restore();
  x.fillStyle = "#ffffff"; x.fill(new Path2D("M0 0H21V13Q21 21 13 21H0Z")); x.fill(new Path2D("M28 0H72V8Q72 14 66 14H34Q28 14 28 8Z"));
  x.textBaseline = "alphabetic"; x.fillStyle = teinte;
  x.textAlign = "center"; x.font = `15px ${POLICE}`; x.fillText(String(carte.num), 11.5, 17);
  let t = 5.6; x.font = `${t}px ${POLICE}`; while (x.measureText(famille.nom).width > 40) x.font = `${(t -= 0.3)}px ${POLICE}`;
  x.fillText(famille.nom, 50, 10);
  x.textAlign = "left"; t = 9.4; x.font = `${t}px ${POLICE}`;
  while (x.measureText(carte.court).width > 88) x.font = `${(t -= 0.3)}px ${POLICE}`;
  x.fillText(carte.court, 6, 98); x.fillRect(6, 101, Math.min(88, x.measureText(carte.court).width), 1);
  x.fillStyle = ENCRE; x.font = `5.3px ${POLICE}`;
  lignes(x, carte.phrase, 88).slice(0, 4).forEach((s, i) => x.fillText(s, 6, 109 + i * 6.5));
  for (let i = 1; i <= 6; i++) { x.fillStyle = i === carte.num ? teinte : "#d9d3c6"; x.fill(new Path2D(rond(32.5 + i * 5, 135.6, 1.4))); }
  x.strokeStyle = "#cfc7b8"; x.lineWidth = 0.9; x.stroke(new Path2D("M6 .5H94Q99.5 .5 99.5 6V134Q99.5 139.5 94 139.5H6Q.5 139.5 .5 134V6Q.5 .5 6 .5Z"));
  x.restore();
}
export function dessinerDos(x, couleurs, k, couverture = false) {
  x.save(); x.scale(k, k);
  x.fillStyle = "#ffffff"; x.fillRect(0, 0, 100, 140);
  x.save(); if (!couverture) x.clip(new Path2D("M12 6H88Q94 6 94 12V128Q94 134 88 134H12Q6 134 6 128V12Q6 6 12 6Z"));
  formes(x, formesDos(couleurs), k);
  if (couverture) {
    formes(x, [f("#ffffff", SEPT), f(NUIT, "M0 104H100V130H0Z")], k * 1.6);
    x.fillStyle = "#ffffff"; x.textAlign = "center"; x.font = `11.5px ${POLICE}`; x.fillText("familles", 50, 115.5); x.font = `8px ${POLICE}`; x.fillText("des barrages", 50, 125.5);
  }
  x.restore(); x.restore();
}
