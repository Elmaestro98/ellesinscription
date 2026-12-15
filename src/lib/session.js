// Session admin : un "badge" signé, rangé dans un cookie httpOnly.
// Format du badge : "<date d'expiration>.<signature HMAC>"
// La clé de signature dépend du mot de passe : le changer déconnecte tout le monde.

export const COOKIE = "elles_admin";
export const DUREE_SESSION = 12 * 60 * 60 * 1000; // 12 heures

const enc = new TextEncoder();

export function adminConfig() {
  const user = (process.env.ADMIN_USER || "").trim();
  const pass = (process.env.ADMIN_PASSWORD || "").trim();
  if (!user || !pass) return null;
  return { user, pass, secret: process.env.SESSION_SECRET || `elles:${user}:${pass}` };
}

// Comparaison en temps constant (évite de deviner lettre par lettre).
export function safeEqual(a, b) {
  const x = enc.encode(String(a));
  const y = enc.encode(String(b));
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

async function signer(data, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
  return btoa(String.fromCharCode(...sig)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function creerSession(secret) {
  const exp = String(Date.now() + DUREE_SESSION);
  return `${exp}.${await signer(exp, secret)}`;
}

export async function verifierSession(badge, secret) {
  if (!badge || typeof badge !== "string") return false;
  const [exp, sig] = badge.split(".");
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  return safeEqual(await signer(exp, secret), sig);
}
