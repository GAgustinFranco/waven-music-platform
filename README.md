# Waven

A music streaming web app built as a portfolio MVP: Google or email sign-in, a catalog of Creative Commons music, a full player with a queue, playlists, liked songs, search, listening history, an admin panel and a Premium plan paid through the Mercado Pago sandbox.

**Live demo:** <https://waven-opal.vercel.app> · **API docs:** <https://waven-opal.vercel.app/api/docs>

> **The first visit can take about a minute.** The demo API runs on Render's free plan, which puts it to sleep after 15 minutes without traffic. The next request wakes it up; the web shows "Waking up the server…" meanwhile and continues on its own once the API answers.

## Features

- Sign in with Google or with email and password; the session uses a short-lived JWT plus a rotating, httpOnly refresh cookie.
- Catalog of artists, albums and tracks, seeded from [Jamendo](https://www.jamendo.com) (Creative Commons, with license and attribution on every track).
- Authenticated streaming with HTTP Range: the API signs a short-lived URL and redirects to the bucket.
- Player with queue, shuffle, repeat, volume, keyboard shortcuts, Media Session and an audio visualizer.
- Playlists, Liked Songs, search with typo tolerance and listening history.
- Free and Premium plans with a Mercado Pago subscription (sandbox), verified and deduplicated webhooks.
- Admin panel: catalog uploads (transcoded with ffmpeg), users, subscriptions and stats.
- English and Spanish UI, WCAG AA, `prefers-reduced-motion` respected.

## Stack

| | |
|---|---|
| Web (`apps/web`) | Next.js (App Router), Tailwind + shadcn/ui, TanStack Query, Zustand, a typed `openapi-fetch` client |
| API (`apps/api`) | NestJS (ESM), TypeORM + PostgreSQL, Passport (Google + JWT), Swagger, pino, ffmpeg, sharp |
| Infrastructure | Vercel (web), Render (API), Neon (Postgres), Cloudflare R2 (media) — all on free plans |
| Quality | Strict TypeScript, ESLint, Prettier, Vitest, supertest, Playwright, GitHub Actions |

## Architecture

```mermaid
flowchart LR
  B[Browser] -->|"pages and /api/*"| W[Next.js on Vercel]
  W -->|"rewrite /api/* (proxy)"| A[NestJS API on Render]
  A --> P[(Postgres on Neon)]
  A --> R[(Cloudflare R2)]
  B -. "audio: 302 to a presigned URL" .-> R
  B -. "covers: public bucket URL" .-> R
  MP[Mercado Pago] -->|signed webhook| W
  G[Google OAuth] <--> A
```

The browser only talks to the web's origin: `/api/*` is proxied to the API, so the refresh cookie is first-party and no credentialed CORS is needed. Audio never goes through Vercel. More in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/SPEC.md](docs/SPEC.md) and [docs/ROADMAP.md](docs/ROADMAP.md).

## Run it locally

Requirements: Node 24, pnpm (`corepack enable`) and Docker.

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
pnpm db:up
pnpm -F api migration:run
pnpm dev
```

Open <http://localhost:3000> and create an account with email and password. The API listens on port 4000 and Swagger is at <http://localhost:4000/docs>.

- **Music:** add a free `JAMENDO_CLIENT_ID` from the [Jamendo developer portal](https://devportal.jamendo.com) to `apps/api/.env` and run `pnpm seed` (300 tracks by default, `SEED_TRACK_COUNT` changes it). To try your own MP3s locally, run `pnpm -F api catalog:import <folder>`; those files must never be deployed.
- **Google sign-in:** replace the `GOOGLE_*` placeholders (see the comments in `apps/api/.env.example`).
- **Admin:** put your email in `ADMIN_EMAILS` and sign in again.
- **Ports in use?** Set `DB_PORT` / `DB_TEST_PORT` in a root `.env` (see `.env.example`) and update `DATABASE_URL`.

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Web on :3000 and API on :4000 (the web proxies `/api`) |
| `pnpm db:up` / `pnpm db:down` | Start or stop Postgres (dev and test) |
| `pnpm -F api migration:generate src/database/migrations/<Name>` | Generate a migration from the entities |
| `pnpm -F api migration:run` | Apply the migrations |
| `pnpm seed` | Import Creative Commons music from Jamendo |
| `pnpm openapi` | Export `openapi.json` and regenerate the web client types |
| `pnpm lint` · `pnpm typecheck` · `pnpm format:check` | Static checks |
| `pnpm test` | Unit tests (API and web) |
| `pnpm -F api test:e2e` | API end-to-end tests against the test database |
| `pnpm -F web e2e` | Playwright: builds both apps and runs the main journey (`pnpm -F web exec playwright install chromium` once first) |

## Deployment

Everything runs on free plans, and nothing needs to be reactivated by hand. Deploy in this order, because each service needs the URL of the previous one. Placeholders: `<web>` is your Vercel URL (`https://waven-xyz.vercel.app`) and `<api>` is your Render URL (`https://waven-api.onrender.com`). Never commit any of these values.

### 1. Database: Neon

1. Create a project at [neon.tech](https://neon.tech), Postgres 16 or later, in **AWS US West 2 (Oregon)**, next to the Render region.
2. Copy the **direct** connection string (not the pooled one), ending in `?sslmode=require`. It is `DATABASE_URL`.

Neon suspends the database when idle and resumes it in about a second, so it adds almost nothing to a cold start. Migrations run when the API starts.

### 2. Media: Cloudflare R2

1. In the Cloudflare dashboard, open **R2** and create a bucket, e.g. `waven-media`. It is `S3_BUCKET`.
2. Bucket → **Settings → Public access → R2.dev subdomain → Allow**. The `https://pub-….r2.dev` URL is `MEDIA_PUBLIC_URL`. Covers are served from there; audio keys are random UUIDs and are only handed out inside short-lived signed URLs.
3. Bucket → **Settings → CORS policy**, so the player (which reads the audio with `crossOrigin` for the visualizer) can stream from the bucket:

   ```json
   [
     {
       "AllowedOrigins": ["<web>", "http://localhost:3000"],
       "AllowedMethods": ["GET", "HEAD"],
       "AllowedHeaders": ["Range"],
       "ExposeHeaders": ["Accept-Ranges", "Content-Length", "Content-Range"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```

4. **R2 → Manage API tokens → Create API token**, permission **Object Read & Write**, limited to the bucket. Copy the **Access Key ID** (`S3_ACCESS_KEY_ID`), the **Secret Access Key** (`S3_SECRET_ACCESS_KEY`) and the S3 endpoint `https://<account-id>.r2.cloudflarestorage.com` (`S3_ENDPOINT`).

### 3. Web: Vercel (first pass)

1. **Add New → Project**, import the GitHub repository.
2. **Root Directory:** `apps/web`. Vercel detects Next.js and pnpm (from the root lockfile).
3. Pick the project name now: it fixes `<web>`. The first deployment can fail or show the "can't reach" state; it is fixed in step 5.

### 4. API: Render

1. **New → Blueprint**, connect the repository. Render reads [`render.yaml`](render.yaml): a free Node web service in Oregon, built with pnpm, started with `pnpm -F api start:prod` (migrations, then the API), with `/health` as its health check.
2. Fill in the variables that `render.yaml` leaves empty:

   | Variable | Value |
   |---|---|
   | `DATABASE_URL` | Neon connection string |
   | `WEB_URL`, `CORS_ORIGINS`, `MP_PUBLIC_URL` | `<web>` |
   | `STREAM_BASE_URL` | `<web>/api` |
   | `GOOGLE_CALLBACK_URL` | `<web>/api/auth/google/callback` |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | from step 6 (a placeholder such as `pending` for now: the API refuses to start if they are empty) |
   | `ADMIN_EMAILS` | your email |
   | `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `MEDIA_PUBLIC_URL` | from R2 |
   | `MP_ACCESS_TOKEN`, `MP_PUBLIC_KEY`, `MP_WEBHOOK_SECRET`, `MP_TEST_PAYER_EMAIL` | from step 7 (Premium checkout answers 503 until they are set) |

   Paste every value without quotes or surrounding spaces: a stray space makes `DATABASE_URL` fail validation even though the migrations still run. `JWT_ACCESS_SECRET` and `STREAM_TOKEN_SECRET` are generated by Render. The API refuses to start in production with local storage, http URLs or the placeholder secrets from `.env.example`.
3. Wait for the deploy and open `<api>/health`: it should answer `{"status":"ok",…}`.

### 5. Web: point the proxy at the API

1. In Vercel → **Settings → Environment Variables**, add `API_PROXY_TARGET` = `<api>` for Production (and Preview if you use it).
2. **Deployments → Redeploy.** Next.js bakes the rewrite target in at **build** time, so changing this variable always needs a new build.

### 6. Google OAuth

In the [Google Cloud Console](https://console.cloud.google.com/apis/credentials), on the OAuth client (type "Web application"):

- **Authorized JavaScript origins:** `<web>`
- **Authorized redirect URIs:** `<web>/api/auth/google/callback`

To publish the app ("In production"), **Branding** needs the app name, a support email, the home page `<web>`, the privacy policy `<web>/privacy` and `<web host>` (e.g. `waven-xyz.vercel.app`) as an authorized domain; while it is in "Testing", only the listed test users can sign in. Copy the client id and secret to Render.

### 7. Mercado Pago (sandbox)

In [Your integrations](https://www.mercadopago.com.ar/developers/panel/app), signed in as the test seller, open the application (**Notifications → Webhooks** in its side menu):

- **Webhooks → URL (production mode):** `<web>/api/webhooks/mercadopago`, events **Payments**, **Order (Mercado Pago)** and **Plans and subscriptions**. The secret signature is `MP_WEBHOOK_SECRET`.
- In **Production credentials** of that same application, the access token is `MP_ACCESS_TOKEN` and the public key is `MP_PUBLIC_KEY` (both start with `APP_USR`; a test user's "production" credentials are still sandbox ones). The test buyer's email is `MP_TEST_PAYER_EMAIL`.
- After changing `PAYMENT_MODE` or any `MP_*` variable, Render redeploys the API; the web needs nothing.

With `PAYMENT_MODE=onetime` (the default in `render.yaml`, a 30-day pass) visitors pay without a Mercado Pago account. With `MP_PUBLIC_KEY` set, "Get Premium" opens Mercado Pago's card form inside the Premium page (charged through the Orders API), so phones never hand the payment over to the Mercado Pago app; without it, the page falls back to Checkout Pro in a new tab. Either way it walks visitors through the payment, prefills their email and DNI when it can, and shows Mercado Pago's public test card with copy buttons: Mastercard `5031 7557 3453 0604`, CVV `123`, expiry `11/30`, cardholder name `APRO` (approves the payment) and DNI `12345678`. It is a sandbox card, so no real money is charged. With `PAYMENT_MODE=preapproval` (a monthly subscription) the payer must sign in as the test buyer instead, and the page shows that note.

A webhook that arrives while the API sleeps waits for it to wake up (Vercel's proxy waits up to 120 s), and Mercado Pago retries failed notifications anyway.

### 8. Seed the catalog from your machine

The seed downloads from Jamendo, transcodes with your local ffmpeg and uploads straight to R2, so Render's 512 MB instance never does that work. Create `apps/api/.env.production` (gitignored, never commit it) with the same values as Render, plus the seed settings:

```bash
NODE_ENV=production
DATABASE_URL=<Neon connection string>
WEB_URL=<web>
STREAM_BASE_URL=<web>/api
STORAGE_DRIVER=s3
S3_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
S3_BUCKET=waven-media
S3_ACCESS_KEY_ID=…
S3_SECRET_ACCESS_KEY=…
MEDIA_PUBLIC_URL=https://pub-….r2.dev
GOOGLE_CLIENT_ID=unused-by-the-seed
GOOGLE_CLIENT_SECRET=unused-by-the-seed
JWT_ACCESS_SECRET=<any 32+ random characters>
STREAM_TOKEN_SECRET=<any 32+ random characters>
JAMENDO_CLIENT_ID=…
SEED_TRACK_COUNT=300
MEDIA_CONCURRENCY=4
```

Then run `pnpm -F api seed:prod`. It needs the schema, so deploy the API first. It prints a line every 10 tracks and takes about two hours for 300 at the default of two tracks at a time; `MEDIA_CONCURRENCY` sets how many your machine transcodes at once (Render keeps 1). You can stop it with `Ctrl+C` and run it again later: it skips the tracks that are already there. The values in this file win over the script's defaults, so change `SEED_TRACK_COUNT` here. 300 tracks in two qualities take about 3 GB of R2's free 10 GB. Only Creative Commons music from Jamendo goes to the deployment; `catalog:import` is for local files only.

The seed also stores each track's genres, tags and tempo for Explore. For a catalog seeded before that, run `pnpm -F api catalog:music-info:prod` once the new API (and its migration) is deployed: it only asks Jamendo for metadata, so it is quick and can be run again safely.

### Redeploying

- **Push to `main`:** Render rebuilds the API when `apps/api`, the lockfile or `render.yaml` change; Vercel rebuilds the web on every push. Migrations run when the new API starts.
- **Changed `API_PROXY_TARGET`?** Redeploy the web (step 5).
- **New environment variable?** Add it in the dashboard; Render restarts the service by itself.

### Why the first request after idle is slow

Render's free plan stops the API after 15 minutes without requests and starts it again on the next one, which takes about a minute. The demo deliberately lets it sleep (no keep-alive pinger), so the free hours stay available for other projects on the same Render account. Vercel's proxy waits up to 120 s, so the waking request usually just succeeds late (about 60 s on the live demo, including the pnpm download Render does on every start). The web shows "Waking up the server…" after 4 s, and if restoring the session fails it keeps checking `/api/health` for up to 90 s before showing a "Try again" button.

## Testing

- **Unit (Vitest):** effective plan, limits, token rotation, the subscription state machine, the webhook signature, the player store, the session restore and the cold-start handling.
- **API e2e (Vitest + supertest + Postgres):** auth and refresh, authorization per resource, playlists, Range streaming, idempotent webhooks with a fake payment provider, admin endpoints.
- **Web e2e (Playwright):** a visitor is sent to sign in; a listener signs in (test-only login), plays an uploaded track that really streams, and saves it to Liked Songs.

CI runs all of them on every push, plus `pnpm audit` (non-blocking) and an OpenAPI contract check.

## Music and licensing

The deployed catalog is Creative Commons music from Jamendo; each track shows its license and a link to its Jamendo page. Waven is a non-commercial portfolio project.
