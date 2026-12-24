// Le fil doré des élections : une perle par commission.
// - les perles sont rangées de la plus avancée à la moins avancée : le fil doré passe
//   par toutes les commissions qui ont dépassé les candidatures, et s'arrête à la dernière ;
// - chaque perle porte l'icône de sa commission et la couleur de son étape ;
//   une perle dont le vote est ouvert pulse ;
// - sous la perle : les votes reçus (pendant le vote) ou le prénom de l'élue ;
// - au survol ou au toucher : une bulle avec le détail et la participation.
// On n'affiche jamais qui est en tête : les résultats restent au bureau jusqu'à leur publication.
import { cn } from "@/lib/utils";
import { ETAPES } from "@/lib/commissions";
import { iconeCommission } from "./icones";

// Part de l'élection accomplie à chaque étape. Les candidatures comptent 0 % :
// l'avancement ne monte qu'à l'ouverture des votes.
const POIDS = { candidatures: 0, vote: 0.5, cloture: 0.8, resultats: 1 };

const PERLE = {
  candidatures: "border-white/45 bg-white/5 text-white/80",
  vote: "border-[#5be38f] bg-[#1f8f4e] text-white",
  cloture: "border-white/70 bg-white/25 text-white",
  resultats: "border-fil bg-fil text-[#3a2300]",
};

const LEGENDE = [
  { etape: "candidatures", texte: "Candidatures" },
  { etape: "vote", texte: "Vote ouvert" },
  { etape: "cloture", texte: "Dépouillement" },
  { etape: "resultats", texte: "Élue" },
];

const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;

function sousTitre(etape, r) {
  if (etape === "vote" || etape === "cloture") return pluriel(r.votes, "vote");
  if (etape === "resultats") return r.elues.length === 1 ? r.elues[0].split(" ")[0] : r.elues.length > 1 ? "Égalité" : "";
  return "";
}

function detail(etape, r, electrices) {
  const part = electrices > 0 ? Math.round((r.votes / electrices) * 100) : 0;
  if (etape === "candidatures") return r.candidates > 0 ? `${pluriel(r.candidates, "candidate")} validée${r.candidates > 1 ? "s" : ""}` : "Présentez-vous !";
  if (etape === "vote") return `${pluriel(r.votes, "vote")} · ${part} % des membres`;
  if (etape === "cloture") return `${pluriel(r.votes, "vote")} · dépouillement en cours`;
  return r.elues.length === 1 ? `Élue : ${r.elues[0]}` : "Résultats publiés";
}

export default function FilCommissions({ commissions, etapes, resumes = {}, electrices = 0 }) {
  const vide = { candidates: 0, votes: 0, elues: [] };
  const avancement = Math.round(
    (commissions.reduce((t, c) => t + (POIDS[etapes[c.slug]] ?? 0), 0) / commissions.length) * 100,
  );
  // Les plus avancées d'abord (à égalité, l'ordre habituel des commissions).
  const rangees = [...commissions].sort((a, b) => (POIDS[etapes[b.slug]] ?? 0) - (POIDS[etapes[a.slug]] ?? 0));
  const derniere = rangees.findLastIndex((c) => etapes[c.slug] !== "candidatures");
  const rempli = derniere > 0 ? (derniere / (rangees.length - 1)) * 100 : 0;
  const elues = commissions.filter((c) => etapes[c.slug] === "resultats").length;
  const votes = commissions.reduce((t, c) => t + (resumes[c.slug]?.votes ?? 0), 0);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-sm">
        <p className="font-medium text-white">
          Avancement des élections <span className="ml-1 font-semibold text-fil tabular-nums">{avancement} %</span>
        </p>
        <p className="text-white/70 tabular-nums">
          {elues}/{commissions.length} présidente{elues > 1 ? "s" : ""} élue{elues > 1 ? "s" : ""}
          {votes > 0 && <> · {pluriel(votes, "vote")} reçu{votes > 1 ? "s" : ""}</>}
        </p>
      </div>

      <div className="relative">
        {/* Le fil : la piste, puis la partie dorée qui avance */}
        <div className="absolute top-[18px] right-[18px] left-[18px] h-[3px] rounded-full bg-white/15">
          <div
            className="fil-trace h-full rounded-full bg-gradient-to-r from-fil via-[#ffd46b] to-[#5be38f] shadow-[0_0_12px_rgba(232,169,23,0.55)]"
            style={{ width: `${rempli}%` }}
          />
        </div>

        <ol className="relative flex justify-between">
          {rangees.map((c, i) => {
            const etape = etapes[c.slug];
            const r = resumes[c.slug] ?? vide;
            const Icone = iconeCommission(c.slug);
            const sous = sousTitre(etape, r);
            return (
              <li key={c.slug} className="group relative flex w-9 flex-col items-center">
                <a
                  href={`/vote/${c.slug}`}
                  aria-label={`${c.court} : ${ETAPES[etape].libelle}. ${detail(etape, r, electrices)}`}
                  className="perle-entre relative grid size-9 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
                  style={{ animationDelay: `${150 + i * 70}ms` }}
                >
                  {etape === "vote" && <span className="perle-pouls absolute inset-0 rounded-full bg-[#5be38f]" aria-hidden="true" />}
                  <span
                    className={cn(
                      "relative grid size-9 place-items-center rounded-full border-2 transition-transform duration-200 group-hover:scale-110",
                      PERLE[etape],
                    )}
                  >
                    <Icone className="size-4" strokeWidth={2.2} />
                  </span>
                </a>

                {/* Sous la perle : votes reçus ou prénom de l'élue */}
                <span
                  className={cn(
                    "mt-2 h-4 text-center text-[10px] leading-4 font-medium whitespace-nowrap tabular-nums sm:text-[11px]",
                    etape === "resultats" ? "text-fil" : "text-white/70",
                  )}
                >
                  {sous}
                </span>

                {/* La bulle de détail, au survol ou au clavier */}
                <span
                  role="presentation"
                  className={cn(
                    "pointer-events-none absolute bottom-full z-10 mb-2 w-max max-w-[200px] rounded-lg bg-white px-3 py-2 text-left text-xs text-foreground opacity-0 shadow-lg transition-opacity duration-150",
                    "group-focus-within:opacity-100 group-hover:opacity-100",
                    i === 0 ? "left-0" : i === rangees.length - 1 ? "right-0" : "left-1/2 -translate-x-1/2",
                  )}
                >
                  <b className="block font-semibold text-primary">{c.court}</b>
                  <span className="block text-muted-foreground">{ETAPES[etape].libelle}</span>
                  <span className="mt-0.5 block">{detail(etape, r, electrices)}</span>
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-white/75" aria-label="Légende">
        {LEGENDE.map((l) => (
          <li key={l.etape} className="flex items-center gap-1.5">
            <span className={cn("block size-2.5 rounded-full border-2", PERLE[l.etape])} aria-hidden="true" />
            {l.texte}
          </li>
        ))}
      </ul>
    </div>
  );
}
