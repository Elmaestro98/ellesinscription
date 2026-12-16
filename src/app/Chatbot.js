"use client";
// Chatbot scénarisé d'Elles. Deux modes :
//  - "bulle" : bouton flottant en bas à droite (page du formulaire)
//  - "page"  : discussion en grand (page /club)
import { useEffect, useMemo, useRef, useState } from "react";
import { trouverReponse } from "@/lib/chatbot";
import Icone from "./Icone";
import Reseaux from "./Reseaux";
import { annoncer } from "./Toasts";
import { reseauxActifs } from "@/content/reseaux";
import "./chatbot.css";

const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP || "221772445144";
const MEMOIRE = "elles-chatbot";
const TEASER_VU = "elles-chatbot-teaser";

const MSG_BIENTOT =
  "Bonne question. L'équipe prépare encore cette information. En attendant, écrivez-nous directement, nous vous répondrons rapidement :\n{whatsapp}";

/* ---------- Affichage du texte (gras, puces, boutons) ---------- */
function Gras({ texte }) {
  return texte.split(/(\*\*[^*]+\*\*)/g).map((p, i) =>
    p.startsWith("**") && p.endsWith("**") ? <strong key={i}>{p.slice(2, -2)}</strong> : p,
  );
}

function Contenu({ texte, onInscription }) {
  const blocs = [];
  let puces = [];
  const viderPuces = () => {
    if (puces.length) blocs.push(<ul key={`u${blocs.length}`}>{puces}</ul>);
    puces = [];
  };
  texte.split("\n").forEach((ligne, i) => {
    const l = ligne.trim();
    if (!l) return;
    if (l.startsWith("- ")) {
      puces.push(<li key={i}><Gras texte={l.slice(2)} /></li>);
      return;
    }
    viderPuces();
    if (l === "{inscription}") {
      blocs.push(
        <button key={i} type="button" className="cb-cta" onClick={onInscription}>
          <Icone nom="stylo" taille={16} /> Je m&apos;inscris
        </button>,
      );
    } else if (l === "{whatsapp}") {
      blocs.push(
        <a
          key={i}
          className="cb-cta wa"
          href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent("Bonjour l'équipe Elles ! J'ai une question sur le club.")}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() =>
            annoncer("WhatsApp s'ouvre : l'équipe vous répondra rapidement.", { type: "info", titre: "Direction WhatsApp" })
          }
        >
          <Icone nom="message" taille={16} /> Écrire sur WhatsApp
        </a>,
      );
    } else if (l === "{reseaux}") {
      blocs.push(<Reseaux key={i} variante="chatbot" />);
    } else {
      blocs.push(<p key={i}><Gras texte={l} /></p>);
    }
  });
  viderPuces();
  return blocs;
}

