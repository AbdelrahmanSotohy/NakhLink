// NakhLink GUARD — investigation (scan) state machine and signal statistics
//
// The ESP32 keeps its own scan timer: a scan continues even if the app closes.
// Results are EXPERIMENTAL screening outcomes, never a diagnosis.
#pragma once
#include <stdint.h>

enum class ScanState : uint8_t { Idle, Scanning, Completed, Cancelled, Error };

enum class Outcome : uint8_t { None, NoSuspicious, Suspicious, Inconclusive };

struct ScanInfo {
  ScanState state = ScanState::Idle;
  char scanId[41] = "";
  char treeId[41] = "";
  bool fast = false;             // true = Fast (2 min), false = Thorough (15 min)
  uint32_t durationS = 0;
  uint32_t elapsedS = 0;
  uint8_t progressPercent = 0;
  uint32_t usableS = 0;          // seconds that passed the quality checks
  uint32_t noisyS = 0;           // rejected: too loud (wind, machinery…)
  uint32_t clippedS = 0;         // rejected: clipping
  uint32_t missingS = 0;         // rejected: dropped samples
  uint32_t candidateBursts = 0;  // bursts counted in usable seconds only
  uint32_t clippedSamples = 0;
  float lastRms = 0;             // filtered RMS of the last full second (ADC units)
  float liveLevel = 0;           // fast level for the OLED bar (also when idle)
  float dominantHz = 0;
  float bandFraction = 0;
  float rawStd = 0;              // unfiltered standard deviation (detects a dead/stuck input)
  // result (valid when Completed)
  Outcome outcome = Outcome::None;
  char reason[40] = "";
  float burstsPerUsableMin = 0;
  float rateLowerBound = 0;      // 80% lower confidence bound of bursts per usable minute
  uint16_t usablePeriods = 0;    // 30 s periods with enough usable signal
  uint16_t activePeriods = 0;    // ...of which contained bursts
  float medianRms = 0;
  uint32_t resultSeq = 0;        // increments each time a new result is produced
};

void scanInit();
// Fed from the acquisition task with raw ADC samples
void scanProcess(const uint16_t *samples, uint32_t count);
// Called from loop(); advances the timer and finishes the scan
void scanTick();

// Commands (return false + reason when refused)
bool scanStart(const char *scanId, const char *treeId, uint32_t durationS, const char **why);
bool scanCancel(const char *scanId);
void scanReturnToIdle();

ScanInfo scanSnapshot();   // thread-safe copy
const char *stateName(ScanState s);
const char *outcomeName(Outcome o);
