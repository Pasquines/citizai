CREATE TABLE IF NOT EXISTS legislative_records (
  id text PRIMARY KEY,
  jurisdiction text NOT NULL,
  source_url text NOT NULL,
  fetched_at timestamptz NOT NULL,
  payload jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS legislative_records_jurisdiction ON legislative_records (jurisdiction);
CREATE TABLE IF NOT EXISTS legislative_sessions (
  id text PRIMARY KEY,
  payload jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS legislative_imports (
  id text PRIMARY KEY,
  last_success_at timestamptz,
  last_attempt_at timestamptz NOT NULL,
  error text,
  coverage text
);
