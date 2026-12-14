-- =====================================================================
-- 0002_expression_of_interest.sql — the hero's expression-of-interest form
--
-- Only matters where this site keeps its own copy of enquiries
-- (DATABASE_URL set). Without a database the form goes straight to the
-- Lead Desk and nothing here is used.
--
-- Allows the new `expression-of-interest` source and adds the three answers
-- the other forms do not ask for. The budget goes in `budget_band`.
-- Apply before deploying the form to a site that has a database.
-- =====================================================================

ALTER TABLE leads DROP CONSTRAINT IF EXISTS leads_source_check;
ALTER TABLE leads ADD CONSTRAINT leads_source_check CHECK (
  source IN ('private-circle','golden-visa-inquiry','contact','investment-readiness','expression-of-interest')
);

ALTER TABLE leads ADD COLUMN IF NOT EXISTS project      TEXT;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS uae_resident BOOLEAN;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS nationality  TEXT;
