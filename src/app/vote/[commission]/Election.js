"use client";
// Partie interactive de la page d'une commission : candidature, vote, résultats.
import { useEffect, useRef, useState } from "react";
import { Camera, CheckCircle2, Clock, Share2, Trophy, ArrowRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import { PRESENTATION_MIN, PRESENTATION_MAX, MEMBRES_MAX } from "@/lib/commissions";
import { deposerCandidature, voter } from "../actions";
import { ChampTelephone, Alerte } from "../champs";

export default function Election({ commission, etape, candidates, resultats, complet = false, rejoindre = null }) {
  return (
    <div className="grid gap-6">
      {etape === "candidatures" && <Candidature commission={commission} complet={complet} />}
      {etape === "vote" && <Bulletin commission={commission} candidates={candidates} />}
      {etape === "cloture" && (
        <Message
          icone={Clock}
          titre="Le vote est terminé"
          texte="Le bureau compte les voix. Le nom de la présidente élue sera publié sur cette page."
        />
      )}
      {etape === "resultats" && <Resultats resultats={resultats} />}
      {rejoindre}
      <Partager commission={commission} etape={etape} />
    </div>
  );
}

/* ---------- Éléments communs ---------- */

function Message({ icone: I, titre, texte }) {
  return (
    <Card className="items-center gap-3 px-6 py-10 text-center">
      <span className="grid size-11 place-items-center rounded-full bg-secondary text-primary">
        <I className="size-5" />
      </span>
      <h2 className="text-lg font-semibold text-foreground">{titre}</h2>
      <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">{texte}</p>
    </Card>
  );
}

function Reussite({ titre, texte }) {
  // Le message remplace un long formulaire : on le ramène à l'écran.
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, []);
  return (
    <Card ref={ref} role="status" className="items-center gap-3 px-6 py-10 text-center">
      <CheckCircle2 className="size-12 text-vert" strokeWidth={1.75} />
      <h2 className="text-lg font-semibold text-balance text-foreground">{titre}</h2>
      <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">{texte}</p>
      <Button asChild variant="outline" className="mt-2 h-10">
        <a href="/vote">
          Voir les autres commissions <ArrowRight />
        </a>
      </Button>
    </Card>
  );
}

/** Photo de la candidate, ou ses initiales si elle n'en a pas. */
function Avatar({ c, taille = "size-14" }) {
  if (c.a_photo) {
    return <img className={cn(taille, "shrink-0 rounded-full object-cover ring-1 ring-border")} src={`/vote/photo/${c.id}`} alt="" loading="lazy" />;
  }
  return (
    <span className={cn(taille, "grid shrink-0 place-items-center rounded-full bg-secondary text-sm font-semibold text-primary")} aria-hidden="true">
      {c.prenom.charAt(0)}
      {c.nom.charAt(0)}
    </span>
  );
}

/* ---------- Étape 1 : candidature ---------- */

const PHOTO_COTE = 480; // la photo est recadrée en carré de 480 × 480 pixels
const PHOTO_POIDS_MAX = 280 * 1024; // en dessous de la limite du serveur (300 Ko)

/** Recadre la photo choisie en carré (au centre), la réduit et la convertit en JPEG léger. */
async function reduirePhoto(fichier) {
  const url = URL.createObjectURL(fichier);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const cote = Math.min(img.naturalWidth, img.naturalHeight);
    if (!cote) throw new Error("image vide");
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = PHOTO_COTE;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff"; // fond blanc pour les images transparentes
    ctx.fillRect(0, 0, PHOTO_COTE, PHOTO_COTE);
    ctx.drawImage(img, (img.naturalWidth - cote) / 2, (img.naturalHeight - cote) / 2, cote, cote, 0, 0, PHOTO_COTE, PHOTO_COTE);
    for (const qualite of [0.85, 0.75, 0.6, 0.45]) {
      const donnee = canvas.toDataURL("image/jpeg", qualite);
      if (donnee.length * 0.75 <= PHOTO_POIDS_MAX) return donnee;
    }
    throw new Error("photo trop lourde");
  } finally {
    URL.revokeObjectURL(url);
  }
}

