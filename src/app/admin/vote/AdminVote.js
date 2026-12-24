"use client";
// Tableau de bord des élections : une carte par commission, avec
// l'étape, le lien à partager, les candidatures à valider et les résultats en direct.
import { useState, useTransition } from "react";
import { annoncer } from "../../Toasts";
import { ETAPES, ORDRE_ETAPES, MEMBRES_MAX } from "@/lib/commissions";
import { changerEtape, statutCandidature, retirerMembre, ajouterElue } from "./actions";

const STATUT = {
  en_attente: "En attente",
  validee: "Validée",
  refusee: "Refusée",
};

const AIDE_ETAPE = {
  candidatures: "Les membres peuvent se présenter. Validez les candidatures au fur et à mesure.",
  vote: "Les membres votent pour une candidate validée. Les candidatures sont fermées.",
  cloture: "Le vote est fermé. Les résultats restent visibles par le bureau seulement.",
  resultats: "Les résultats sont visibles par toutes sur la page de la commission.",
};

export default function AdminVote({ commissions, inscrites }) {
  const enAttente = commissions.reduce((s, c) => s + c.candidatures.filter((x) => x.statut === "en_attente").length, 0);
  const votes = commissions.reduce((s, c) => s + c.resultats.total, 0);
  // Membres engagées dans au moins une commission (chacune comptée une seule fois)
  const engagees = new Set(commissions.flatMap((c) => c.membres.map((m) => m.id))).size;

  return (
    <>
      <div className="kpis">
        <div className="kpi">
          <b>{commissions.reduce((s, c) => s + c.candidatures.length, 0)}</b>
          <span>Candidatures</span>
        </div>
        <div className="kpi">
          <b>{enAttente}</b>
          <span>À vérifier</span>
        </div>
        <div className="kpi">
          <b>{engagees}</b>
          <span>Engagées en commission</span>
        </div>
        <div className="kpi">
          <b>{votes}</b>
          <span>Votes reçus</span>
        </div>
      </div>

      <div className="avt-liste">
        {commissions.map((c, i) => (
          <Commission key={c.slug} c={c} numero={i + 1} inscrites={inscrites} />
        ))}
      </div>
    </>
  );
}

