// Page "Élections des commissions" : toutes les commissions et l'état de leur élection.
// Chaque commission a sa propre page (/vote/finance, …) à partager directement.
import { ArrowRight, Trophy, Clock, Vote as IconeVote, PenLine } from "lucide-react";
import { COMMISSIONS, MEMBRES_MAX } from "@/lib/commissions";
import { etapesCommissions, comptesMembres, resumesCommissions, nombreElectrices } from "@/lib/vote";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { BadgeEtape } from "./BadgeEtape";
import FilCommissions from "./FilCommissions";
import EnDirect from "./EnDirect";
import { iconeCommission } from "./icones";
import Rejoindre from "./Rejoindre";

export const dynamic = "force-dynamic"; // l'étape de chaque commission est toujours à jour

export const metadata = {
  title: "Elles · Élections des commissions",
  description: "Présentez-vous et élisez les présidentes des commissions du club Elles.",
};

const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;

export default async function ElectionsPage() {
  let etapes = null;
  let comptes = {};
  let resumes = {};
  let electrices = 0;
  try {
    etapes = await etapesCommissions();
    [comptes, resumes, electrices] = await Promise.all([comptesMembres(), resumesCommissions(etapes), nombreElectrices()]);
  } catch (e) {
    console.error("[vote]", e);
    etapes = null;
  }

  const n = COMMISSIONS.length;
  const enVote = etapes ? COMMISSIONS.filter((c) => etapes[c.slug] === "vote").length : 0;

  return (
    <main>
      {/* Bandeau : le titre et le fil doré des commissions */}
      <section className="bg-primary text-primary-foreground">
        <div className="mx-auto max-w-5xl px-5 pt-10 pb-12 sm:pt-14 sm:pb-16">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#f0c7f8] uppercase">Élection des présidentes</p>
          <h1 className="mt-3 max-w-3xl text-[30px] leading-[1.12] font-semibold tracking-tight text-balance sm:text-[44px]">
            {n}&nbsp;commissions, {n}&nbsp;présidentes à élire
          </h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-white/80">
            Présentez-vous, votez et découvrez les élues. Toutes les membres inscrites votent, une fois par
            commission, avec leur numéro WhatsApp.
          </p>
          {enVote > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <p className="inline-flex items-center rounded-full bg-[#1f8f4e] px-3 py-1.5 text-sm font-medium text-white">
                {enVote === 1 ? "1 vote est ouvert" : `${enVote} votes sont ouverts`} en ce moment
              </p>
              <EnDirect />
            </div>
          )}
          {etapes && (
            <div className="mt-8 max-w-3xl rounded-2xl border border-white/10 bg-white/[0.04] px-4 pt-4 pb-4 sm:px-6 sm:pt-5">
              <FilCommissions commissions={COMMISSIONS} etapes={etapes} resumes={resumes} electrices={electrices} />
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-5">
        {!etapes ? (
          <Card className="-mt-6 px-6 text-sm text-destructive" role="alert">
            Les élections sont momentanément indisponibles. Rechargez la page dans un instant.
          </Card>
        ) : (
          <ul className="-mt-6 grid gap-4 sm:grid-cols-2">
            {COMMISSIONS.map((c) => (
              <li key={c.slug} className="flex">
                <CarteCommission c={c} etape={etapes[c.slug]} membres={comptes[c.slug] ?? 0} resume={resumes[c.slug]} />
              </li>
            ))}
            {/* « Rejoindre » complète la grille : il prend la place libre à côté de la dernière commission */}
            <li className={cn("flex [&>*]:w-full sm:has-[form]:col-span-2", n % 2 === 0 && "sm:col-span-2")}>
              <Rejoindre commissions={COMMISSIONS} comptes={comptes} />
            </li>
          </ul>
        )}

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Pas encore inscrite ?{" "}
          <a className="font-medium text-primary underline underline-offset-4" href="/#formulaire">
            Rejoignez le club
          </a>{" "}
          pour pouvoir voter.
        </p>
      </div>
    </main>
  );
}

/** Une commission : ce qu'elle fait, où en est son élection, et l'action possible. */
function CarteCommission({ c, etape, membres, resume }) {
  const Icone = iconeCommission(c.slug);
  const candidates = resume?.candidates ?? 0;
  const elues = resume?.elues ?? [];

  const etat = {
    candidatures: {
      icone: PenLine,
      texte: "Candidatures ouvertes",
      action: "Se présenter",
      bouton: "outline",
    },
    vote: {
      icone: IconeVote,
      texte: `${pluriel(candidates, "candidate")} en lice`,
      action: "Voter",
      bouton: "default",
    },
    cloture: { icone: Clock, texte: "Vote terminé · dépouillement en cours", action: "Voir", bouton: "outline" },
    resultats: {
      icone: Trophy,
      texte: elues.length === 1 ? `Élue : ${elues[0]}` : elues.length > 1 ? "Égalité en tête" : "Résultats publiés",
      action: "Voir les résultats",
      bouton: "outline",
    },
  }[etape];
  const IconeEtat = etat.icone;

  return (
    <a
      href={`/vote/${c.slug}`}
      className={cn(
        "group flex w-full flex-col rounded-xl border bg-card p-5 text-card-foreground shadow-sm transition outline-none",
        "hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/40",
        etape === "vote" && "border-vert/35",
        etape === "resultats" && "border-fil/40",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={cn(
            "grid size-11 shrink-0 place-items-center rounded-lg bg-secondary text-primary",
            etape === "resultats" && "bg-fil-clair text-[#8a5a00]",
          )}
          aria-hidden="true"
        >
          <Icone className="size-5" />
        </span>
        <BadgeEtape etape={etape} />
      </div>

      <h2 className="mt-4 text-[17px] leading-snug font-semibold text-foreground">{c.court}</h2>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{c.mission}</p>

      <div className="mt-auto pt-5">
        <p
          className={cn(
            "flex items-center gap-2 border-t pt-4 text-sm",
            etape === "resultats" && elues.length === 1 ? "font-medium text-foreground" : "text-muted-foreground",
          )}
        >
          <IconeEtat className={cn("size-4 shrink-0", etape === "resultats" ? "text-fil" : etape === "vote" ? "text-vert" : "text-orchidee")} />
          <span className="min-w-0 flex-1 truncate">{etat.texte}</span>
          <Places n={membres} />
        </p>
        <span className={cn(buttonVariants({ variant: etat.bouton }), "mt-4 h-10 w-full")}>
          {etat.action}
          <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </a>
  );
}

/** Places prises dans la commission : « 3/5 membres », ou « Complète ». */
function Places({ n }) {
  const complet = n >= MEMBRES_MAX;
  return (
    <span
      className={cn(
        "flex shrink-0 items-center gap-1.5 text-xs font-medium tabular-nums",
        complet ? "text-[#8a5a00]" : "text-muted-foreground",
      )}
      title={`${n} membre${n > 1 ? "s" : ""} sur ${MEMBRES_MAX} places`}
    >
      <span className="flex gap-0.5" aria-hidden="true">
        {Array.from({ length: MEMBRES_MAX }, (_, i) => (
          <span key={i} className={cn("size-1.5 rounded-full", i < n ? (complet ? "bg-fil" : "bg-orchidee") : "bg-border")} />
        ))}
      </span>
      {complet ? "Complète" : `${n}/${MEMBRES_MAX}`}
    </span>
  );
}
