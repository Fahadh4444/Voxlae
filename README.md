# Voxlae

A creator workspace with a customizable public Store and Instagram DM automation. Read [PROJECT_MEMORY.md](PROJECT_MEMORY.md) for current scope and [AGENTS.md](AGENTS.md) before changing the project. Payments, paid entitlements, native checkout and bookings remain pending product decisions.

## Local setup

Use Node.js 22.9+ and pnpm 9.15.4 (the version in `package.json`), local PostgreSQL, and the Flyway CLI. Install dependencies with `pnpm install --frozen-lockfile`.

Create `.env.local` using these settings; keep credentials out of Git:

- `DATABASE_URL`: your **local** PostgreSQL connection URL. Local integration checks reject remote hosts.
- `JWT_SECRET`: a randomly generated secret of at least 32 bytes.
- `NEXT_PUBLIC_API_BASE_URL=/api`: same-origin API requests.
- `NEXT_PUBLIC_SITE_URL=http://localhost:3000`: match your local origin.
- `ACCESS_MODE=open` and `OTP_DEV_MODE=true`: local development/test settings. Never enable OTP echoing in a public production environment.
- `NEXT_PUBLIC_FEATURE_AUTOMATIONS`: preserve your intended local feature setting. No social connection is needed for the automated checks below.

Google sign-in and email delivery need their separate provider configuration for real integration testing. The security regression script mocks those outbound calls.

Apply migrations **after confirming the database is local**, then start the app:

```sh
pnpm db:info
pnpm db:migrate
pnpm dev
```

Open [localhost:3000](http://localhost:3000). To use another port:

```sh
pnpm dev --port 3001
```

Update `NEXT_PUBLIC_SITE_URL` to that origin and restart the server. Google authorized JavaScript origins must include the exact hostname and port; `localhost` and `127.0.0.1` are different origins.

## Verification

```sh
pnpm check
pnpm build
```

`check` runs generated Next route types, TypeScript, ESLint and deterministic Store editor checks. Existing lint warnings are reported; errors fail the command.

With local migrations installed and a local app running:

```sh
pnpm test:integration
```

This runs auth security, creator authentication, Store persistence/publication/SEO and activation checks. They create temporary fixtures and clean them up. The auth security checks use real local PostgreSQL and mock outbound mail/Google. They never send Instagram messages. To test another local port, set `TEST_BASE_URL` to its origin.

GitHub Actions runs the same checks against a disposable PostgreSQL 17 service and a local production server. It does not deploy. Flyway owns migrations; never use `drizzle-kit generate` to change this schema.

## Reliability and measurement

See [reliability and activation details](docs/reliability-and-activation.md) for challenge-bound signup, session revocation, incomplete-draft recovery, image budgets, funnel definitions and rollout requirements. `/admin/activation` shows account-cohort activation to server-authorized admins.

Production migrations and deployment require a separate founder request. Local checks do not establish real Google/email/Meta delivery or physical-device behavior.
