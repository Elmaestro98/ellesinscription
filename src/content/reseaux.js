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
