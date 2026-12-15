// Limiteur d'essais en mémoire : "pas plus de N essais en X minutes par adresse IP".
// Limite : sur Vercel, chaque serveur a sa propre mémoire. C'est une bonne première
// barrière ; pour une protection totale, utiliser un stockage partagé (ex. Upstash Redis).

const registres = new Map(); // nom -> Map(cle -> [horodatages])

/**
 * Enregistre un essai et dit s'il est autorisé.
 * @returns {{ ok: boolean, attente: number }} attente = secondes avant de réessayer
 */
export function essai(nom, cle, max, fenetreMs) {
  const maintenant = Date.now();
  let reg = registres.get(nom);
  if (!reg) registres.set(nom, (reg = new Map()));

  // Nettoyage régulier pour ne pas remplir la mémoire
  if (reg.size > 5000) {
    for (const [k, t] of reg) if (!t.length || t[t.length - 1] < maintenant - fenetreMs) reg.delete(k);
  }

  const traces = (reg.get(cle) || []).filter((t) => t > maintenant - fenetreMs);
  if (traces.length >= max) {
    reg.set(cle, traces);
    return { ok: false, attente: Math.ceil((traces[0] + fenetreMs - maintenant) / 1000) };
  }
  traces.push(maintenant);
  reg.set(cle, traces);
  return { ok: true, attente: 0 };
}

/** Efface les essais d'une clé (ex. après une connexion réussie). */
export function effacer(nom, cle) {
  registres.get(nom)?.delete(cle);
}

/** Adresse IP du visiteur, à partir des en-têtes de la requête. */
export function ipDepuis(entetes) {
  const fwd = entetes.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return entetes.get("x-real-ip") || "inconnue";
}
