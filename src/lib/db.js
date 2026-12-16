// Connexion Postgres (côté serveur uniquement) + utilitaires.
import pg from "pg";

// Les dates (sans heure) sont lues telles quelles, "AAAA-MM-JJ" : pas de décalage de fuseau horaire.
pg.types.setTypeParser(1082, (v) => v);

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

// Ajoute les colonnes "region" et "date_naissance" si elles n'existent pas encore
// (une seule fois par démarrage). Les membres inscrites avant l'ajout les gardent vides.
let colonnesPretes = null;
export function assurerColonnes() {
  colonnesPretes ??= query(
    `ALTER TABLE members ADD COLUMN IF NOT EXISTS region text,
                        ADD COLUMN IF NOT EXISTS date_naissance date`,
  ).catch((e) => {
    colonnesPretes = null;
    throw e;
  });
  return colonnesPretes;
}
