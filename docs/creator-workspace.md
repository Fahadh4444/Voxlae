# Single creator workspace

Voxlae now has one customer account type. The existing `INFLUENCER` identifier remains internal for API and database compatibility; the product no longer asks people to choose or switch account types. Admin access remains controlled by `ADMIN_EMAILS`.

Email verification, password login, Google login and invitation acceptance all assign the creator workspace before issuing a session. New profiles start with `INCOMPLETE` setup. Completed creator setup remains `ACTIVE`. `/select-role` redirects to `/influencer/dashboard`, where a standalone introduction collects a prefilled name and content category, with an Other option for custom categories. Social connections happen inside the workspace afterward.

V49 backfills the creator role and active workspace for existing users. Legacy roles and profile records are retained. Legacy session claims are upgraded by `/api/auth/me` and refresh, and the client adopts the replacement access token. Retired account types cannot be self-assigned or used to access role-protected legacy workspaces.

## Local validation

Use local PostgreSQL and start the app on `http://localhost:3000` with local open access mode, then run:

```sh
pnpm db:migrate
node --env-file=.env.local scripts/test-creator-auth.mjs
```

The integration check uses isolated `.invalid` test accounts, does not send email, and cleans up its fixtures. It covers migration preservation, new/existing account setup states, session upgrades, refresh, email verification, legacy invitations, authorization and the old role-selection URL.

## Google sign-in

Keep the local origin consistent with the Google OAuth client's Authorized JavaScript origins. Scheme, hostname and port must match. `http://localhost:3000` and `http://localhost:3001` are different origins. See [Google's client setup guide](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid).

Apply V49 to production through the normal deployment migration process; the local migration command above reads `.env.local`.
