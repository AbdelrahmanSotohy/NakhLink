#include "scan.h"
#include "config.h"
#include "dsp.h"
#include "acquisition.h"
#include <Arduino.h>
#include <math.h>
#include <string.h>
#include <time.h>
#include <algorithm>

// Shared between the acquisition task and loop(): guarded by this spinlock.
static portMUX_TYPE s_mux = portMUX_INITIALIZER_UNLOCKED;
static ScanInfo s_info;

// ---- processing state (acquisition task only) ----
static BandPass s_band;
static BurstDetector s_bursts;
static float s_dc = 2048.0f;               // tracked DC offset of the raw signal
static float s_fftBuf[FFT_SIZE];
static uint16_t s_fftFill = 0;
// per-second window
static uint32_t s_winSamples = 0, s_winClipped = 0, s_winBursts = 0;
static double s_winSumSq = 0, s_rawSum = 0, s_rawSumSq = 0;
static uint32_t s_winDroppedAtStart = 0;
static float s_levelAcc = 0;
static uint16_t s_levelN = 0;
// per-scan
static uint32_t s_scanStartMs = 0;
static float s_rmsHistory[SCAN_MAX_S];
// 30-second periods: usable seconds and burst count per period
static uint16_t s_periodUsable[SCAN_MAX_S / PERIOD_S + 1];
static uint16_t s_periodBursts[SCAN_MAX_S / PERIOD_S + 1];
static uint32_t s_secondIndex = 0;
static uint32_t s_rmsCount = 0;
static uint32_t s_stuckSeconds = 0;

const char *stateName(ScanState s) {
  switch (s) {
    case ScanState::Idle: return "idle";
    case ScanState::Scanning: return "scanning";
    case ScanState::Completed: return "completed";
    case ScanState::Cancelled: return "cancelled";
    default: return "error";
  }
}
const char *outcomeName(Outcome o) {
  switch (o) {
    case Outcome::NoSuspicious: return "no_suspicious_activity";
    case Outcome::Suspicious: return "suspicious_activity";
    case Outcome::Inconclusive: return "inconclusive";
    default: return "none";
  }
}

void scanInit() {
  s_band.configure(BAND_LOW_HZ, BAND_HIGH_HZ, SAMPLE_RATE_HZ);
  s_bursts.frameLen = BURST_FRAME_SAMPLES;
  s_bursts.factor = BURST_FACTOR;
  s_bursts.minRms = BURST_MIN_RMS;
  s_bursts.alpha = BACKGROUND_ALPHA;
  s_bursts.refractoryFrames = (BURST_REFRACTORY_MS * SAMPLE_RATE_HZ) / (1000 * BURST_FRAME_SAMPLES);
}

static void resetWindow() {
  s_winSamples = s_winClipped = s_winBursts = 0;
  s_winSumSq = s_rawSum = s_rawSumSq = 0;
  s_winDroppedAtStart = acqDroppedSamples();
}

// End of one second of samples: quality check + statistics.
static void closeWindow() {
  float rms = sqrtf((float)(s_winSumSq / s_winSamples));
  double mean = s_rawSum / s_winSamples;
  float rawStd = sqrtf((float)std::max(0.0, s_rawSumSq / s_winSamples - mean * mean));
  uint32_t dropped = acqDroppedSamples() - s_winDroppedAtStart;
  float clipFrac = (float)s_winClipped / s_winSamples;
  static float ordered[FFT_SIZE];                   // ring buffer → time order (oldest first)
  for (uint16_t i = 0; i < FFT_SIZE; i++) ordered[i] = s_fftBuf[(s_fftFill + i) % FFT_SIZE];
  SpectrumSummary spec = analyseSpectrum(ordered, FFT_SIZE, SAMPLE_RATE_HZ, BAND_LOW_HZ, BAND_HIGH_HZ);

  portENTER_CRITICAL(&s_mux);
  s_info.lastRms = rms;
  s_info.rawStd = rawStd;
  s_info.dominantHz = spec.dominantHz;
  s_info.bandFraction = spec.bandFraction;
  if (s_info.state == ScanState::Scanning) {
    s_info.clippedSamples += s_winClipped;
    bool missing = dropped > (uint32_t)((1.0f - QUALITY_MIN_SAMPLES) * SAMPLE_RATE_HZ);
    if (rawStd < 0.5f) s_stuckSeconds++;
    if (missing) s_info.missingS++;
    else if (clipFrac > QUALITY_MAX_CLIP_FRAC) s_info.clippedS++;
    else if (rms > QUALITY_MAX_RMS) s_info.noisyS++;
    else {
      s_info.usableS++;
      s_info.candidateBursts += s_winBursts;
      if (s_rmsCount < SCAN_MAX_S) s_rmsHistory[s_rmsCount++] = rms;
      uint32_t period = s_secondIndex / PERIOD_S;
      if (period <= SCAN_MAX_S / PERIOD_S) { s_periodUsable[period]++; s_periodBursts[period] += s_winBursts; }
    }
    s_secondIndex++;
  }
  portEXIT_CRITICAL(&s_mux);
  resetWindow();
}

