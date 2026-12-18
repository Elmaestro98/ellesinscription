// POST /api/adhesion : enregistre une nouvelle adhésion.
import { NextResponse, after } from "next/server";
import { z } from "zod";
import { query, normalizePhone, assurerColonnes } from "@/lib/db";
import { essai, ipDepuis } from "@/lib/limite";
import { annoncerInscription } from "@/lib/push";
import { ageDepuis, erreurNaissance, trancheDepuisAge } from "@/lib/age";
import { REGIONS } from "@/lib/regions";

const TAILLE_MAX = 10_000; // 10 Ko : largement assez pour une adhésion

const texte = (max) => z.string().trim().min(1).max(max);
const optionnel = (max) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));

const Adhesion = z.object({
  prenom: texte(60),
  nom: texte(60),
  telephone: z.string().transform((v, ctx) => {
    const n = normalizePhone(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: "Numéro invalide. Au Sénégal : 9 chiffres (ex. 77 123 45 67). À l'étranger : commencez par l'indicatif du pays (ex. +33 6 12 34 56 78)." });
      return z.NEVER;
    }
    return n;
  }),
  // Date de naissance "AAAA-MM-JJ" : il faut avoir au moins 35 ans (vérifié ici, pas seulement dans le navigateur)
  dateNaissance: z.any().transform((v, ctx) => {
    const pb = erreurNaissance(typeof v === "string" ? v : "");
    if (pb) {
      ctx.addIssue({ code: "custom", message: pb });
      return z.NEVER;
    }
    return v;
  }),
  region: z.any().refine((v) => REGIONS.includes(v), {
    message: "Choisissez votre région.",
  }),
  ville: texte(80),
  statut: texte(60),
  activite: optionnel(120),
  interets: z.array(z.string().trim().min(1).max(60)).max(20).default([]),
  source: optionnel(60),
  motivation: optionnel(1000),
  consentData: z.literal(true, { message: "Le consentement est obligatoire." }),
  consentImage: z.boolean().default(false),
  site: z.string().optional(), // champ piège anti-robots
});

export async function POST(request) {
  // Pas plus de 5 envois en 10 minutes par adresse IP (anti-robots, anti-spam)
  const limite = essai("adhesion", ipDepuis(request.headers), 5, 10 * 60 * 1000);
  if (!limite.ok) {
    return NextResponse.json(
      { ok: false, error: "Trop d'envois. Réessayez dans quelques minutes." },
      { status: 429, headers: { "Retry-After": String(limite.attente) } },
    );
  }

  // Refuse les messages trop gros
  if (Number(request.headers.get("content-length") || 0) > TAILLE_MAX) {
    return NextResponse.json({ ok: false, error: "Requête trop volumineuse." }, { status: 413 });
  }

  let body;
  try {
    const brut = await request.text();
    if (brut.length > TAILLE_MAX) {
      return NextResponse.json({ ok: false, error: "Requête trop volumineuse." }, { status: 413 });
    }
    body = JSON.parse(brut);
  } catch {
    return NextResponse.json({ ok: false, error: "Requête invalide." }, { status: 400 });
  }

  // Un robot a rempli le champ invisible : on fait semblant que tout va bien.
  if (body && typeof body.site === "string" && body.site.trim() !== "") {
    return NextResponse.json({ ok: true, id: 0 });
  }

  const parsed = Adhesion.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const field = first?.path?.[0] ?? null;
    // Messages en français : on garde nos messages personnalisés, sinon un message générique.
    const perso = first?.code === "custom" || field === "consentData";
    return NextResponse.json(
      {
        ok: false,
        field,
        error: perso ? first.message : `Champ manquant ou invalide${field ? ` : ${field}` : ""}.`,
      },
      { status: 400 },
    );
  }

  const d = parsed.data;
  try {
    await assurerColonnes();
    const { rows } = await query(
      `INSERT INTO members
         (prenom, nom, telephone, tranche_age, ville, statut, activite,
          interets, source, motivation, consent_data, consent_image, region, date_naissance)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
       RETURNING id`,
      [
        d.prenom,
        d.nom,
        d.telephone,
        trancheDepuisAge(ageDepuis(d.dateNaissance)), // tranche calculée, jamais saisie
        d.ville,
        d.statut,
        d.activite,
        d.interets,
        d.source,
        d.motivation,
        d.consentData,
        d.consentImage,
        d.region,
        d.dateNaissance,
      ],
    );
    const id = Number(rows[0].id);
    // Prévient les téléphones du bureau, après avoir répondu (l'inscrite n'attend pas).
    after(() => annoncerInscription({ id, prenom: d.prenom, ville: d.ville }));
    return NextResponse.json({ ok: true, id });
  } catch (err) {
    if (err?.code === "23505") {
      return NextResponse.json(
        { ok: false, field: "telephone", error: "Ce numéro est déjà inscrit chez Elles." },
        { status: 409 },
      );
    }
    console.error("[adhesion]", err);
    return NextResponse.json(
      { ok: false, error: "Erreur serveur, réessayez dans un instant." },
      { status: 500 },
    );
  }
}
