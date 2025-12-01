-- Optional: for UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Source enum matching the frontend type
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'gst_record_source') THEN
    CREATE TYPE gst_record_source AS ENUM ('DATABASE', 'AI_GENERATED');
  END IF;
END$$;

-- Main table for GST records
CREATE TABLE IF NOT EXISTS gst_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Search term used in the app
  term TEXT NOT NULL,

  -- Classification from GST law
  hsn VARCHAR(50) NOT NULL,
  rate VARCHAR(50) NOT NULL,
  description TEXT NOT NULL,
  reasoning TEXT NOT NULL,

  -- Source (database / AI)
  source gst_record_source NOT NULL,

  -- Frontend stores timestamp as ms since epoch
  timestamp_ms BIGINT NOT NULL,

  -- Confidence & metadata
  certainty_score NUMERIC(5,2),
  source_citation TEXT,
  effective_date DATE,

  -- Ambiguity logic
  is_ambiguous BOOLEAN NOT NULL DEFAULT FALSE,
  clarifying_question TEXT,
  options TEXT[],

  -- Book-keeping
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Related possibilities (alternative classifications)
CREATE TABLE IF NOT EXISTS gst_related_possibilities (
  id BIGSERIAL PRIMARY KEY,
  gst_record_id UUID REFERENCES gst_records(id) ON DELETE CASCADE,

  name TEXT,
  hsn VARCHAR(50),
  rate VARCHAR(50),
  certainty_score NUMERIC(5,2),

  term TEXT,
  clarifying_question TEXT,
  options TEXT[]
);


-- Helpful indexes for querying
CREATE INDEX IF NOT EXISTS idx_gst_records_term_ci
  ON gst_records (LOWER(term));

CREATE INDEX IF NOT EXISTS idx_gst_records_hsn
  ON gst_records (hsn);
