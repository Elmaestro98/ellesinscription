// Icônes vectorielles sobres (trait fin, couleur du texte).
const TRACES = {
  droite: <path d="M5 12h14M13 6l6 6-6 6" />,
  photo: (
    <>
      <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  gauche: <path d="M19 12H5M11 6l-6 6 6 6" />,
  envoyer: <path d="M5 12h14M13 6l6 6-6 6" />,
  recherche: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </>
  ),
  telecharger: <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />,
  actualiser: (
    <>
      <path d="M20 11a8 8 0 1 0-2.3 5.7" />
      <path d="M20 4v7h-7" />
    </>
  ),
  recommencer: (
    <>
      <path d="M4 11a8 8 0 1 1 2.3 5.7" />
      <path d="M4 4v7h7" />
    </>
  ),
  poubelle: <><path d="M4 7h16" /><path d="M9 7V4.5h6V7" /><path d="M6.5 7l1 13h9l1-13" /><path d="M10 11v5.5M14 11v5.5" /></>,
  cloche: <><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></>,
  clocheOff: <><path d="M6 16.5V11a6 6 0 0 1 9.3-5" /><path d="M18 11v5.5l1.5 1.5H8" /><path d="M10 20.5a2 2 0 0 0 4 0" /><path d="M4 4l16 16" /></>,
  fermer: <path d="M6 6l12 12M18 6L6 18" />,
  bas: <path d="M6 9l6 6 6-6" />,
  message: <path d="M4 5h16v11H9l-5 4z" />,
  stylo: <path d="M4 20l4-1 11-11-3-3L5 16l-1 4zM14 6l3 3" />,
  urne: <><path d="M4 12h16v8H4z" /><path d="M8 12V5h8v7" /><path d="M10.5 8.5l1.5 1.5 2.5-3" /></>,
  sortie: <><path d="M10 4H5v16h5" /><path d="M14 8l4 4-4 4M18 12H9" /></>,
  externe: <><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 14v6H4V6h6" /></>,
};

export default function Icone({ nom, taille = 18, className = "" }) {
  return (
    <svg
      className={`icone ${className}`}
      width={taille}
      height={taille}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {TRACES[nom]}
    </svg>
  );
}
