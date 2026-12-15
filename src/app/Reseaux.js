"use client";
// Liens vers les réseaux sociaux du club (icônes sobres).
import { annoncer } from "./Toasts";
import { reseauxActifs } from "@/content/reseaux";

const ICONES = {
  facebook: (
    <path
      fill="currentColor"
      d="M13.5 21v-7.2h2.4l.4-2.9h-2.8V9.1c0-.8.2-1.4 1.4-1.4h1.5V5.1c-.3 0-1.1-.1-2.2-.1-2.2 0-3.6 1.3-3.6 3.7v2.2H8.2v2.9h2.4V21h2.9z"
    />
  ),
  instagram: (
    <g fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="4" y="4" width="16" height="16" rx="4.5" />
      <circle cx="12" cy="12" r="3.6" />
      <circle cx="16.8" cy="7.2" r="0.6" fill="currentColor" stroke="none" />
    </g>
  ),
  tiktok: (
    <path
      fill="currentColor"
      d="M16.6 5.6A4.3 4.3 0 0 1 15.5 3h-3v12.1a2.5 2.5 0 1 1-2.5-2.5c.3 0 .5 0 .7.1V9.6a5.6 5.6 0 1 0 4.8 5.5V9a7.3 7.3 0 0 0 4.3 1.4V7.3a4.3 4.3 0 0 1-3.2-1.7z"
    />
  ),
};

export default function Reseaux({ variante = "clair", titre }) {
  const liste = reseauxActifs();
  if (!liste.length) return null;

  return (
    <div className={`reseaux reseaux-${variante}`}>
      {titre && <p className="reseaux-titre">{titre}</p>}
      <ul>
        {liste.map((r) => (
          <li key={r.id}>
            <a
              href={r.url.trim()}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Elles sur ${r.nom}`}
              title={r.nom}
              onClick={() => annoncer(`${r.nom} s'ouvre dans un nouvel onglet.`, { type: "info", titre: "Merci de nous suivre" })}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                {ICONES[r.id]}
              </svg>
              {variante === "chatbot" && <span>{r.nom}</span>}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
