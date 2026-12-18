// Page "Découvrir Elles" : le chatbot en grand
 

import Chatbot from "../Chatbot";
import Icone from "../Icone";
import Reseaux from "../Reseaux";
import { ZoneToasts } from "../Toasts";
import { chargerFiche } from "@/lib/fiche";

export const metadata = {
  title: "Elles · Découvrir le club",
  description: "Posez toutes vos questions sur le club féminin Elles à Dokhé, notre assistante.",
};

export default function ClubPage() {
  return (
    <main>
      <ZoneToasts veilleConnexion />
      <header className="hero hero-court">
        <span className="leaf l1" aria-hidden="true" />
        <span className="leaf l2" aria-hidden="true" />
        <span className="leaf l3" aria-hidden="true" />
        <img className="hero-logo" src="/logo-blanc.png" alt="Logo Elles" />
        <h1>
          Découvrez <em>Elles</em>
        </h1>
        <p className="signature">Club féminin</p>
        <p className="lead">Posez toutes vos questions à Dokhé, notre assistante : elle vous répond tout de suite.</p>
      </header>

      <div className="wrap">
        <Chatbot sujets={chargerFiche()} mode="page" />
        <p className="club-retour">
          <a className="btn btn-primary" href="/#formulaire">Je veux m&apos;inscrire <Icone nom="droite" /></a>
        </p>
      </div>

      <footer className="footer">
        <Reseaux variante="pied" />
        <p>
          Elles | Club féminin — Contacts : <a href="tel:+221772445144">77 244 51 44</a> ·{" "}
          <a href="tel:+221774169785">77 416 97 85</a>
        </p>
      </footer>
    </main>
  );
}
