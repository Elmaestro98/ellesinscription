// Page d'accueil : formulaire d'adhésion + bulle du chatbot.
import Formulaire from "./Formulaire";
import Chatbot from "./Chatbot";
import { chargerFiche } from "@/lib/fiche";
import { query } from "@/lib/db";

// Le nombre de membres est relu dans la base à chaque visite : il est toujours à jour.
export const dynamic = "force-dynamic";

async function compterMembres() {
  try {
    const { rows } = await query("SELECT count(*)::int AS n FROM members");
    return rows[0].n;
  } catch {
    return null; // base indisponible : on n'affiche simplement pas le compteur
  }
}

export default async function Accueil() {
  const membres = await compterMembres();
  return (
    <>
      <Formulaire membres={membres} />
      <Chatbot sujets={chargerFiche()} mode="bulle" />
    </>
  );
}
