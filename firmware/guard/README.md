# NakhLink GUARD firmware

Portable acoustic screening for red palm weevil activity. Strap GUARD to a palm trunk, start a scan in the NakhLink app (or with the BOOT button), and GUARD records trunk vibrations: **Fast** (2 minutes) or **Thorough** (15 minutes). It then sends an **experimental** screening result.

GUARD connects to the app **only by USB cable**: no Wi-Fi, no Bluetooth, no internet and no accounts.

> ⚠️ GUARD screens for vibration activity. It does **not** diagnose infestation and has not been validated against inspected palms. Never drill into or puncture a living palm.

## Hardware

| Part | Pin | ESP32-C3 Super Mini |
|---|---|---|
| Piezo vibration module | VCC | 3.3 V (only if the module supports it) |
| Piezo vibration module | GND | GND |
| Piezo vibration module | AO | **GPIO 4**, through a protected front end |
| Piezo vibration module | DO | not connected |
| SSD1306 OLED 128×64 | VCC / GND | 3.3 V / GND |
| SSD1306 OLED | SDA / SCL | **GPIO 6 / GPIO 7** |
| On-board BOOT button | | GPIO 9: start or cancel a scan without the app |
| On-board blue LED | | GPIO 8: slow blink = idle, fast blink = scanning, on = result ready |

**Protect the ADC.** A piezo can produce spikes and negative voltages. Never connect a raw piezo disc straight to GPIO 4. Check the module's circuit and output range first. If needed, add a series resistor (about 1–10 kΩ), clamp diodes to 3.3 V and GND, a mid-supply bias, and an analog low-pass filter (anti-aliasing, cut-off below 8 kHz).

## Setup (VS Code + PlatformIO)

1. Open the `firmware/guard` folder in VS Code with the PlatformIO extension.
2. Plug in the ESP32-C3 by USB-C and click **Upload** (→). The first build may take a minute while it fetches three small display and JSON libraries.
   - If the upload can't find the board: hold **BOOT**, tap **RESET**, release BOOT, then upload again.
3. Click **Serial Monitor** (🔌). Every second you'll see a summary line, plus a status message every 2 s:
   ```
   # rate 16003 Hz | drop 0 | rms 3.4 | raw sd 2.1 | peak f 1219 Hz | band 41% | idle 0%
   {"type":"status","device_id":"GUARD-001","state":"idle",...}
   ```
   - `rate`: measured sampling rate. It should be close to 16000.
   - `drop`: samples lost. It should stay at 0 when idle.
   - `rms`: filtered vibration level (800–2,500 Hz).
   - `raw sd`: if this is about 0, the input is stuck or disconnected.

This project uses PlatformIO's **standard ESP32 platform** (Arduino 2.x). If your laptop already built another ESP32-C3 project, it's already installed and nothing new downloads apart from three small libraries. The same code also builds on the newer pioarduino platform (`guard-idf5` environment), but that one's installer has known problems on Windows, so it's optional. Keep your hardware-test project as a backup.

## Connecting to the NakhLink app (USB)

1. **Close the PlatformIO serial monitor**: only one program can use the USB port at a time.
2. On the laptop, open `app/index.html` from the NakhLink folder in **Chrome or Edge** (double-click it, or drag it into the browser).
3. Go to **Home → GUARD scan** (or Farm → GUARD → *Scan a tree with the GUARD device*).
4. Click **Connect GUARD (USB)** and choose the ESP32 in the list.
5. Choose the block and palm number, then **Fast (2 min)** or **Thorough (15 min)**, and press **Start investigation**.

The app shows the live vibration graph, a countdown from the device, usable seconds, candidate bursts and the result. History stays in that browser and can be copied as CSV.

Message format: [`docs/guard-protocol.md`](../../docs/guard-protocol.md).

## Using it

| Action | Result |
|---|---|
| Start from the app (USB) | **Fast** (120 s) or **Thorough** (900 s) scan for the selected tree |
| BOOT short press | **Fast** scan, tree `LOCAL-TREE` |
| BOOT long press (> 1.5 s) | **Thorough** scan |
| BOOT press during a scan | Cancel |

The OLED shows the countdown, usable seconds (`ok`), candidate bursts (`bu`), a progress bar and a live vibration bar. At the end it shows the experimental result and the reason.

## How a scan works

