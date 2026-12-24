"use client";
// Bloc "Rejoindre une commission" (sans se présenter à la présidence).
// Une membre ne fait partie que d'UNE seule commission.
// - avec `seule` : la commission de la page (page d'une commission) ;
// - sans : choix d'une commission parmi toutes (page /vote).
import { useEffect, useRef, useState } from "react";
import { Users, CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import { MEMBRES_MAX } from "@/lib/commissions";
import { rejoindre } from "./actions";
import { ChampTelephone, Alerte } from "./champs";

export default function Rejoindre({ commissions, seule = null, nombre = null, comptes = {} }) {
  const [ouvert, setOuvert] = useState(false);
  const [choix, setChoix] = useState(seule ? seule.slug : "");
  const [tel, setTel] = useState("");
  const [piege, setPiege] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [pb, setPb] = useState(null);
  const [fait, setFait] = useState(null);
  const carte = useRef(null);

  // Après l'envoi, le formulaire laisse place à un message plus court : on le ramène à l'écran.
  useEffect(() => {
    if (fait) carte.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [fait]);

  const nomDe = (slug) => commissions.find((c) => c.slug === slug)?.court ?? slug;
  const places = (slug) => (seule ? (nombre ?? 0) : (comptes[slug] ?? 0));
  const pleine = (slug) => places(slug) >= MEMBRES_MAX;
  const toutesPleines = commissions.every((c) => pleine(c.slug));

  async function envoyer(e) {
    e.preventDefault();
    if (!choix) return setPb({ champ: "choix", erreur: "Choisissez une commission." });
    if (!tel.trim()) return setPb({ champ: "telephone", erreur: "Indiquez votre numéro WhatsApp." });
    setEnvoi(true);
    setPb(null);
    try {
      const r = await rejoindre(choix, tel, piege);
      if (r.ok) setFait(r);
      else setPb(r);
    } catch {
      setPb({ erreur: "Connexion impossible. Vérifiez internet et réessayez." });
    } finally {
      setEnvoi(false);
    }
  }

  if (fait) {
    const { prenom, commission, deja } = fait;
    return (
      <Card ref={carte} role="status" className="gap-3 border-vert/30 px-6">
        <p className="flex items-center gap-2 font-semibold text-foreground">
          <CheckCircle2 className="size-5 shrink-0 text-vert" />
          {deja ? `${prenom ? `${prenom}, vous` : "Vous"} en faites déjà partie` : prenom ? `Bienvenue ${prenom} !` : "C'est noté !"}
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {deja ? "Vous êtes membre de la commission " : "Vous faites maintenant partie de la commission "}
          <b className="text-foreground">{nomDe(commission)}</b>. Le bureau pourra vous contacter sur WhatsApp pour la
          suite.
        </p>
      </Card>
    );
  }

  return (
    <Card className={cn("gap-4", !seule && "border-dashed border-primary/25 bg-secondary/40 shadow-none")}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Users className="size-5 text-orchidee" />
          {seule ? "Rejoindre cette commission" : "Rejoindre une commission"}
        </CardTitle>
        <CardDescription className="leading-relaxed">
          Pas candidate, mais envie de participer ? Rejoignez {seule ? "cette commission" : "la commission de votre choix"}{" "}
          pour prendre part à ses projets. Une seule commission par membre.
          {seule && (
            <>
              {" "}
              {pleine(seule.slug)
                ? `Elle est complète : ses ${MEMBRES_MAX} places sont prises.`
                : `${MEMBRES_MAX - places(seule.slug)} place${MEMBRES_MAX - places(seule.slug) > 1 ? "s" : ""} libre${MEMBRES_MAX - places(seule.slug) > 1 ? "s" : ""} sur ${MEMBRES_MAX}.`}
            </>
          )}
          {!seule && ` ${MEMBRES_MAX} membres au plus par commission.`}
        </CardDescription>
      </CardHeader>

      <CardContent>
        {(seule ? pleine(seule.slug) : toutesPleines) ? (
          <p className="text-sm text-muted-foreground">
            {seule ? "Rejoignez une autre commission depuis la page des élections." : "Toutes les commissions sont complètes."}
          </p>
        ) : !ouvert ? (
          <Button variant="outline" className="h-11 w-full sm:w-auto" onClick={() => setOuvert(true)}>
            {seule ? "Je rejoins cette commission" : "Choisir ma commission"}
          </Button>
        ) : (
          <form onSubmit={envoyer} noValidate className="grid gap-5">
            <Alerte pb={pb} />

            {!seule && (
              <fieldset className="grid gap-2">
                <legend className="mb-2 text-sm font-medium text-foreground">Ma commission</legend>
                <RadioGroup value={choix} onValueChange={setChoix} className="grid gap-2 sm:grid-cols-2">
                  {commissions.map((c) => {
                    const complete = pleine(c.slug);
                    return (
                      <Label
                        key={c.slug}
                        htmlFor={`rj-${c.slug}`}
                        className={cn(
                          "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border bg-card px-3 py-2.5 text-sm font-normal transition-colors hover:bg-muted/60",
                          choix === c.slug && "border-primary/40 bg-secondary",
                          pb?.champ === "choix" && !complete && "border-destructive/50",
                          complete && "cursor-not-allowed bg-muted/50 text-muted-foreground hover:bg-muted/50",
                        )}
                      >
                        <RadioGroupItem id={`rj-${c.slug}`} value={c.slug} disabled={complete} />
                        <span className="flex-1">{c.court}</span>
                        <span className="text-xs tabular-nums text-muted-foreground">
                          {complete ? "Complète" : `${places(c.slug)}/${MEMBRES_MAX}`}
                        </span>
                      </Label>
                    );
                  })}
                </RadioGroup>
              </fieldset>
            )}

            <ChampTelephone id={`rj-tel-${seule?.slug ?? "toutes"}`} valeur={tel} changer={setTel} erreur={pb?.champ === "telephone"} />

            <input
              className="hp"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={piege}
              onChange={(e) => setPiege(e.target.value)}
            />

            <Button type="submit" className="h-11 w-full" disabled={envoi}>
              {envoi ? "Envoi…" : choix && !seule ? `Rejoindre « ${nomDe(choix)} »` : "Rejoindre la commission"}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
