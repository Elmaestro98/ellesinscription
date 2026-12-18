"use server";
// Server action : changer l'état d'une membre, sans recharger la page.
// Elle passe par /admin (protégé par proxy.js) et revérifie quand même la session.
import { revalidatePath } from "next/cache";
import { query, isEtat, assurerColonnes } from "@/lib/db";
import { estConnectee } from "@/lib/auth";
import { z } from "zod";
import { ETATS } from "@/lib/etats";

export async function majEtat(id, etat) {
  if (!(await estConnectee())) return { ok: false, erreur: "Session expirée, reconnectez-vous." };

  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0 || !isEtat(etat)) {
    return { ok: false, erreur: "Demande invalide." };
  }

  try {
    const { rowCount } = await query(
      "UPDATE members SET etat = $1, updated_at = now() WHERE id = $2",
      [etat, n],
    );
    if (!rowCount) return { ok: false, erreur: "Membre introuvable." };
  } catch (e) {
    console.error("[majEtat]", e);
    return { ok: false, erreur: "Erreur de la base de données." };
  }

  revalidatePath("/admin");
  return { ok: true };
}

/* ---------- Suppression d'une membre (avec possibilité d'annuler) ---------- */

const COLONNES = `id, prenom, nom, telephone, tranche_age, ville, statut, activite, interets,
  source, motivation, consent_data, consent_image, etat, notes, created_at, updated_at, region, date_naissance`;

// Transforme une ligne de la base en données simples (envoyables au navigateur).
function simple(r) {
  return {
    ...r,
    id: String(r.id),
    interets: r.interets || [],
    created_at: new Date(r.created_at).toISOString(),
    updated_at: new Date(r.updated_at).toISOString(),
  };
}

export async function supprimerMembre(id) {
  if (!(await estConnectee())) return { ok: false, erreur: "Session expirée, reconnectez-vous." };

  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) return { ok: false, erreur: "Demande invalide." };

  try {
    await assurerColonnes();
    const { rows } = await query(`DELETE FROM members WHERE id = $1 RETURNING ${COLONNES}`, [n]);
    if (!rows.length) return { ok: false, erreur: "Membre introuvable (déjà supprimée ?)." };
    revalidatePath("/admin");
    // On renvoie la fiche supprimée pour pouvoir l'annuler pendant quelques secondes.
    return { ok: true, membre: simple(rows[0]) };
  } catch (e) {
    console.error("[supprimerMembre]", e);
    return { ok: false, erreur: "Erreur de la base de données." };
  }
}

// Vérifie chaque information avant de la remettre dans la base.
const texteNul = (max) => z.string().max(max).nullable().optional().transform((v) => v || null);
const FicheRestauree = z.object({
  id: z.coerce.number().int().positive(),
  prenom: z.string().trim().min(1).max(60),
  nom: z.string().trim().min(1).max(60),
  telephone: z.string().regex(/^(\d{9}|\+[1-9]\d{7,14})$/), // Sénégal (9 chiffres) ou international
  tranche_age: z.string().min(1).max(30),
  ville: z.string().min(1).max(80),
  region: texteNul(40),
  date_naissance: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional().transform((v) => v || null),
  statut: z.string().min(1).max(60),
  activite: texteNul(120),
  interets: z.array(z.string().max(60)).max(20),
  source: texteNul(60),
  motivation: texteNul(1000),
  consent_data: z.boolean(),
  consent_image: z.boolean(),
  etat: z.enum(Object.keys(ETATS)),
  notes: texteNul(2000),
  created_at: z.iso.datetime({ offset: true }),
  updated_at: z.iso.datetime({ offset: true }),
});

export async function restaurerMembre(fiche) {
  if (!(await estConnectee())) return { ok: false, erreur: "Session expirée, reconnectez-vous." };

  const p = FicheRestauree.safeParse(fiche);
  if (!p.success) return { ok: false, erreur: "Impossible de restaurer cette fiche." };
  const m = p.data;

  try {
    await assurerColonnes();
    await query(
      `INSERT INTO members (${COLONNES})
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)`,
      [
        m.id, m.prenom, m.nom, m.telephone, m.tranche_age, m.ville, m.statut, m.activite,
        m.interets, m.source, m.motivation, m.consent_data, m.consent_image, m.etat, m.notes,
        m.created_at, m.updated_at, m.region, m.date_naissance,
      ],
    );
  } catch (e) {
    if (e?.code === "23505") {
      return { ok: false, erreur: "Impossible : ce numéro ou cette fiche existe déjà." };
    }
    console.error("[restaurerMembre]", e);
    return { ok: false, erreur: "Erreur de la base de données." };
  }

  revalidatePath("/admin");
  return { ok: true };
}