function Commission({ c, numero, inscrites }) {
  const [enCours, demarrer] = useTransition();
  const [copie, setCopie] = useState(false);
  const validees = c.candidatures.filter((x) => x.statut === "validee").length;
  const attente = c.candidatures.filter((x) => x.statut === "en_attente").length;

  function etape(e) {
    if (e === c.etape) return;
    if (e === "vote" && !validees) {
      annoncer("Validez au moins une candidature avant d'ouvrir le vote.", { type: "err", titre: c.court });
      return;
    }
    demarrer(async () => {
      const r = await changerEtape(c.slug, e);
      if (r.ok) annoncer(ETAPES[e].libelle, { titre: c.court });
      else annoncer(r.erreur, { type: "err", titre: "Impossible" });
    });
  }

  async function copier() {
    const url = `${window.location.origin}/vote/${c.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopie(true);
      setTimeout(() => setCopie(false), 2000);
    } catch {
      annoncer(url, { titre: "Lien de la commission" });
    }
  }

  return (
    <section className={`box avt-commission${enCours ? " charge" : ""}`} aria-busy={enCours}>
      <header className="avt-tete">
        <span className="avt-num">{numero}</span>
        <div className="avt-titre">
          <h2>{c.court}</h2>
          <p>
            {c.candidatures.length} candidature{c.candidatures.length > 1 ? "s" : ""} · {validees} validée
            {validees > 1 ? "s" : ""}
            {attente > 0 && <b className="avt-attente"> · {attente} à vérifier</b>}
          </p>
        </div>
        <button type="button" className="pastille" onClick={copier}>
          {copie ? "Lien copié ✓" : "Copier le lien"}
        </button>
      </header>

      <div className="avt-etapes">
        <div className="seg" role="group" aria-label={`Étape : ${c.court}`}>
          {ORDRE_ETAPES.map((e, k) => (
            <button
              key={e}
              type="button"
              className={`seg-btn avt-e-${e}`}
              aria-pressed={c.etape === e}
              onClick={() => etape(e)}
              disabled={enCours}
            >
              {k + 1}. {ETAPES[e].court}
            </button>
          ))}
        </div>
        <p className="avt-aide">{AIDE_ETAPE[c.etape]}</p>
      </div>

      {c.candidatures.length === 0 ? (
        <p className="vide">Aucune candidature pour l&apos;instant. Partagez le lien de la commission aux membres.</p>
      ) : (
        <ul className="avt-cands">
          {c.candidatures.map((x) => (
            <Candidature key={x.id} x={x} commission={c.court} />
          ))}
        </ul>
      )}

      <Membres c={c} />

      {(c.etape !== "candidatures" || c.resultats.total > 0) && (
        <Resultats r={c.resultats} etape={c.etape} inscrites={inscrites} />
      )}

      {c.elue && <PlaceElue c={c} />}
    </section>
  );
}

function Candidature({ x, commission }) {
  const [enCours, demarrer] = useTransition();
  const [ouverte, setOuverte] = useState(false);

  function statut(s) {
    demarrer(async () => {
      const r = await statutCandidature(x.id, s);
      if (r.ok) annoncer(`${x.prenom} ${x.nom} : ${STATUT[s].toLowerCase()}`, { titre: commission });
      else annoncer(r.erreur, { type: "err", titre: "Impossible" });
    });
  }

  return (
    <li className={`avt-cand s-${x.statut}`} aria-busy={enCours}>
      <div className="avt-cand-tete">
        {x.a_photo ? (
          <a className="avt-photo" href={`/vote/photo/${x.id}`} target="_blank" rel="noopener" title="Voir la photo en grand">
            <img src={`/vote/photo/${x.id}`} alt={`Photo de ${x.prenom} ${x.nom}`} loading="lazy" />
          </a>
        ) : (
          <span className="avt-photo vide-photo" title="Pas de photo">
            {x.prenom.charAt(0)}
            {x.nom.charAt(0)}
          </span>
        )}
        <div className="avt-cand-qui">
          <b>
            {x.prenom} {x.nom}
          </b>
          <span className="avt-tel">{x.telephone}</span>
        </div>
        <span className={`avt-statut s-${x.statut}`}>{STATUT[x.statut]}</span>
      </div>
      <p className={`avt-pres${ouverte ? " ouverte" : ""}`}>{x.presentation}</p>
      {x.presentation.length > 160 && (
        <button type="button" className="lien-btn" onClick={() => setOuverte(!ouverte)}>
          {ouverte ? "Réduire" : "Lire tout"}
        </button>
      )}
      <div className="avt-cand-actions">
        {x.statut !== "validee" && (
          <button type="button" className="adm-btn avt-valider" onClick={() => statut("validee")} disabled={enCours}>
            Valider
          </button>
        )}
        {x.statut !== "refusee" && (
          <button type="button" className="adm-btn avt-refuser" onClick={() => statut("refusee")} disabled={enCours}>
            Refuser
          </button>
        )}
        {x.statut !== "en_attente" && (
          <button type="button" className="adm-btn avt-neutre" onClick={() => statut("en_attente")} disabled={enCours}>
            Remettre en attente
          </button>
        )}
      </div>
    </li>
  );
}

function Resultats({ r, etape, inscrites }) {
  const participation = inscrites ? Math.round((r.total / inscrites) * 100) : 0;
  return (
    <div className="avt-res">
      <h3>
        {etape === "resultats" ? "Résultats publiés" : etape === "cloture" ? "Résultats (bureau seulement)" : "Résultats en direct"}
      </h3>
      <p className="avt-aide">
        {r.total} vote{r.total > 1 ? "s" : ""} sur {inscrites} membres ({participation} % de participation)
      </p>
      {r.lignes.length === 0 ? (
        <p className="vide">Aucune candidate validée.</p>
      ) : (
        r.lignes.map((l) => (
          <div key={l.id} className={`bar avt-bar${l.elue ? " elue" : ""}`}>
            <span title={`${l.prenom} ${l.nom}`}>
              {l.prenom} {l.nom}
            </span>
            <i style={{ width: `${Math.max(l.pourcent, 1)}%` }} />
            <em>{l.voix}</em>
          </div>
        ))
      )}
    </div>
  );
}

/* ---------- Après le vote : l'élue parmi les membres ---------- */

// Les candidates n'occupent pas de place ; seule l'élue doit faire partie des membres.
function PlaceElue({ c }) {
  const [enCours, demarrer] = useTransition();
  const { nom, membre, ailleurs, candidature } = c.elue;
  const pleine = c.membres.length >= MEMBRES_MAX;

  function ajouter() {
    demarrer(async () => {
      const r = await ajouterElue(c.slug, candidature);
      if (r.ok) annoncer(`${nom} fait maintenant partie de la commission.`, { titre: c.court });
      else annoncer(r.erreur, { type: "err", titre: "Impossible" });
    });
  }

  if (membre) {
    return <p className="avt-elue ok">✓ {nom}, la présidente élue, fait partie des membres de la commission.</p>;
  }
  return (
    <div className="avt-elue a-faire" aria-busy={enCours}>
      <p>
        <b>{nom}</b>, la présidente élue, ne fait pas encore partie des membres de la commission.
        {ailleurs && <> Elle est membre de « {ailleurs} » : retirez-la d&apos;abord de cette commission.</>}
        {!ailleurs && pleine && <> La commission est complète : retirez d&apos;abord une membre pour lui faire de la place.</>}
      </p>
      <button type="button" className="adm-btn" onClick={ajouter} disabled={enCours || !!ailleurs || pleine}>
        {enCours ? "Ajout…" : `Ajouter ${nom.split(" ")[0]} aux membres`}
      </button>
    </div>
  );
}

/* ---------- Membres de la commission (sans être candidates) ---------- */

function Membres({ c }) {
  const n = c.membres.length;
  return (
    <details className="avt-membres">
      <summary>
        <span>Membres de la commission</span>
        <em className={n >= MEMBRES_MAX ? "complete" : undefined}>
          {n}/{MEMBRES_MAX}
          {n >= MEMBRES_MAX && " · complète"}
        </em>
      </summary>
      {n === 0 ? (
        <p className="vide">Personne n&apos;a encore rejoint cette commission.</p>
      ) : (
        <ul>
          {c.membres.map((m) => (
            <Membre key={m.id} m={m} slug={c.slug} commission={c.court} />
          ))}
        </ul>
      )}
    </details>
  );
}

function Membre({ m, slug, commission }) {
  const [enCours, demarrer] = useTransition();
  const [confirmer, setConfirmer] = useState(false);

  function retirer() {
    demarrer(async () => {
      const r = await retirerMembre(slug, m.id);
      if (r.ok) annoncer(`${m.prenom} ${m.nom} retirée`, { titre: commission });
      else annoncer(r.erreur, { type: "err", titre: "Impossible" });
      setConfirmer(false);
    });
  }

  return (
    <li className="avt-membre" aria-busy={enCours}>
      <span className="avt-membre-nom">
        <b>
          {m.prenom} {m.nom}
        </b>
        <span className="avt-tel">{m.telephone}</span>
      </span>
      <span className="avt-membre-actions">
        <a
          className="adm-btn wa"
          href={`https://wa.me/${m.whatsapp}`}
          target="_blank"
          rel="noopener"
          aria-label={`Écrire à ${m.prenom} sur WhatsApp`}
        >
          WhatsApp
        </a>
        {confirmer ? (
          <>
            <button type="button" className="adm-btn avt-refuser" onClick={retirer} disabled={enCours}>
              Oui, retirer
            </button>
            <button type="button" className="adm-btn avt-neutre" onClick={() => setConfirmer(false)} disabled={enCours}>
              Annuler
            </button>
          </>
        ) : (
          <button type="button" className="adm-btn avt-neutre" onClick={() => setConfirmer(true)}>
            Retirer
          </button>
        )}
      </span>
    </li>
  );
}
