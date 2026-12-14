# NakhLink data model & device protocol (draft v0.1)

This document defines the data the NakhLink devices will send and the app expects. The app prototype in [`/app`](../app) already uses this model through its **device simulator**. When the real AQUA, TERRA and GUARD hardware is built, it only needs to send messages in this format and the app will work the same way.

> ⚠️ Salinity and pH limits are based on FAO data; the others are placeholders. All must be validated with local experts: see [expert-review.md](expert-review.md).

---

## 1. Data flow

```mermaid
flowchart LR
    DEV["📟 Device<br/>AQUA · TERRA · GUARD"] -->|"telemetry message<br/>(JSON)"| BE["☁️ Backend"]
    BE --> DB[("Readings<br/>database")]
    BE --> RULES["⚙️ Alert rules"]
    RULES -->|alert| APP["📱 App"]
    DB -->|"history & live values"| APP
    SIM["🧪 Simulator<br/>(app/js/sim.js)"] -. "replaces devices<br/>during prototyping" .-> APP
```

---

## 2. Telemetry message (device → backend)

Every device sends one message per reading interval.

```json
{
  "deviceId": "AQ-01",
  "type": "aqua",
  "ts": "2026-12-11T05:30:00+04:00",
  "battery": 78,
  "rssi": -64,
  "fw": "0.1.0",
  "readings": {
    "tank_level": 84,
    "tds": 1890,
    "ph": 7.6,
    "turbidity": 1.5,
    "water_temp": 21.6
  }
}
```

| Field | Type | Description |
|---|---|---|
| `deviceId` | string | Unique ID, e.g. `AQ-01`, `TR-02`, `GD-05` |
| `type` | string | `aqua`, `terra` or `guard` |
| `ts` | ISO 8601 | Time of the reading (device clock) |
| `battery` | number | Battery level, % |
| `rssi` | number | Wireless signal strength, dBm |
| `fw` | string | Firmware version |
| `readings` | object | Metric name → value (see section 3) |

**AQUA distribution unit** (`AQ-02`) adds per-line flow:

```json
{ "deviceId": "AQ-02", "type": "aqua", "ts": "…", "readings": { "flow_total": 107 }, "lines": { "A": 18.2, "B": 17.9, "C": 18.0, "D": 8.1, "E": 18.3, "F": 17.6 } }
```

**GUARD** example:

```json
{ "deviceId": "GD-03", "type": "guard", "ts": "…", "readings": { "activity": 12, "trap_count": 1 } }
```

---

## 3. Metrics

| Metric | Device | Unit | Warning | Critical | Notes |
|---|---|---|---|---|---|
| `tank_level` | AQUA | % | < 30 | < 15 | Tank or reservoir level |
| `tds` | AQUA | ppm | > 2900 | > 4700 | Irrigation water salinity (FAO-based: ≈10% / ≈25% yield loss) |
| `ph` | AQUA | — | < 6.5 or > 8.4 | — | Irrigation water pH (FAO normal range) |
| `turbidity` | AQUA | NTU | > 5 | > 10 | Cloudiness / suspended solids |
| `water_temp` | AQUA | °C | — | — | |
| `flow_total` | AQUA | L/min | — | — | Sum of all lines |
| `lines.<block>` | AQUA | L/min | < 70% of median | — | Uneven distribution check |
| `soil_moisture` | TERRA | % | < 12 | < 8 | Volumetric water content |
| `soil_ec` | TERRA | dS/m | > 6.8 | > 10.9 | Soil salinity (FAO-based: ≈10% / ≈25% yield loss) |
| `soil_temp` | TERRA | °C | — | — | |
| `air_temp` | TERRA | °C | — | — | |
| `humidity` | TERRA | % | — | — | |
| `light` | TERRA | klux | — | — | |
| `activity` | GUARD | index 0–100 | > 40 | > 70 | Feeding-like activity inside the trunk (sensing method under investigation) |
| `trap_count` | GUARD | count / 24 h | > 3 | > 8 | Pheromone trap captures |

Thresholds live in one place: [`app/js/config.js`](../app/js/config.js).

---

## 4. Alert rules

| Rule | Trigger | Severity |
|---|---|---|
| Threshold rules | Any metric crosses its warning / critical limit (section 3) | Warning / Critical |
| Possible leak | Flow on a line **outside** the irrigation schedule (> 2 L/min) | Critical |
| Uneven irrigation | A line's average flow in the last cycle is < 70% of the median line | Warning |
| Device offline | No message received from a device | Warning |
| Low battery | Battery < 20% | Info |

Alerts resolve **automatically** when readings return to normal, or **manually** when the farmer marks them as resolved.

### Alert object

```json
{
  "id": "AL-7Q2K9D",
  "rule": "activity",
  "deviceId": "GD-03",
  "block": "C",
  "palm": "C-27",
  "severity": "critical",
  "status": "active",
  "title": "Possible red palm weevil activity",
  "message": "GUARD sensors near palm C-27 (Block C) detect sustained feeding-like activity (78/100).",
  "actions": ["Inspect the flagged palm…", "…"],
  "created": 1765417800000
}
```

`status` is one of `active` → `acknowledged` → `resolved`.

---

## 5. Planned backend API (Stage 3)

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/telemetry` | Devices send readings |
| `GET` | `/api/devices` | List devices with status |
| `GET` | `/api/devices/{id}/readings?metric=&from=&to=` | History for charts |
| `GET` | `/api/alerts?status=` | List alerts |
| `PATCH` | `/api/alerts/{id}` | Acknowledge or resolve |
| `POST` | `/api/vision/analyze` | Upload a photo for AI analysis |
| `GET` | `/api/academy/courses` | Learning content |
| `GET` / `POST` | `/api/market/listings` | Browse or create listings |
| `POST` | `/api/market/orders` | Send an order request |

---

## 6. Replacing the simulator

The app only talks to the simulator through `NL.sim` (in `app/js/sim.js`): `current(id)`, `history(id, metric)`, `status(id)`, `lines()`, `alerts()`, `acknowledge(id)`, `resolve(id)`, and the `tick` / `alert` events.

To connect real hardware, write a new module with the **same functions** that reads from the backend API above, and load it instead of `sim.js` in `app/index.html`. No screen code needs to change.
