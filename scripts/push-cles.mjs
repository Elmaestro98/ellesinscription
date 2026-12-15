// Crée les clés des notifications push et les ajoute à .env.local.
// Usage : npm run push:cles -- ton.adresse@email.com
// La clé privée n'est JAMAIS affichée à l'écran.
import { existsSync, readFileSync, appendFileSync } from "node:fs";
import { generateVAPIDKeys } from "web-push";

const FICHIER = ".env.local";
const email = (process.argv[2] || "").trim();

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.log("Indique une adresse e-mail de contact (exigée par Apple et Google) :");
  console.log("   npm run push:cles -- ton.adresse@email.com");
  process.exit(1);
}

const actuel = existsSync(FICHIER) ? readFileSync(FICHIER, "utf8") : "";
if (/^VAPID_PRIVATE_KEY=/m.test(actuel)) {
  console.log("Les clés existent déjà dans .env.local : rien n'a été changé.");
  console.log("(Les remplacer désactiverait les notifications sur tous les téléphones.)");
  process.exit(0);
}

const { publicKey, privateKey } = generateVAPIDKeys();
const bloc =
  (actuel && !actuel.endsWith("\n") ? "\n" : "") +
  "\n# Notifications push (créées par npm run push:cles)\n" +
  `VAPID_PUBLIC_KEY=${publicKey}\n` +
  `VAPID_PRIVATE_KEY=${privateKey}\n` +
  `VAPID_SUBJECT=mailto:${email}\n`;
appendFileSync(FICHIER, bloc);

console.log("Clés créées et ajoutées à .env.local.");
console.log("À faire aussi sur Vercel (Settings > Environment Variables) : copier les 3 lignes VAPID_ depuis .env.local.");
console.log("Puis redémarre le serveur.");
