// GET /vote/photo/12 : photo d'une candidate à la présidence.
// - candidature validée par le bureau : visible par toutes (c'est le bulletin de vote) ;
// - en attente ou refusée : visible seulement par le bureau connecté.
import { query } from "@/lib/db";
import { estConnectee } from "@/lib/auth";
import { assurerTablesVote } from "@/lib/vote";

export async function GET(_request, { params }) {
  const { id } = await params;
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) return new Response("Introuvable", { status: 404 });

  try {
    await assurerTablesVote();
    const { rows } = await query(
      "SELECT photo, photo_type, statut FROM vote_candidatures WHERE id = $1 AND photo IS NOT NULL",
      [n],
    );
    const r = rows[0];
    if (!r) return new Response("Introuvable", { status: 404 });

    const publique = r.statut === "validee";
    if (!publique && !(await estConnectee())) return new Response("Introuvable", { status: 404 });

    return new Response(r.photo, {
      headers: {
        "Content-Type": r.photo_type === "image/jpeg" ? "image/jpeg" : "application/octet-stream",
        // Gardée 5 minutes par le navigateur seulement (jamais par un cache partagé),
        // pour qu'une candidature retirée par le bureau disparaisse vite.
        "Cache-Control": publique ? "private, max-age=300" : "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    console.error("[vote/photo]", e);
    return new Response("Erreur", { status: 500 });
  }
}
