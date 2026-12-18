"use client";
// Partie interactive de l'admin : recherche instantanée, filtres, changement d'état
// sans rechargement, actualisation automatique et notifications.
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ETATS } from "@/lib/etats";
import { formatPhone, numeroWhatsApp, lienAppel } from "@/lib/phone";
import { majEtat, supprimerMembre, restaurerMembre } from "./actions";
import Icone from "../Icone";
import { annoncer } from "../Toasts";
import { lienGroupeWhatsApp } from "@/content/reseaux";
import { ageDepuis, dateLisible } from "@/lib/age";

const ACTUALISATION = 30_000; // toutes les 30 secondes

// Message envoyé à une nouvelle membre, suivi du lien du groupe WhatsApp du club
// (réglé dans src/content/reseaux.js).
const WHATSAPP_BIENVENUE = (prenom) => {
  const groupe = lienGroupeWhatsApp();
  return (
    `Bonjour ${prenom}, ici l'équipe Elles. Merci pour votre inscription au club, nous sommes ravies de vous accueillir. Ensemble, plus fortes !` +
    (groupe ? `\n\nRejoignez notre groupe WhatsApp : ${groupe}` : "")
  );
};

/* ---------- Petits utilitaires ---------- */
const simplifier = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

const moinsDeMouvement = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function dateFr(iso) {
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Dakar",
  });
}

function ilYa(iso, maintenant) {
  if (!maintenant) return dateFr(iso);
  const s = Math.max(0, (maintenant - new Date(iso).getTime()) / 1000);
  if (s < 60) return "à l'instant";
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  if (s < 7 * 86400) return `il y a ${Math.floor(s / 86400)} j`;
  return dateFr(iso);
}