function ChoixPhoto({ valeur, changer, signaler, erreur }) {
  const champ = useRef(null);
  const [travail, setTravail] = useState(false);

  async function choisi(e) {
    const fichier = e.target.files?.[0];
    e.target.value = ""; // permet de rechoisir la même photo
    if (!fichier) return;
    if (!fichier.type.startsWith("image/")) return signaler("Ce fichier n'est pas une photo.");
    setTravail(true);
    try {
      changer(await reduirePhoto(fichier));
    } catch {
      signaler("Impossible de lire cette photo. Essayez avec une autre photo, ou prenez un selfie.");
    } finally {
      setTravail(false);
    }
  }

  return (
    <div className={cn("flex items-center gap-4 rounded-lg border border-dashed p-4", erreur && "border-destructive/60 bg-destructive/5")}>
      <button
        type="button"
        onClick={() => champ.current?.click()}
        disabled={travail}
        aria-label={valeur ? "Changer ma photo" : "Ajouter ma photo"}
        className={cn(
          "grid size-20 shrink-0 place-items-center overflow-hidden rounded-full bg-secondary text-primary transition outline-none hover:bg-secondary/70 focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:opacity-60",
          valeur && "ring-2 ring-orchidee ring-offset-2",
        )}
      >
        {valeur ? <img src={valeur} alt="Aperçu de ma photo" className="size-full object-cover" /> : <Camera className="size-7" />}
      </button>
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">Ma photo</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
          {travail
            ? "Préparation de la photo…"
            : valeur
              ? "Elle apparaîtra ainsi sur le bulletin de vote."
              : "Obligatoire. Un portrait où l'on voit bien votre visage."}
        </p>
        <Button type="button" variant="link" className="mt-1 h-auto p-0 text-sm" onClick={() => champ.current?.click()} disabled={travail}>
          {valeur ? "Changer la photo" : "Ajouter ma photo"}
        </Button>
      </div>
      <input ref={champ} type="file" accept="image/*" hidden onChange={choisi} />
    </div>
  );
}

