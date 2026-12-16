"use server";
import { cookies, headers } from "next/headers";
import { essai, effacer, ipDepuis } from "@/lib/limite";
import { redirect } from "next/navigation";
import { COOKIE, DUREE_SESSION, adminConfig, creerSession, safeEqual } from "@/lib/session";

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

export async function connexion(_etat, formData) {
  const cfg = adminConfig();
  if (!cfg) {
    return { erreur: "L'espace admin n'est pas configuré (ADMIN_USER / ADMIN_PASSWORD manquants)." };
  }

  // Pas plus de 5 essais en 15 minutes par adresse IP
  const ip = ipDepuis(await headers());
  const limite = essai("connexion", ip, 5, 15 * 60 * 1000);
  if (!limite.ok) {
    const minutes = Math.ceil(limite.attente / 60);
    return { erreur: `Trop d'essais. Réessayez dans ${minutes} minute${minutes > 1 ? "s" : ""}.` };
  }

  const user = String(formData.get("identifiant") || "").trim();
  const pass = String(formData.get("motdepasse") || "");
  const suite = String(formData.get("suite") || "/admin");

  const okUser = safeEqual(user.toLowerCase(), cfg.user.toLowerCase());
  const okPass = safeEqual(pass, cfg.pass);
  if (!(okUser && okPass)) {
    await pause(800); // ralentit les essais au hasard
    return { erreur: "Identifiant ou mot de passe incorrect.", identifiant: user };
  }

  effacer("connexion", ip); // connexion réussie : on remet le compteur à zéro

  (await cookies()).set(COOKIE, await creerSession(cfg.secret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DUREE_SESSION / 1000,
  });

  // On ne redirige que vers l'admin (jamais vers un autre site).
  redirect(suite.startsWith("/admin") && !suite.startsWith("/admin/login") ? suite : "/admin");
}

export async function deconnexion() {
  (await cookies()).delete(COOKIE);
  redirect("/admin/login?sortie=1");
}
