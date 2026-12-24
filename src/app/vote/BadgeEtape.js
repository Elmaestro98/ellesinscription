// Pastille de l'étape d'une élection (Candidatures, Vote ouvert, …).
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STYLE = {
  candidatures: { texte: "Candidatures", classe: "border-transparent bg-secondary text-secondary-foreground" },
  vote: { texte: "Vote ouvert", classe: "border-transparent bg-vert/12 text-vert" },
  cloture: { texte: "Dépouillement", classe: "border-transparent bg-muted text-muted-foreground" },
  resultats: { texte: "Résultats", classe: "border-transparent bg-fil-clair text-[#8a5a00]" },
};

/** Ce que la membre peut faire sur la page, selon l'étape */
export const ACTION_ETAPE = {
  candidatures: "Se présenter",
  vote: "Voter",
  cloture: "Voir",
  resultats: "Voir l'élue",
};

export function BadgeEtape({ etape, className }) {
  const s = STYLE[etape] ?? STYLE.candidatures;
  return (
    <Badge variant="outline" className={cn("rounded-full px-2 py-0 text-[11px] font-semibold", s.classe, className)}>
      {etape === "vote" && <span className="size-1.5 rounded-full bg-vert" aria-hidden="true" />}
      {s.texte}
    </Badge>
  );
}