/* ---------- Le chatbot ---------- */
export default function Chatbot({ sujets: sujetsFiche, mode = "bulle" }) {
  // Sans adresse de réseau social configurée, la question "Où vous suivre ?" est mise de côté.
  const sujets = useMemo(
    () =>
      reseauxActifs().length
        ? sujetsFiche
        : sujetsFiche.map((s) => (s.reponse.includes("{reseaux}") ? { ...s, reponse: "" } : s)),
    [sujetsFiche],
  )
  const accueil = useMemo(() => sujets.find((s) => s.special === "accueil"), [sujets]);
  const incompris = useMemo(() => sujets.find((s) => s.special === "incompris"), [sujets]);
  const parTitre = useMemo(() => new Map(sujets.map((s) => [s.titre, s])), [sujets]);

  const messageAccueil = () => ({
    id: "accueil",
    de: "bot",
    texte: accueil?.reponse || "Bonjour ! Posez-moi vos questions sur Elles.",
    suite: accueil?.suite || [],
  });

  const [ouvert, setOuvert] = useState(mode === "page");
  const [messages, setMessages] = useState([]);
  const [ecrit, setEcrit] = useState(false);
  const [saisie, setSaisie] = useState("");
  const [teaser, setTeaser] = useState(false);
  const [nonLu, setNonLu] = useState(true);
  const fil = useRef(null);
  const champ = useRef(null);
  const minuteurs = useRef([]);

  // Récupère la conversation (tant que l'onglet est ouvert)
  useEffect(() => {
    try {
      const m = JSON.parse(sessionStorage.getItem(MEMOIRE) || "null");
      setMessages(Array.isArray(m) && m.length ? m : [messageAccueil()]);
      if (Array.isArray(m) && m.length > 1) {
        setNonLu(false);
        if (mode === "page") {
          annoncer("Votre discussion avec Dokhé est toujours là.", {
            type: "info",
            titre: "Discussion reprise",
            duree: 7000,
            action: { label: "Recommencer", fn: () => recommencer(true) },
          });
        }
      }
    } catch {
      setMessages([messageAccueil()]);
    }
    const t = minuteurs.current;
    return () => t.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (messages.length) sessionStorage.setItem(MEMOIRE, JSON.stringify(messages.slice(-40)));
  }, [messages]);

  // Petit message d'invitation, une seule fois, après 6 secondes (mode bulle)
  useEffect(() => {
    if (mode !== "bulle") return;
    if (localStorage.getItem(TEASER_VU)) return;
    const t = setTimeout(() => setTeaser(true), 6000);
    return () => clearTimeout(t);
  }, [mode]);

  // Défile vers le dernier message
  useEffect(() => {
    const el = fil.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, ecrit, ouvert]);

  // Échap ferme la bulle
  useEffect(() => {
    if (mode !== "bulle" || !ouvert) return;
    const k = (e) => e.key === "Escape" && setOuvert(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [mode, ouvert]);

  function ouvrir() {
    setOuvert(true);
    setTeaser(false);
    setNonLu(false);
    localStorage.setItem(TEASER_VU, "1");
    setTimeout(() => champ.current?.focus(), 250);
  }

  function repondre(question) {
    const q = question.trim();
    if (!q || ecrit) return;
    setSaisie("");
    setMessages((m) => [...m, { id: `u${Date.now()}`, de: "moi", texte: q }]);

    const sujet = parTitre.get(q) || trouverReponse(q, sujets);
    let texte;
    let suite;
    if (!sujet) {
      texte = incompris?.reponse || "Je n'ai pas compris. Essayez avec d'autres mots.";
      suite = incompris?.suite || [];
    } else {
      texte = sujet.reponse || MSG_BIENTOT;
      suite = sujet.suite.length ? sujet.suite : accueil?.suite || [];
    }

    // "En train d'écrire…" : durée selon la longueur de la réponse
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const delai = reduit ? 150 : Math.min(1800, 450 + texte.length * 9);
    setEcrit(true);
    minuteurs.current.push(
      setTimeout(() => {
        setEcrit(false);
        setMessages((m) => [...m, { id: `b${Date.now()}`, de: "bot", texte, suite }]);
        if (mode === "bulle") champ.current?.focus();
      }, delai),
    );
  }

  function recommencer(silencieux = false) {
    minuteurs.current.forEach(clearTimeout);
    setEcrit(false);
    const avant = messages;
    setMessages([messageAccueil()]);
    if (mode === "page" && !silencieux && avant.length > 1) {
      annoncer("L'ancienne discussion a été effacée.", {
        titre: "Nouvelle discussion",
        duree: 6000,
        action: { label: "Annuler", fn: () => setMessages(avant) },
      });
    }
  }

  function allerInscription() {
    if (mode === "bulle") {
      setOuvert(false);
      const f = document.getElementById("formulaire");
      f?.scrollIntoView({ behavior: "smooth", block: "start" });
      setTimeout(() => document.getElementById("prenom")?.focus({ preventScroll: true }), 600);
    } else {
      window.location.href = "/#formulaire";
    }
  }

  const derniere = messages[messages.length - 1];
  // On ne propose que les questions qui ont déjà une réponse dans la fiche.
  const suggestions = (!ecrit && derniere?.de === "bot" ? derniere.suite || [] : []).filter(
    (s) => parTitre.get(s)?.reponse,
  );

  const fenetre = (
    <section
      className={`cb-fenetre ${mode === "page" ? "cb-page" : "cb-bulle-fen"}`}
      role={mode === "bulle" ? "dialog" : undefined}
      aria-label="Discussion avec Dokhé, l'assistante Elles"
    >
      <header className="cb-tete">
        <img src="/logo-blanc.png" alt="" />
        <div>
          <strong>Dokhé</strong>
          <span><i className="cb-point" aria-hidden="true" /> En ligne · répond tout de suite</span>
        </div>
        <button type="button" className="cb-icone" onClick={() => recommencer()} title="Recommencer" aria-label="Recommencer la discussion"><Icone nom="recommencer" /></button>
        {mode === "bulle" && (
          <button type="button" className="cb-icone" onClick={() => setOuvert(false)} aria-label="Fermer"><Icone nom="fermer" /></button>
        )}
      </header>

      <div className="cb-fil" ref={fil} role="log" aria-live="polite">
        {messages.map((m) => (
          <div key={m.id} className={`cb-msg ${m.de}`}>
            {m.de === "bot" ? <Contenu texte={m.texte} onInscription={allerInscription} /> : <p>{m.texte}</p>}
          </div>
        ))}
        {ecrit && (
          <div className="cb-msg bot cb-ecrit" aria-label="Dokhé écrit">
            <span /><span /><span />
          </div>
        )}
        {suggestions.length > 0 && (
          <div className="cb-suggestions">
            {suggestions.map((s) => (
              <button type="button" key={s} onClick={() => repondre(s)}>
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      <form
        className="cb-saisie"
        onSubmit={(e) => {
          e.preventDefault();
          repondre(saisie);
        }}
      >
        <input
          ref={champ}
          value={saisie}
          onChange={(e) => setSaisie(e.target.value)}
          placeholder="Écrivez votre question…"
          aria-label="Votre question"
          maxLength={200}
          autoComplete="off"
        />
        <button type="submit" disabled={!saisie.trim() || ecrit} aria-label="Envoyer">
          <Icone nom="envoyer" />
        </button>
      </form>
    </section>
  );

  if (mode === "page") return fenetre;

  return (
    <>
      {ouvert && fenetre}
      {!ouvert && teaser && (
        <div className="cb-teaser" role="status">
          <button type="button" className="cb-teaser-txt" onClick={ouvrir}>
            Des questions sur Elles ?<br />
            <span>Dokhé, notre assistante, vous répond.</span>
          </button>
          <button
            type="button"
            className="cb-teaser-x"
            aria-label="Masquer"
            onClick={() => {
              setTeaser(false);
              localStorage.setItem(TEASER_VU, "1");
            }}
          >
            <Icone nom="fermer" taille={16} />
          </button>
        </div>
      )}
      <button
        type="button"
        className={`cb-lanceur${ouvert ? " ouvert" : ""}`}
        onClick={() => (ouvert ? setOuvert(false) : ouvrir())}
        aria-label={ouvert ? "Fermer la discussion avec Dokhé" : "Ouvrir la discussion avec Dokhé"}
        aria-expanded={ouvert}
      >
        {ouvert ? <Icone nom="fermer" taille={26} className="cb-x" /> : <img src="/logo-blanc.png" alt="" />}
        {!ouvert && nonLu && <span className="cb-badge" aria-hidden="true">1</span>}
      </button>
    </>
  );
}
