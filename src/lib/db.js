// Connexion Postgres (côté serveur uniquement) + utilitaires.
import pg from "pg";

export { normalizePhone, formatPhone } from "./phone";
export { ETATS, isEtat } from "./etats";

// Retire "sslmode" de l'adresse : le chiffrement est réglé dans "ssl" ci-dessous
// (évite l'avertissement de pg et garde une vérification stricte du certificat).
function sansSslmode(u) {
  try {
    const x = new URL(u);
    x.searchParams.delete("sslmode");
    return x.toString();
  } catch {
    return u;
  }
}

const url = process.env.DATABASE_URL;
const isLocal = !url || /localhost|127\.0\.0\.1/.test(url);

// On garde un seul "pool" de connexions, même quand Next recharge le code en dev.
const globalForPg = globalThis;
export const pool =
  globalForPg.__ellesPool ??
  new pg.Pool({
    connectionString: url && sansSslmode(url),
    ssl: isLocal ? false : true,
    max: 5,
  });
if (process.env.NODE_ENV !== "production") globalForPg.__ellesPool = pool;

export function query(text, params) {
  return pool.query(text, params);
}

// Ajoute la colonne "region" si elle n'existe pas encore (une seule fois par démarrage).
// Les membres inscrites avant l'ajout gardent une région vide.
let regionPrete = null;
export function assurerColonneRegion() {
  regionPrete ??= query("ALTER TABLE members ADD COLUMN IF NOT EXISTS region text").catch((e) => {
    regionPrete = null;
    throw e;
  });
  return regionPrete;
}
