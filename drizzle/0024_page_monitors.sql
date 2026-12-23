-- Page monitoring (/dashboard/monitoring). Additive; apply explicitly like 0022, and before deploying
-- the code: the auditor's History reads page_monitor_events to leave monitoring's audits out.

CREATE TABLE IF NOT EXISTS page_monitors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  url text NOT NULL,
  page_key text NOT NULL,
  -- The most often a full audit may run: weekly or daily.
  cadence text NOT NULL DEFAULT 'weekly' CHECK (cadence IN ('weekly', 'daily')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused')),
  pause_reason text,
  -- Hashes of the page at the last light check, and what has changed since the last full audit.
  fingerprint jsonb,
  changed jsonb NOT NULL DEFAULT '[]'::jsonb,
  -- Rules already failing or already reported, so nobody is told twice.
  known_rules jsonb NOT NULL DEFAULT '[]'::jsonb,
  -- New problems waiting for their second look.
  pending jsonb,
  failures integer NOT NULL DEFAULT 0,
  last_problem text,
  -- What is keeping our bot out, when the last check failed for that: robots or firewall.
  blocked_by text,
  last_checked_at timestamp,
  last_audit_id uuid REFERENCES url_accessibility_audits(id) ON DELETE SET NULL,
  last_audit_at timestamp,
  -- The owner pressed "Audit now". Cleared by the audit.
  audit_requested_at timestamp,
  next_check_at timestamp NOT NULL DEFAULT now(),
  -- Held by the job that is working on this row.
  locked_until timestamp,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS page_monitors_user_page_idx ON page_monitors (user_id, page_key);
CREATE INDEX IF NOT EXISTS page_monitors_due_idx ON page_monitors (next_check_at) WHERE status = 'active';

-- What happened, for the page's own timeline. Quiet days are not written down.
CREATE TABLE IF NOT EXISTS page_monitor_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  monitor_id uuid NOT NULL REFERENCES page_monitors(id) ON DELETE CASCADE,
  kind text NOT NULL,
  detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  audit_id uuid REFERENCES url_accessibility_audits(id) ON DELETE SET NULL,
  created_at timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS page_monitor_events_monitor_idx ON page_monitor_events (monitor_id, created_at);
CREATE INDEX IF NOT EXISTS page_monitor_events_audit_idx ON page_monitor_events (audit_id);

-- Only the server reads these. With no policies, Supabase's public API can see neither.
ALTER TABLE page_monitors ENABLE ROW LEVEL SECURITY;
ALTER TABLE page_monitor_events ENABLE ROW LEVEL SECURITY;
