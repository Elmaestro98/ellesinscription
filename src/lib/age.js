// Date de naissance : vérification et calcul de l'âge.
// Partagé par le formulaire (navigateur) et par le serveur, qui revérifie tout.
import { TRANCHES_AGE } from "./tranches";

export const AGE_MIN = 35; // le club accueille les femmes à partir de 35 ans
export const AGE_MAX = 100; // au-delà, c'est très probablement une erreur de saisie

export const MOIS = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];

// Date du jour au Sénégal (fuseau Africa/Dakar = heure universelle, sans heure d'été)
function aujourdhui(maintenant = new Date()) {
  return { a: maintenant.getUTCFullYear(), m: maintenant.getUTCMonth() + 1, j: maintenant.getUTCDate() };
}

/** Années proposées dans le formulaire : de la plus récente possible (35 ans) à 100 ans. */
export function anneesProposees(maintenant = new Date()) {
  const { a } = aujourdhui(maintenant);
  const liste = [];
  for (let x = a - AGE_MIN; x >= a - AGE_MAX; x--) liste.push(String(x));
  return liste;
}

/** "AAAA-MM-JJ" si le jour, le mois et l'année forment une vraie date, sinon null. */
export function dateIso(jour, mois, annee) {
  const j = Number(jour), m = Number(mois), a = Number(annee);
  if (!Number.isInteger(j) || !Number.isInteger(m) || !Number.isInteger(a)) return null;
  const d = new Date(Date.UTC(a, m - 1, j));
  if (d.getUTCFullYear() !== a || d.getUTCMonth() !== m - 1 || d.getUTCDate() !== j) return null;
  return `${a}-${String(m).padStart(2, "0")}-${String(j).padStart(2, "0")}`;
}

/** Âge en années révolues à la date du jour, ou null si la date n'est pas valide. */
export function ageDepuis(iso, maintenant = new Date()) {
  const r = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso ?? ""));
  if (!r || !dateIso(r[3], r[2], r[1])) return null;
  const [a, m, j] = [Number(r[1]), Number(r[2]), Number(r[3])];
  const t = aujourdhui(maintenant);
  let age = t.a - a;
  if (t.m < m || (t.m === m && t.j < j)) age -= 1; // anniversaire pas encore passé cette année
  return age;
}

/** Tranche d'âge correspondant à un âge (pour les statistiques de l'admin). */
export function trancheDepuisAge(age) {
  if (age >= 55) return TRANCHES_AGE[2];
  if (age >= 45) return TRANCHES_AGE[1];
  return TRANCHES_AGE[0];
}

/** "12 mars 1985" à partir de "1985-03-12". */
export function dateLisible(iso) {
  const r = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso ?? ""));
  return r ? `${Number(r[3])} ${MOIS[Number(r[2]) - 1]} ${r[1]}` : "";
}

/** Message d'erreur pour une date de naissance, ou null si elle est acceptée. */
export function erreurNaissance(iso, maintenant = new Date()) {
  const age = ageDepuis(iso, maintenant);
  if (age === null) return "Indiquez une date de naissance valide.";
  if (age < AGE_MIN) return `L'inscription est réservée aux femmes de ${AGE_MIN} ans et plus.`;
  if (age > AGE_MAX) return "Vérifiez votre année de naissance.";
  return null;
}
