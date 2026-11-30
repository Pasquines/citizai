ALTER TABLE civic_events ADD COLUMN IF NOT EXISTS jurisdiction text;
ALTER TABLE civic_events ADD COLUMN IF NOT EXISTS source_id varchar;
CREATE INDEX IF NOT EXISTS idx_civic_events_source_id ON civic_events (source_id);
CREATE TABLE IF NOT EXISTS calendar_sources (
  id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id varchar NOT NULL,
  title text NOT NULL,
  url text,
  kind text NOT NULL,
  jurisdiction text,
  event_count integer NOT NULL DEFAULT 0,
  last_fetched_at timestamp,
  last_error text,
  created_at timestamp DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_calendar_sources_user_id ON calendar_sources (user_id);
