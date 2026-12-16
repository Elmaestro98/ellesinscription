// Tableau de bord des membres (protégé par proxy.js).
// Le serveur lit la base ; la partie interactive est dans Dashboard.js.
import { redirect } from "next/navigation";
import { query, assurerColonnes } from "@/lib/db";
import { estConnectee } from "@/lib/auth";
import { ETATS } from "@/lib/etats";
import { deconnexion } from "./login/actions";
import EnteteActions from "./EnteteActions";
import { pushConfig } from "@/lib/push";
import Dashboard from "./Dashboard";
import Icone from "../Icone";
import "./admin.css";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Elles · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminPage({ searchParams }) {
  // Double protection : on revérifie la connexion ici, en plus de proxy.js.
  if (!(await estConnectee())) redirect("/admin/login");

  const sp = await searchParams;
  const q = typeof sp?.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const etat = typeof sp?.etat === "string" && ETATS[sp.etat] ? sp.etat : "";

  let erreur = null;
  let membres = [];
  let total = 0;

  try {
    await assurerColonnes();
    const [liste, compte] = await Promise.all([
      query(
        `SELECT id, prenom, nom, telephone, tranche_age, date_naissance, ville, region, statut, activite,
                interets, source, motivation, consent_image, etat, created_at
           FROM members ORDER BY created_at DESC LIMIT 500`,
      ),
      query(`SELECT count(*)::int AS n FROM members`),
    ]);
    // On transforme en données simples pour la partie navigateur.
    membres = liste.rows.map((m) => ({
      ...m,
      id: String(m.id),
      interets: m.interets || [],
      created_at: new Date(m.created_at).toISOString(),
    }));
    total = compte.rows[0].n;
  } catch (e) {
    console.error("[admin]", e);
    erreur = "Impossible de lire la base de données. Vérifiez DATABASE_URL et lancez « npm run db:init ».";
  }

  return (
    <div className="adm">
      <header className="adm-top">
        <img className="adm-logo" src="/logo-blanc.png" alt="" />
        <div>
          <h1>Elles · Membres</h1>
          <p>Espace du bureau</p>
        </div>
        <EnteteActions deconnexion={deconnexion} clePublique={pushConfig()?.publique ?? null} />
      </header>

      <main className="adm-main">
        {erreur ? (
          <div className="adm-alert">{erreur}</div>
        ) : (
          <Dashboard membres={membres} total={total} qInitial={q} etatInitial={etat} />
        )}
      </main>
    </div>
  );
}
