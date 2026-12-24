"use client";
// Boutons de l'en-tête admin : export CSV (avec toast) et déconnexion,
// + zone des notifications et message "Connexion réussie".
import { useState } from "react";
import Icone from "../Icone";
import { ZoneToasts, annoncer } from "../Toasts";
import BoutonNotifications from "./BoutonNotifications";

const CLE_CONNEXION = "elles-connexion";

function accueil(notifier) {
  try {
    if (sessionStorage.getItem(CLE_CONNEXION)) {
      sessionStorage.removeItem(CLE_CONNEXION);
      notifier("Bon travail dans l'espace du bureau.", { titre: "Connexion réussie" });
    }
  } catch {}
}

export default function EnteteActions({ deconnexion, clePublique = null }) {
  const [export_, setExport] = useState(false);

  async function exporter() {
    setExport(true);
    try {
      const res = await fetch("/api/admin/export", { cache: "no-store" });
      if (res.status === 401) {
        annoncer("Reconnectez-vous pour exporter la liste.", { type: "err", titre: "Session expirée" });
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      const texte = await res.text();
      const lignes = texte.split(/\r?\n/).filter((l) => l.trim()).length - 1; // sans l'en-tête
      const nom =
        /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") || "")?.[1] || "elles-membres.csv";
      const url = URL.createObjectURL(new Blob([texte], { type: "text/csv;charset=utf-8" }));
      const a = Object.assign(document.createElement("a"), { href: url, download: nom });
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      annoncer(`${Math.max(lignes, 0)} membre${lignes > 1 ? "s" : ""} dans ${nom}`, { titre: "Export téléchargé" });
    } catch {
      annoncer("Vérifiez votre connexion et réessayez.", { type: "err", titre: "Export impossible" });
    } finally {
      setExport(false);
    }
  }

  return (
    <>
      <ZoneToasts accueil={accueil} />
      <div className="adm-top-actions">
        <BoutonNotifications clePublique={clePublique} />
        <a className="adm-btn" href="/admin/vote">
          <Icone nom="urne" taille={16} /> Élections
        </a>
        <button type="button" className="adm-btn" onClick={exporter} disabled={export_}>
          <Icone nom="telecharger" taille={16} />{" "}
          {export_ ? "Export…" : (<>Export<span className="txt-long">&nbsp;CSV</span></>)}
        </button>
        <form action={deconnexion}>
          <button className="adm-btn" type="submit" aria-label="Se déconnecter">
            <Icone nom="sortie" taille={16} />
            <span className="txt-long">Se déconnecter</span>
            <span className="txt-court" aria-hidden="true">Quitter</span>
          </button>
        </form>
      </div>
    </>
  );
}
