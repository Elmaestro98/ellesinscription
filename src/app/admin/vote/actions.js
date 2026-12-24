"use server";
// Actions du bureau pour les élections. /admin est protégé par proxy.js,
// et chaque action revérifie quand même la connexion.
import { revalidatePath } from "next/cache";
import { query } from "@/lib/db";
import { estConnectee } from "@/lib/auth";
import { trouverCommission, estEtape, MEMBRES_MAX } from "@/lib/commissions";
import { assurerTablesVote } from "@/lib/vote";

const SESSION = { ok: false, erreur: "Session expirée, reconnectez-vous." };
const STATUTS = ["en_attente", "validee", "refusee"];

function rafraichir(slug) {
  revalidatePath("/admin/vote");
  revalidatePath("/vote");
  if (slug) revalidatePath(`/vote/${slug}`);
}

/** Passe une commission à une autre étape (candidatures, vote, clôture, résultats). */
export async function changerEtape(slug, etape) {
  if (!(await estConnectee())) return SESSION;
  if (!trouverCommission(slug) || !estEtape(etape)) return { ok: false, erreur: "Demande invalide." };
  try {
    await assurerTablesVote();
    await query(
      `INSERT INTO vote_commissions (slug, etape) VALUES ($1, $2)
       ON CONFLICT (slug) DO UPDATE SET etape = EXCLUDED.etape, updated_at = now()`,
      [slug, etape],
    );
  } catch (e) {
    console.error("[changerEtape]", e);
    return { ok: false, erreur: "Erreur de la base de données." };
  }
  rafraichir(slug);
  return { ok: true };
}

/** Valide, refuse ou remet en attente une candidature. */
export async function statutCandidature(id, statut) {
  if (!(await estConnectee())) return SESSION;
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0 || !STATUTS.includes(statut)) return { ok: false, erreur: "Demande invalide." };
  try {
    await assurerTablesVote();
    const { rows } = await query(
      "UPDATE vote_candidatures SET statut = $1 WHERE id = $2 RETURNING commission",
      [statut, n],
    );
    if (!rows.length) return { ok: false, erreur: "Candidature introuvable." };
    rafraichir(rows[0].commission);
  } catch (e) {
    if (e?.code === "23505") {
      return { ok: false, erreur: "Cette membre a déjà une autre candidature en cours : une seule par membre." };
    }
    console.error("[statutCandidature]", e);
    return { ok: false, erreur: "Erreur de la base de données." };
  }
  return { ok: true };
}

/** Retire une membre d'une commission (elle peut la rejoindre à nouveau ensuite). */
export async function retirerMembre(slug, memberId) {
  if (!(await estConnectee())) return SESSION;
  const n = Number(memberId);
  if (!trouverCommission(slug) || !Number.isInteger(n) || n <= 0) return { ok: false, erreur: "Demande invalide." };
  try {
    await assurerTablesVote();
    const { rowCount } = await query(
      "DELETE FROM commission_membres WHERE commission = $1 AND member_id = $2",
      [slug, n],
    );
    if (!rowCount) return { ok: false, erreur: "Déjà retirée de la commission." };
  } catch (e) {
    console.error("[retirerMembre]", e);
    return { ok: false, erreur: "Erreur de la base de données." };
  }
  rafraichir(slug);
  return { ok: true };
}

/**
 * Ajoute l'élue aux membres de sa commission (après le vote).
 * Les candidates n'occupent pas de place : seule l'élue doit faire partie des 5 membres.
 */
export async function ajouterElue(slug, candidatureId) {
  if (!(await estConnectee())) return SESSION;
  const n = Number(candidatureId);
  if (!trouverCommission(slug) || !Number.isInteger(n) || n <= 0) return { ok: false, erreur: "Demande invalide." };
  try {
    await assurerTablesVote();
    const { rows } = await query(
      "SELECT member_id FROM vote_candidatures WHERE id = $1 AND commission = $2 AND statut = 'validee'",
      [n, slug],
    );
    if (!rows.length) return { ok: false, erreur: "Candidature introuvable." };
    const memberId = rows[0].member_id;

    const { rows: actuelle } = await query("SELECT commission FROM commission_membres WHERE member_id = $1", [memberId]);
    if (actuelle[0]?.commission === slug) return { ok: true };
    if (actuelle.length) {
      const nom = trouverCommission(actuelle[0].commission)?.court ?? actuelle[0].commission;
      return {
        ok: false,
        erreur: `Elle fait partie de la commission « ${nom} ». Retirez-la d'abord de cette commission (une seule commission par membre).`,
      };
    }
    await query("INSERT INTO commission_membres (commission, member_id) VALUES ($1, $2)", [slug, memberId]);
  } catch (e) {
    if (e?.code === "EL005") {
      return {
        ok: false,
        erreur: `La commission est complète (${MEMBRES_MAX}/${MEMBRES_MAX}). Retirez d'abord une membre pour faire de la place à l'élue.`,
      };
    }
    if (e?.code === "23505") return { ok: false, erreur: "Elle vient d'être ajoutée à une commission. Rechargez la page." };
    console.error("[ajouterElue]", e);
    return { ok: false, erreur: "Erreur de la base de données." };
  }
  rafraichir(slug);
  return { ok: true };
}
