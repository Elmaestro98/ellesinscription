// Crée la table "members" à partir de sql/schema.sql.
// Utilisation : npm run db:init
import { config } from "dotenv";
// Lit .env.local (créé par Neon) puis .env
config({ path: [".env.local", ".env"], quiet: true });
import { readFile } from "node:fs/promises";
import pg from "pg";

const url = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!url) {
  console.error("❌ DATABASE_URL manquante. Remplis le fichier .env d'abord.");
  process.exit(1);
}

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

const isLocal = /localhost|127\.0\.0\.1/.test(url);
const client = new pg.Client({
  connectionString: sansSslmode(url),
  ssl: isLocal ? false : true,
});

try {
  const sql = await readFile(new URL("../sql/schema.sql", import.meta.url), "utf8");
  await client.connect();
  await client.query(sql);
  console.log("✅ Table \"members\" prête.");
} catch (err) {
  console.error("❌ Erreur :", err.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
