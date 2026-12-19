"use client";
// Le chiffre "Déjà X femmes nous ont rejoint".
// Il compte de 0 jusqu'au vrai total au rythme du défilement de la scène (entre 89 % et 99 %).
// Le calcul est fait en JavaScript (et non avec un compteur CSS) parce que Safari sur iPhone
// restait bloqué sur 0 avec la version CSS.
// Sans animation (mouvement réduit, navigateur trop ancien), le vrai total s'affiche directement.
import { useEffect, useState } from "react";

const DEBUT = 0.89;
const FIN = 0.99;
const borne = (x) => Math.min(1, Math.max(0, x));

export default function CompteurMembres({ total }) {
  const [affiche, setAffiche] = useState(total);

  useEffect(() => {
    if (!document.documentElement.classList.contains("scrub")) return;
    const scene = document.querySelector(".scene");
    if (!scene) return;

    let attente = 0;
    const maj = () => {
      attente = 0;
      const vh = window.innerHeight;
      const y = window.scrollY;
      const haut = scene.getBoundingClientRect().top + y;
      const progression = borne((y - haut) / Math.max(1, scene.offsetHeight - vh));
      const local = borne((progression - DEBUT) / (FIN - DEBUT));
      setAffiche(Math.round(total * local));
    };
    const demander = () => {
      if (!attente) attente = requestAnimationFrame(maj);
    };

    maj();
    window.addEventListener("scroll", demander, { passive: true });
    window.addEventListener("resize", demander);
    return () => {
      cancelAnimationFrame(attente);
      window.removeEventListener("scroll", demander);
      window.removeEventListener("resize", demander);
    };
  }, [total]);

  return <strong className="compteur-n">{affiche}</strong>;
}
