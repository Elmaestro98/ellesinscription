"use client";
// Installation de l'espace admin comme une application sur le téléphone ou l'ordinateur.
// - enregistre le service worker (page "hors connexion", aucune donnée de membre gardée)
// - propose "Installer l'app" quand le navigateur le permet (Android, Chrome, Edge)
// - sur iPhone/iPad, explique comment faire (Safari n'a pas de bouton automatique)
import { useEffect, useState } from "react";
import { annoncer } from "../Toasts";

const MASQUE = "elles-admin-install-masque"; // date jusqu'à laquelle on ne repropose pas

function dejaInstallee() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true // iPhone
  );
}

function estIOS() {
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (ua.includes("Mac") && navigator.maxTouchPoints > 1);
}

export default function InstallationApp() {
  const [invite, setInvite] = useState(null); // événement fourni par le navigateur
  const [ios, setIos] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Service worker : seulement sur le site final (en développement il gênerait le rechargement auto)
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker
        .register("/admin-sw.js", { scope: "/admin", updateViaCache: "none" })
        .catch(() => {});
    }

    if (dejaInstallee()) return;
    try {
      if (Number(localStorage.getItem(MASQUE) || 0) > Date.now()) return;
    } catch {}

    const proposer = (e) => {
      e.preventDefault(); // on affiche notre propre bouton, plus clair
      setInvite(e);
      setVisible(true);
    };
    const installee = () => {
      setVisible(false);
      annoncer("Retrouvez « Elles Admin » sur votre écran d'accueil.", { titre: "Application installée" });
    };
    window.addEventListener("beforeinstallprompt", proposer);
    window.addEventListener("appinstalled", installee);

    // iPhone / iPad dans Safari : pas d'événement, on explique la marche à suivre
    if (estIOS()) {
      setIos(true);
      const t = setTimeout(() => setVisible(true), 1500);
      return () => {
        clearTimeout(t);
        window.removeEventListener("beforeinstallprompt", proposer);
        window.removeEventListener("appinstalled", installee);
      };
    }
    return () => {
      window.removeEventListener("beforeinstallprompt", proposer);
      window.removeEventListener("appinstalled", installee);
    };
  }, []);

  function masquer() {
    setVisible(false);
    try {
      localStorage.setItem(MASQUE, String(Date.now() + 30 * 86400_000)); // on repropose dans 30 jours
    } catch {}
  }

  async function installer() {
    if (!invite) return;
    invite.prompt();
    const { outcome } = await invite.userChoice;
    setInvite(null);
    if (outcome === "accepted") setVisible(false);
    else masquer();
  }

  if (!visible) return null;

  return (
    <div className="pwa-invite" role="dialog" aria-label="Installer l'application Elles Admin">
      <img src="/admin-app/icone-192.png" alt="" width="44" height="44" />
      <div className="pwa-texte">
        <strong>Installe l&apos;app Elles Admin</strong>
        {ios ? (
          <span>
            Touche{" "}
            <svg viewBox="0 0 24 24" width="16" height="16" aria-label="Partager" role="img">
              <path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 12v7.5h14V12" />
            </svg>{" "}
            puis « Sur l&apos;écran d&apos;accueil ».
          </span>
        ) : (
          <span>Accès direct depuis votre écran d&apos;accueil, en plein écran.</span>
        )}
      </div>
      {!ios && (
        <button type="button" className="pwa-installer" onClick={installer}>
          Installer
        </button>
      )}
      <button type="button" className="pwa-fermer" onClick={masquer} aria-label="Plus tard">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </div>
  );
}
