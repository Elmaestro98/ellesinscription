"use client";

import { useActionState, useEffect, useState } from "react";
import Toasts, { useToasts } from "../../Toasts";
import { connexion } from "./actions";

export default function LoginForm({ suite, sortie = false }) {
  const [etat, action, enCours] = useActionState(connexion, null);
  const [voir, setVoir] = useState(false);
  const { toasts, notifier, fermer } = useToasts();

  // Erreur de connexion (mauvais mot de passe, trop d'essais…)
  useEffect(() => {
    if (!etat?.erreur) return;
    try { sessionStorage.removeItem("elles-connexion"); } catch {}
    notifier(etat.erreur, { type: "err", titre: "Connexion refusée" });
  }, [etat, notifier]);

  // Arrivée après "Se déconnecter"
  useEffect(() => {
    if (!sortie) return;
    notifier("À bientôt dans l'espace du bureau.", { type: "info", titre: "Vous êtes déconnectée" });
    window.history.replaceState(null, "", window.location.pathname); // retire ?sortie=1 de l'adresse
  }, [sortie, notifier]);

  return (
    <form
      action={action}
      className="login-form"
      onSubmit={() => {
        try { sessionStorage.setItem("elles-connexion", "1"); } catch {}
      }}
    >
      <Toasts toasts={toasts} fermer={fermer} />
      <input type="hidden" name="suite" value={suite} />

      {etat?.erreur && (
        <div className="alert" role="alert">
          {etat.erreur}
        </div>
      )}

      <div className="field">
        <input
          id="identifiant"
          name="identifiant"
          placeholder=" "
          autoComplete="username"
          autoCapitalize="none"
          defaultValue={etat?.identifiant || ""}
          required
          autoFocus
        />
        <label htmlFor="identifiant">Identifiant</label>
      </div>

      <div className="field login-pass">
        <input
          id="motdepasse"
          name="motdepasse"
          type={voir ? "text" : "password"}
          placeholder=" "
          autoComplete="current-password"
          required
        />
        <label htmlFor="motdepasse">Mot de passe</label>
        <button
          type="button"
          className="login-voir"
          onClick={() => setVoir((v) => !v)}
          aria-label={voir ? "Masquer le mot de passe" : "Afficher le mot de passe"}
        >
          {voir ? "Masquer" : "Afficher"}
        </button>
      </div>

      <button type="submit" className="btn btn-primary login-btn" disabled={enCours}>
        {enCours ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  );
}
