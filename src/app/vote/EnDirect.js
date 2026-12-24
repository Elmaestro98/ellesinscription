"use client";
// Badge « En direct » : pendant un vote, rafraîchit les chiffres de la page toutes les
// 20 secondes, sans la recharger. Seulement quand la page est à l'écran (économise
// la batterie et les données des téléphones).
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const INTERVALLE = 20_000; // 20 secondes

export default function EnDirect() {
  const router = useRouter();
  const [depuis, setDepuis] = useState(0); // secondes depuis la dernière mise à jour

  useEffect(() => {
    let dernier = Date.now();
    const rafraichir = () => {
      if (document.visibilityState !== "visible") return;
      router.refresh();
      dernier = Date.now();
      setDepuis(0);
    };
    const minuteur = setInterval(() => {
      const s = Math.round((Date.now() - dernier) / 1000);
      if (s * 1000 >= INTERVALLE) rafraichir();
      else setDepuis(s);
    }, 1000);
    // Retour sur la page (après WhatsApp par exemple) : mise à jour immédiate.
    const retour = () => document.visibilityState === "visible" && rafraichir();
    document.addEventListener("visibilitychange", retour);
    return () => {
      clearInterval(minuteur);
      document.removeEventListener("visibilitychange", retour);
    };
  }, [router]);

  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-sm font-medium text-white">
      <span className="point-direct size-2 rounded-full bg-[#5be38f]" aria-hidden="true" />
      En direct
      <span className="text-xs font-normal text-white/60 tabular-nums" aria-hidden="true">
        · {depuis < 5 ? "à l'instant" : `il y a ${depuis} s`}
      </span>
    </span>
  );
}
