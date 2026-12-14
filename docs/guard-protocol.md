# GUARD ↔ NakhLink app protocol (USB, v0.3)

GUARD talks to the NakhLink app **only over its USB cable**. There is no Wi-Fi, no Bluetooth, no internet, no server and no account. Data stays on the cable, the laptop and the browser, so there is nothing to intercept remotely and no personal data involved.

The app uses the browser's **Web Serial** support (Chrome or Edge on a laptop), opened from the app folder (`app/index.html`).

```mermaid
sequenceDiagram
    participant App as 💻 NakhLink app (Chrome/Edge)
    participant G as 🛡️ GUARD (ESP32-C3, USB)
    App->>G: {"cmd":"ping"} every 3 s
    G->>App: status (every 2 s when idle)
    App->>G: {"cmd":"start", scan_id, tree_id, duration_s}
    G->>App: status: scanning
    loop every ~1 s for 120 s (Fast) or 900 s (Thorough)
        G->>App: progress
    end
    G->>App: result (re-sent every 10 s until acknowledged)
    App->>G: {"cmd":"ack", scan_id}
```

## Format

- One JSON object per line, ending in `\n`. USB serial, 115200 baud (the speed setting is ignored by the ESP32-C3's built-in USB).
- Lines from the device that start with `#` are human diagnostics for the serial monitor. The app ignores any line that doesn't start with `{`.
- The device stops printing diagnostics while the app is connected (it has received a message in the last 10 s).

## Commands (app → device)

```json
{ "cmd": "start", "scan_id": "SM4XK2P1A", "tree_id": "C-27", "duration_s": 120 }   // Fast
{ "cmd": "start", "scan_id": "SM4XK3QZB", "tree_id": "C-27", "duration_s": 900 }   // Thorough
{ "cmd": "cancel", "scan_id": "SM4XK2P1A" }
{ "cmd": "ack", "scan_id": "SM4XK2P1A" }
{ "cmd": "ping" }
```

Rules the device enforces:

- `scan_id` and `tree_id`: 1–40 characters, letters, digits, `-` and `_` only.
- `duration_s`: only `120` (**Fast**, 2 minutes) or `900` (**Thorough**, 15 minutes).
- One scan at a time. A start for a different scan while busy is refused with `"error": "busy"`.
- A repeated start for the **same** `scan_id` is ignored while running. Once completed, the device re-sends the existing result instead of rescanning.
- The scan timer runs on the device. Unplugging the laptop doesn't stop a scan, as long as GUARD has power (for example a USB power bank). When the app reconnects, the pending result is sent.

## Status (device → app)

Sent every 2 s when not scanning, after every command, and on every state change.

```json
{ "type": "status", "device_id": "GUARD-001", "state": "idle", "scan_id": "", "tree_id": "",
  "fw": "0.3.0", "actual_sample_rate_hz": 16003, "level": 3.2, "raw_sd": 2.1, "acq_error": "",
  "error": "busy" }
```

- `state`: `idle`, `scanning`, `completed`, `cancelled` or `error`.
- `level`: live filtered vibration level. `raw_sd`: about 0 means a stuck or disconnected input.
- `error`: present only when a command was refused.

If no message arrives for 6 s, the app shows "No data from GUARD, check the cable".

## Progress (device → app, ~1 per second while scanning)

```json
{ "type": "progress", "device_id": "GUARD-001", "scan_id": "SM4XK2P1A", "tree_id": "C-27",
  "status": "scanning", "mode": "thorough", "seq": 241, "elapsed_s": 240, "duration_s": 900,
  "progress_percent": 27, "actual_sample_rate_hz": 16003, "usable_recording_s": 210,
  "filtered_rms_adc": 12.4, "live_level": 11.8, "candidate_bursts": 3, "dropped_samples": 0,
  "noisy_s": 25, "clipped_s": 0, "dominant_hz": 1250 }
```

The app's countdown and progress bar come from these messages, not from a timer of its own.

## Result (device → app)

```json
{ "type": "result", "device_id": "GUARD-001", "scan_id": "SM4XK2P1A", "tree_id": "C-27",
  "result_seq": 4, "experimental": true,
  "outcome": "no_suspicious_activity", "reason": "below_experimental_threshold",
  "mode": "thorough", "duration_s": 900, "usable_recording_s": 765, "noisy_s": 120,
  "clipped_s": 0, "missing_s": 15, "candidate_bursts": 16, "bursts_per_usable_min": 1.25,
  "rate_lower_bound_per_min": 0.93, "evidence_confidence": 0.80, "threshold_per_min": 6.0,
  "usable_periods": 26, "active_periods": 9,
  "median_filtered_rms_adc": 9.8, "actual_sample_rate_hz": 16003, "dropped_samples": 768,
  "band_low_hz": 800, "band_high_hz": 2500, "fw": "0.3.0" }
```

| `outcome` | `reason` values | What the app shows |
|---|---|---|
| `no_suspicious_activity` | `below_experimental_threshold` | **No suspicious activity detected.** Infestation cannot be ruled out. |
| `suspicious_activity` | `repeated_impulse_activity` | **Suspicious acoustic activity.** Repeat the scan or request a specialist inspection. |
| `inconclusive` | `excessive_noise`, `signal_clipping`, `acquisition_dropouts`, `no_signal_check_contact` | **Inconclusive.** Not enough usable signal; the reason is explained. |
| `inconclusive` | `weak_evidence_scan_longer`, `activity_not_consistent` | **Inconclusive.** Some activity, but not enough evidence. Scan again (Thorough). |

Every result is labelled **experimental**. The app never shows "infested", "healthy" or an infestation probability.

The app saves results **only in that browser**, keyed by `scan_id` and `device_id`, so a re-sent result never creates a duplicate. After saving, it sends `ack`. History can be copied as CSV.

## How the outcome is decided (firmware 0.3)

1. Each second of signal is checked. It is **unusable** if more than 10% of samples were dropped, more than 0.1% are clipped, or the filtered RMS is above 400 (too noisy).
2. Candidate bursts are counted only in usable seconds. The scan is split into **30-second periods**; a period counts if it has at least 15 usable seconds.
3. `inconclusive` if fewer than 50% of the scan's seconds were usable, or the raw signal was flat for most of the scan (no contact or a dead sensor).
4. `suspicious_activity` only if **both** evidence rules pass:
   - **80% confidence:** the lower bound of the burst rate at 80% one-sided confidence (Poisson model) is at least **6 bursts per usable minute**. Short scans give wide ranges, so Fast mode needs stronger activity than Thorough mode to reach the same confidence.
   - **Consistency:** bursts appear in at least **half** of the usable 30-second periods, so a single knock, gust or drop can't trigger it.
5. If the observed rate is at or above 6/min but a rule fails: `inconclusive` with `weak_evidence_scan_longer` (confidence not reached) or `activity_not_consistent` (activity bunched in one moment).
6. Otherwise `no_suspicious_activity`.

**What "80%" means.** It's GUARD's statistical confidence that the *vibration activity* is above the threshold and not chance. It is **not** an 80% probability that a weevil is present. That needs scans of palms whose infestation status was confirmed by inspection, then tuning the threshold until at least 80% of `suspicious_activity` results are confirmed infestations.

The numbers are in `firmware/guard/include/config.h` and **must be calibrated** with the detached-wood tests and field data. They are not an insect signature.

## Privacy and security

- No wireless radio is used: the firmware doesn't include Wi-Fi or Bluetooth code at all.
- No network, server, cloud service or account. No names, locations or personal data are sent or stored.
- The browser asks the user's permission before the page can open the USB port, and only Espressif boards are listed.
- Scan history lives in the browser's local storage on that laptop. Clearing browser data removes it.
