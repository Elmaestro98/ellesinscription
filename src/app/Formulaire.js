"use client";

import { useEffect, useRef, useState } from "react";
import { normalizePhone, formatPhone } from "@/lib/phone";
import { MOIS, anneesProposees, dateIso, ageDepuis, dateLisible, erreurNaissance } from "@/lib/age";
import { REGIONS, HORS_SENEGAL } from "@/lib/regions";
import Icone from "./Icone";
import Femmes from "./Femmes";
import Reseaux from "./Reseaux";
import Bienvenue from "./Bienvenue";
import Toasts, { useToasts } from "./Toasts";
import ScrubSecours from "./ScrubSecours";

/* ====== Listes modifiables (stockées en texte, pas de migration nécessaire) ====== */
const STATUTS = [
  "Étudiante",
  "Entrepreneure",
  "Salariée",
  "Fonctionnaire",
  "Femme au foyer",
  "Retraitée",
  "Autre",
];
const INTERETS = [
  "Bien-être",
  "Réseau et opportunités",
  "Formations",
  "Sport",
  "Culture et loisirs",
  "Solidarité et entraide",
  "Développement personnel",
];
const SOURCES = [
  "Une amie",
  "WhatsApp",
  "Facebook",
  "Instagram",
  "TikTok",
  "Un événement",
  "Autre",
];

const ETAPES = ["Vous", "Votre situation", "Vos envies", "Confirmation"];
const DRAFT_KEY = "elles-adhesion-brouillon";
// Le compteur "Déjà X femmes" ne s'affiche qu'à partir de ce nombre de membres.
const SEUIL_COMPTEUR = 20;
const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP || "221777307658";

const VIDE = {
  prenom: "",
  nom: "",
  telephone: "",
  jourN: "",
  moisN: "",
  anneeN: "",
  region: "",
  ville: "",
  statut: "",
  activite: "",
  interets: [],
  source: "",
  motivation: "",
  consentData: false,
  consentImage: false,
  site: "",
};

/* ====== Validation par étape ====== */
function valider(etape, f) {
  const e = {};
  if (etape === 0) {
    if (!f.prenom.trim()) e.prenom = "Indiquez votre prénom.";
    if (!f.nom.trim()) e.nom = "Indiquez votre nom.";
    if (!f.telephone.trim()) e.telephone = "Indiquez votre numéro de téléphone.";
    else if (!normalizePhone(f.telephone))
      e.telephone =
        "Numéro invalide. Au Sénégal : 9 chiffres (ex. 77 123 45 67). À l'étranger : commencez par l'indicatif du pays (ex. +33 6 12 34 56 78).";
    if (!f.jourN || !f.moisN || !f.anneeN)
      e.naissance = "Indiquez votre date de naissance (jour, mois et année).";
    else {
      const pb = erreurNaissance(dateIso(f.jourN, f.moisN, f.anneeN) ?? "");
      if (pb) e.naissance = pb;
    }
  }
  if (etape === 1) {
    if (!REGIONS.includes(f.region)) e.region = "Choisissez votre région.";
    if (!f.ville.trim()) e.ville = "Indiquez votre ville.";
    if (!f.statut) e.statut = "Choisissez ce qui vous correspond le mieux.";
  }
  if (etape === 2) {
    if (f.interets.length === 0)
      e.interets = "Choisissez au moins un centre d'intérêt.";
  }
  if (etape === 3) {
    if (!f.consentData)
      e.consentData = "Votre accord est nécessaire pour vous inscrire.";
  }
  return e;
}