function Candidature({ commission, complet }) {
  const [tel, setTel] = useState("");
  const [texte, setTexte] = useState("");
  const [photo, setPhoto] = useState(null); // image réduite, prête à l'envoi
  const [consent, setConsent] = useState(false);
  const [piege, setPiege] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [pb, setPb] = useState(null); // { champ, erreur }
  const [faite, setFaite] = useState(null);

  if (faite !== null) {
    return (
      <Reussite
        titre={faite ? `Merci ${faite}, votre candidature est envoyée` : "Votre candidature est envoyée"}
        texte="Le bureau va la vérifier. Une fois validée, votre photo et votre présentation apparaîtront sur le bulletin de vote."
      />
    );
  }

  async function envoyer(e) {
    e.preventDefault();
    if (!photo) return setPb({ champ: "photo", erreur: "Ajoutez une photo de vous : elle apparaîtra sur le bulletin de vote." });
    if (!consent) return setPb({ champ: "consent", erreur: "Cochez la case pour accepter que votre photo soit affichée." });
    setEnvoi(true);
    setPb(null);
    try {
      const r = await deposerCandidature(commission.slug, tel, texte, photo, consent, piege);
      if (r.ok) setFaite(r.prenom || "");
      else setPb(r);
    } catch {
      setPb({ erreur: "Connexion impossible. Vérifiez internet et réessayez." });
    } finally {
      setEnvoi(false);
    }
  }

  const n = texte.trim().length;
  return (
    <Card className="gap-5">
      <CardHeader>
        <CardTitle className="text-lg">Se présenter à la présidence</CardTitle>
        <CardDescription className="leading-relaxed">
          Votre photo et votre présentation seront montrées aux membres au moment du vote.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={envoyer} noValidate className="grid gap-5">
          {complet && (
            <p className="rounded-lg border border-fil/40 bg-fil-clair/60 px-3 py-2.5 text-sm leading-relaxed text-foreground">
              Cette commission est complète ({MEMBRES_MAX} membres). Seules ses membres peuvent encore se présenter à la
              présidence.
            </p>
          )}
          <Alerte pb={pb} />

          <ChoixPhoto
            valeur={photo}
            changer={(p) => {
              setPhoto(p);
              if (pb?.champ === "photo") setPb(null);
            }}
            signaler={(erreur) => setPb({ champ: "photo", erreur })}
            erreur={pb?.champ === "photo"}
          />

          <ChampTelephone valeur={tel} changer={setTel} erreur={pb?.champ === "telephone"} />

          <div className="grid gap-2">
            <div className="flex items-baseline justify-between gap-3">
              <Label htmlFor="vt-pres">Ma présentation</Label>
              <span className={cn("text-xs tabular-nums", n < PRESENTATION_MIN ? "text-muted-foreground" : "text-vert")}>
                {n}/{PRESENTATION_MAX}
              </span>
            </div>
            <Textarea
              id="vt-pres"
              value={texte}
              maxLength={PRESENTATION_MAX}
              onChange={(e) => setTexte(e.target.value)}
              placeholder="Qui vous êtes, pourquoi cette commission, ce que vous voulez y apporter."
              aria-invalid={pb?.champ === "presentation" ? "true" : undefined}
              className="min-h-28 text-base leading-relaxed"
              required
            />
            <p className="text-xs text-muted-foreground">Au moins {PRESENTATION_MIN} caractères.</p>
          </div>

          <Label
            htmlFor="vt-consent"
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-lg bg-muted/60 p-3 text-sm leading-relaxed font-normal text-foreground",
              pb?.champ === "consent" && "ring-1 ring-destructive/50",
            )}
          >
            <Checkbox id="vt-consent" checked={consent} onCheckedChange={(v) => setConsent(v === true)} className="mt-0.5" />
            J&apos;accepte que ma photo, mon nom et ma présentation soient affichés sur la page de vote, après
            validation par le bureau.
          </Label>

          {/* Champ invisible : seuls les robots le remplissent */}
          <input className="hp" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={piege} onChange={(e) => setPiege(e.target.value)} />

          <Button type="submit" className="h-11 w-full text-[15px]" disabled={envoi}>
            {envoi ? "Envoi…" : "Envoyer ma candidature"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

/* ---------- Étape 2 : vote ---------- */

function Bulletin({ commission, candidates }) {
  const [choix, setChoix] = useState("");
  const [tel, setTel] = useState("");
  const [confirmer, setConfirmer] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [pb, setPb] = useState(null);
  const [faite, setFaite] = useState(null);

  if (!candidates.length) {
    return (
      <Message
        icone={Clock}
        titre="Le vote va bientôt commencer"
        texte="Aucune candidate n'est encore validée pour cette commission. Revenez un peu plus tard."
      />
    );
  }

  const choisie = candidates.find((c) => c.id === choix);

  if (faite !== null) {
    return (
      <Reussite
        titre={faite ? `Merci ${faite}, votre vote est enregistré` : "Votre vote est enregistré"}
        texte={`Vous avez voté pour ${choisie ? `${choisie.prenom} ${choisie.nom}` : "votre candidate"}. Le résultat sera publié sur cette page à la fin du vote.`}
      />
    );
  }

  function verifier(e) {
    e.preventDefault();
    if (!choix) return setPb({ champ: "choix", erreur: "Choisissez une candidate." });
    if (!tel.trim()) return setPb({ champ: "telephone", erreur: "Indiquez votre numéro WhatsApp." });
    setPb(null);
    setConfirmer(true);
  }

  async function envoyer() {
    setEnvoi(true);
    setPb(null);
    try {
      const r = await voter(commission.slug, tel, choix);
      if (r.ok) setFaite(r.prenom || "");
      else {
        setPb(r);
        setConfirmer(false);
      }
    } catch {
      setPb({ erreur: "Connexion impossible. Vérifiez internet et réessayez." });
      setConfirmer(false);
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <Card className="gap-5">
      <CardHeader>
        <CardTitle className="text-lg">Élire la présidente</CardTitle>
        <CardDescription className="leading-relaxed">
          Choisissez une seule candidate. Votre vote est définitif.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={verifier} noValidate className="grid gap-5">
          <Alerte pb={pb} />

          <RadioGroup
            value={choix}
            onValueChange={setChoix}
            disabled={confirmer}
            aria-label={`${candidates.length} candidate${candidates.length > 1 ? "s" : ""}`}
            className="gap-3"
          >
            {candidates.map((c) => (
              <Label
                key={c.id}
                htmlFor={`cand-${c.id}`}
                className={cn(
                  "flex cursor-pointer items-start gap-4 rounded-xl border p-4 font-normal transition-colors hover:bg-muted/50",
                  choix === c.id && "border-primary/50 bg-secondary/60 ring-1 ring-primary/30",
                  confirmer && choix !== c.id && "opacity-40",
                  pb?.champ === "choix" && "border-destructive/50",
                )}
              >
                <Avatar c={c} />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-foreground">
                    {c.prenom} {c.nom}
                  </span>
                  <span className="mt-1 block text-sm leading-relaxed whitespace-pre-line text-muted-foreground [overflow-wrap:anywhere]">
                    {c.presentation}
                  </span>
                </span>
                <RadioGroupItem id={`cand-${c.id}`} value={c.id} className="mt-1 size-5" />
              </Label>
            ))}
          </RadioGroup>

          {!confirmer ? (
            <>
              <ChampTelephone valeur={tel} changer={setTel} erreur={pb?.champ === "telephone"} />
              <Button type="submit" className="h-11 w-full text-[15px]">
                Continuer
              </Button>
            </>
          ) : (
            choisie && (
              <div className="grid gap-3 rounded-xl border border-fil/40 bg-fil-clair/60 p-4" role="alertdialog" aria-labelledby="vt-conf">
                <p id="vt-conf" className="text-sm leading-relaxed text-foreground">
                  Vous votez pour <b>{choisie.prenom} {choisie.nom}</b>. Ce choix ne pourra plus être modifié.
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Button type="button" variant="outline" className="h-11" onClick={() => setConfirmer(false)} disabled={envoi}>
                    Modifier mon choix
                  </Button>
                  <Button type="button" className="h-11" onClick={envoyer} disabled={envoi}>
                    {envoi ? "Envoi…" : "Confirmer mon vote"}
                  </Button>
                </div>
              </div>
            )
          )}
        </form>
      </CardContent>
    </Card>
  );
}

/* ---------- Étape 4 : résultats ---------- */

function Resultats({ resultats }) {
  if (!resultats || !resultats.lignes.length) {
    return <Message icone={Trophy} titre="Résultats" texte="Aucune candidate n'était en lice pour cette commission." />;
  }
  const elues = resultats.lignes.filter((l) => l.elue);
  const une = elues.length === 1 ? elues[0] : null;

  return (
    <Card className="gap-6">
      {une ? (
        <div className="flex flex-col items-center gap-3 px-6 pt-2 text-center">
          <span className="relative">
            <Avatar c={une} taille="size-24" />
            <span className="absolute -right-1 -bottom-1 grid size-8 place-items-center rounded-full bg-fil text-white ring-4 ring-card">
              <Trophy className="size-4" />
            </span>
          </span>
          <p className="text-xs font-semibold tracking-[0.14em] text-[#8a5a00] uppercase">Présidente élue</p>
          <h2 className="text-2xl font-semibold tracking-tight text-primary">
            {une.prenom} {une.nom}
          </h2>
        </div>
      ) : (
        elues.length > 1 && (
          <p className="mx-6 rounded-lg bg-fil-clair p-3 text-sm text-foreground">
            Égalité en tête entre {elues.map((l) => `${l.prenom} ${l.nom}`).join(" et ")}. Le bureau annoncera la suite.
          </p>
        )
      )}

      <CardContent className="grid gap-4">
        <ul className="grid gap-4">
          {resultats.lignes.map((l) => (
            <li key={l.id} className="grid gap-1.5">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="flex min-w-0 items-center gap-2.5">
                  <Avatar c={l} taille="size-8" />
                  <span className={cn("truncate", l.elue ? "font-semibold text-foreground" : "text-foreground")}>
                    {l.prenom} {l.nom}
                  </span>
                </span>
                <span className="shrink-0 text-muted-foreground tabular-nums">
                  <b className="font-semibold text-foreground">{l.pourcent} %</b> · {l.voix} voix
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div className={cn("barre-monte h-full rounded-full", l.elue ? "bg-fil" : "bg-primary/25")} style={{ width: `${l.pourcent}%` }} />
              </div>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">
          {resultats.total} membre{resultats.total > 1 ? "s ont" : " a"} voté.
        </p>
      </CardContent>
    </Card>
  );
}

/* ---------- Partage sur WhatsApp ---------- */

function Partager({ commission, etape }) {
  function partager() {
    const url = `${window.location.origin}/vote/${commission.slug}`;
    const appel = {
      candidatures: "Présentez-vous à la présidence",
      vote: "Élisez la présidente",
      cloture: "Le vote est terminé",
      resultats: "Découvrez la présidente élue",
    }[etape];
    const texte = `🗳️ Club Elles : élection de la présidente\n${commission.nom}\n${appel} ici 👉 ${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(texte)}`, "_blank", "noopener");
  }
  return (
    <div className="flex justify-center">
      <Button type="button" variant="ghost" className="h-10 text-muted-foreground" onClick={partager}>
        <Share2 /> Partager cette page sur WhatsApp
      </Button>
    </div>
  );
}
