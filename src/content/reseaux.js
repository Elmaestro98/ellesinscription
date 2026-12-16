// RÉSEAUX SOCIAUX DU CLUB ELLES
// Colle l'adresse complète de chaque page entre les guillemets, par exemple :
//   url: "https://www.instagram.com/elles.sn",
// Un réseau sans adresse reste caché (jamais de lien cassé).
// Par sécurité, seules les adresses facebook.com, instagram.com et tiktok.com sont acceptées.

export const RESEAUX = [
  { id: "facebook", nom: "Facebook", url: "https://www.facebook.com/profile.php?id=61597439364189" },
  { id: "instagram", nom: "Instagram", url: "https://www.instagram.com/ellessn27/" },
  { id: "tiktok", nom: "TikTok", url: "https://www.tiktok.com/@ellessn" },
];

const DOMAINES = {
  facebook: /^https:\/\/(www\.|m\.|web\.)?(facebook\.com|fb\.com)\/.+/i,
  instagram: /^https:\/\/(www\.)?instagram\.com\/.+/i,
  tiktok: /^https:\/\/(www\.)?tiktok\.com\/.+/i,
};

/** Les réseaux qui ont une adresse valide. */
export function reseauxActifs() {
  return RESEAUX.filter((r) => DOMAINES[r.id]?.test(String(r.url).trim()));
}

// GROUPE WHATSAPP DU CLUB : lien d'invitation ajouté au message de partage
// (écran de bienvenue, bouton pour inviter une amie). Laisser "" pour ne pas l'afficher.
export const GROUPE_WHATSAPP = "https://chat.whatsapp.com/HPlLtn6d9IcGcUlm3eTcJi";

/** Le lien du groupe WhatsApp s'il est valide, sinon null. */
export function lienGroupeWhatsApp() {
  const u = String(GROUPE_WHATSAPP).trim();
  return /^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]+$/.test(u) ? u : null;
}