```mermaid
flowchart LR
    A["Piezo"] --> B["Protected<br/>front end"] --> C["ADC 16 kHz<br/>DMA"]
    C --> D["Band-pass<br/>800–2,500 Hz"]
    D --> E["RMS, peaks,<br/>FFT, bursts"]
    E --> F{"Second<br/>usable?"}
    F -->|"yes"| G["Count bursts per<br/>30 s period"]
    F -->|"no: noisy,<br/>clipped, gaps"| H["Reject"]
    G --> I{"80% confident<br/>AND consistent?"}
    I -->|"yes"| J["Suspicious<br/>(experimental)"]
    I -->|"some activity,<br/>not enough evidence"| K["Inconclusive:<br/>scan again"]
    I -->|"no"| L["No suspicious<br/>activity"]
    H --> K
```

- Sampling runs on a hardware timer with DMA, in its own task above the screen and USB work. Dropped samples are counted and reported, never hidden.
- Filters keep their state between blocks, so the signal is processed continuously.
- A result is **suspicious** only when GUARD is at least **80% statistically confident** the burst rate is above the threshold (Poisson lower bound), **and** bursts appear in at least half of the 30-second periods. Fast scans need stronger activity than Thorough scans to reach 80%.
- That 80% is confidence that the *activity* is real, not an 80% chance of infestation. Getting there needs scans of inspected palms (see the protocol doc).
- All thresholds are in [`include/config.h`](include/config.h). **They are starting points and must be calibrated with recordings.**

## Recording raw signals (development)

```bash
pio run -e guard-raw -t upload           # firmware that streams raw samples over USB
pip install pyserial
python tools/capture.py COM5 quiet_baseline.wav --seconds 60
```

Open the WAV in Audacity (Analyze → Plot Spectrum). Ten minutes at 16 kHz is about 19 MB, so recordings go to the PC, never into the ESP32's memory.

## Test plan (detached wood first)

| # | Test | What to record | Expected |
|---|---|---|---|
| 1 | Quiet baseline | 60 s raw + a Fast scan | Few or no bursts, `no_suspicious_activity` |
| 2 | Gentle scratching near the sensor | Raw + scan | Bursts counted, `suspicious_activity` once frequent enough |
| 3 | Same, 30 cm further away | Raw + scan | Fewer or weaker bursts |
| 4 | Fan blowing on the wood | Raw + scan | Noisy seconds rejected, or `inconclusive` |
| 5 | Water drops near (not on) the device | Raw + scan | Impulses: note whether they are counted |
| 6 | Sensor loose or unplugged | Scan | `inconclusive` / `no_signal_check_contact` |
| 7 | Unplug the laptop mid-scan (GUARD on a power bank) | Scan | Scan continues; result sent when the app reconnects |
| 8 | Start sent twice | App | Only one scan runs |

Use the recordings to tune `BURST_FACTOR`, `BURST_MIN_RMS`, `QUALITY_MAX_RMS`, `SUSPICIOUS_BURSTS_PER_MIN` and the evidence rules (`EVIDENCE_CONFIDENCE`, `MIN_ACTIVE_PERIOD_FRACTION`). Controlled tests validate the acquisition and the integration, **not** weevil detection. Field accuracy needs comparison with independently inspected infested and non-infested palms.

## Checking the signal maths on a PC

```bash
g++ -O2 -std=c++17 -Iinclude tools/dsp_selftest.cpp src/dsp.cpp -o dsp_selftest && ./dsp_selftest
```

This checks the band-pass response, burst counting, FFT and the 80% confidence bound (against exact statistical values) with synthetic signals.

## Files

| File | Job |
|---|---|
| `include/config.h` | Device ID, pins, sample rate, filter band, thresholds, scan durations |
| `src/acquisition.cpp` | 16 kHz continuous ADC (DMA) in its own task |
| `src/dsp.cpp` | Band-pass filter, burst detector, FFT, Poisson confidence bound |
| `src/scan.cpp` | Fast/Thorough scan state machine, quality checks, 80% evidence rules, result |
| `src/link.cpp` | USB link: commands, status, progress, result re-sending |
| `src/display.cpp` | OLED screens |
| `src/main.cpp` | Startup, BOOT button, LED, serial diagnostics, raw mode |
| `tools/capture.py` | Save raw recordings as WAV |
| `tools/dsp_selftest.cpp` | Signal-processing checks on a PC |
