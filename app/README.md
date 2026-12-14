# NakhLink app

The NakhLink mobile app in **English and Arabic**. Plain HTML, CSS and JavaScript with no build step and no frameworks, so anyone on the team can edit it.

## Run it

| Where | What you get |
|---|---|
| **Claude link** (the team's shared NakhLink link) | Sign-in, shared live Market, real AI Vision, shared training dataset |
| **GitHub Pages** (`https://<user>.github.io/NakhLink/app/`) | Works offline, phone notifications, "Add to Home Screen"; data saved on the device |
| **Open `index.html`** in a browser | Quick local testing; data saved on the device |

Farm readings always come from the built-in **simulator** until the AQUA, TERRA and GUARD hardware is connected.

## Screens

| Tab | What's inside |
|---|---|
| 🏠 **Home** | Farm health score, live AQUA / TERRA / GUARD summaries, 7-day water use, recent alerts |
| 🗺️ **Farm** | Interactive farm map and device list; device pages with 24 h charts and thresholds |
| 🔔 **Alerts** | Open and resolved alerts, recommended actions, acknowledge and resolve |
| 📷 **Vision** | Palm health or date variety from a photo; label photos for the training dataset |
| 🎓 **Academy** | 6 courses and 14 lessons in both languages, with progress tracking |
| 🛒 **Market** | Listings with photos, real UAE price guide, order requests, incoming orders |
| ⚙️ **Settings** | Account, language, profile, notifications, demo scenarios |

## Demo scenarios

**Settings → Demo scenarios**: red palm weevil detection, water leak, salinity spike, low tank, blocked irrigation line, device offline. Mark the alert as resolved and readings return to normal.

## Code

| File | Job |
|---|---|
| `js/i18n.js`, `js/lang-ar.js` | Translation: `NL.t('English text')`; Arabic dictionary keyed by the English text |
| `js/config.js` | Farm layout, devices, metrics and alert thresholds (FAO-based where possible) |
| `js/sim.js` | Device simulator, alert rules, demo scenarios, suitability model |
| `js/backend.js` | Accounts, shared database, photo uploads, AI Vision; falls back to the browser when offline |
| `js/data.js` | Academy content, Market sample data, price guide with sources |
| `js/notify.js`, `sw.js` | Phone notifications and offline cache |
| `js/ui.js` | Icons, SVG charts, sheets, toasts |
| `js/screens-farm.js`, `js/screens-services.js` | All screens |
| `js/app.js` | Router, top bar, tab bar, live updates |

## Adding text

1. Write it in English through `t('Your text')`.
2. Add `'Your text': 'النص'` to `js/lang-ar.js`.
3. Run `npm test` from the repo root: it fails if any text is missing an Arabic translation.

## What is still simulated

| Part | Now | Later |
|---|---|---|
| Device readings | `sim.js` | Real AQUA / TERRA / GUARD through the backend (see `docs/data-model.md`) |
| Vision model | Claude AI on the Claude link; simulated elsewhere | NakhLink's own model trained on the collected dataset |
| Moisture and pest thresholds | Placeholders | Expert-validated (see `docs/expert-review.md`) |
