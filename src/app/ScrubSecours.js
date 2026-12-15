"use client";
// Secours de l'animation au défilement pour les navigateurs qui ne savent pas le faire
// en CSS (Safari sur iPhone avant iOS 26, Firefox, anciens navigateurs Android).
// Les règles CSS restent la seule source : chaque animation de la scène indique
// sa "timeline" dans --st (scene, root, view) et sa plage dans --sr ("début fin" en %).
// Ici, on met ces animations en pause et on les avance au rythme du doigt.
import { useEffect } from "react";

const borne = (x) => Math.min(1, Math.max(0, x));

export default function ScrubSecours() {
  useEffect(() => {
    if (!document.documentElement.classList.contains("scrub-js")) return;
    const scene = document.querySelector(".scene");
    if (!scene) return;

    let pistes = [];
    const preparer = () => {
      pistes = [];
      for (const anim of document.getAnimations()) {
        const effet = anim.effect;
        const cible = effet?.target;
        // Seules les animations de la scène (nommées "sc-…") suivent le défilement
        if (!cible || !anim.animationName?.startsWith("sc-")) continue;
        if (!(cible.closest(".scene") || cible.matches(".scroll-progress, #formulaire"))) continue;
        const cs = getComputedStyle(cible, effet.pseudoElement || null);
        const noms = cs.animationName.split(",").map((x) => x.trim());
        const k = noms.indexOf(anim.animationName);
        const st = (cs.getPropertyValue("--st").split(",")[k] || "").trim();
        if (!st || st === "auto") continue; // animation normale (dans le temps) : on n'y touche pas
        const plage = (cs.getPropertyValue("--sr").split(",")[k] || "").trim();
        const [a, b] = plage && plage !== "none" ? plage.split(/\s+/).map(Number) : [0, 100];
        effet.updateTiming({ duration: 1000, delay: 0, fill: "both", iterations: 1 });
        anim.pause();
        pistes.push({ anim, st, a: a / 100, b: b / 100, cible });
      }
    };

    let attente = 0;
    const maj = () => {
      attente = 0;
      const vh = window.innerHeight;
      const y = window.scrollY;
      const haut = scene.getBoundingClientRect().top + y;
      const pScene = borne((y - haut) / Math.max(1, scene.offsetHeight - vh));
      const pRacine = borne(y / Math.max(1, document.documentElement.scrollHeight - vh));
      for (const p of pistes) {
        let prog;
        if (p.st === "scene") prog = pScene;
        else if (p.st === "root") prog = pRacine;
        else {
          // view() "entry" : de l'entrée de l'élément en bas de l'écran à son entrée complète
          const r = p.cible.getBoundingClientRect();
          prog = borne((vh - r.top) / Math.max(1, Math.min(r.height, vh)));
        }
        const local = p.b > p.a ? borne((prog - p.a) / (p.b - p.a)) : prog >= p.a ? 1 : 0;
        p.anim.currentTime = local * 999.9; // juste avant la fin, pour garder l'état final
      }
    };
    const demander = () => {
      if (!attente) attente = requestAnimationFrame(maj);
    };

    // On attend la fin du premier affichage pour que toutes les animations existent
    const t = setTimeout(() => {
      preparer();
      maj();
    }, 50);
    const auRedim = () => {
      preparer();
      demander();
    };
    window.addEventListener("scroll", demander, { passive: true });
    window.addEventListener("resize", auRedim);
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(attente);
      window.removeEventListener("scroll", demander);
      window.removeEventListener("resize", auRedim);
    };
  }, []);
  return null;
}
