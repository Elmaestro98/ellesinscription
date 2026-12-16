"use server";
// Actions du bouton "Notifications" de l'admin (réservées aux personnes connectées).
import { headers } from "next/headers";
import { estConnectee } from "@/lib/auth";
import {
  pushConfig, abonnementValide, enregistrerAbonnement, supprimerAbonnement, abonnementExiste, envoyer,
} from "@/lib/push";

const SESSION = { ok: false, erreur: "Session expirée, reconnectez-vous." };

function nomAppareil(ua = "") {
  const os = /iPhone|iPad/.test(ua) ? "iPhone/iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac/.test(ua) ? "Mac" : "Appareil";
  const nav = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "";
  return `${os}${nav ? " · " + nav : ""}`;
}

export async function activerPush(abonnement) {
  if (!(await estConnectee())) return SESSION;
  if (!pushConfig()) return { ok: false, erreur: "Les notifications ne sont pas encore configurées sur le serveur." };
  const a = abonnementValide(abonnement);
  if (!a) return { ok: false, erreur: "Abonnement refusé par sécurité." };
  try {
    await enregistrerAbonnement(a, nomAppareil((await headers()).get("user-agent") || ""));
    return { ok: true };
  } catch (e) {
    console.error("[push] activer", e?.message);
    return { ok: false, erreur: "Erreur de la base de données." };
  }
}

export async function desactiverPush(endpoint) {
  if (!(await estConnectee())) return SESSION;
  try {
    await supprimerAbonnement(endpoint);
    return { ok: true };
  } catch {
    return { ok: false, erreur: "Erreur de la base de données." };
  }
}

export async function verifierPush(endpoint) {
  if (!(await estConnectee())) return { ok: false };
  try {
    return { ok: true, actif: await abonnementExiste(endpoint) };
  } catch {
    return { ok: false };
  }
}

export async function testerPush(endpoint) {
  if (!(await estConnectee())) return SESSION;
  try {
    const r = await envoyer(
      { titre: "Notifications activées", texte: "Vous serez prévenue à chaque nouvelle inscription.", url: "/admin", tag: "test" },
      String(endpoint).slice(0, 1000),
    );
    return r.envoyes ? { ok: true } : { ok: false, erreur: "Le test n'a pas pu être envoyé. Réactive les notifications." };
  } catch {
    return { ok: false, erreur: "Le test n'a pas pu être envoyé." };
  }
}
