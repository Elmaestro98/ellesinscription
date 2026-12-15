// "Cerveau" du chatbot : lit la fiche du club (src/content/club.md)
// et trouve la meilleure réponse à une question tapée librement.

export const MARQUEUR = "À COMPLÉTER";

/** Minuscules, sans accents ni ponctuation : "C'est où ?" → "c est ou" */
export function normaliser(s) {
  return String(s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/* ---------- Lecture de la fiche ---------- */

/** Transforme le texte de club.md en liste de questions/réponses. */
export function lireFiche(md) {
  const texte = String(md).replace(/<!--[\s\S]*?-->/g, "").replace(/\r/g, "");
  const blocs = texte.split(/^## /m).slice(1);
  const sujets = [];

  for (const bloc of blocs) {
    const lignes = bloc.split("\n");
    const titre = lignes.shift().trim();
    let motsCles = [];
    let suite = [];
    let i = 0;
    for (; i < lignes.length; i++) {
      const l = lignes[i].trim();
      const m = l.match(/^(mots-cl[eé]s|suite)\s*:\s*(.*)$/i);
      if (m) {
        const liste = m[2].split(",").map((x) => x.trim()).filter(Boolean);
        if (/^mots/i.test(m[1])) motsCles = liste;
        else suite = liste;
      } else if (l === "") {
        continue;
      } else break;
    }
    // On cache les lignes "À COMPLÉTER" au public.
    const reponse = lignes
      .slice(i)
      .filter((l) => !l.toUpperCase().includes(MARQUEUR.toUpperCase()) && !l.includes("A COMPLETER"))
      .join("\n")
      .trim();

    const special = titre.match(/^\[(.+)\]$/)?.[1] ?? null;
    sujets.push({
      id: special || normaliser(titre).replace(/ /g, "-"),
      titre,
      special,
      motsCles: motsCles.map(normaliser).filter(Boolean),
      suite,
      reponse, // vide = info pas encore disponible
    });
  }
  return sujets;
}

/* ---------- Recherche de la meilleure réponse ---------- */

const MOTS_VIDES = new Set(
  "le la les un une des de du d l a au aux et ou en je tu il elle on nous vous ils elles me te se ma ta sa mon ton son mes tes ses est c ce ca cela que qui quoi quel quelle quels quelles comment pour par sur dans avec pas ne y t s qu j m n est-ce esque".split(
    " ",
  ),
);

// Distance de Levenshtein (nombre de fautes de frappe entre deux mots).
function distance(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(
        d[i - 1][j] + 1,
        d[i][j - 1] + 1,
        d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
  return d[a.length][b.length];
}

function motProche(mot, mots) {
  for (const m of mots) {
    if (m === mot) return 2;
    if (mot.length >= 4 && (m.startsWith(mot) || mot.startsWith(m)) && m.length >= 4) return 1.5;
    if (mot.length >= 5 && distance(mot, m) <= (mot.length >= 8 ? 2 : 1)) return 1.2;
  }
  return 0;
}

/**
 * Renvoie le sujet qui correspond le mieux au message, ou null si rien ne colle.
 */
export function trouverReponse(message, sujets) {
  const msg = normaliser(message);
  if (!msg) return null;
  const mots = msg.split(" ").filter((m) => !MOTS_VIDES.has(m));
  const motsTous = msg.split(" ");

  // Clic sur une suggestion : correspondance exacte avec le titre.
  const exact = sujets.find((s) => !s.special && normaliser(s.titre) === msg);
  if (exact) return exact;

  let meilleur = null;
  let meilleurScore = 0;
  for (const s of sujets) {
    if (s.special) continue;
    let score = 0;
    for (const k of s.motsCles) {
      if (k.includes(" ")) {
        if (` ${msg} `.includes(` ${k} `)) score += 3; // expression entière
      } else if (MOTS_VIDES.has(k)) {
        if (motsTous.includes(k)) score += 0.5;
      } else {
        score += motProche(k, mots);
      }
    }
    // Les mots du titre comptent un peu.
    for (const t of normaliser(s.titre).split(" ")) {
      if (t.length > 3 && !MOTS_VIDES.has(t) && mots.includes(t)) score += 0.5;
    }
    if (score > meilleurScore) {
      meilleurScore = score;
      meilleur = s;
    }
  }
  return meilleurScore >= 1.2 ? meilleur : null;
}
