# Hosting checklist

Migrations and deploys are Isa's steps. Nothing in the repo runs them on its own.
Commands and server setup are in [DEPLOY.md](DEPLOY.md); every setting is
explained in [CONFIG.md](CONFIG.md).

## Order

1. Back up the database.
2. Apply the migrations with `deploy/migrate.sh` (`status`, then `apply`, then
   `verify`). The backend needs them before it starts.
3. Deploy the backend and check `GET /health`.
4. Release the app. **The backend always goes before the app**: analytics
   rejects a whole batch that holds an event name the server does not know.

## Environment variables

Names only, from `backend/.env.example`. Set the values in the host's
environment, never in the repo.

The server does not start without these:

- `DATABASE_URL`
- `CLERK_SECRET_KEY`
- `LUME_BASE_URL` (in production: a public https address)

Set these in production:

- `CLERK_WEBHOOK_SECRET`
- `CLERK_ISSUER`
- `REVENUECAT_WEBHOOK_AUTH`
- `GEMINI_API_KEY`
- `LUME_GEMINI_SCAN_MODEL`
- `INTEGRATION_ENCRYPTION_KEY`
- `LUME_TIMEZONE`

Optional:

- `PORT`
- `LUME_DB_MAX_CONNS`
- `LUME_DB_MAX_CONN_IDLE_SECONDS`
- `LUME_DB_MAX_CONN_LIFETIME_SECONDS`
- `LLM_PROVIDER`
- `GEMINI_MODEL`
- `ANTHROPIC_API_KEY` (only with `LLM_PROVIDER=claude`)
- `LUME_AI_CACHE_SECONDS`
- `LUME_AI_DAILY_LIMIT`
- `USDA_API_KEY`
- `STRAVA_CLIENT_ID`
- `STRAVA_CLIENT_SECRET`
- `WHOOP_CLIENT_ID`
- `WHOOP_CLIENT_SECRET`

## After each deploy

- [ ] `GET /health` answers 200 and its `revision` is the commit you deployed.
- [ ] The first startup log lines show no `config warning` you did not expect.
- [ ] `./deploy/migrate.sh verify` passes.
