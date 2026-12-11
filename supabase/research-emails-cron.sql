-- Run once in the SQL editor after deploying `research-emails` (not a migration: it embeds a secret).
-- Replace <PROJECT_REF> and <RESEARCH_EMAILS_CRON_SECRET>.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'research-emails-daily',
  '0 13 * * *',
  $$
  select net.http_post(
    url := 'https://<PROJECT_REF>.supabase.co/functions/v1/research-emails',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', '<RESEARCH_EMAILS_CRON_SECRET>'),
    body := '{}'::jsonb
  );
  $$
);
