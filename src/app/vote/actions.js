"use server";
// Actions publiques des élections : déposer une candidature, voter, rejoindre une commission.
// Tout est revérifié ici, côté serveur : numéro inscrit au club, bonne étape,
// un seul vote par membre et par commission, nombre d'essais limité.
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { query, normalizePhone } from "@/lib/db";
import { essai, ipDepuis } from "@/lib/limite";
import { trouverCommission, PRESENTATION_MIN, PRESENTATION_MAX, MEMBRES_MAX } from "@/lib/commissions";
import { assurerTablesVote, etapeCommission, membreParTelephone } from "@/lib/vote";

const NUMERO_INVALIDE =
  "Numéro invalide. Au Sénégal : 9 chiffres (ex. 77 123 45 67). À l'étranger : commencez par l'indicatif (ex. +33 6 12 34 56 78).";
const PAS_MEMBRE = "Ce numéro n'est pas inscrit au club. Utilisez le numéro donné lors de votre inscription.";
const ERREUR = "Erreur du serveur, réessayez dans un instant.";

// Photo des candidates : JPEG déjà réduit par le téléphone (environ 50 Ko).
const PHOTO_MAX = 300 * 1024; // 300 Ko maximum, par sécurité

/** "data:image/jpeg;base64,…" → octets de l'image, ou null si ce n'est pas un vrai JPEG raisonnable. */
function lirePhoto(donnee) {
  if (typeof donnee !== "string") return null;
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(donnee);
  if (!m || m[1].length > Math.ceil((PHOTO_MAX * 4) / 3) + 4) return null;
  const octets = Buffer.from(m[1], "base64");
  // Un fichier JPEG commence toujours par FF D8 FF : on refuse tout le reste.
  if (octets.length < 1000 || octets.length > PHOTO_MAX) return null;
  if (octets[0] !== 0xff || octets[1] !== 0xd8 || octets[2] !== 0xff) return null;
  return octets;
}

async function limiter(nom, max) {
  const ip = ipDepuis(await headers());
  return essai(nom, ip, max, 10 * 60 * 1000);
}

/**
 * Inscrit la membre dans la commission, si elle n'est dans aucune.
 * Une membre ne fait partie que d'UNE commission (règle aussi imposée par la base).
 * Renvoie { nouvelle: true } si elle vient d'entrer, { nouvelle: false } si elle en faisait
 * déjà partie, { autre: "slug" } si elle est déjà dans une autre commission,
 * ou { complet: true } si la commission a déjà ses MEMBRES_MAX membres.
 */
async function inscrireDans(slug, memberId) {
  let rowCount;
  try {
    ({ rowCount } = await query(
      "INSERT INTO commission_membres (commission, member_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
      [slug, memberId],
    ));
  } catch (e) {
    // La base refuse une 6e membre (voir la règle dans src/lib/vote.js).
    if (e?.code === "EL005") return { complet: true };
    throw e;
  }
  if (rowCount) return { nouvelle: true };
  const { rows } = await query("SELECT commission FROM commission_membres WHERE member_id = $1", [memberId]);
  const actuelle = rows[0]?.commission;
  if (!actuelle || actuelle === slug) return { nouvelle: false };
  return { autre: actuelle };
}

const COMPLET = `Cette commission est complète : elle a déjà ses ${MEMBRES_MAX} membres. Choisissez une autre commission.`;

const UNE_CANDIDATURE = "Vous avez déjà une candidature en cours. Une seule candidature à la présidence par membre.";

function dejaCandidate(sa, ici) {
  if (sa === ici) return "Vous êtes déjà candidate à cette commission.";
  const nom = trouverCommission(sa)?.court ?? sa;
  return `Vous êtes déjà candidate à la présidence de la commission « ${nom} ». Une seule candidature par membre : pour changer, contactez le bureau.`;
}

function dejaAilleurs(slug) {
  const nom = trouverCommission(slug)?.court ?? slug;
  return `Vous faites déjà partie de la commission « ${nom} ». Une membre ne peut rejoindre qu'une seule commission : pour changer, contactez le bureau.`;
}

