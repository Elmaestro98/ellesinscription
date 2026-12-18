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
