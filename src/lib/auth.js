// Vérification de connexion admin, côté serveur.
// Utilisée EN PLUS de proxy.js (double protection) dans la page admin,
// les actions et l'export CSV.
import { cookies } from "next/headers";
import { COOKIE, adminConfig, verifierSession } from "./session";

export async function estConnectee() {
  const cfg = adminConfig();
  if (!cfg) return false;
  return verifierSession((await cookies()).get(COOKIE)?.value, cfg.secret);
}
