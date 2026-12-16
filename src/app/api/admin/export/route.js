// GET /api/admin/export : export CSV de toutes les membres (protégé par proxy.js).
import { query, formatPhone, ETATS, assurerColonnes } from "@/lib/db";
import { estConnectee } from "@/lib/auth";

export const dynamic = "force-dynamic";

function cell(v) {
  let s = v == null ? "" : String(v);
  // Empêche Excel d'interpréter une cellule comme une formule.
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET() {
  // Double protection : on revérifie la connexion ici, en plus de proxy.js.
  if (!(await estConnectee())) {
    return new Response("Connexion requise.", { status: 401 });
  }

  await assurerColonnes();
  const { rows } = await query(
    `SELECT id, prenom, nom, telephone, tranche_age, date_naissance, ville, region, statut, activite,
            interets, source, motivation, consent_data, consent_image, etat, created_at
       FROM members ORDER BY created_at DESC`,
  );

  const header = [
    "ID", "Prénom", "Nom", "Téléphone", "Âge", "Date de naissance", "Ville", "Région", "Statut", "Activité",
    "Centres d'intérêt", "Source", "Motivation", "Accord données", "Accord image",
    "État", "Inscrite le",
  ];

  const lines = rows.map((r) =>
    [
      r.id,
      r.prenom,
      r.nom,
      formatPhone(r.telephone),
      r.tranche_age,
      r.date_naissance ? r.date_naissance.split("-").reverse().join("/") : "",
      r.ville,
      r.region,
      r.statut,
      r.activite,
      (r.interets || []).join(", "),
      r.source,
      r.motivation,
      r.consent_data ? "Oui" : "Non",
      r.consent_image ? "Oui" : "Non",
      ETATS[r.etat] ?? r.etat,
      new Date(r.created_at).toLocaleString("fr-FR", { timeZone: "Africa/Dakar" }),
    ]
      .map(cell)
      .join(";"),
  );

  const csv = "﻿" + [header.join(";"), ...lines].join("\r\n");
  const date = new Date().toISOString().slice(0, 10);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="elles-membres-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
