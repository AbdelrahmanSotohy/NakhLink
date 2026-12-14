#include "dsp.h"
#include <math.h>
#include <string.h>

static constexpr float kPi = 3.14159265358979f;
static constexpr float kButterQ = 0.70710678f;

static void rbj(Biquad &q, float fc, float fs, bool high) {
  float w0 = 2.0f * kPi * fc / fs;
  float c = cosf(w0), s = sinf(w0);
  float alpha = s / (2.0f * kButterQ);
  float a0 = 1.0f + alpha;
  if (high) {
    q.b0 = (1.0f + c) * 0.5f / a0;
    q.b1 = -(1.0f + c) / a0;
    q.b2 = q.b0;
  } else {
    q.b0 = (1.0f - c) * 0.5f / a0;
    q.b1 = (1.0f - c) / a0;
    q.b2 = q.b0;
  }
  q.a1 = -2.0f * c / a0;
  q.a2 = (1.0f - alpha) / a0;
  q.reset();
}

void Biquad::setHighPass(float fc, float fs) { rbj(*this, fc, fs, true); }
void Biquad::setLowPass(float fc, float fs) { rbj(*this, fc, fs, false); }

void BandPass::configure(float lowHz, float highHz, float fs) {
  low = lowHz;
  high = highHz;
  hp.setHighPass(lowHz, fs);
  lp.setLowPass(highHz, fs);
}

float BurstDetector::sqrtf_fast(float v) { return v > 0 ? sqrtf(v) : 0.0f; }

bool BurstDetector::endFrame(float rms) {
  if (!primed) {             // first frame seeds the background level
    background = rms;
    primed = true;
    return false;
  }
  framesSinceBurst++;
  bool burst = rms > background * factor && rms > minRms && framesSinceBurst > refractoryFrames;
  // Only learn the background from frames that are not themselves loud,
  // so bursts don't drag the background up.
  if (rms < background * 2.0f || background < 1e-3f) background += alpha * (rms - background);
  if (burst) framesSinceBurst = 0;
  return burst;
}

void fftRadix2(float *re, float *im, int n) {
  // bit reversal
  for (int i = 1, j = 0; i < n; i++) {
    int bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      float t = re[i]; re[i] = re[j]; re[j] = t;
      t = im[i]; im[i] = im[j]; im[j] = t;
    }
  }
  for (int len = 2; len <= n; len <<= 1) {
    float ang = -2.0f * kPi / len;
    float wr = cosf(ang), wi = sinf(ang);
    for (int i = 0; i < n; i += len) {
      float cr = 1, ci = 0;
      for (int k = 0; k < len / 2; k++) {
        int a = i + k, b = a + len / 2;
        float xr = re[b] * cr - im[b] * ci;
        float xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr; im[b] = im[a] - xi;
        re[a] += xr;        im[a] += xi;
        float ncr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = ncr;
      }
    }
  }
}

SpectrumSummary analyseSpectrum(const float *samples, int n, float fs, float bandLow, float bandHigh) {
  static float re[1024], im[1024];
  SpectrumSummary out;
  if (n > 1024 || (n & (n - 1))) return out;
  for (int i = 0; i < n; i++) {
    float w = 0.5f - 0.5f * cosf(2.0f * kPi * i / (n - 1));   // Hann window
    re[i] = samples[i] * w;
    im[i] = 0;
  }
  fftRadix2(re, im, n);
  float binHz = fs / n, best = 0, total = 0, inBand = 0;
  for (int k = 1; k < n / 2; k++) {
    float f = k * binHz;
    float p = re[k] * re[k] + im[k] * im[k];
    total += p;
    if (f >= bandLow && f <= bandHigh) inBand += p;
    if (f >= 100.0f && p > best) { best = p; out.dominantHz = f; }
  }
  out.bandFraction = total > 0 ? inBand / total : 0;
  return out;
}

// One-sided lower confidence bound for a Poisson rate (events per minute).
// Uses the chi-square relation with the Wilson-Hilferty approximation:
// lower = chi2(1 - conf, 2k) / (2T); z = standard normal quantile of conf.
float poissonLowerRate(uint32_t k, float minutes, float z) {
  if (k == 0 || minutes <= 0) return 0;
  float nu = 2.0f * k;
  float a = 2.0f / (9.0f * nu);
  float c = 1.0f - a - z * sqrtf(a);          // lower tail: minus z
  float chi = nu * c * c * c;
  if (chi < 0) chi = 0;
  return chi / (2.0f * minutes);
}

