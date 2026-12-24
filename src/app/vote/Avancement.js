// Le "fil doré" : où en est l'élection d'une commission.
// Il reprend le fil de lumière qui relie les mains des femmes sur la page d'accueil.
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const POINTS = [
  { cle: "candidatures", libelle: "Candidatures" },
  { cle: "vote", libelle: "Vote" },
  { cle: "resultats", libelle: "Résultats" },
];

// Position du fil pour chaque étape (la clôture se situe entre le vote et les résultats)
const RANG = { candidatures: 0, vote: 1, cloture: 1.5, resultats: 2 };

export default function Avancement({ etape, compact = false }) {
  const rang = RANG[etape] ?? 0;
  const rempli = (rang / (POINTS.length - 1)) * 100;

  return (
    <div className={cn("w-full", compact ? "max-w-[220px]" : "")} aria-label={`Étape de l'élection : ${etape === "cloture" ? "vote terminé" : POINTS.find((p) => p.cle === etape)?.libelle}`}>
      <div className={cn("relative", compact ? "mx-1.5" : "mx-11")}>
        <div className={cn("absolute inset-x-0 rounded-full bg-border", compact ? "top-[5px] h-[2px]" : "top-[9px] h-[3px]")} />
        <div
          className={cn("fil-trace absolute left-0 rounded-full bg-fil", compact ? "top-[5px] h-[2px]" : "top-[9px] h-[3px]")}
          style={{ width: `${rempli}%` }}
        />
        <ol className="relative flex justify-between">
          {POINTS.map((p, i) => {
            const fait = i < rang;
            const actuel = i === rang;
            return (
              <li key={p.cle} className="flex w-0 flex-col items-center">
                <span
                  className={cn(
                    "grid place-items-center rounded-full border-2 bg-card transition-colors",
                    compact ? "size-3" : "size-5",
                    fait && "border-fil bg-fil text-white",
                    actuel && "border-fil ring-4 ring-fil/20",
                    !fait && !actuel && "border-border",
                  )}
                  aria-hidden="true"
                >
                  {fait && !compact && <Check className="size-3" strokeWidth={3} />}
                  {actuel && !compact && <span className="size-2 rounded-full bg-fil" />}
                </span>
                {!compact && (
                  <span
                    className={cn(
                      "mt-2 text-xs whitespace-nowrap",
                      actuel ? "font-semibold text-foreground" : "text-muted-foreground",
                    )}
                    aria-current={actuel ? "step" : undefined}
                  >
                    {p.libelle}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