void scanProcess(const uint16_t *samples, uint32_t count) {
  for (uint32_t i = 0; i < count; i++) {
    uint16_t raw = samples[i];
    if (raw <= ADC_CLIP_LOW || raw >= ADC_CLIP_HIGH) s_winClipped++;
    s_dc += 0.0005f * ((float)raw - s_dc);         // slow DC tracker (for FFT input)
    float centred = (float)raw - s_dc;
    float y = s_band.process((float)raw);           // band-pass also removes DC
    s_winSumSq += (double)y * y;
    s_rawSum += raw;
    s_rawSumSq += (double)raw * raw;
    if (s_bursts.push(y)) s_winBursts++;
    s_levelAcc += y * y;
    if (++s_levelN >= 1600) {                       // 100 ms live level for the OLED
      float lvl = sqrtf(s_levelAcc / s_levelN);
      s_levelAcc = 0; s_levelN = 0;
      portENTER_CRITICAL(&s_mux);
      s_info.liveLevel = lvl;
      portEXIT_CRITICAL(&s_mux);
    }
    s_fftBuf[s_fftFill] = centred;
    s_fftFill = (s_fftFill + 1) % FFT_SIZE;
    if (++s_winSamples >= SAMPLE_RATE_HZ) closeWindow();
  }
}


static bool validId(const char *s) {
  size_t n = strlen(s);
  if (n == 0 || n > 40) return false;
  for (size_t i = 0; i < n; i++) {
    char c = s[i];
    if (!(isalnum((unsigned char)c) || c == '-' || c == '_')) return false;
  }
  return true;
}

bool scanStart(const char *scanId, const char *treeId, uint32_t durationS, const char **why) {
  *why = "";
  if (!validId(scanId) || !validId(treeId)) { *why = "invalid_id"; return false; }
  if (durationS != SCAN_FAST_S && durationS != SCAN_THOROUGH_S) { *why = "invalid_duration"; return false; }
  portENTER_CRITICAL(&s_mux);
  if (s_info.state == ScanState::Scanning) {
    bool same = strcmp(s_info.scanId, scanId) == 0;
    portEXIT_CRITICAL(&s_mux);
    *why = same ? "already_running" : "busy";       // never overlap scans on one device
    return false;
  }
  if (s_info.state == ScanState::Completed && strcmp(s_info.scanId, scanId) == 0) {
    portEXIT_CRITICAL(&s_mux);
    *why = "already_completed";                       // duplicate command: keep the existing result
    return false;
  }
  uint32_t seq = s_info.resultSeq;
  s_info = ScanInfo();
  s_info.resultSeq = seq;
  strncpy(s_info.scanId, scanId, 40);
  strncpy(s_info.treeId, treeId, 40);
  s_info.durationS = durationS;
  s_info.fast = durationS == SCAN_FAST_S;
  s_info.state = ScanState::Scanning;
  s_rmsCount = 0;
  s_stuckSeconds = 0;
  s_secondIndex = 0;
  memset(s_periodUsable, 0, sizeof s_periodUsable);
  memset(s_periodBursts, 0, sizeof s_periodBursts);
  s_scanStartMs = millis();
  portEXIT_CRITICAL(&s_mux);
  return true;
}

