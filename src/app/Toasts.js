"use client";
// Petites notifications ("toasts") qui apparaissent en haut de l'écran.
// Utilisation :
//   const { toasts, notifier, fermer } = useToasts();
//   notifier("Étape validée", { type: "ok" });   // types : ok, err, info
//   <Toasts toasts={toasts} fermer={fermer} />
import { useCallback, useEffect, useRef, useState } from "react";
import Icone from "./Icone";

const DUREES = { ok: 3500, info: 5000, err: 6000 };
const EVENEMENT = "elles-toast";

// Afficher un toast depuis n'importe quel composant de la page
// (il faut qu'une <ZoneToasts /> soit présente sur la page).
export function annoncer(texte, options = {}) {
  window.dispatchEvent(new CustomEvent(EVENEMENT, { detail: { texte, options } }));
}

export function useToasts() {
  const [toasts, setToasts] = useState([]);
  const minuteurs = useRef(new Map());

  const fermer = useCallback((id) => {
    clearTimeout(minuteurs.current.get(id));
    minuteurs.current.delete(id);
    setToasts((t) => t.map((x) => (x.id === id ? { ...x, sortie: true } : x)));
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 250); // laisse finir l'animation
  }, []);

  const notifier = useCallback(
    (texte, { type = "ok", titre, action, duree } = {}) => {
      const id = Math.random().toString(36).slice(2);
      const d = duree ?? DUREES[type] ?? 4000;
      // Un seul toast d'erreur à la fois, et un succès efface les erreurs précédentes.
      setToasts((t) => [
        ...t.filter((x) => !((type === "err" || type === "ok") && x.type === "err")).slice(-2),
        { id, texte, type, titre, action, d },
      ]);
      minuteurs.current.set(id, setTimeout(() => fermer(id), d));
      return id;
    },
    [fermer],
  );

  useEffect(() => {
    const m = minuteurs.current;
    return () => m.forEach(clearTimeout);
  }, []);

  return { toasts, notifier, fermer };
}

function Symbole({ type }) {
  if (type === "err")
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 7.5v5.5M12 16.5v.01" />
      </svg>
    );
  if (type === "info")
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 11v5.5M12 7.5v.01" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path className="tt-coche" d="M7.5 12.5l3 3 6-6.5" />
    </svg>
  );
}

// Zone autonome : écoute annoncer() et affiche les toasts.
// "accueil" : message éventuel à afficher à l'arrivée sur la page.
export function ZoneToasts({ accueil, veilleConnexion = false }) {
  const { toasts, notifier, fermer } = useToasts();
  useEffect(() => {
    const ecoute = (e) => notifier(e.detail.texte, e.detail.options);
    window.addEventListener(EVENEMENT, ecoute);
    return () => window.removeEventListener(EVENEMENT, ecoute);
  }, [notifier]);
  // Perte / retour de la connexion internet
  useEffect(() => {
    if (!veilleConnexion) return;
    const horsLigne = () =>
      notifier("L'assistante répond quand même, mais WhatsApp et les liens ne marcheront pas.", {
        type: "err",
        titre: "Pas de connexion internet",
        duree: 8000,
      });
    const enLigne = () => notifier("Tout fonctionne à nouveau.", { titre: "Connexion rétablie" });
    window.addEventListener("offline", horsLigne);
    window.addEventListener("online", enLigne);
    return () => {
      window.removeEventListener("offline", horsLigne);
      window.removeEventListener("online", enLigne);
    };
  }, [veilleConnexion, notifier]);

  useEffect(() => {
    if (accueil) accueil(notifier);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <Toasts toasts={toasts} fermer={fermer} />;
}

export default function Toasts({ toasts, fermer }) {
  return (
    <div className="tt-zone" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`tt tt-${t.type}${t.sortie ? " tt-sortie" : ""}`}
          role={t.type === "err" ? "alert" : "status"}
          style={{ "--duree": `${t.d}ms` }}
        >
          <span className="tt-symbole">
            <Symbole type={t.type} />
          </span>
          <div className="tt-texte">
            {t.titre && <strong>{t.titre}</strong>}
            <span>{t.texte}</span>
          </div>
          {t.action && (
            <button
              type="button"
              className="tt-action"
              onClick={() => {
                t.action.fn();
                fermer(t.id);
              }}
            >
              {t.action.label}
            </button>
          )}
          <button type="button" className="tt-fermer" onClick={() => fermer(t.id)} aria-label="Fermer">
            <Icone nom="fermer" taille={16} />
          </button>
          <span className="tt-barre" aria-hidden="true" />
        </div>
      ))}
    </div>
  );
}