/* ====== Petits composants ====== */
function Champ({ id, label, error, aide, children }) {
  return (
    <div className={`field${error ? " err" : ""}`}>
      {children}
      <label htmlFor={id}>{label}</label>
      {aide && (
        <p className="aide" id={`${id}-aide`}>
          {aide}
        </p>
      )}
      {error && (
        <p className="msg" id={`${id}-err`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function Puces({ label, options, value, onChange, multiple, error, name }) {
  const estChoisi = (o) => (multiple ? value.includes(o) : value === o);
  const basculer = (o) => {
    if (multiple)
      onChange(
        value.includes(o) ? value.filter((x) => x !== o) : [...value, o],
      );
    else onChange(value === o ? "" : o);
  };
  return (
    <div
      className={`group${error ? " err" : ""}`}
      role="group"
      aria-labelledby={`${name}-lbl`}
    >
      <span className="label" id={`${name}-lbl`}>
        {label}
      </span>
      <div className="chips">
        {options.map((o) => (
          <button
            type="button"
            key={o}
            className="chip"
            aria-pressed={estChoisi(o)}
            onClick={() => basculer(o)}
          >
            {o}
          </button>
        ))}
      </div>
      {error && (
        <p className="msg" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/* Date de naissance en trois menus (jour, mois, année) : plus simple qu'un calendrier
   pour remonter loin dans les années, et identique sur tous les téléphones. */
function DateNaissance({ jour, mois, annee, onJour, onMois, onAnnee, error }) {
  const annees = anneesProposees();
  const menu = (id, label, value, onChange, options) => (
    <div className="field">
      <select
        id={id}
        className={value ? "filled" : ""}
        value={value}
        onChange={onChange}
        aria-invalid={!!error}
        aria-describedby={error ? "naissance-err" : undefined}
      >
        <option value="" disabled hidden></option>
        {options.map(([v, t]) => (
          <option key={v} value={v}>
            {t}
          </option>
        ))}
      </select>
      <label htmlFor={id}>{label}</label>
    </div>
  );
  return (
    <div className={`group naissance${error ? " err" : ""}`} role="group" aria-labelledby="naissance-lbl">
      <span className="label" id="naissance-lbl">
        Date de naissance
      </span>
      <div className="naissance-menus">
        {menu("jourN", "Jour", jour, onJour, Array.from({ length: 31 }, (_, i) => [String(i + 1), String(i + 1)]))}
        {menu("moisN", "Mois", mois, onMois, MOIS.map((m, i) => [String(i + 1), m[0].toUpperCase() + m.slice(1)]))}
        {menu("anneeN", "Année", annee, onAnnee, annees.map((a) => [a, a]))}
      </div>
      <p className="aide">L&apos;inscription est ouverte à partir de 35 ans.</p>
      {error && (
        <p className="msg" id="naissance-err" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/* ====== Page ====== */
export default function Adhesion({ membres = null }) {
  const [f, setF] = useState(VIDE);
  const [etape, setEtape] = useState(0);
  const [sens, setSens] = useState("avant");
  const [erreurs, setErreurs] = useState({});
  const [essai, setEssai] = useState(0); // relance l'animation de vibration
  const [envoi, setEnvoi] = useState(false);
  const [erreurServeur, setErreurServeur] = useState("");
  const [fini, setFini] = useState(false);
  const [numero, setNumero] = useState(0);
  const charge = useRef(false);
  const haut = useRef(null);
  const { toasts, notifier, fermer } = useToasts();

  // Message affiché quand une étape est validée
  const BRAVO = [
    (p) => ({
      titre: `Enchantée ${p} !`,
      texte: "Étape 1 sur 4 validée. On continue ?",
    }),
    () => ({
      titre: "C'est noté",
      texte: "Étape 2 sur 4 validée. Plus que deux.",
    }),
    () => ({
      titre: "Super choix",
      texte: "Dernière étape : vérifiez et confirmez votre inscription.",
    }),
  ];

  // Erreur de saisie : un toast + on amène la personne sur le premier champ à corriger
  const signalerErreurs = (e) => {
    const messages = Object.values(e);
    notifier(messages[0], {
      type: "err",
      titre:
        messages.length > 1
          ? `${messages.length} champs à corriger`
          : "Un champ à corriger",
    });
    requestAnimationFrame(() => {
      const champ = document.querySelector(
        "#formulaire .field.err input, #formulaire .field.err select, #formulaire .field.err textarea, #formulaire .group.err .chip, #formulaire .check.err input",
      );
      if (!champ) return;
      champ.scrollIntoView({ behavior: "smooth", block: "center" });
      champ.focus({ preventScroll: true });
    });
  };

  // Récupère le brouillon au chargement
  useEffect(() => {
    if (charge.current) return; // une seule fois (React peut lancer cet effet deux fois en développement)
    try {
      const b = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (b && typeof b === "object") {
        const repris = { ...VIDE, ...b.f, site: "" };
        // Une tranche d'âge qui n'est plus proposée doit être choisie à nouveau
        if (!REGIONS.includes(repris.region)) repris.region = "";
        setF(repris);
        if (Number.isInteger(b.etape))
          setEtape(Math.min(Math.max(b.etape, 0), 3));
        if (b.f?.prenom || b.etape > 0) {
          notifier("Vous pouvez reprendre là où vous vous étiez arrêtée.", {
            type: "info",
            titre: "Inscription en cours retrouvée",
            duree: 7000,
            action: {
              label: "Recommencer",
              fn: () => {
                localStorage.removeItem(DRAFT_KEY);
                setF(VIDE);
                setEtape(0);
                setErreurs({});
              },
            },
          });
        }
      }
    } catch {}
    charge.current = true;
  }, []);

  // Sauvegarde le brouillon à chaque modification
  useEffect(() => {
    if (!charge.current || fini) return;
    try {
      const { site, ...reste } = f;
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ f: reste, etape }));
    } catch {}
  }, [f, etape, fini]);

  const maj = (champ) => (v) => {
    const valeur =
      v && v.target
        ? v.target.type === "checkbox"
          ? v.target.checked
          : v.target.value
        : v;
    setF((p) => ({ ...p, [champ]: valeur }));
    if (erreurs[champ]) setErreurs((p) => ({ ...p, [champ]: undefined }));
  };

  const remonter = () =>
    haut.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const suivant = () => {
    const e = valider(etape, f);
    setErreurs(e);
    setEssai((n) => n + 1);
    if (Object.keys(e).length) return signalerErreurs(e);
    notifier(BRAVO[etape](f.prenom.trim()).texte, {
      titre: BRAVO[etape](f.prenom.trim()).titre,
    });
    setSens("avant");
    setEtape((s) => s + 1);
    remonter();
  };

  const precedent = () => {
    setErreurs({});
    setErreurServeur("");
    setSens("arriere");
    setEtape((s) => s - 1);
    remonter();
  };

  const envoyer = async (ev) => {
    ev.preventDefault();
    if (etape < 3) return suivant();
    const e = valider(3, f);
    setErreurs(e);
    setEssai((n) => n + 1);
    if (Object.keys(e).length) return signalerErreurs(e);

    setEnvoi(true);
    setErreurServeur("");
    try {
      const res = await fetch("/api/adhesion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...f, dateNaissance: dateIso(f.jourN, f.moisN, f.anneeN) }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        localStorage.removeItem(DRAFT_KEY);
        setNumero(Number(data.id) || 0);
        setFini(true);
        notifier("L'équipe Elles va vous contacter très vite.", {
          titre: "Inscription envoyée",
        });
        remonter();
        return;
      }
      let msg;
      if (res.status === 409) {
        msg =
          "Ce numéro est déjà inscrit chez Elles. Si c'est une erreur, écrivez-nous sur WhatsApp.";
      } else if (res.status === 429) {
        msg =
          data.error ||
          "Trop d'essais. Patientez quelques minutes puis réessayez.";
      } else {
        msg =
          data.error || "Une erreur est survenue. Réessayez dans un instant.";
      }
      setErreurServeur(msg);
      notifier(msg, { type: "err", titre: "Inscription non envoyée" });
    } catch {
      const msg = "Vérifiez votre connexion internet et réessayez.";
      setErreurServeur("Connexion impossible. " + msg);
      notifier(msg, { type: "err", titre: "Connexion impossible" });
    } finally {
      setEnvoi(false);
    }
  };

  const err = (k) => erreurs[k];
  const lienWhatsApp = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(
    `Bonjour l'équipe Elles ! Je suis ${f.prenom} ${f.nom}, je viens de m'inscrire au club.`,
  )}`;

  return (
    <main>
      <Toasts toasts={toasts} fermer={fermer} />
      <ScrubSecours />
      <div className="scroll-progress" aria-hidden="true" />
      <header className="hero scene">
        <div className="scene-sticky">
          <span className="leaf l1" aria-hidden="true" />
          <span className="leaf l2" aria-hidden="true" />
          <span className="leaf l3" aria-hidden="true" />
          <div className="hero-contenu">
            <img className="hero-logo" src="/logo-blanc.png" alt="Logo Elles" />
            <h1>
              Rejoignez <em>Elles</em>
            </h1>
            <p className="signature">Club féminin</p>
            <div className="hero-efface">
              <p className="lead">
                Un club ouvert à toutes les femmes à partir de 35 ans, partout au
                Sénégal. Quelques questions et c&apos;est parti !
              </p>
              <a className="hero-lien" href="/club">
                Découvrir le club avec Dokhé <Icone nom="droite" taille={16} />
              </a>
            </div>
          </div>

          <Femmes />
          <p className="scene-devise" aria-label="Ensemble, plus fortes.">
            <span className="mot mot-1" aria-hidden="true">
              Ensemble,
            </span>{" "}
            <span className="mot mot-2" aria-hidden="true">
              plus
            </span>{" "}
            <span className="mot mot-3" aria-hidden="true">
              fortes.
            </span>
          </p>
          {membres >= SEUIL_COMPTEUR && (
            <p
              className="compteur"
              aria-label={`Déjà ${membres} femmes nous ont rejoint`}
            >
              <span aria-hidden="true">
                Déjà{" "}
                <strong className="compteur-n" style={{ "--total": membres }}>
                  <span className="compteur-txt">{membres}</span>
                </strong>{" "}
                femmes nous ont rejoint
              </span>
            </p>
          )}

          <a className="scene-indice" href="#formulaire">
            Faire défiler <Icone nom="bas" taille={18} />
          </a>
        </div>
      </header>

      <div className="wrap" id="formulaire" ref={haut}>
        <div className="card">
          {fini ? (
            <Bienvenue
              prenom={f.prenom.trim()}
              nom={f.nom.trim()}
              ville={f.ville.trim()}
              numero={numero}
              lienWhatsApp={lienWhatsApp}
            />
          ) : (
            <form onSubmit={envoyer} noValidate>
              <div
                className="progress"
                role="progressbar"
                aria-valuemin={1}
                aria-valuemax={4}
                aria-valuenow={etape + 1}
                aria-label={`Étape ${etape + 1} sur 4`}
              >
                <span style={{ transform: `scaleX(${(etape + 1) / 4})` }} />
              </div>
              <ol className="steps">
                {ETAPES.map((n, i) => (
                  <li
                    key={n}
                    className={i <= etape ? "on" : ""}
                    aria-current={i === etape ? "step" : undefined}
                  >
                    {n}
                  </li>
                ))}
              </ol>

              <div className="body">
                {/* Champ piège anti-robots */}
                <div className="hp" aria-hidden="true">
                  <label htmlFor="site">Ne pas remplir</label>
                  <input
                    id="site"
                    name="site"
                    tabIndex={-1}
                    autoComplete="off"
                    value={f.site}
                    onChange={maj("site")}
                  />
                </div>

                <div
                  key={etape}
                  className={`pane${sens === "arriere" ? " back" : ""}`}
                >
                  {etape === 0 && (
                    <>
                      <h2>Faisons connaissance</h2>
                      <p className="sub">Dites-nous qui vous êtes.</p>
                      <div className="row">
                        <Champ
                          id="prenom"
                          label="Prénom"
                          error={err("prenom")}
                          key={`p${essai}`}
                        >
                          <input
                            id="prenom"
                            placeholder=" "
                            autoComplete="given-name"
                            value={f.prenom}
                            onChange={maj("prenom")}
                            aria-invalid={!!err("prenom")}
                            maxLength={60}
                          />
                        </Champ>
                        <Champ
                          id="nom"
                          label="Nom"
                          error={err("nom")}
                          key={`n${essai}`}
                        >
                          <input
                            id="nom"
                            placeholder=" "
                            autoComplete="family-name"
                            value={f.nom}
                            onChange={maj("nom")}
                            aria-invalid={!!err("nom")}
                            maxLength={60}
                          />
                        </Champ>
                      </div>
                      <Champ
                        id="telephone"
                        label="Téléphone (WhatsApp)"
                        aide="Hors du Sénégal ? Commencez par l'indicatif du pays, par exemple +33 ou +1."
                        error={err("telephone")}
                        key={`t${essai}`}
                      >
                        <input
                          id="telephone"
                          type="tel"
                          inputMode="tel"
                          placeholder=" "
                          autoComplete="tel"
                          value={f.telephone}
                          onChange={maj("telephone")}
                          onBlur={() => {
                            const n = normalizePhone(f.telephone);
                            if (n)
                              setF((p) => ({
                                ...p,
                                telephone: formatPhone(n),
                              }));
                          }}
                          aria-invalid={!!err("telephone")}
                          aria-describedby="telephone-aide"
                          maxLength={24}
                        />
                      </Champ>
                      <DateNaissance
                        jour={f.jourN}
                        mois={f.moisN}
                        annee={f.anneeN}
                        onJour={maj("jourN")}
                        onMois={maj("moisN")}
                        onAnnee={maj("anneeN")}
                        error={err("naissance")}
                        key={`a${essai}`}
                      />
                    </>
                  )}

                  {etape === 1 && (
                    <>
                      <h2>Votre situation</h2>
                      <p className="sub">
                        Pour mieux vous connaître et vous proposer les bonnes
                        activités.
                      </p>
                      <Champ
                        id="region"
                        label="Votre région"
                        error={err("region")}
                        key={`r${essai}`}
                      >
                        <select
                          id="region"
                          className={f.region ? "filled" : ""}
                          value={f.region}
                          onChange={maj("region")}
                          aria-invalid={!!err("region")}
                        >
                          <option value="" disabled hidden></option>
                          {REGIONS.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </Champ>
                      <Champ
                        id="ville"
                        label={f.region === HORS_SENEGAL ? "Votre ville et votre pays" : "Votre ville"}
                        error={err("ville")}
                        key={`v${essai}`}
                      >
                        <input
                          id="ville"
                          placeholder=" "
                          autoComplete="address-level2"
                          value={f.ville}
                          onChange={maj("ville")}
                          aria-invalid={!!err("ville")}
                          maxLength={80}
                        />
                      </Champ>
                      <Puces
                        name="statut"
                        label="Vous êtes…"
                        options={STATUTS}
                        value={f.statut}
                        onChange={maj("statut")}
                        error={err("statut")}
                        key={`s${essai}`}
                      />
                      <Champ
                        id="activite"
                        label="Votre activité ou domaine (facultatif)"
                      >
                        <input
                          id="activite"
                          placeholder=" "
                          value={f.activite}
                          onChange={maj("activite")}
                          maxLength={120}
                        />
                      </Champ>
                    </>
                  )}

                  {etape === 2 && (
                    <>
                      <h2>Vos envies</h2>
                      <p className="sub">
                        Qu&apos;est-ce qui t&apos;attire chez Elles ?
                      </p>
                      <Puces
                        name="interets"
                        label="Vos centres d'intérêt (plusieurs choix possibles)"
                        options={INTERETS}
                        value={f.interets}
                        onChange={maj("interets")}
                        multiple
                        error={err("interets")}
                        key={`i${essai}`}
                      />
                      <Puces
                        name="source"
                        label="Comment avez-vous connu Elles ?"
                        options={SOURCES}
                        value={f.source}
                        onChange={maj("source")}
                      />
                      <Champ
                        id="motivation"
                        label="Un mot sur votre motivation (facultatif)"
                      >
                        <textarea
                          id="motivation"
                          placeholder=" "
                          value={f.motivation}
                          onChange={maj("motivation")}
                          maxLength={1000}
                        />
                      </Champ>
                    </>
                  )}

                  {etape === 3 && (
                    <>
                      <h2>On vérifie ensemble</h2>
                      <p className="sub">
                        Relisez vos réponses avant d&apos;envoyer.
                      </p>
                      <div className="recap">
                        <dl>
                          <div>
                            <dt>Nom</dt>
                            <dd>
                              {f.prenom} {f.nom}
                            </dd>
                          </div>
                          <div>
                            <dt>Téléphone</dt>
                            <dd>
                              {formatPhone(
                                normalizePhone(f.telephone) || f.telephone,
                              )}
                            </dd>
                          </div>
                          <div>
                            <dt>Date de naissance</dt>
                            <dd>
                              {dateLisible(dateIso(f.jourN, f.moisN, f.anneeN))} (
                              {ageDepuis(dateIso(f.jourN, f.moisN, f.anneeN))} ans)
                            </dd>
                          </div>
                          <div>
                            <dt>Région</dt>
                            <dd>{f.region}</dd>
                          </div>
                          <div>
                            <dt>Ville</dt>
                            <dd>{f.ville}</dd>
                          </div>
                          <div>
                            <dt>Situation</dt>
                            <dd>
                              {f.statut}
                              {f.activite ? ` · ${f.activite}` : ""}
                            </dd>
                          </div>
                          <div>
                            <dt>Intérêts</dt>
                            <dd>{f.interets.join(", ")}</dd>
                          </div>
                          {f.source && (
                            <div>
                              <dt>Connue par</dt>
                              <dd>{f.source}</dd>
                            </div>
                          )}
                          {f.motivation && (
                            <div>
                              <dt>Motivation</dt>
                              <dd>{f.motivation}</dd>
                            </div>
                          )}
                        </dl>
                      </div>

                      <label
                        className={`check${err("consentData") ? " err" : ""}`}
                        key={`c${essai}`}
                      >
                        <input
                          type="checkbox"
                          checked={f.consentData}
                          onChange={maj("consentData")}
                          aria-invalid={!!err("consentData")}
                        />
                        <span>
                          J&apos;accepte que le club Elles conserve mes
                          informations pour gérer mon adhésion et me contacter.{" "}
                          <strong>(obligatoire)</strong>
                        </span>
                      </label>
                      {err("consentData") && (
                        <p
                          className="msg"
                          role="alert"
                          style={{ marginTop: -6, marginBottom: 12 }}
                        >
                          {err("consentData")}
                        </p>
                      )}

                      <label className="check">
                        <input
                          type="checkbox"
                          checked={f.consentImage}
                          onChange={maj("consentImage")}
                        />
                        <span>
                          J&apos;accepte d&apos;apparaître sur les photos et
                          vidéos du club. (facultatif)
                        </span>
                      </label>

                      {erreurServeur && (
                        <div className="alert" role="alert">
                          {erreurServeur}
                        </div>
                      )}
                    </>
                  )}
                </div>

                <div className="actions">
                  {etape > 0 && (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={precedent}
                      disabled={envoi}
                    >
                      <Icone nom="gauche" /> Retour
                    </button>
                  )}
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={envoi}
                  >
                    {etape < 3 ? (
                      <>
                        Continuer <Icone nom="droite" />
                      </>
                    ) : envoi ? (
                      "Envoi en cours…"
                    ) : (
                      "Envoyer mon adhésion"
                    )}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>

      <footer className="footer">
        <Reseaux variante="pied" />
        <p>
          Elles · Club féminin — Contacts :{" "}
          <a href="tel:+221772445144">77 244 51 44</a> ·{" "}
          <a href="tel:+221774169785">77 416 97 85</a>
        </p>
      </footer>
    </main>
  );
}
