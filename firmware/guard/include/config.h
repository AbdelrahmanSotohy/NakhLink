// NakhLink GUARD — settings
// GUARD has no Wi-Fi, Bluetooth or accounts: it talks to the app only over USB.
// Nothing in this file is secret.
#pragma once

// ---------- identity ----------
#define FW_VERSION "0.3.0"
#define DEVICE_ID  "GUARD-001"

// ---------- pins (ESP32-C3 Super Mini) ----------
#define PIN_PIEZO        4   // ADC1 channel 4. Piezo module AO, through a protected front end ONLY
#define PIN_OLED_SDA     6
#define PIN_OLED_SCL     7
#define PIN_BOOT_BUTTON  9   // on-board BOOT button: press to start/cancel a local scan
#define PIN_LED          8   // on-board blue LED (active LOW)

// ---------- acquisition ----------
#define SAMPLE_RATE_HZ        16000   // target; the actual rate is measured and reported
#define ADC_FRAME_BYTES       1024    // DMA frame (4 bytes per sample on ESP32-C3 → 256 samples)
#define ADC_POOL_BYTES        16384   // DMA pool: ~256 ms of buffer before samples are dropped
#define ADC_CLIP_LOW          8       // raw values at/below this count as clipped
#define ADC_CLIP_HIGH         4087    // raw values at/above this count as clipped

// ---------- filtering (configurable starting points, NOT an insect signature) ----------
#define BAND_LOW_HZ           800.0f
#define BAND_HIGH_HZ          2500.0f

// ---------- burst detection (experimental, calibrate with detached-wood tests) ----------
#define BURST_FRAME_SAMPLES   160     // 10 ms analysis frames
#define BURST_FACTOR          4.0f    // frame RMS must exceed background × this
#define BURST_MIN_RMS         6.0f    // ...and this absolute level (filtered ADC units)
#define BURST_REFRACTORY_MS   30      // ignore re-triggers within this time
#define BACKGROUND_ALPHA      0.02f   // speed of the background-level tracker

// ---------- segment quality (per 1-second window) ----------
#define QUALITY_MAX_CLIP_FRAC 0.001f  // >0.1% clipped samples → unusable second
#define QUALITY_MAX_RMS       400.0f  // filtered RMS above this = too noisy (wind, machinery)
#define QUALITY_MIN_SAMPLES   0.90f   // need ≥90% of expected samples in the second

// ---------- scan ----------
#define SCAN_FAST_S           120     // Fast mode: 2 minutes
#define SCAN_THOROUGH_S       900     // Thorough mode: 15 minutes
#define SCAN_MAX_S            SCAN_THOROUGH_S
#define MIN_USABLE_FRACTION   0.5f    // below this → inconclusive
#define SUSPICIOUS_BURSTS_PER_MIN 6.0f // EXPERIMENTAL placeholder threshold

// ---------- evidence rules for "suspicious" (both must pass) ----------
// 1. Statistical confidence: the LOWER bound of the burst rate at this one-sided
//    confidence level must reach the threshold (Poisson model). 0.80 = 80%.
//    This is confidence that the activity is real and not chance, NOT a
//    probability of infestation (that needs data from inspected palms).
#define EVIDENCE_CONFIDENCE   0.80f
#define EVIDENCE_Z            0.8416f // standard normal quantile for 80% one-sided
// 2. Consistency: bursts must appear in at least this share of the usable
//    30-second periods, so one gust or knock cannot trigger a result.
#define PERIOD_S              30
#define PERIOD_MIN_USABLE_S   15      // a period counts only with ≥15 usable seconds
#define MIN_ACTIVE_PERIOD_FRACTION 0.5f
#define FFT_SIZE              512

// ---------- USB link ----------
#define PROGRESS_INTERVAL_MS  1000
#define OLED_INTERVAL_MS      250
#define RESULT_RESEND_MS      10000   // re-send the result until the app acknowledges it
