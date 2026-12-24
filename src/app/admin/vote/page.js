// Espace du bureau : piloter les élections des commissions (protégé par proxy.js).
import { redirect } from "next/navigation";
import { query, formatPhone } from "@/lib/db";
import { numeroWhatsApp } from "@/lib/phone";
import { estConnectee } from "@/lib/auth";
import { COMMISSIONS, trouverCommission } from "@/lib/commissions";
import { assurerTablesVote, etapesCommissions, resultats } from "@/lib/vote";
import { deconnexion } from "../login/actions";
import Icone from "../../Icone";
import { ZoneToasts } from "../../Toasts";
import AdminVote from "./AdminVote";
import "../admin.css";
import "./admin-vote.css";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Elles · Élections (bureau)",
  robots: { index: false, follow: false },
};

export default async function AdminVotePage() {
  if (!(await estConnectee())) redirect("/admin/login?suite=/admin/vote");

  let erreur = null;
  let donnees = [];
  let inscrites = 0;
  try {
    await assurerTablesVote();
    const [etapes, cands, compte, mbs] = await Promise.all([
      etapesCommissions(),
      query(
        `SELECT c.id, c.commission, c.member_id, c.presentation, c.statut, c.created_at,
                (c.photo IS NOT NULL) AS a_photo, m.prenom, m.nom, m.telephone
           FROM vote_candidatures c JOIN members m ON m.id = c.member_id
          ORDER BY c.created_at`,
      ),
      query("SELECT count(*)::int AS n FROM members WHERE etat <> 'refusee'"),
      query(
        `SELECT cm.commission, cm.created_at, m.id, m.prenom, m.nom, m.telephone
           FROM commission_membres cm JOIN members m ON m.id = cm.member_id
          ORDER BY cm.created_at`,
      ),
    ]);
    inscrites = compte.rows[0].n;
    const res = await Promise.all(COMMISSIONS.map((c) => resultats(c.slug)));
    // Commission de chaque membre (une seule par membre), pour situer l'élue.
    const commissionDe = new Map(mbs.rows.map((r) => [String(r.id), r.commission]));
    donnees = COMMISSIONS.map((c, i) => ({
      ...c,
      etape: etapes[c.slug],
      resultats: res[i],
      elue: situerElue(c.slug, etapes[c.slug], res[i], cands.rows, commissionDe),
      membres: mbs.rows
        .filter((r) => r.commission === c.slug)
        .map((r) => ({
          id: String(r.id),
          prenom: r.prenom,
          nom: r.nom,
          telephone: formatPhone(r.telephone),
          whatsapp: numeroWhatsApp(r.telephone),
          date: new Date(r.created_at).toISOString(),
        })),
      candidatures: cands.rows
        .filter((r) => r.commission === c.slug)
        .map((r) => ({
          id: String(r.id),
          prenom: r.prenom,
          nom: r.nom,
          telephone: formatPhone(r.telephone),
          presentation: r.presentation,
          a_photo: r.a_photo,
          statut: r.statut,
          date: new Date(r.created_at).toISOString(),
        })),
    }));
  } catch (e) {
    console.error("[admin/vote]", e);
    erreur = "Impossible de lire la base de données. Réessayez dans un instant.";
  }

  return (
    <div className="adm">
      <ZoneToasts />
      <header className="adm-top">
        <img className="adm-logo" src="/logo-blanc.png" alt="" />
        <div>
          <h1>Elles · Élections</h1>
          <p>Espace du bureau</p>
        </div>
        <div className="adm-top-actions">
          <a className="adm-btn" href="/admin">
            <Icone nom="gauche" taille={16} /> Membres
          </a>
          <a className="adm-btn" href="/vote" target="_blank" rel="noopener" aria-label="Page publique des élections (nouvel onglet)">
            <Icone nom="externe" taille={16} />
            <span className="txt-long">Page publique</span>
            <span className="txt-court" aria-hidden="true">Page vote</span>
          </a>
          <form action={deconnexion}>
            <button className="adm-btn" type="submit" aria-label="Se déconnecter">
              <Icone nom="sortie" taille={16} />
              <span className="txt-long">Se déconnecter</span>
              <span className="txt-court" aria-hidden="true">Quitter</span>
            </button>
          </form>
        </div>
      </header>

      <main className="adm-main">
        {erreur ? <div className="adm-alert">{erreur}</div> : <AdminVote commissions={donnees} inscrites={inscrites} />}
      </main>
    </div>
  );
}

/**
 * Après le vote : l'élue (s'il y en a une seule en tête) fait-elle partie des membres
 * de la commission ? Seule l'élue doit occuper une des places ; le bureau l'ajoute.
 */
function situerElue(slug, etape, res, cands, commissionDe) {
  if (etape !== "cloture" && etape !== "resultats") return null;
  const tete = res.lignes.filter((l) => l.elue);
  if (tete.length !== 1) return null;
  const cand = cands.find((r) => String(r.id) === tete[0].id);
  if (!cand) return null;
  const sa = commissionDe.get(String(cand.member_id)) ?? null;
  return {
    candidature: tete[0].id,
    nom: `${tete[0].prenom} ${tete[0].nom}`,
    membre: sa === slug,
    ailleurs: sa && sa !== slug ? (trouverCommission(sa)?.court ?? sa) : null,
  };
}
