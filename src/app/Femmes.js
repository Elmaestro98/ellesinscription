// Illustration : cinq femmes qui se rejoignent et se donnent la main.
// Les mouvements sont pilotés par le défilement (voir "Scène" dans globals.css).
// État par défaut (sans animation) : mains jointes et levées, fil de lumière allumé.

const ESPACE = 78; // distance entre deux femmes : les mains se touchent exactement
const SOL = 212;
const BRAS = 34;
const OR = "#F2B84B";

const FOULARDS = [
  "M-12,-116 C-15,-134 -8,-156 4,-158 C15,-159 18,-140 12,-118 Z", // haut
  "M-13,-114 C-17,-130 -6,-142 6,-140 C17,-138 18,-126 13,-113 Z", // rond
  "M-12,-117 C-12,-138 0,-150 12,-148 C20,-147 16,-132 12,-117 Z", // noué sur le côté
];

// Robes : le bas s'arrête à y = -5 pour laisser voir les chaussures
const ROBES = [
  "M-11,-102 Q0,-106 11,-102 L14,-72 Q16,-64 24,-30 L29,-5 L-29,-5 L-24,-30 Q-16,-64 -14,-72 Z",
  "M-11,-102 Q0,-106 11,-102 L13,-70 L19,-5 L-19,-5 L-13,-70 Z",
  "M-12,-102 Q0,-106 12,-102 L18,-80 L32,-5 L-32,-5 L-18,-80 Z",
];

// Motifs wax (couleur adaptée à la robe)
function Motif({ id, type, couleur }) {
  return (
    <pattern id={id} width="8" height="8" patternUnits="userSpaceOnUse">
      {type === 0 && <circle cx="4" cy="4" r="1.5" fill={couleur} />}
      {type === 1 && <path d="M0,6 L4,2 L8,6" fill="none" stroke={couleur} strokeWidth="1.2" />}
      {type === 2 && <path d="M4,1 L7,4 L4,7 L1,4 Z" fill="none" stroke={couleur} strokeWidth="1" />}
    </pattern>
  );
}

// dx/dy : point de départ ; sens : direction de la marche (pour se pencher)
const FEMMES = [
  { couleur: "#C64BDB", motif: 1, trait: "rgba(255,255,255,0.35)", foulard: 0, robe: 2, dx: -280, dy: 0, sens: 1 },
  { couleur: "#E39AF0", motif: 0, trait: "rgba(123,15,160,0.35)", foulard: 1, robe: 1, dx: -200, dy: 0, sens: 1 },
  { couleur: "#FFFFFF", motif: 2, trait: "rgba(176,38,200,0.4)", foulard: 2, robe: 0, dx: 0, dy: 40, sens: 0 },
  { couleur: "#E39AF0", motif: 2, trait: "rgba(123,15,160,0.35)", foulard: 0, robe: 1, dx: 200, dy: 0, sens: -1 },
  { couleur: "#C64BDB", motif: 0, trait: "rgba(255,255,255,0.35)", foulard: 1, robe: 2, dx: 280, dy: 0, sens: -1 },
];

// Feuilles qui s'envolent : départ (x, y) et trajet
const ENVOL = [
  { x: -40, y: 70, lx: -90, ly: -120, lr: -160 },
  { x: -10, y: 60, lx: -30, ly: -150, lr: 120 },
  { x: 20, y: 64, lx: 40, ly: -140, lr: -90 },
  { x: 45, y: 72, lx: 110, ly: -110, lr: 200 },
  { x: -70, y: 80, lx: -150, ly: -70, lr: 90 },
  { x: 75, y: 82, lx: 160, ly: -60, lr: -140 },
  { x: 0, y: 50, lx: 5, ly: -170, lr: 240 },
  { x: -25, y: 78, lx: -70, ly: -90, lr: -220 },
  { x: 30, y: 76, lx: 70, ly: -95, lr: 150 },
  { x: 60, y: 60, lx: 120, ly: -150, lr: -60 },
];

function Bras({ cote, couleur }) {
  const x = cote === "d" ? BRAS : -BRAS;
  return (
    <g transform={`translate(${cote === "d" ? 11 : -11},-100)`}>
      <g className={`bras bras-${cote}`}>
        <line x1="0" y1="0" x2={x} y2="0" stroke={couleur} strokeWidth="6.5" strokeLinecap="round" />
        <circle cx={x} cy="0" r="4" fill={couleur} />
        {/* Fil de lumière : va toujours de la gauche vers la droite */}
        <path
          className={`lumiere lum-${cote === "g" ? "1" : "3"}`}
          d={cote === "g" ? `M${-BRAS},0 H0` : `M0,0 H${BRAS}`}
          pathLength="1"
        />
      </g>
    </g>
  );
}

