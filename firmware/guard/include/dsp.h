// NakhLink GUARD — signal processing building blocks
// Biquad filters (band-pass), a burst detector and a small FFT.
// All filters keep their state between blocks, so contiguous blocks are
// processed exactly like one long signal.
#pragma once
#include <stdint.h>
#include <stddef.h>

// Second-order IIR section (transposed direct form II)
struct Biquad {
  float b0 = 1, b1 = 0, b2 = 0, a1 = 0, a2 = 0;
  float z1 = 0, z2 = 0;
  void setHighPass(float fc, float fs);   // Butterworth (Q = 0.7071)
  void setLowPass(float fc, float fs);    // Butterworth (Q = 0.7071)
  void reset() { z1 = z2 = 0; }
  inline float process(float x) {
    float y = b0 * x + z1;
    z1 = b1 * x - a1 * y + z2;
    z2 = b2 * x - a2 * y;
    return y;
  }
};

// Band-pass = 2nd-order Butterworth high-pass + 2nd-order Butterworth low-pass.
// Cut-offs are configurable at run time.
struct BandPass {
  Biquad hp, lp;
  float low = 0, high = 0;
  void configure(float lowHz, float highHz, float fs);
  void reset() { hp.reset(); lp.reset(); }
  inline float process(float x) { return lp.process(hp.process(x)); }
};

// Detects short impulses ("candidate bursts") in the filtered signal.
// Works on fixed frames (e.g. 10 ms). A burst is counted when the frame RMS
// rises well above a slowly tracked background level. Experimental: the
// thresholds must be calibrated with recordings, and a burst is NOT proof of
// insect activity.
struct BurstDetector {
  uint16_t frameLen = 160;
  float factor = 4.0f, minRms = 6.0f, alpha = 0.02f;
  uint32_t refractoryFrames = 3;

  float background = 0;      // tracked background RMS
  bool primed = false;
  uint32_t framesSinceBurst = 1000;
  // current frame accumulators
  float acc = 0;
  uint16_t n = 0;

  // Feed one filtered sample. Returns true when a new burst starts.
  inline bool push(float y) {
    acc += y * y;
    if (++n < frameLen) return false;
    float rms = sqrtf_fast(acc / n);
    acc = 0; n = 0;
    return endFrame(rms);
  }
  bool endFrame(float rms);
  void reset() { background = 0; primed = false; framesSinceBurst = 1000; acc = 0; n = 0; }
  static float sqrtf_fast(float v);
};

// In-place radix-2 FFT on N = 2^k points (re/im arrays).
void fftRadix2(float *re, float *im, int n);

// Spectrum summary of a block of DC-free samples (applies a Hann window).
struct SpectrumSummary {
  float dominantHz = 0;    // strongest frequency between 100 Hz and Nyquist
  float bandFraction = 0;  // share of energy inside the band-pass range
};
SpectrumSummary analyseSpectrum(const float *samples, int n, float fs, float bandLow, float bandHigh);

// One-sided lower confidence bound of a Poisson event rate, in events per minute.
// k events in `minutes`; z = standard normal quantile of the confidence (0.8416 for 80%).
float poissonLowerRate(uint32_t k, float minutes, float z);
