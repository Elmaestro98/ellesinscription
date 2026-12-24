// Élections des commissions : accès à la base (côté serveur uniquement).
import { query } from "./db";
import { COMMISSIONS, ETAPE_DEPART, estEtape } from "./commissions";

// Crée les tables du vote si elles n'existent pas encore (une seule fois par démarrage).
// Même contenu que dans sql/schema.sql.
let tablesPretes = null;
export function assurerTablesVote() {
  tablesPretes ??= query(`
    CREATE TABLE IF NOT EXISTS vote_commissions (
      slug        text        PRIMARY KEY,
      etape       text        NOT NULL DEFAULT 'candidatures'
                  CHECK (etape IN ('candidatures', 'vote', 'cloture', 'resultats')),
      updated_at  timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS vote_candidatures (
      id           bigserial   PRIMARY KEY,
      commission   text        NOT NULL,
      member_id    bigint      NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      presentation text        NOT NULL,
      statut       text        NOT NULL DEFAULT 'en_attente'
                   CHECK (statut IN ('en_attente', 'validee', 'refusee')),
      created_at   timestamptz NOT NULL DEFAULT now(),
      UNIQUE (commission, member_id)
    );
    CREATE TABLE IF NOT EXISTS vote_bulletins (
      commission     text        NOT NULL,
      member_id      bigint      NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      candidature_id bigint      NOT NULL REFERENCES vote_candidatures(id) ON DELETE CASCADE,
      created_at     timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (commission, member_id)
    );
    CREATE TABLE IF NOT EXISTS commission_membres (
      commission  text        NOT NULL,
      member_id   bigint      NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      created_at  timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (commission, member_id)
    );
    ALTER TABLE vote_candidatures ADD COLUMN IF NOT EXISTS photo bytea;
    ALTER TABLE vote_candidatures ADD COLUMN IF NOT EXISTS photo_type text;
    -- Une seule candidature à la présidence par membre (une candidature refusée ne compte pas).
    -- La règle n'est posée que s'il n'y a pas déjà de doublon : on ne supprime jamais une
    -- candidature automatiquement. Le site vérifie de toute façon avant d'enregistrer.
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM vote_candidatures WHERE statut <> 'refusee'
         GROUP BY member_id HAVING count(*) > 1
      ) THEN
        CREATE UNIQUE INDEX IF NOT EXISTS vote_candidatures_une_seule
          ON vote_candidatures (member_id) WHERE statut <> 'refusee';
      END IF;
    END $$;
    -- Une membre ne fait partie que d'une seule commission. S'il existait des doublons
    -- (avant cette règle), on garde la commission rejointe en premier.
    DELETE FROM commission_membres a USING commission_membres b
     WHERE a.member_id = b.member_id
       AND (a.created_at, a.commission) > (b.created_at, b.commission);
    CREATE UNIQUE INDEX IF NOT EXISTS commission_membres_une_seule ON commission_membres (member_id);
    -- Une commission compte au plus 5 membres (les candidates n'y comptent pas). La base le vérifie
    -- elle-même, une inscription à la fois : la limite tient même si deux membres
    -- s'inscrivent au même instant. Le nombre 5 est aussi dans src/lib/commissions.js.
    CREATE OR REPLACE FUNCTION commission_membres_limite() RETURNS trigger AS $$
    BEGIN
      -- Déjà dans une commission : pas une nouvelle place, le doublon est refusé ensuite.
      IF EXISTS (SELECT 1 FROM commission_membres WHERE member_id = NEW.member_id) THEN
        RETURN NEW;
      END IF;
      PERFORM pg_advisory_xact_lock(hashtext('commission_membres:' || NEW.commission));
      IF (SELECT count(*) FROM commission_membres WHERE commission = NEW.commission) >= 5 THEN
        RAISE EXCEPTION 'commission complete' USING ERRCODE = 'EL005';
      END IF;
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
    CREATE OR REPLACE TRIGGER commission_membres_limite
      BEFORE INSERT ON commission_membres
      FOR EACH ROW EXECUTE FUNCTION commission_membres_limite();
  `).catch((e) => {
    tablesPretes = null;
    throw e;
  });
  return tablesPretes;
}

/** Étape de chaque commission : { slug: etape }. Une commission jamais réglée est aux candidatures. */
export async function etapesCommissions() {
  await assurerTablesVote();
  const { rows } = await query("SELECT slug, etape FROM vote_commissions");
  const etapes = Object.fromEntries(COMMISSIONS.map((c) => [c.slug, ETAPE_DEPART]));
  for (const r of rows) if (r.slug in etapes && estEtape(r.etape)) etapes[r.slug] = r.etape;
  return etapes;
}

