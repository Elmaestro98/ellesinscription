// Notifications push (Web Push) envoyées aux téléphones du bureau.
// Les clés VAPID sont dans .env.local (créées avec « npm run push:cles »).
import { setVapidDetails, sendNotification } from "web-push";
import { query } from "@/lib/db";

export function pushConfig() {
  const publique = process.env.VAPID_PUBLIC_KEY?.trim();
  const privee = process.env.VAPID_PRIVATE_KEY?.trim();
  const sujet = process.env.VAPID_SUBJECT?.trim();
  if (!publique || !privee || !sujet) return null;
  return { publique, privee, sujet };
}

let pret = null;
// Crée la table au premier usage (aucune commande à lancer).
function tablePrete() {
  pret ??= query(`CREATE TABLE IF NOT EXISTS push_abonnements (
      id bigserial PRIMARY KEY,
      endpoint text NOT NULL UNIQUE,
      p256dh text NOT NULL,
      auth text NOT NULL,
      appareil text,
      created_at timestamptz NOT NULL DEFAULT now()
    )`).catch((e) => {
    pret = null;
    throw e;
  });
  return pret;
}

// Sécurité : on n'accepte que les adresses des vrais services de notification
// (Google/Android, Apple, Mozilla, Microsoft) — jamais une adresse quelconque.
const SERVICES = [
  /^fcm\.googleapis\.com$/,
  /^updates\.push\.services\.mozilla\.com$/,
  /^[a-z0-9-]+\.push\.apple\.com$/,
  /^web\.push\.apple\.com$/,
  /^[a-z0-9-]+\.notify\.windows\.com$/,
];
const B64URL = /^[A-Za-z0-9_-]+$/;

export function abonnementValide(a) {
  try {
    if (!a || typeof a.endpoint !== "string" || a.endpoint.length > 1000) return null;
    const url = new URL(a.endpoint);
    if (url.protocol !== "https:" || !SERVICES.some((r) => r.test(url.hostname))) return null;
    const { p256dh, auth } = a.keys || {};
    if (typeof p256dh !== "string" || typeof auth !== "string") return null;
    if (p256dh.length > 200 || auth.length > 100 || !B64URL.test(p256dh) || !B64URL.test(auth)) return null;
    return { endpoint: a.endpoint, p256dh, auth };
  } catch {
    return null;
  }
}

export async function enregistrerAbonnement(a, appareil) {
  await tablePrete();
  await query(
    `INSERT INTO push_abonnements (endpoint, p256dh, auth, appareil) VALUES ($1, $2, $3, $4)
     ON CONFLICT (endpoint) DO UPDATE SET p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth, appareil = EXCLUDED.appareil`,
    [a.endpoint, a.p256dh, a.auth, appareil?.slice(0, 120) || null],
  );
}

export async function supprimerAbonnement(endpoint) {
  await tablePrete();
  await query(`DELETE FROM push_abonnements WHERE endpoint = $1`, [String(endpoint).slice(0, 1000)]);
}

export async function abonnementExiste(endpoint) {
  await tablePrete();
  const { rows } = await query(`SELECT 1 FROM push_abonnements WHERE endpoint = $1`, [String(endpoint).slice(0, 1000)]);
  return rows.length > 0;
}

// Envoie un message à tous les appareils abonnés (ou à un seul si "seulement" est donné).
// Les abonnements expirés (téléphone réinitialisé, notifications retirées) sont supprimés.
export async function envoyer(message, seulement = null) {
  const cfg = pushConfig();
  if (!cfg) return { envoyes: 0, raison: "non-configure" };
  setVapidDetails(cfg.sujet, cfg.publique, cfg.privee);
  await tablePrete();
  const { rows } = seulement
    ? await query(`SELECT endpoint, p256dh, auth FROM push_abonnements WHERE endpoint = $1`, [seulement])
    : await query(`SELECT endpoint, p256dh, auth FROM push_abonnements`);

  const charge = JSON.stringify(message);
  let envoyes = 0;
  await Promise.all(
    rows.map(async (r) => {
      try {
        await sendNotification({ endpoint: r.endpoint, keys: { p256dh: r.p256dh, auth: r.auth } }, charge, {
          TTL: 24 * 3600, // si le téléphone est éteint, le message attend jusqu'à 24 h
          urgency: "high",
        });
        envoyes++;
      } catch (e) {
        if (e?.statusCode === 404 || e?.statusCode === 410) {
          await supprimerAbonnement(r.endpoint).catch(() => {});
        } else {
          console.error("[push]", e?.statusCode || "", e?.body || e?.message);
        }
      }
    }),
  );
  return { envoyes, total: rows.length };
}

// Appelé après chaque nouvelle inscription.
// Sur l'écran verrouillé, on n'affiche que le prénom et la ville (jamais le téléphone).
export async function annoncerInscription({ id, prenom, ville }) {
  if (!pushConfig()) return;
  try {
    await envoyer({
      titre: "Nouvelle inscription",
      texte: `${prenom} (${ville}) vient de rejoindre Elles.`,
      url: "/admin?etat=nouvelle",
      tag: `inscription-${id}`,
    });
  } catch (e) {
    console.error("[push] annonce", e?.message);
  }
}
