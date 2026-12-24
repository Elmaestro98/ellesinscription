"use client";
// Bouton "Notifications" : active ou coupe les alertes de nouvelles inscriptions sur cet appareil.
import { useEffect, useState } from "react";
import Icone from "../Icone";
import { annoncer } from "../Toasts";
import { activerPush, desactiverPush, verifierPush, testerPush } from "./push-actions";

// La clé publique arrive en texte "base64url" : le navigateur la veut en octets.
function enOctets(b64) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const brut = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(brut, (c) => c.charCodeAt(0));
}

const estIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes("Mac") && navigator.maxTouchPoints > 1);
const installee = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

export default function BoutonNotifications({ clePublique }) {
  // inconnu | indisponible | ios | refusees | off | on
  const [etat, setEtat] = useState("inconnu");
  const [occupe, setOccupe] = useState(false);

  useEffect(() => {
    (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        setEtat(estIOS() && !installee() ? "ios" : "indisponible");
        return;
      }
      if (Notification.permission === "denied") return setEtat("refusees");
      const reg = await navigator.serviceWorker.getRegistration("/admin");
      const abo = await reg?.pushManager.getSubscription();
      if (!abo) return setEtat("off");
      const r = await verifierPush(abo.endpoint);
      setEtat(r.ok && r.actif ? "on" : "off");
    })().catch(() => setEtat("off"));
  }, []);

  async function activer() {
    if (!clePublique) {
      annoncer("Lance « npm run push:cles » puis redémarre le serveur.", { type: "err", titre: "Notifications non configurées" });
      return;
    }
    const reg = await navigator.serviceWorker.getRegistration("/admin");
    if (!reg) {
      annoncer("Elles marchent avec la version finale du site (npm run build puis npm start, ou sur Vercel).", {
        type: "info",
        titre: "Pas disponible en mode développement",
      });
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setEtat(permission === "denied" ? "refusees" : "off");
      annoncer("Autorise les notifications pour être prévenue des inscriptions.", { type: "err", titre: "Notifications bloquées" });
      return;
    }
    let abo = await reg.pushManager.getSubscription();
    abo ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: enOctets(clePublique) });
    const r = await activerPush(JSON.parse(JSON.stringify(abo)));
    if (!r.ok) {
      await abo.unsubscribe().catch(() => {});
      annoncer(r.erreur, { type: "err", titre: "Activation impossible" });
      return;
    }
    setEtat("on");
    annoncer("Vous recevrez une alerte à chaque nouvelle inscription. Un test arrive…", { titre: "Notifications activées" });
    const t = await testerPush(abo.endpoint);
    if (!t.ok) annoncer(t.erreur, { type: "err", titre: "Test non reçu" });
  }

  async function desactiver() {
    const reg = await navigator.serviceWorker.getRegistration("/admin");
    const abo = await reg?.pushManager.getSubscription();
    if (abo) {
      await desactiverPush(abo.endpoint);
      await abo.unsubscribe().catch(() => {});
    }
    setEtat("off");
    annoncer("Cet appareil ne recevra plus d'alertes.", {
      type: "info",
      titre: "Notifications coupées",
      action: { label: "Réactiver", fn: () => clic() },
    });
  }

  async function clic() {
    if (occupe) return;
    if (etat === "ios") {
      annoncer("Sur iPhone, installez d'abord l'app (Partager, puis « Sur l'écran d'accueil »), puis ouvrez-la pour activer les alertes.", {
        type: "info",
        titre: "Installe l'app d'abord",
        duree: 9000,
      });
      return;
    }
    if (etat === "indisponible") {
      annoncer("Ce navigateur ne gère pas les notifications. Essayez Chrome, Edge, Firefox ou Safari récent.", { type: "err", titre: "Non disponible" });
      return;
    }
    if (etat === "refusees") {
      annoncer("Vous les avez bloquées : réautorisez-les dans les réglages du site (icône à gauche de l'adresse), puis réessayez.", {
        type: "err",
        titre: "Notifications bloquées",
        duree: 9000,
      });
      return;
    }
    setOccupe(true);
    try {
      if (etat === "on") await desactiver();
      else await activer();
    } catch (e) {
      console.error(e);
      annoncer("Réessayez dans un instant.", { type: "err", titre: "Une erreur est survenue" });
    } finally {
      setOccupe(false);
    }
  }

  if (etat === "inconnu") return null;
  const actif = etat === "on";
  return (
    <button
      type="button"
      className={`adm-btn adm-cloche${actif ? " actif" : ""}`}
      onClick={clic}
      disabled={occupe}
      aria-pressed={actif}
      aria-label={actif ? "Notifications activées : toucher pour les couper" : "Activer les notifications de nouvelles inscriptions"}
      title={actif ? "Notifications activées" : "Activer les notifications"}
    >
      <Icone nom={actif ? "cloche" : "clocheOff"} taille={18} />
      <span className="adm-cloche-txt">{occupe ? "…" : actif ? "Alertes activées" : "Notifications"}</span>
      <span className="txt-court" aria-hidden="true">{occupe ? "…" : "Alertes"}</span>
    </button>
  );
}
