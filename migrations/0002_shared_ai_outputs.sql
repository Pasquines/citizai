CREATE TABLE IF NOT EXISTS shared_ai_outputs (
  cache_key varchar(64) PRIMARY KEY,
  scope text NOT NULL,
  entity_key text NOT NULL,
  content_hash varchar(64) NOT NULL,
  language text NOT NULL,
  payload jsonb,
  expires_at timestamptz,
  lease_owner text,
  lease_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_shared_ai_outputs_expiry
  ON shared_ai_outputs (expires_at);