export async function etapeCommission(slug) {
  return (await etapesCommissions())[slug] ?? ETAPE_DEPART;
}

/** Membre du club à partir de son numéro (déjà normalisé). Les fiches refusées n'ont pas le droit de voter. */
export async function membreParTelephone(telephone) {
  const { rows } = await query(
    "SELECT id, prenom, nom FROM members WHERE telephone = $1 AND etat <> 'refusee'",
    [telephone],
  );
  return rows[0] || null;
}

/** Candidates validées d'une commission (ce que voient les votantes : prénom, nom, présentation). */
export async function candidatesValidees(slug) {
  await assurerTablesVote();
  const { rows } = await query(
    `SELECT c.id, m.prenom, m.nom, c.presentation, (c.photo IS NOT NULL) AS a_photo
       FROM vote_candidatures c JOIN members m ON m.id = c.member_id
      WHERE c.commission = $1 AND c.statut = 'validee'
      ORDER BY m.prenom, m.nom`,
    [slug],
  );
  return rows.map((r) => ({ ...r, id: String(r.id) }));
}

/** Nombre de membres de chaque commission : { slug: nombre }. Seul le nombre est public, jamais les noms. */
export async function comptesMembres() {
  await assurerTablesVote();
  const { rows } = await query("SELECT commission, count(*)::int AS n FROM commission_membres GROUP BY commission");
  const comptes = Object.fromEntries(COMMISSIONS.map((c) => [c.slug, 0]));
  for (const r of rows) if (r.commission in comptes) comptes[r.commission] = r.n;
  return comptes;
}

/** Résultats d'une commission : voix par candidate validée, de la plus élue à la moins élue. */
export async function resultats(slug) {
  await assurerTablesVote();
  const { rows } = await query(
    `SELECT c.id, m.prenom, m.nom, (c.photo IS NOT NULL) AS a_photo, count(b.member_id)::int AS voix
       FROM vote_candidatures c
       JOIN members m ON m.id = c.member_id
       LEFT JOIN vote_bulletins b ON b.candidature_id = c.id
      WHERE c.commission = $1 AND c.statut = 'validee'
      GROUP BY c.id, m.prenom, m.nom
      ORDER BY voix DESC, m.prenom, m.nom`,
    [slug],
  );
  const total = rows.reduce((s, r) => s + r.voix, 0);
  const max = rows[0]?.voix ?? 0;
  return {
    total,
    lignes: rows.map((r) => ({
      id: String(r.id),
      prenom: r.prenom,
      nom: r.nom,
      a_photo: r.a_photo,
      voix: r.voix,
      pourcent: total ? Math.round((r.voix / total) * 100) : 0,
      elue: max > 0 && r.voix === max, // en cas d'égalité, plusieurs candidates sont en tête
    })),
  };
}

/** Adresse de la photo d'une candidate. */
export function lienPhoto(id) {
  return `/vote/photo/${id}`;
}

/**
 * Résumé public de chaque commission, pour la page /vote :
 * { slug: { candidates: candidates validées, votes: votes reçus, elues: ["Prénom Nom"] } }.
 * Le nom de l'élue n'est donné que si le bureau a publié les résultats.
 */
export async function resumesCommissions(etapes) {
  await assurerTablesVote();
  const { rows } = await query(
    "SELECT commission, count(*)::int AS n FROM vote_candidatures WHERE statut = 'validee' GROUP BY commission",
  );
  const resumes = Object.fromEntries(COMMISSIONS.map((c) => [c.slug, { candidates: 0, votes: 0, elues: [] }]));
  for (const r of rows) if (r.commission in resumes) resumes[r.commission].candidates = r.n;

  // Nombre de votes reçus (la participation, jamais qui est en tête).
  const bulletins = await query("SELECT commission, count(*)::int AS n FROM vote_bulletins GROUP BY commission");
  for (const r of bulletins.rows) if (r.commission in resumes) resumes[r.commission].votes = r.n;

  const publiees = COMMISSIONS.filter((c) => etapes[c.slug] === "resultats");
  const res = await Promise.all(publiees.map((c) => resultats(c.slug)));
  publiees.forEach((c, i) => {
    resumes[c.slug].elues = res[i].lignes.filter((l) => l.elue).map((l) => `${l.prenom} ${l.nom}`);
  });
  return resumes;
}

/** Nombre de membres qui peuvent voter (toutes les inscrites, sauf les inscriptions refusées). */
export async function nombreElectrices() {
  const { rows } = await query("SELECT count(*)::int AS n FROM members WHERE etat <> 'refusee'");
  return rows[0]?.n ?? 0;
}