/** Une membre se présente à une commission. */
export async function deposerCandidature(slug, telephone, presentation, photo, consentPhoto, piege = "") {
  const commission = trouverCommission(slug);
  if (!commission) return { ok: false, erreur: "Commission introuvable." };

  // Champ invisible rempli : c'est un robot, on fait semblant que tout va bien.
  if (typeof piege === "string" && piege.trim()) return { ok: true, prenom: "" };

  if (!(await limiter("candidature", 5)).ok) {
    return { ok: false, erreur: "Trop d'essais. Réessayez dans quelques minutes." };
  }

  const tel = normalizePhone(telephone);
  if (!tel) return { ok: false, champ: "telephone", erreur: NUMERO_INVALIDE };

  const texte = typeof presentation === "string" ? presentation.trim() : "";
  if (texte.length < PRESENTATION_MIN) {
    return { ok: false, champ: "presentation", erreur: `Présentez-vous en quelques phrases (au moins ${PRESENTATION_MIN} caractères).` };
  }
  if (texte.length > PRESENTATION_MAX) {
    return { ok: false, champ: "presentation", erreur: `Votre présentation est trop longue (${PRESENTATION_MAX} caractères maximum).` };
  }

  // La photo est obligatoire, avec l'accord de la candidate pour l'afficher.
  const image = lirePhoto(photo);
  if (!image) return { ok: false, champ: "photo", erreur: "Ajoutez une photo de vous (format photo classique)." };
  if (consentPhoto !== true) {
    return { ok: false, champ: "consent", erreur: "Cochez la case pour accepter que votre photo soit affichée." };
  }

  try {
    await assurerTablesVote();
    if ((await etapeCommission(slug)) !== "candidatures") {
      return { ok: false, erreur: "Les candidatures sont fermées pour cette commission." };
    }
    const membre = await membreParTelephone(tel);
    if (!membre) return { ok: false, champ: "telephone", erreur: PAS_MEMBRE };

    // Toute membre peut se présenter, dans n'importe quelle commission (même complète) :
    // une candidate ne prend pas de place de membre. Mais une seule candidature par membre
    // (une candidature refusée par le bureau ne compte plus).
    const { rows: deja } = await query(
      "SELECT commission FROM vote_candidatures WHERE member_id = $1 AND statut <> 'refusee' LIMIT 1",
      [membre.id],
    );
    if (deja.length) return { ok: false, champ: "telephone", erreur: dejaCandidate(deja[0].commission, slug) };

    await query(
      `INSERT INTO vote_candidatures (commission, member_id, presentation, photo, photo_type)
       VALUES ($1, $2, $3, $4, 'image/jpeg')`,
      [slug, membre.id, texte, image],
    );
    revalidatePath("/admin/vote");
    revalidatePath("/vote");
    revalidatePath(`/vote/${slug}`);
    return { ok: true, prenom: membre.prenom };
  } catch (e) {
    if (e?.code === "23505") {
      // Deux envois au même instant, ou ancienne candidature refusée dans cette commission.
      const ici = e.constraint !== "vote_candidatures_une_seule";
      return {
        ok: false,
        champ: "telephone",
        erreur: ici ? "Vous avez déjà déposé une candidature à cette commission." : UNE_CANDIDATURE,
      };
    }
    console.error("[deposerCandidature]", e);
    return { ok: false, erreur: ERREUR };
  }
}

/** Une membre vote pour une candidate (une seule fois par commission). */
export async function voter(slug, telephone, candidatureId) {
  const commission = trouverCommission(slug);
  if (!commission) return { ok: false, erreur: "Commission introuvable." };

  if (!(await limiter("vote", 15)).ok) {
    return { ok: false, erreur: "Trop d'essais. Réessayez dans quelques minutes." };
  }

  const id = Number(candidatureId);
  if (!Number.isInteger(id) || id <= 0) return { ok: false, champ: "choix", erreur: "Choisissez une candidate." };

  const tel = normalizePhone(telephone);
  if (!tel) return { ok: false, champ: "telephone", erreur: NUMERO_INVALIDE };

  try {
    await assurerTablesVote();
    if ((await etapeCommission(slug)) !== "vote") {
      return { ok: false, erreur: "Le vote n'est pas ouvert pour cette commission." };
    }
    const membre = await membreParTelephone(tel);
    if (!membre) return { ok: false, champ: "telephone", erreur: PAS_MEMBRE };

    // On n'enregistre le vote que si la candidate est bien validée dans CETTE commission.
    const { rowCount } = await query(
      `INSERT INTO vote_bulletins (commission, member_id, candidature_id)
       SELECT $1, $2, c.id FROM vote_candidatures c
        WHERE c.id = $3 AND c.commission = $1 AND c.statut = 'validee'`,
      [slug, membre.id, id],
    );
    if (!rowCount) return { ok: false, champ: "choix", erreur: "Cette candidate n'est plus disponible. Rechargez la page." };

    revalidatePath("/admin/vote");
    return { ok: true, prenom: membre.prenom };
  } catch (e) {
    if (e?.code === "23505") {
      return { ok: false, champ: "telephone", erreur: "Vous avez déjà voté pour cette commission. Un seul vote par membre." };
    }
    console.error("[voter]", e);
    return { ok: false, erreur: ERREUR };
  }
}

/**
 * Une membre rejoint UNE commission, sans se présenter à la présidence.
 * Possible à toutes les étapes de l'élection.
 * Renvoie { ok, prenom, commission, deja } : deja = true si elle en faisait déjà partie.
 */
export async function rejoindre(slug, telephone, piege = "") {
  if (!trouverCommission(slug)) return { ok: false, champ: "choix", erreur: "Choisissez une commission." };

  // Champ invisible rempli : c'est un robot, on fait semblant que tout va bien.
  if (typeof piege === "string" && piege.trim()) return { ok: true, prenom: "", commission: slug, deja: false };

  if (!(await limiter("rejoindre", 10)).ok) {
    return { ok: false, erreur: "Trop d'essais. Réessayez dans quelques minutes." };
  }

  const tel = normalizePhone(telephone);
  if (!tel) return { ok: false, champ: "telephone", erreur: NUMERO_INVALIDE };

  try {
    await assurerTablesVote();
    const membre = await membreParTelephone(tel);
    if (!membre) return { ok: false, champ: "telephone", erreur: PAS_MEMBRE };

    const place = await inscrireDans(slug, membre.id);
    if (place.autre) return { ok: false, champ: "choix", erreur: dejaAilleurs(place.autre) };
    if (place.complet) return { ok: false, champ: "choix", erreur: COMPLET };

    revalidatePath("/admin/vote");
    revalidatePath("/vote");
    revalidatePath(`/vote/${slug}`);
    return { ok: true, prenom: membre.prenom, commission: slug, deja: !place.nouvelle };
  } catch (e) {
    console.error("[rejoindre]", e);
    return { ok: false, erreur: ERREUR };
  }
}
