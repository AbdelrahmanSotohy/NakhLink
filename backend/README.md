# NakhLink backend

NakhLink runs in two ways. Both use the same app code; only the backend adapter in [`app/js/backend.js`](../app/js/backend.js) changes.

| | Claude link (live now) | GitHub Pages / file | Self-hosted (future) |
|---|---|---|---|
| Accounts | ✅ Viewer's Claude sign-in | ❌ One device | ✅ Supabase Auth |
| Shared Market | ✅ Realtime shared database | ❌ This browser only | ✅ Postgres |
| Vision AI | ✅ Real analysis by Claude | 🟡 Simulated | ✅ Own model API |
| Photo uploads | ✅ Asset storage | 🟡 Kept in browser | ✅ Storage bucket |
| Offline use | ❌ | ✅ Service worker | ✅ |
| Phone notifications | ❌ In-app only | ✅ While app is open or in background | ✅ Web Push to closed app |
| Device telemetry | 🧪 Simulator | 🧪 Simulator | ✅ `POST /api/telemetry` |

## 1. Claude link backend (live)

When the app is opened from its Claude artifact link, `backend.js` connects to:

- **`db`**: a realtime document database shared by everyone using the link
- **`user`**: who is signed in (their Claude account), used as the NakhLink account
- **`assets`**: photo storage for Market listings and the Vision dataset
- **`sample`**: Claude AI for real palm health and date variety analysis

### Database layout

| Path | Contents | Who can read | Who can write |
|---|---|---|---|
| `sellers/<userId>` | `{ farm, place, listings: [...] }` | Everyone | That user (and the owner) |
| `requests/<userId>` | `{ items: [{ id, listing, seller, qty, date }] }` | Everyone | That user |
| `orderStatus/<userId>` | `{ statuses: { requestId: "Confirmed" } }` | Everyone | That seller |
| `dataset/<userId>` | `{ items: [{ url, assetId, mode, label, aiGuess, notes, date }] }` | Everyone | That user |
| `data/users/<userId>/profile` | `{ name, farm, place }` | Only that user | Only that user |
| `data/users/<userId>/progress` | `{ courses: { courseId: [lessonIds] } }` | Only that user | Only that user |

Access rules are declared with the artifact (`sellers/{self}` style rules). People need **Contributor** access or higher to write; viewers can browse but not post. Sample sellers live under `sellers/demo-*`.

## 2. Self-hosted backend (when NakhLink grows)

For a production service independent of Claude, [`supabase/schema.sql`](supabase/schema.sql) defines the same data in Postgres with row-level security, plus tables for device telemetry and alerts. Steps:

1. Create a free project at supabase.com and run `schema.sql` in the SQL editor.
2. Add a third adapter to `backend.js` that uses `@supabase/supabase-js` with the same functions (`NL.market.*`, `NL.dataset.*`, `setProfile`, `setProgress`, `uploadPhoto`).
3. Point the hardware (Stage 2) at an edge function that inserts into `telemetry` (format in [`docs/data-model.md`](../docs/data-model.md)).
4. Run the alert rules from `app/js/sim.js` on the server (edge function or cron) and write to `alerts`.

### Push notifications to a closed app

The service worker (`app/sw.js`) already shows notifications and opens the alerts screen when tapped. To reach a phone while the app is **closed**, the server must send Web Push messages:

1. Generate VAPID keys (`npx web-push generate-vapid-keys`).
2. In the app, call `registration.pushManager.subscribe(...)` and save the subscription in a `push_subscriptions` table.
3. When the server creates a critical alert, send it with the `web-push` library to that farmer's subscriptions.
4. Add a `push` event handler to `sw.js` that calls `showNotification`.
