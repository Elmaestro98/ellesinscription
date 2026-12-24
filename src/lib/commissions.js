// Les commissions du club, et les étapes de leur élection.
// Pour ajouter ou renommer une commission : modifier cette liste.
// ⚠️ Ne pas changer un "slug" une fois que les candidatures ont commencé :
// c'est lui qui relie la commission à ses candidatures et à ses votes dans la base.

export const COMMISSIONS = [
  {
    slug: "evenementiel",
    nom: "Commission organisation et événementiel",
    court: "Organisation et événementiel",
    mission: "Prépare et fait vivre les rencontres, sorties et événements du club.",
  },
  {
    slug: "solidarite",
    nom: "Commission solidarité et actions sociales",
    court: "Solidarité et actions sociales",
    mission: "Porte l'entraide entre membres et les actions sociales du club.",
  },
  {
    slug: "partenariats",
    nom: "Commission partenariat et relations extérieures",
    court: "Partenariat et relations extérieures",
    mission: "Noue et entretient les liens avec les partenaires et les institutions.",
  },
  {
    slug: "communication",
    nom: "Commission communication et marketing",
    court: "Communication et marketing",
    mission: "Fait connaître le club : réseaux sociaux, visuels, annonces.",
  },
  {
    slug: "finance",
    nom: "Commission finance",
    court: "Finance",
    mission: "Suit les cotisations, le budget et les comptes du club.",
  },
  {
    slug: "formation",
    nom: "Commission formation et développement personnel",
    court: "Formation et développement personnel",
    mission: "Propose ateliers, formations et moments pour grandir ensemble.",
  },
  {
    slug: "adhesion",
    nom: "Commission adhésion et intégration",
    court: "Adhésion et intégration",
    mission: "Accueille les nouvelles membres et les aide à trouver leur place.",
  },
];

export function trouverCommission(slug) {
  return COMMISSIONS.find((c) => c.slug === slug) || null;
}

// Les étapes d'une élection, dans l'ordre.
export const ETAPES = {
  candidatures: { libelle: "Candidatures ouvertes", court: "Candidatures" },
  vote: { libelle: "Vote en cours", court: "Vote" },
  cloture: { libelle: "Vote terminé", court: "Terminé" },
  resultats: { libelle: "Résultats publiés", court: "Résultats" },
};
export const ORDRE_ETAPES = Object.keys(ETAPES);
export const ETAPE_DEPART = "candidatures";

export function estEtape(v) {
  return Object.hasOwn(ETAPES, v);
}

// Longueur de la présentation d'une candidate
export const PRESENTATION_MIN = 30;
export const PRESENTATION_MAX = 600;

/** Nombre maximum de membres par commission (les candidates à la présidence n'y comptent pas). */
export const MEMBRES_MAX = 5;
