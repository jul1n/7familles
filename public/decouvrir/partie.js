// Une partie à deux, d'après la règle imprimée du jeu (lib/rules.ts) :
// 7 cartes chacun, le reste en pioche ; on demande une carte d'une famille que l'on a déjà en main ;
// si l'autre l'a, il la donne et on rejoue ; sinon on pioche, et « bonne pioche » permet aussi de rejouer.
// Seule convention ajoutée : une main vide reprend une carte dans la pioche au début de son tour.
// Une carte est un nombre de 0 à 41 ; sa famille est la partie entière de carte / 6.
export const TOUTES = Array.from({ length: 42 }, (_, i) => i);
export const famille = (c) => Math.floor(c / 6);
const autre = (j) => (j === "moi" ? "page" : "moi");

export function battre(alea = Math.random) {
  const t = [...TOUTES];
  for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(alea() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; }
  return t;
}

export class Partie {
  constructor(alea = Math.random) {
    this.alea = alea; const t = battre(alea);
    this.mains = { moi: [], page: [] }; this.posees = { moi: [], page: [] };
    for (let i = 0; i < 7; i++) { this.mains.moi.push(t.pop()); this.mains.page.push(t.pop()); }
    this.pioche = t; this.tour = "moi"; this.voulue = null;
    this.su = new Set(); this.refus = new Map(); this.n = 0; // ce que la page a appris en écoutant, jamais votre main
    this.poser("moi"); this.poser("page"); this.ranger();
  }
  ranger() { this.mains.moi.sort((a, b) => a - b); }
  get finie() { return this.posees.moi.length + this.posees.page.length === 7; }
  familles(j) { return [...new Set(this.mains[j].map(famille))].sort((a, b) => a - b); }
  manquantes(j, f) { return TOUTES.slice(f * 6, f * 6 + 6).filter((c) => !this.mains[j].includes(c)); }
  // Pose les familles complètes ; renvoie leurs numéros
  poser(j) {
    const faites = this.familles(j).filter((f) => this.manquantes(j, f).length === 0);
    for (const f of faites) { this.mains[j] = this.mains[j].filter((c) => famille(c) !== f); this.posees[j].push(f); }
    return faites;
  }
  recevoir(j, c) { this.mains[j].push(c); const f = this.poser(j); this.ranger(); return f; }
  // Début de tour : une main vide pioche une carte ; sans pioche, elle passe
  preparer(j = this.tour) { if (!this.mains[j].length && this.pioche.length) this.recevoir(j, this.pioche.pop()); return this.mains[j].length > 0; }
  // Le joueur dont c'est le tour demande la carte c. Renvoie { donnee, faites }
  demander(c) {
    const j = this.tour, a = autre(j); this.n++;
    if (!this.familles(j).includes(famille(c)) || this.mains[j].includes(c)) throw new Error("Demande interdite par la règle");
    if (this.mains[a].includes(c)) {
      this.mains[a] = this.mains[a].filter((x) => x !== c);
      if (j === "moi") this.su.add(c); else this.su.delete(c);
      return { donnee: true, faites: this.recevoir(j, c) };
    }
    if (j === "page") this.refus.set(c, this.n);
    this.voulue = c;
    if (!this.pioche.length) this.passer();
    return { donnee: false, faites: [] };
  }
  piocher() {
    const j = this.tour, c = this.pioche.pop(), bonne = c === this.voulue;
    if (bonne && j === "moi") this.su.add(c);
    const faites = this.recevoir(j, c); this.voulue = null;
    if (!bonne) this.passer();
    return { carte: c, bonne, faites };
  }
  passer() { this.tour = autre(this.tour); this.voulue = null; }
  // Choix de la page : une carte qu'elle sait chez vous, sinon la famille où elle est la plus avancée
  choixPage() {
    let mieux = null, score = -1;
    for (const f of this.familles("page")) for (const c of this.manquantes("page", f)) {
      const vieux = this.refus.has(c) ? this.n - this.refus.get(c) : 99;
      const s = (this.su.has(c) ? 100 : 0) + (6 - this.manquantes("page", f).length) * 2 + Math.min(vieux, 8) + this.alea() * 3;
      if (s > score) { score = s; mieux = c; }
    }
    return mieux;
  }
}
