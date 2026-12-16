"use client";
// Écran affiché après l'envoi de l'adhésion : accueil animé, carte de membre,
// prochaines étapes et partage.
import { useState } from "react";
import Femmes from "./Femmes";
import Reseaux from "./Reseaux";
import Icone from "./Icone";
import { lienGroupeWhatsApp } from "@/content/reseaux";

function moisAnnee() {
  return new Date().toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "Africa/Dakar" });
}

const ETAPES = [
  { titre: "Inscription reçue", texte: "Vos informations sont bien enregistrées." },
  { titre: "L'équipe vous contacte", texte: "Un membre du bureau vous écrit sur WhatsApp pour faire connaissance." },
  { titre: "Bienvenue au club", texte: "Vous découvrez les activités et vous rencontrez les autres membres." },
];

export default function Bienvenue({ prenom, nom, ville, numero, lienWhatsApp }) {
  const [partage, setPartage] = useState("");

  async function inviter() {
    const url = window.location.origin;
    const groupe = lienGroupeWhatsApp();
    const texte =
      `Je viens de rejoindre Elles, un club ouvert à toutes les femmes à partir de 35 ans au Sénégal.\n\n` +
      `Inscrivez-vous ici : ${url}` +
      (groupe ? `\nEt rejoignez notre groupe WhatsApp : ${groupe}` : "");
    try {
      if (navigator.share) {
        await navigator.share({ title: "Elles · Club féminin", text: texte });
        return;
      }
    } catch (e) {
      if (e?.name === "AbortError") return; // partage annulé par l'utilisatrice
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(texte)}`, "_blank", "noopener,noreferrer");
    setPartage("Choisissez une amie dans WhatsApp pour lui envoyer le lien.");
  }

  const mots = ["Bienvenue,", `${prenom} !`];

  return (
    <div className="bv" role="status">
      <p className="bv-badge">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <path d="M7.5 12.5l3 3 6-6.5" />
        </svg>
        Inscription confirmée
      </p>

      <h2 className="bv-titre" aria-label={`Bienvenue, ${prenom} !`}>
        {mots.map((m, i) => (
          <span key={i} className="bv-mot" style={{ "--i": i }} aria-hidden="true">
            {m}
          </span>
        ))}
      </h2>
      <p className="bv-sous">Vous faites maintenant partie d&apos;Elles.</p>

      <Femmes mode="accueil" />

      {/* Carte de membre */}
      <div className="bv-carte" aria-label="Votre carte de membre">
        <div className="bv-carte-haut">
          <img src="/logo-blanc.png" alt="" />
          <div>
            <strong>Elles</strong>
            <span>Club féminin · Carte de membre</span>
          </div>
        </div>
        <p className="bv-carte-nom">{prenom} {nom}</p>
        <dl className="bv-carte-infos">
          {numero > 0 && (
            <div>
              <dt>Membre n°</dt>
              <dd>{String(numero).padStart(4, "0")}</dd>
            </div>
          )}
          <div>
            <dt>Ville</dt>
            <dd>{ville}</dd>
          </div>
          <div>
            <dt>Depuis</dt>
            <dd>{moisAnnee()}</dd>
          </div>
        </dl>
        <p className="bv-carte-devise">Ensemble, plus fortes.</p>
        <span className="bv-reflet" aria-hidden="true" />
      </div>

      {/* Prochaines étapes */}
      <div className="bv-suite">
        <h3>La suite</h3>
        <ol>
          {ETAPES.map((e, i) => (
            <li key={i} className={i === 0 ? "fait" : ""} style={{ "--i": i }}>
              <span className="bv-puce" aria-hidden="true">
                {i === 0 ? (
                  <svg viewBox="0 0 24 24" width="14" height="14">
                    <path d="M6 12.5l4 4 8-9" />
                  </svg>
                ) : (
                  i + 1
                )}
              </span>
              <div>
                <strong>{e.titre}</strong>
                <span>{e.texte}</span>
              </div>
            </li>
          ))}
        </ol>
      </div>

      {/* Actions */}
      <div className="bv-actions">
        <a className="btn btn-wa" href={lienWhatsApp} target="_blank" rel="noopener noreferrer">
          <Icone nom="message" taille={18} /> Écrire à l&apos;équipe
        </a>
        <button type="button" className="btn btn-ghost" onClick={inviter}>
          <Icone nom="droite" taille={18} /> Inviter une amie
        </button>
      </div>
      {partage && <p className="bv-info" role="status">{partage}</p>}

      <Reseaux variante="clair" titre="Suivez la vie du club" />
      <p className="signature bv-signature">Ensemble, plus fortes.</p>
    </div>
  );
}