/* ---------- Chiffre qui "compte" jusqu'à sa valeur ---------- */
function Compteur({ valeur }) {
  const [v, setV] = useState(0);
  const avant = useRef(0);
  useEffect(() => {
    const de = avant.current;
    avant.current = valeur;
    if (de === valeur || moinsDeMouvement()) {
      setV(valeur);
      return;
    }
    let raf;
    let t0;
    const pas = (t) => {
      t0 ??= t;
      const p = Math.min(1, (t - t0) / 800);
      setV(Math.round(de + (valeur - de) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(pas);
    };
    raf = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(raf);
  }, [valeur]);
  return <>{v}</>;
}

/* ---------- Graphique en barres cliquables ---------- */
function Barres({ titre, donnees, onChoisir, actif }) {
  const [monte, setMonte] = useState(false);
  useEffect(() => {
    const t = requestAnimationFrame(() => setMonte(true));
    return () => cancelAnimationFrame(t);
  }, []);
  const max = Math.max(1, ...donnees.map((d) => d.n));
  return (
    <div className="box">
      <h2>{titre}</h2>
      {donnees.length === 0 && <p className="vide">Aucune donnée.</p>}
      {donnees.map((d) => (
        <button
          type="button"
          className={`bar${actif === d.label ? " on" : ""}`}
          key={d.label}
          onClick={() => onChoisir(d.label)}
          title={`Voir les membres : ${d.label}`}
        >
          <span>{d.label}</span>
          <i style={{ width: monte ? `${(d.n / max) * 100}%` : 0 }} />
          <b>{d.n}</b>
        </button>
      ))}
    </div>
  );
}

/* ---------- Tableau de bord ---------- */
export default function Dashboard({ membres, total, qInitial = "", etatInitial = "" }) {
  const router = useRouter();
  const [actualisation, lancerActualisation] = useTransition();
  const [q, setQ] = useState(qInitial);
  const [filtreEtat, setFiltreEtat] = useState(etatInitial);
  const [modifs, setModifs] = useState({}); // états changés, avant confirmation du serveur
  const [nouvelles, setNouvelles] = useState(() => new Set()); // inscriptions arrivées en direct
  const [ouverte, setOuverte] = useState(null);
  const [aConfirmer, setAConfirmer] = useState(null); // id de la fiche en attente de confirmation
  const [supprimees, setSupprimees] = useState(() => new Set()); // masquées tout de suite
  const [maintenant, setMaintenant] = useState(null);
  const [derniere, setDerniere] = useState(null);
  const recherche = useRef(null);
  const vues = useRef(null);

  /* Notifications (affichées par la <ZoneToasts /> de la page admin) */
  const notifier = annoncer;
  const actualisationManuelle = useRef(false);

  /* Horloge (pour "il y a 5 min") */
  useEffect(() => {
    setMaintenant(Date.now());
    setDerniere(Date.now());
    const t = setInterval(() => setMaintenant(Date.now()), 15_000);
    return () => clearInterval(t);
  }, []);

  /* Actualisation automatique */
  const actualiser = useCallback(() => {
    lancerActualisation(() => router.refresh());
    setDerniere(Date.now());
    setMaintenant(Date.now());
  }, [router]);

  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible") actualiser();
    }, ACTUALISATION);
    const auRetour = () => document.visibilityState === "visible" && actualiser();
    document.addEventListener("visibilitychange", auRetour);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", auRetour);
    };
  }, [actualiser]);

  /* Détection des nouvelles inscriptions */
  useEffect(() => {
    const ids = new Set(membres.map((m) => m.id));
    if (vues.current) {
      const arrivees = membres.filter((m) => !vues.current.has(m.id));
      if (arrivees.length) {
        setNouvelles(new Set(arrivees.map((m) => m.id)));
        notifier(
          arrivees.length === 1
            ? `Nouvelle inscription : ${arrivees[0].prenom} ${arrivees[0].nom}`
            : `${arrivees.length} nouvelles inscriptions`,
          { type: "ok" },
        );
        setTimeout(() => setNouvelles(new Set()), 8000);
      }
    }
    vues.current = ids;
    // Le serveur a confirmé : on oublie les changements locaux devenus identiques.
    setModifs((mo) => {
      const reste = {};
      for (const m of membres) if (mo[m.id] && mo[m.id] !== m.etat) reste[m.id] = mo[m.id];
      return reste;
    });
  }, [membres, notifier]);

  /* Raccourcis clavier : "/" pour chercher, Échap pour effacer */
  useEffect(() => {
    const k = (e) => {
      const dansChamp = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
      if (e.key === "/" && !dansChamp) {
        e.preventDefault();
        recherche.current?.focus();
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  /* Garde les filtres dans l'adresse (utile si on recharge la page) */
  useEffect(() => {
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    if (filtreEtat) p.set("etat", filtreEtat);
    const s = p.toString();
    window.history.replaceState(null, "", s ? `/admin?${s}` : "/admin");
  }, [q, filtreEtat]);

  /* Données calculées */
  const liste = useMemo(
    () =>
      membres
        .filter((m) => !supprimees.has(m.id))
        .map((m) => ({ ...m, etat: modifs[m.id] ?? m.etat })),
    [membres, modifs, supprimees],
  );

  const stats = useMemo(() => {
    const semaine = Date.now() - 7 * 86400_000;
    const c = { semaine: 0, nouvelle: 0, contactee: 0, validee: 0, refusee: 0 };
    for (const m of liste) {
      c[m.etat]++;
      if (new Date(m.created_at).getTime() > semaine) c.semaine++;
    }
    return c;
  }, [liste]);

  const villes = useMemo(() => {
    const c = {};
    for (const m of liste) c[m.ville] = (c[m.ville] || 0) + 1;
    return Object.entries(c)
      .map(([label, n]) => ({ label, n }))
      .sort((a, b) => b.n - a.n || a.label.localeCompare(b.label))
      .slice(0, 5);
  }, [liste]);

  const interets = useMemo(() => {
    const c = {};
    for (const m of liste) for (const i of m.interets) c[i] = (c[i] || 0) + 1;
    return Object.entries(c)
      .map(([label, n]) => ({ label, n }))
      .sort((a, b) => b.n - a.n);
  }, [liste]);

  const filtrees = useMemo(() => {
    const mots = simplifier(q).split(/\s+/).filter(Boolean);
    const chiffres = q.replace(/\D/g, "");
    return liste.filter((m) => {
      if (filtreEtat && m.etat !== filtreEtat) return false;
      if (!mots.length) return true;
      if (chiffres.length >= 2 && m.telephone.includes(chiffres)) return true;
      const texte = simplifier(
        [m.prenom, m.nom, m.ville, m.region || "", m.statut, m.activite, ...m.interets].join(" "),
      );
      return mots.every((w) => texte.includes(w));
    });
  }, [liste, q, filtreEtat]);

  /* Confirmation après un clic sur "Actualiser" */
  useEffect(() => {
    if (actualisation || !actualisationManuelle.current) return;
    actualisationManuelle.current = false;
    notifier(`${total} membre${total > 1 ? "s" : ""} au total.`, { titre: "Liste à jour" });
  }, [actualisation, total, notifier]);

  /* Changer l'état d'une membre */
  async function changer(m, etat, annulation = false) {
    const ancien = m.etat;
    if (ancien === etat) return;
    setModifs((mo) => ({ ...mo, [m.id]: etat })); // affichage immédiat
    const r = await majEtat(m.id, etat);
    if (!r?.ok) {
      setModifs((mo) => ({ ...mo, [m.id]: ancien }));
      notifier(r?.erreur || "La modification a échoué.", { type: "err" });
      return;
    }
    notifier(
      annulation ? `Modification annulée pour ${m.prenom}.` : `${m.prenom} ${m.nom} : ${ETATS[etat]}`,
      annulation ? {} : { action: { label: "Annuler", fn: () => changer({ ...m, etat }, ancien, true) } },
    );
    actualiser();
  }

  /* Supprimer une membre (annulable pendant 10 secondes) */
  async function supprimer(m) {
    setAConfirmer(null);
    setSupprimees((s) => new Set(s).add(m.id)); // disparaît tout de suite de la liste
    const r = await supprimerMembre(m.id);
    if (!r?.ok) {
      setSupprimees((s) => { const n = new Set(s); n.delete(m.id); return n; });
      notifier(r?.erreur || "La suppression a échoué.", { type: "err" });
      return;
    }
    notifier(`${m.prenom} ${m.nom} a été supprimée.`, {
      duree: 10000,
      action: { label: "Annuler", fn: () => restaurer(r.membre) },
    });
    actualiser();
  }

  async function restaurer(fiche) {
    const r = await restaurerMembre(fiche);
    if (!r?.ok) {
      notifier(r?.erreur || "La restauration a échoué.", { type: "err" });
      return;
    }
    vues.current?.add(fiche.id); // ne pas l'annoncer comme « nouvelle inscription »
    setSupprimees((s) => { const n = new Set(s); n.delete(fiche.id); return n; });
    notifier(`${fiche.prenom} ${fiche.nom} est restaurée.`, { type: "ok" });
    actualiser();
  }

  const choisirFiltreTexte = (label) => setQ((ancien) => (ancien === label ? "" : label));

  return (
    <>
      {/* Barre "en direct" */}
      <div className="live">
        <span className={`live-dot${actualisation ? " busy" : ""}`} aria-hidden="true" />
        <span>
          En direct · actualisé {derniere && maintenant ? ilYa(new Date(derniere).toISOString(), maintenant) : "…"}
        </span>
        <button
          type="button"
          className="lien-btn"
          onClick={() => {
            actualisationManuelle.current = true;
            actualiser();
          }}
          disabled={actualisation}
        >
          <Icone nom="actualiser" taille={15} /> {actualisation ? "Actualisation…" : "Actualiser"}
        </button>
      </div>

      {/* Chiffres clés (cliquables) */}
      <section className="kpis">
        <button type="button" className={`kpi${!filtreEtat ? " on" : ""}`} onClick={() => setFiltreEtat("")}>
          <b><Compteur valeur={total} /></b>
          <span>Inscrites</span>
        </button>
        <div className="kpi">
          <b><Compteur valeur={stats.semaine} /></b>
          <span>Ces 7 derniers jours</span>
        </div>
        <button
          type="button"
          className={`kpi alerte${filtreEtat === "nouvelle" ? " on" : ""}`}
          onClick={() => setFiltreEtat((f) => (f === "nouvelle" ? "" : "nouvelle"))}
        >
          <b><Compteur valeur={stats.nouvelle} /></b>
          <span>À contacter</span>
        </button>
        <button
          type="button"
          className={`kpi${filtreEtat === "validee" ? " on" : ""}`}
          onClick={() => setFiltreEtat((f) => (f === "validee" ? "" : "validee"))}
        >
          <b><Compteur valeur={stats.validee} /></b>
          <span>Validées</span>
        </button>
      </section>

      <section className="repart">
        <Barres titre="Top villes" donnees={villes} onChoisir={choisirFiltreTexte} actif={q} />
        <Barres titre="Centres d'intérêt" donnees={interets} onChoisir={choisirFiltreTexte} actif={q} />
      </section>

      {/* Recherche + filtres */}
      <div className="filtres">
        <div className="recherche">
          <Icone nom="recherche" className="recherche-ico" />
          <input
            ref={recherche}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setQ("")}
            placeholder="Nom, numéro, ville, région…"
            aria-label="Rechercher une membre : nom, numéro, ville, région ou intérêt"
          />
          <kbd title="Appuyez sur / pour chercher">/</kbd>
        </div>
      </div>

      <div className="pastilles" role="group" aria-label="Filtrer par état">
        <button type="button" className="pastille" aria-pressed={!filtreEtat} onClick={() => setFiltreEtat("")}>
          Toutes <em>{liste.length}</em>
        </button>
        {Object.entries(ETATS).map(([k, l]) => (
          <button
            type="button"
            key={k}
            className={`pastille p-${k}`}
            aria-pressed={filtreEtat === k}
            onClick={() => setFiltreEtat((f) => (f === k ? "" : k))}
          >
            {l} <em>{stats[k]}</em>
          </button>
        ))}
      </div>

      <p className="compte" aria-live="polite">
        {filtrees.length} membre{filtrees.length > 1 ? "s" : ""}
        {q || filtreEtat ? " trouvée" + (filtrees.length > 1 ? "s" : "") : ""}
        {total > membres.length ? ` · ${membres.length} plus récentes chargées sur ${total}` : ""}
        {(q || filtreEtat) && (
          <button type="button" className="lien-btn" onClick={() => { setQ(""); setFiltreEtat(""); }}>
            Effacer les filtres
          </button>
        )}
      </p>

      {/* Liste */}
      <ul className="liste">
        {filtrees.map((m, i) => (
          <li
            key={m.id}
            className={`membre${nouvelles.has(m.id) ? " flash" : ""}`}
            style={{ animationDelay: `${Math.min(i, 15) * 30}ms` }}
          >
            <details open={ouverte === m.id} onToggle={(e) => {
              if (e.currentTarget.open) setOuverte(m.id);
              else if (ouverte === m.id) setOuverte(null);
            }}>
              <summary>
                <span className="avatar" aria-hidden="true">{(m.prenom[0] || "") + (m.nom[0] || "")}</span>
                <span className="nom">{m.prenom} {m.nom}</span>
                <span className="tel">{formatPhone(m.telephone)}</span>
                <span className="ville">{m.ville}</span>
                <span className={`etat e-${m.etat}`}>{ETATS[m.etat]}</span>
                <span className="date" title={dateFr(m.created_at)}>{ilYa(m.created_at, maintenant)}</span>
              </summary>

              <div className="fiche">
                <dl>
                  <div>
                    <dt>Âge</dt>
                    <dd>
                      {m.date_naissance
                        ? `${ageDepuis(m.date_naissance)} ans · née le ${dateLisible(m.date_naissance)}`
                        : m.tranche_age}
                    </dd>
                  </div>
                  <div><dt>Région</dt><dd>{m.region || "—"}</dd></div>
                  <div><dt>Statut</dt><dd>{m.statut}{m.activite ? ` · ${m.activite}` : ""}</dd></div>
                  <div><dt>Intérêts</dt><dd>{m.interets.join(", ") || "—"}</dd></div>
                  <div><dt>Connue par</dt><dd>{m.source || "—"}</dd></div>
                  <div><dt>Motivation</dt><dd>{m.motivation || "—"}</dd></div>
                  <div><dt>Droit à l&apos;image</dt><dd>{m.consent_image ? "Oui" : "Non"}</dd></div>
                  <div><dt>Inscrite le</dt><dd>{dateFr(m.created_at)}</dd></div>
                </dl>

                <div className="fiche-actions">
                  <div className="seg" role="group" aria-label="État de la membre">
                    {Object.entries(ETATS).map(([k, l]) => (
                      <button
                        type="button"
                        key={k}
                        className={`seg-btn s-${k}`}
                        aria-pressed={m.etat === k}
                        onClick={() => changer(m, k)}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                  <a
                    className="adm-btn wa"
                    target="_blank"
                    rel="noopener noreferrer"
                    href={`https://wa.me/${numeroWhatsApp(m.telephone)}?text=${encodeURIComponent(WHATSAPP_BIENVENUE(m.prenom))}`}
                    onClick={() => {
                      if (m.etat === "nouvelle") {
                        notifier(`Vous avez écrit à ${m.prenom}.`, {
                          type: "info",
                          duree: 10000,
                          action: { label: "Marquer contactée", fn: () => changer(m, "contactee") },
                        });
                      }
                    }}
                  >
                    WhatsApp
                  </a>
                  <a className="adm-btn ghost" href={lienAppel(m.telephone)}>Appeler</a>
                  {aConfirmer === m.id ? (
                    <div className="suppr-confirme" role="group" aria-label="Confirmer la suppression">
                      <span>Supprimer définitivement {m.prenom} {m.nom} ?</span>
                      <button type="button" className="adm-btn danger" onClick={() => supprimer(m)}>
                        Oui, supprimer
                      </button>
                      <button type="button" className="adm-btn ghost" onClick={() => setAConfirmer(null)} autoFocus>
                        Annuler
                      </button>
                    </div>
                  ) : (
                    <button type="button" className="adm-btn suppr" onClick={() => setAConfirmer(m.id)}>
                      <Icone nom="poubelle" taille={16} /> Supprimer
                    </button>
                  )}
                </div>
              </div>
            </details>
          </li>
        ))}
      </ul>

      {filtrees.length === 0 && (
        <p className="vide centre">
          {liste.length === 0 ? "Aucune membre pour le moment. Les inscriptions apparaîtront ici en direct." : "Aucune membre ne correspond à votre recherche."}
        </p>
      )}

    </>
  );
}