bool scanCancel(const char *scanId) {
  bool ok = false;
  portENTER_CRITICAL(&s_mux);
  if (s_info.state == ScanState::Scanning && (!scanId || !*scanId || strcmp(scanId, s_info.scanId) == 0)) {
    s_info.state = ScanState::Cancelled;
    ok = true;
  }
  portEXIT_CRITICAL(&s_mux);
  return ok;
}

void scanReturnToIdle() {
  portENTER_CRITICAL(&s_mux);
  if (s_info.state != ScanState::Scanning) s_info.state = ScanState::Idle;
  portEXIT_CRITICAL(&s_mux);
}

static void finish() {
  // Called from loop() only, with the scan already past its duration.
  static float sorted[SCAN_MAX_S];
  portENTER_CRITICAL(&s_mux);
  uint32_t n = s_rmsCount;
  memcpy(sorted, s_rmsHistory, n * sizeof(float));
  ScanInfo &r = s_info;
  float usableMin = r.usableS / 60.0f;
  r.burstsPerUsableMin = usableMin > 0 ? r.candidateBursts / usableMin : 0;
  r.rateLowerBound = poissonLowerRate(r.candidateBursts, usableMin, EVIDENCE_Z);
  r.usablePeriods = r.activePeriods = 0;
  for (uint32_t i = 0; i <= SCAN_MAX_S / PERIOD_S; i++) {
    if (s_periodUsable[i] >= PERIOD_MIN_USABLE_S) {
      r.usablePeriods++;
      if (s_periodBursts[i] > 0) r.activePeriods++;
    }
  }
  bool rateConfident = r.rateLowerBound >= SUSPICIOUS_BURSTS_PER_MIN;
  bool consistent = r.usablePeriods > 0 && r.activePeriods >= MIN_ACTIVE_PERIOD_FRACTION * r.usablePeriods;
  uint32_t total = r.usableS + r.noisyS + r.clippedS + r.missingS;
  bool enoughData = r.usableS >= (uint32_t)(MIN_USABLE_FRACTION * r.durationS);
  if (s_stuckSeconds > total / 2) {
    r.outcome = Outcome::Inconclusive; strcpy(r.reason, "no_signal_check_contact");
  } else if (!enoughData) {
    r.outcome = Outcome::Inconclusive;
    if (r.noisyS >= r.clippedS && r.noisyS >= r.missingS) strcpy(r.reason, "excessive_noise");
    else if (r.clippedS >= r.missingS) strcpy(r.reason, "signal_clipping");
    else strcpy(r.reason, "acquisition_dropouts");
  } else if (rateConfident && consistent) {
    r.outcome = Outcome::Suspicious; strcpy(r.reason, "repeated_impulse_activity");
  } else if (r.burstsPerUsableMin >= SUSPICIOUS_BURSTS_PER_MIN) {
    // Activity seen, but not enough evidence (too short, or bunched in one moment)
    r.outcome = Outcome::Inconclusive; strcpy(r.reason, consistent ? "weak_evidence_scan_longer" : "activity_not_consistent");
  } else {
    r.outcome = Outcome::NoSuspicious; strcpy(r.reason, "below_experimental_threshold");
  }
  r.state = ScanState::Completed;
  r.progressPercent = 100;
  r.resultSeq++;
  portEXIT_CRITICAL(&s_mux);
  if (n) {
    std::sort(sorted, sorted + n);
    portENTER_CRITICAL(&s_mux);
    s_info.medianRms = sorted[n / 2];
    portEXIT_CRITICAL(&s_mux);
  }
}

void scanTick() {
  portENTER_CRITICAL(&s_mux);
  bool scanning = s_info.state == ScanState::Scanning;
  uint32_t duration = s_info.durationS;
  portEXIT_CRITICAL(&s_mux);
  if (!scanning) return;
  uint32_t elapsed = (millis() - s_scanStartMs) / 1000;
  portENTER_CRITICAL(&s_mux);
  s_info.elapsedS = std::min(elapsed, duration);
  s_info.progressPercent = (uint8_t)std::min<uint32_t>(100, (s_info.elapsedS * 100) / duration);
  portEXIT_CRITICAL(&s_mux);
  if (elapsed >= duration) finish();
}

ScanInfo scanSnapshot() {
  portENTER_CRITICAL(&s_mux);
  ScanInfo copy = s_info;
  portEXIT_CRITICAL(&s_mux);
  return copy;
}
