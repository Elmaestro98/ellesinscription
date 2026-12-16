// Page de connexion de l'espace admin.
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { COOKIE, adminConfig, verifierSession } from "@/lib/session";
import LoginForm from "./LoginForm";
import "../admin.css";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Elles · Connexion admin",
  robots: { index: false, follow: false },
};

export default async function LoginPage({ searchParams }) {
  const sp = await searchParams;
  const suite = typeof sp?.suite === "string" && sp.suite.startsWith("/admin") ? sp.suite : "/admin";
  const cfg = adminConfig();

  // Déjà connectée : direction l'admin.
  if (cfg && (await verifierSession((await cookies()).get(COOKIE)?.value, cfg.secret))) {
    redirect(suite);
  }

  return (
    <main className="login">
      <span className="leaf l1" aria-hidden="true" />
      <span className="leaf l2" aria-hidden="true" />
      <span className="leaf l3" aria-hidden="true" />

      <div className="login-card">
        <div className="login-head">
          <img src="/logo-blanc.png" alt="Logo Elles" />
          <h1>Espace du bureau</h1>
          <p className="signature">Club féminin Elles</p>
        </div>

        <div className="login-body">
          {cfg ? (
            <LoginForm suite={suite} sortie={sp?.sortie === "1"} />
          ) : (
            <div className="alert" role="alert">
              L&apos;espace admin n&apos;est pas encore configuré. Ajoutez <code>ADMIN_USER</code> et{" "}
              <code>ADMIN_PASSWORD</code> dans <code>.env.local</code>, puis relance le serveur.
            </div>
          )}
          <p className="login-note">
            Accès réservé aux membres du bureau. <a href="/">Retour au formulaire</a>
          </p>
        </div>
      </div>
    </main>
  );
}