function Chaussure({ x }) {
  return (
    <g className={`pied ${x < 0 ? "pied-g" : "pied-d"}`}>
      <path
        d={`M${x - 7},-1.5 C${x - 7},-5.5 ${x - 3},-6.5 ${x},-6.5 C${x + 4},-6.5 ${x + 7.5},-4.5 ${x + 7.5},-1.5 C${x + 7.5},0.3 ${x - 7},0.3 ${x - 7},-1.5 Z`}
        fill={OR}
      />
      <rect x={x - 1} y="-6.5" width="2" height="5" rx="1" fill="#C98A1E" opacity="0.7" />
    </g>
  );
}

// mode "scene" : animation pilotée par le défilement (page d'accueil)
// mode "accueil" : animation dans le temps, la 5e femme ("Toi") rejoint le groupe
export default function Femmes({ mode = "scene" }) {
  const largeur = ESPACE * 4 + 90;
  const centre = largeur / 2;
  const yMains = SOL - 100 + BRAS * Math.sin((35 * Math.PI) / 180);

  return (
    <div className={`femmes${mode === "accueil" ? " femmes-accueil" : ""}`}>
      <svg
        viewBox={`0 0 ${largeur} 222`}
        role="img"
        aria-label={
          mode === "accueil"
            ? "Une nouvelle membre rejoint le groupe et prend la main des autres femmes"
            : "Cinq femmes qui se rejoignent, se donnent la main et lèvent les bras ensemble"
        }
      >
        <defs>
          <radialGradient id="femmes-halo">
            <stop offset="0" stopColor="#FFE3A8" stopOpacity="0.5" />
            <stop offset="0.45" stopColor="#F0C7F8" stopOpacity="0.3" />
            <stop offset="1" stopColor="#F0C7F8" stopOpacity="0" />
          </radialGradient>
          <filter id="femmes-brille" filterUnits="userSpaceOnUse" x="-60" y="-130" width="120" height="150">
            <feGaussianBlur stdDeviation="2.6" result="flou" />
            <feMerge>
              <feMergeNode in="flou" />
              <feMergeNode in="flou" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          {FEMMES.map((f, i) => (
            <Motif key={i} id={`wax-${i}`} type={f.motif} couleur={f.trait} />
          ))}
        </defs>

        <ellipse className="halo" cx={centre} cy="120" rx={centre} ry="118" fill="url(#femmes-halo)" />
        <ellipse className="ombre" cx={centre} cy={SOL + 3} rx={centre - 20} ry="5" fill="rgba(0,0,0,0.2)" />

        {FEMMES.map((f, i) => (
          <g key={i} transform={`translate(${45 + i * ESPACE},${SOL})`}>
            <g className={`marche f${i}`} style={{ "--x": `${f.dx}px`, "--y": `${f.dy}px`, "--sens": f.sens }}>
              <g className="saut">
                <g className="penche">
                  <Chaussure x={-7} />
                  <Chaussure x={7} />
                  <Bras cote="g" couleur={f.couleur} />
                  <Bras cote="d" couleur={f.couleur} />
                  <g className="robe">
                    <path d={ROBES[f.robe]} fill={f.couleur} />
                    <path d={ROBES[f.robe]} fill={`url(#wax-${i})`} />
                    <rect x="-12" y="-80" width="24" height="4.5" rx="2" fill={f.trait} />
                  </g>
                  <path className="lumiere lum-2" d="M-11,-100 H11" pathLength="1" />
                  <rect x="-3.5" y="-109" width="7" height="9" rx="2" fill={f.couleur} />
                  <circle cx="0" cy="-118" r="10.5" fill={f.couleur} />
                  <circle cx="-10.5" cy="-112" r="2.2" fill={OR} />
                  <circle cx="10.5" cy="-112" r="2.2" fill={OR} />
                  <path d={FOULARDS[f.foulard]} fill={f.couleur} />
                  {mode === "accueil" && i === 4 && (
                    <text className="toi" x="0" y="-168" textAnchor="middle">
                      Vous
                    </text>
                  )}
                </g>
              </g>
            </g>
          </g>
        ))}

        {/* Éclats de lumière là où les mains se rejoignent */}
        {[0, 1, 2, 3].map((i) => (
          <circle key={i} className={`eclat e${i}`} cx={45 + i * ESPACE + ESPACE / 2} cy={yMains} r="9" fill="#FFF1C9" />
        ))}

        {/* Feuilles qui s'envolent quand elles lèvent les mains */}
        <g className="envol">
          {ENVOL.map((e, i) => (
            <path
              key={i}
              className="feuille-vol"
              transform={`translate(${centre + e.x},${e.y})`}
              d="M0,0 C4,-7 12,-8 16,-6 C13,1 6,3 0,0 Z"
              fill={i % 3 === 0 ? "#FFE3A8" : i % 2 ? "#D86BE8" : "#F0C7F8"}
              style={{ "--lx": `${e.lx}px`, "--ly": `${e.ly}px`, "--lr": `${e.lr}deg`, "--d": i }}
            />
          ))}
        </g>
      </svg>
    </div>
  );
}
