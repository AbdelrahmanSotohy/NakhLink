// Host-side check of GUARD's signal processing (runs on a PC, not the ESP32).
//   g++ -O2 -std=c++17 -Iinclude tools/dsp_selftest.cpp src/dsp.cpp -o dsp_selftest && ./dsp_selftest
// Uses synthetic signals only: it checks the maths, not insect detection.
#include "dsp.h"
#include <cmath>
#include <cstdio>
#include <random>
#include <vector>

static const float FS = 16000, LOW = 800, HIGH = 2500;
static int failures = 0;
#define CHECK(cond, ...) do { bool ok = (cond); printf(ok ? "  PASS  " : "  FAIL  "); printf(__VA_ARGS__); printf("\n"); if (!ok) failures++; } while (0)

static float gainAt(float f) {
  BandPass bp; bp.configure(LOW, HIGH, FS);
  double in = 0, out = 0;
  for (int i = 0; i < 32000; i++) {
    float x = sinf(2 * M_PI * f * i / FS);
    float y = bp.process(x);
    if (i > 8000) { in += x * x; out += y * y; }
  }
  return 20 * log10(sqrt(out / in));
}

// noise + optional bursts (short decaying 1.5 kHz clicks), DC offset like the ADC
static int countBursts(int bursts, float noiseSd, float burstAmp, unsigned seed) {
  std::mt19937 rng(seed);
  std::normal_distribution<float> n(0, noiseSd);
  int total = (int)FS * 20, every = bursts ? total / bursts : total + 1;
  BandPass bp; bp.configure(LOW, HIGH, FS);
  BurstDetector bd; bd.frameLen = 160; bd.factor = 4; bd.minRms = 6; bd.refractoryFrames = 3;
  int count = 0;
  for (int i = 0; i < total; i++) {
    float x = 2048 + n(rng);
    int k = i % every;
    if (bursts && i > 8000 && k < 400) x += burstAmp * expf(-k / 80.0f) * sinf(2 * M_PI * 1500 * k / FS);
    if (bd.push(bp.process(x))) count++;
  }
  return count;
}

int main() {
  printf("Band-pass response (800-2500 Hz):\n");
  float g100 = gainAt(100), g300 = gainAt(300), g1500 = gainAt(1500), g6000 = gainAt(6000);
  CHECK(g1500 > -1.0f, "1500 Hz passes: %.1f dB", g1500);
  CHECK(g100 < -30.0f, "100 Hz (hum/wind) rejected: %.1f dB", g100);
  CHECK(g300 < -15.0f, "300 Hz attenuated: %.1f dB", g300);
  CHECK(g6000 < -15.0f, "6000 Hz attenuated: %.1f dB", g6000);
  CHECK(fabsf(gainAt(LOW) + 3) < 1.5f && fabsf(gainAt(HIGH) + 3) < 1.5f, "about -3 dB at both cut-offs (%.1f / %.1f dB)", gainAt(LOW), gainAt(HIGH));

  printf("Burst detection (20 s synthetic signals):\n");
  int quiet = countBursts(0, 3, 0, 1);
  CHECK(quiet <= 1, "quiet noise: %d false bursts", quiet);
  int b = countBursts(40, 3, 150, 2);
  CHECK(b >= 36 && b <= 44, "40 clear clicks: %d detected", b);
  int weak = countBursts(40, 3, 10, 3);
  CHECK(weak < 10, "40 clicks below the noise threshold: %d detected", weak);

  printf("Spectrum:\n");
  std::vector<float> s(512);
  for (int i = 0; i < 512; i++) s[i] = sinf(2 * M_PI * 1500 * i / FS) + 0.3f * sinf(2 * M_PI * 200 * i / FS);
  SpectrumSummary sp = analyseSpectrum(s.data(), 512, FS, LOW, HIGH);
  CHECK(fabsf(sp.dominantHz - 1500) < 40, "dominant frequency %.0f Hz (expected 1500)", sp.dominantHz);
  CHECK(sp.bandFraction > 0.8f, "in-band energy %.0f%%", sp.bandFraction * 100);

  printf("Evidence rule (80%% lower bound of the burst rate):\n");
  // exact reference values (one-sided 80% Poisson lower limits, from scipy chi2): k=12 → 9.03, k=30 → 25.32, k=3 → 1.535
  float l12 = poissonLowerRate(12, 1.0f, 0.8416f), l30 = poissonLowerRate(30, 1.0f, 0.8416f), l3 = poissonLowerRate(3, 1.0f, 0.8416f);
  CHECK(fabsf(l12 - 9.03f) < 0.1f, "12 bursts in 1 min: lower bound %.2f/min (exact 9.03)", l12);
  CHECK(fabsf(l30 - 25.32f) < 0.1f, "30 bursts in 1 min: lower bound %.2f/min (exact 25.32)", l30);
  CHECK(fabsf(l3 - 1.535f) < 0.05f, "3 bursts in 1 min: lower bound %.2f/min (exact 1.535)", l3);
  CHECK(poissonLowerRate(0, 10, 0.8416f) == 0, "no bursts: lower bound 0");
  float fast = poissonLowerRate(12, 1.7f, 0.8416f), thorough = poissonLowerRate(89, 12.75f, 0.8416f);
  CHECK(fast < 6.0f && thorough >= 6.0f, "same ~7/min rate: Fast (1.7 usable min) bound %.2f is not enough, Thorough (12.75 min) bound %.2f is", fast, thorough);

  printf(failures ? "\n%d check(s) FAILED\n" : "\nAll checks passed\n", failures);
  return failures ? 1 : 0;
}
