# api/ — reserved for the Vercel Functions backend (not built yet)

This folder is intentionally empty of code. When the backend stage starts,
the Vercel Functions for this app will live here as TypeScript endpoints in
this same repo, deployed with the Vite SPA.

Planned endpoints (future — none of these exist yet):

- **Suggestion intake** — user-suggested cities and landmarks, queued for the
  AI-agent vetting pipeline (loop viability, category fit, durations, prices)
  before anything is added publicly.
- **Place enrichment / re-checking** — ratings, opening hours, addresses and
  factual summaries via the Google Maps Platform agent tools (MCP server at
  `https://mapstools.googleapis.com/mcp` or REST), used to keep the places
  database current. Treated as a live-lookup layer first; Google's data
  terms/caching restrictions must be checked before anything is persisted.
- **Places refresh jobs** — scheduled (Vercel Cron) background checks of
  existing places' labels, durations, prices, closures, addresses and ticket
  links. Jobs must be chunked and resumable: Vercel Functions cap at 300s by
  default (800s max on Pro).
- **Stripe Checkout + webhooks** — checkout-session creation for the Premium
  tiers (Free / Monthly $3.99 / Lifetime $50) and the webhook endpoint that
  turns payment events into entitlements in the database. The in-app pricing
  screen is display-only until this exists.

## Payments — web first (decided Dec 8, 2026)

Premium is sold **on the website first** (Stripe), not only through app
stores — the pattern used by Komoot, Strava and AllTrails, whose purchases
are account-tied and honoured across web and apps. Reasons: Stripe's cut
(~2.9% + 30¢) leaves ~$3.57 of the $3.99 monthly and ~$48.25 of the $50
Lifetime, vs $3.39 / $42.50 at the App Store's 15% small-business rate and
$2.79 / $35.00 at 30%; and a web-first product can validate willingness to
pay without waiting for store releases. Starting position: **the same
price on every channel** (Strava's model); a web-cheaper price (Peloton's)
can be revisited if store volume ever justifies it. When native apps
arrive, in-app purchase is offered alongside and web-bought Premium is
honoured in the app.

## Accounts & sign-in (decided Dec 8, 2026)

- **Google sign-in is the default account method** (OAuth; one tap, no new
  password — it fits a travel audience and the no-friction positioning).
- Accounts exist to carry entitlements and, later, synced saved loops and
  suggestion submissions. **The free core stays account-free**: sign-in is
  asked for only when buying Premium, restoring a purchase on a new device,
  or using a cloud feature — never to plan a loop.
- Entitlement rule: a purchase belongs to the signed-in account; the
  webhook writes it to the database, and any client (web now, native
  later) reads it from there.

Rules for anything added here:

- **Keys server-side only.** API keys (Google Maps Platform, Stripe, database)
  live in Vercel environment variables and are never exposed to the static
  client bundle.
- The planner stays ours: time-budget loop generation, typical visit
  durations, ticket costs, category honesty and linger re-planning are client
  logic in `src/engine/` and are not replaced by these endpoints.
