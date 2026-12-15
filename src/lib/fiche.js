// Lit la fiche du club (côté serveur, au moment de la construction du site).
import { readFileSync } from "node:fs";
import path from "node:path";
import { lireFiche } from "./chatbot";

export function chargerFiche() {
  const md = readFileSync(path.join(process.cwd(), "src", "content", "club.md"), "utf8");
  return lireFiche(md);
}
