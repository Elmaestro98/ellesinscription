// Utilitaires téléphone, partagés entre le formulaire (navigateur) et le serveur.
//
// Deux formes sont enregistrées dans la base :
//  - numéro sénégalais : 9 chiffres, sans indicatif ("771234567"), comme avant ;
//  - numéro étranger   : format international "+" suivi de 8 à 15 chiffres ("+33612345678").

export const PREFIXES = ["70", "75", "76", "77", "78", "33"];

function senegalais(d) {
  return d.length === 9 && PREFIXES.includes(d.slice(0, 2)) ? d : null;
}

/**
 * "+221 77 123 45 67", "00221771234567", "77-123-45-67" → "771234567"
 * "+33 6 12 34 56 78", "0033612345678"                   → "+33612345678"
 * Renvoie null si le numéro n'est pas valide.
 */
export function normalizePhone(input) {
  const brut = String(input ?? "").trim();
  let d = brut.replace(/\D/g, "");
  const international = brut.startsWith("+") || d.startsWith("00");

  if (international) {
    if (d.startsWith("00")) d = d.slice(2);
    // Indicatif du Sénégal : on garde la forme courte habituelle
    if (d.startsWith("221")) return senegalais(d.slice(3));
    // Autre pays : 8 à 15 chiffres, l'indicatif ne commence jamais par 0
    if (d.length < 8 || d.length > 15 || d.startsWith("0")) return null;
    return `+${d}`;
  }

  if (d.startsWith("221") && d.length === 12) d = d.slice(3);
  return senegalais(d);
}

/** Le numéro est-il étranger (hors Sénégal) ? */
export function estEtranger(n) {
  return String(n ?? "").startsWith("+");
}

/** Numéro pour WhatsApp (wa.me) : chiffres avec l'indicatif, sans "+". */
export function numeroWhatsApp(n) {
  const s = String(n ?? "");
  return estEtranger(s) ? s.slice(1) : `221${s}`;
}

/** Lien d'appel "tel:+…". */
export function lienAppel(n) {
  return `tel:+${numeroWhatsApp(n)}`;
}

// Indicatifs de pays à 1 ou 2 chiffres (tous les autres en ont 3).
const INDICATIFS_COURTS = new Set([
  "1", "7", "20", "27", "30", "31", "32", "33", "34", "36", "39", "40", "41", "43", "44", "45",
  "46", "47", "48", "49", "51", "52", "53", "54", "55", "56", "57", "58", "60", "61", "62",
  "63", "64", "65", "66", "81", "82", "84", "86", "90", "91", "92", "93", "94", "95", "98",
]);

/** "771234567" → "77 123 45 67" ; "+33612345678" → "+33 6 12 34 56 78" */
export function formatPhone(n) {
  const s = String(n ?? "");
  if (estEtranger(s)) {
    const d = s.slice(1);
    const l = INDICATIFS_COURTS.has(d.slice(0, 1)) ? 1 : INDICATIFS_COURTS.has(d.slice(0, 2)) ? 2 : 3;
    const reste = d.slice(l);
    // groupes de 2 chiffres en partant de la fin
    const groupes = [];
    for (let i = reste.length; i > 0; i -= 2) groupes.unshift(reste.slice(Math.max(0, i - 2), i));
    return `+${d.slice(0, l)} ${groupes.join(" ")}`;
  }
  if (s.length !== 9) return s;
  return `${s.slice(0, 2)} ${s.slice(2, 5)} ${s.slice(5, 7)} ${s.slice(7)}`;
}
