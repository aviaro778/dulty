# Dulty

Hebrew-first, RTL, mobile-first PWA for people 40+ who want to get more out of AI: a routing chat, an image studio and a weekly update of 3 tools.

React + Vite + Tailwind 4 in front, Supabase (Auth, Postgres, Storage, Edge Functions) behind.

## Run

```sh
npm install
npm run dev
```

Without Supabase settings the app runs in **demo mode**: everything works in the browser, answers are rule-based, and images are drawn placeholders. A "מצב הדגמה" tag shows on the welcome and home screens. **A production build without the two variables below is also a demo.**

## Connect the real backend

1. Create a Supabase project and copy `.env.example` to `.env.local` with `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
2. Schema and sample data: `npx supabase link`, then `npx supabase db push --include-seed`.
3. Function secrets: fill in `supabase/functions/.env.example` values and run `npx supabase secrets set --env-file <file>`.
4. Deploy: `npx supabase functions deploy`.
5. In the Supabase dashboard enable Google and Phone sign-in, and set the site URL. If you use `supabase config push` instead, first remove `test_otp` from `supabase/config.jsonc`: it holds fixed codes for local testing.
6. Schedules (stale refunds, renewals, optional model sync): `supabase/cron.sql`.

`IMAGE_API_ENDPOINT` is `https://fal.run` or `https://api.replicate.com/v1`; the code adapts to either.

## Hosting

`.github/workflows/deploy.yml` tests, builds and publishes the app to GitHub Pages on every push to the default branch: https://aviaro778.github.io/dulty/. Turn it on once under Settings > Pages > Source: GitHub Actions. The build uses the hosted Supabase project (`usebdmhckwxmuqtujwiu`), so it is never a demo.

Database and function changes are not deployed by the workflow. Run `npx supabase db push` and `npx supabase functions deploy`.

To host at the root of a domain instead, drop `BASE_PATH` from the workflow.

## Manage content (Supabase table editor)

| Task | Where |
| --- | --- |
| Approve a tool | `tools.status` = `approved` |
| Approve or swap a text or image model | `models`: one row per model; exactly one `is_default` per category, and it must be `approved` |
| Price of an image in credits | `models.credits_charged` (per image) |
| Publish a weekly update | `weekly_updates`: Sunday's date, at least 3 slugs, `approved`. Each user sees the 3 that suit them best |
| Make someone an admin (API access to the three tables above) | `auth.users.raw_app_meta_data` → `{"role":"admin"}` |

The sample catalog lives in `supabase/seed/tools.json`; run `npm run seed:build` after editing it. The same file feeds demo mode.

## How credits work

Every change is a row in `credit_ledger`, written only by server functions that lock the user's profile. `begin_generation` charges first; `finish_generation` returns credits for each image that did not arrive; `refund_stale_generations` covers functions that died midway. The payment webhook, once there is a provider, should call `add_credits(user, 50, 'pack', null, <payment id>)`; repeating the same payment id is safe.

## Test

```sh
npm test                      # logic and design rules
npm run build                 # types and production build

# Backend, on a real local Supabase (needs Docker)
cp supabase/.env.example supabase/.env
cp supabase/tests/functions.env supabase/functions/.env
npx supabase start
npm run test:backend
```

## Code map

- `src/styles/tokens.css` design tokens; `app.css` maps them to Tailwind and removes every other color
- `src/components/ui` components, `src/routes` screens
- `src/lib/api` one interface, two backends: `live.ts` and `demo.ts`
- `src/lib/t.ts` `t(m, f, n)` for gendered Hebrew
- `supabase/functions/_shared/catalog.ts` tool matching and answer checks, shared by app and server
