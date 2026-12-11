-- Client invoices, created and tracked in Admin > Invoices. Additive; apply explicitly like 0022.
-- Firm, tax and bank details live in invoice_profile (one row), never in the repository.
CREATE TABLE IF NOT EXISTS invoice_profile (
  id text PRIMARY KEY DEFAULT 'default',
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  number text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'draft',
  currency text NOT NULL DEFAULT 'USD',
  issued_on date NOT NULL,
  due_on date NOT NULL,
  period text NOT NULL DEFAULT '',
  reference text NOT NULL DEFAULT '',
  client jsonb NOT NULL,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  notes text NOT NULL DEFAULT '',
  issuer jsonb NOT NULL DEFAULT '{}'::jsonb,
  total numeric(12,2) NOT NULL DEFAULT 0,
  amount_paid numeric(12,2) NOT NULL DEFAULT 0,
  payments jsonb NOT NULL DEFAULT '[]'::jsonb,
  history jsonb NOT NULL DEFAULT '[]'::jsonb,
  sent_at timestamp,
  paid_at timestamp,
  voided_at timestamp,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS invoices_status_idx ON invoices (status, due_on);
CREATE INDEX IF NOT EXISTS invoices_issued_idx ON invoices (issued_on);
