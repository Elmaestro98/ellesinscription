-- Schéma de la base Elles. Peut être relancé sans risque.

DO $$
BEGIN
  CREATE TYPE etat_membre AS ENUM ('nouvelle', 'contactee', 'validee', 'refusee');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END
$$;

CREATE TABLE IF NOT EXISTS members (
  id            bigserial PRIMARY KEY,
  prenom        text        NOT NULL,
  nom           text        NOT NULL,
  telephone     text        NOT NULL UNIQUE,  -- Sénégal : 9 chiffres sans indicatif ; étranger : "+" et indicatif
  tranche_age   text        NOT NULL,
  ville         text        NOT NULL,
  region        text,                         -- ajoutée après coup : vide pour les premières membres
  date_naissance date,                        -- ajoutée après coup : vide pour les premières membres
  statut        text        NOT NULL,
  activite      text,
  interets      text[]      NOT NULL DEFAULT '{}',
  source        text,
  motivation    text,
  consent_data  boolean     NOT NULL,
  consent_image boolean     NOT NULL DEFAULT false,
  etat          etat_membre NOT NULL DEFAULT 'nouvelle',
  notes         text,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS members_created_at_idx ON members (created_at DESC);
CREATE INDEX IF NOT EXISTS members_etat_idx ON members (etat);

-- Appareils abonnés aux notifications push (nouvelles inscriptions)
CREATE TABLE IF NOT EXISTS push_abonnements (
  id          bigserial   PRIMARY KEY,
  endpoint    text        NOT NULL UNIQUE,
  p256dh      text        NOT NULL,
  auth        text        NOT NULL,
  appareil    text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- Colonne ajoutée après la création de la table
ALTER TABLE members ADD COLUMN IF NOT EXISTS region text;
ALTER TABLE members ADD COLUMN IF NOT EXISTS date_naissance date;

-- ===== Élections des commissions =====
-- (Ces tables sont aussi créées automatiquement par le site : voir src/lib/vote.js)

-- Étape de l'élection de chaque commission (une commission absente est aux candidatures)
CREATE TABLE IF NOT EXISTS vote_commissions (
  slug        text        PRIMARY KEY,
  etape       text        NOT NULL DEFAULT 'candidatures'
              CHECK (etape IN ('candidatures', 'vote', 'cloture', 'resultats')),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- Une membre se présente à une commission ; le bureau valide avant le vote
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

-- Un seul vote par membre et par commission (clé primaire)
CREATE TABLE IF NOT EXISTS vote_bulletins (
  commission     text        NOT NULL,
  member_id      bigint      NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  candidature_id bigint      NOT NULL REFERENCES vote_candidatures(id) ON DELETE CASCADE,
  created_at     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (commission, member_id)
);

-- Membres de chaque commission (sans être candidate à la présidence).
-- Les candidates à la présidence n'y sont pas ajoutées : seule l'élue doit en faire partie
-- (le bureau l'ajoute depuis l'admin à la fin du vote).
CREATE TABLE IF NOT EXISTS commission_membres (
  commission  text        NOT NULL,
  member_id   bigint      NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (commission, member_id)
);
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

-- Photo des candidates à la présidence (obligatoire depuis l'ajout de cette colonne).
-- Réduite par le téléphone avant l'envoi : environ 50 Ko, au format JPEG.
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
