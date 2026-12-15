// Page d'accueil : formulaire d'adhésion + bulle du chatbot.
import Formulaire from "./Formulaire";
import Chatbot from "./Chatbot";
import { chargerFiche } from "@/lib/fiche";
import { query } from "@/lib/db";

// Le nombre de membres est relu au plus toutes les 5 minutes.
export const revalidate = 300;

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
