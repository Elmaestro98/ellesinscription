// Utilitaires téléphone, partagés entre le formulaire (navigateur) et le serveur.

export const PREFIXES = ["70", "75", "76", "77", "78", "33"];

/**
 * Transforme "+221 77 123 45 67", "00221771234567" ou "77-123-45-67"
 * en "771234567". Renvoie null si le numéro n'est pas sénégalais valide.
 */
export function normalizePhone(input) {
  let d = String(input ?? "").replace(/\D/g, "");
  if (d.startsWith("00221")) d = d.slice(5);
  else if (d.startsWith("221") && d.length === 12) d = d.slice(3);
  if (d.length !== 9) return null;
  if (!PREFIXES.includes(d.slice(0, 2))) return null;
  return d;
}

/** "771234567" → "77 123 45 67" */
export function formatPhone(d) {
  const s = String(d ?? "");
  if (s.length !== 9) return s;
  return `${s.slice(0, 2)} ${s.slice(2, 5)} ${s.slice(5, 7)} ${s.slice(7)}`;
}
