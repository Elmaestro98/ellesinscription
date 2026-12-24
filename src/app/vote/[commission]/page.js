// Page d'une commission (ex. /vote/finance) : le lien à partager aux membres.
// Selon l'étape choisie par le bureau, elle montre le formulaire de candidature,
// le bulletin de vote, un message d'attente ou les résultats.
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { trouverCommission, MEMBRES_MAX } from "@/lib/commissions";
import { etapeCommission, candidatesValidees, resultats, comptesMembres } from "@/lib/vote";
import { Card } from "@/components/ui/card";
import Avancement from "../Avancement";
import Rejoindre from "../Rejoindre";
import Election from "./Election";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const c = trouverCommission((await params).commission);
  if (!c) return { title: "Elles · Élections" };
  return {
    title: `Elles · ${c.nom}`,
    description: `Élection de la présidente : ${c.nom}. ${c.mission}`,
  };
}

export default async function CommissionPage({ params }) {
  const { commission: slug } = await params;
  const c = trouverCommission(slug);
  if (!c) notFound();

  let etape = null;
  let candidates = [];
  let res = null;
  let nombre = 0;
  try {
    etape = await etapeCommission(slug);
    nombre = (await comptesMembres())[slug] ?? 0;
    if (etape === "vote") candidates = await candidatesValidees(slug);
    if (etape === "resultats") res = await resultats(slug);
  } catch (e) {
    console.error("[vote/commission]", e);
  }

  return (
    <main className="mx-auto max-w-2xl px-5 pt-6 pb-4 sm:pt-8">
      <a
        href="/vote"
        className="-ml-2 inline-flex h-9 items-center gap-1.5 rounded-md px-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:outline-none"
      >
        <ArrowLeft className="size-4" /> Toutes les commissions
      </a>

      <p className="mt-6 text-xs font-semibold tracking-[0.14em] text-orchidee uppercase">Élection de la présidente</p>
      <h1 className="mt-2 text-[28px] leading-[1.15] font-semibold tracking-tight text-balance text-primary sm:text-[34px]">
        {c.court}
      </h1>
      <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{c.mission}</p>

      {etape ? (
        <>
          <div className="mt-7 mb-8">
            <Avancement etape={etape} />
          </div>
          <Election
            commission={c}
            etape={etape}
            candidates={candidates}
            resultats={res}
            complet={nombre >= MEMBRES_MAX}
            rejoindre={<Rejoindre commissions={[c]} seule={c} nombre={nombre} />}
          />
        </>
      ) : (
        <Card className="mt-8 px-6 text-sm text-destructive" role="alert">
          Cette page est momentanément indisponible. Rechargez-la dans un instant.
        </Card>
      )}
    </main>
  );
}
