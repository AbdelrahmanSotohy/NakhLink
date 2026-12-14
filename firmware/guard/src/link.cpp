#include "link.h"
#include "config.h"
#include "scan.h"
#include "acquisition.h"
#include <Arduino.h>
#include <ArduinoJson.h>

static char s_line[256];
static size_t s_len = 0;
static uint32_t s_lastHeard = 0, s_lastHeartbeat = 0, s_lastResultSend = 0;
static uint32_t s_ackedSeq = 0;

bool linkAppConnected() { return s_lastHeard && millis() - s_lastHeard < 10000; }

static void send(JsonDocument &d) {
  if (!Serial) return;                 // no USB host: skip, never block sampling
  serializeJson(d, Serial);
  Serial.print('\n');
}

void linkSendStatus(const char *error) {
  ScanInfo s = scanSnapshot();
  JsonDocument d;
  d["type"] = "status";
  d["device_id"] = DEVICE_ID;
  d["state"] = stateName(s.state);
  d["scan_id"] = s.scanId;
  d["tree_id"] = s.treeId;
  d["fw"] = FW_VERSION;
  d["actual_sample_rate_hz"] = (int)acqMeasuredRateHz();
  d["level"] = serialized(String(s.liveLevel, 1));
  d["raw_sd"] = serialized(String(s.rawStd, 1));
  d["acq_error"] = acqError();
  if (error && *error) d["error"] = error;
  send(d);
}

void linkSendProgress() {
  ScanInfo s = scanSnapshot();
  if (s.state != ScanState::Scanning) return;
  static uint32_t seq = 0;
  JsonDocument d;
  d["type"] = "progress";
  d["device_id"] = DEVICE_ID;
  d["scan_id"] = s.scanId;
  d["tree_id"] = s.treeId;
  d["status"] = "scanning";
  d["mode"] = s.fast ? "fast" : "thorough";
  d["seq"] = ++seq;
  d["elapsed_s"] = s.elapsedS;
  d["duration_s"] = s.durationS;
  d["progress_percent"] = s.progressPercent;
  d["actual_sample_rate_hz"] = (int)acqMeasuredRateHz();
  d["usable_recording_s"] = s.usableS;
  d["filtered_rms_adc"] = serialized(String(s.lastRms, 1));
  d["live_level"] = serialized(String(s.liveLevel, 1));
  d["candidate_bursts"] = s.candidateBursts;
  d["dropped_samples"] = acqDroppedSamples();
  d["noisy_s"] = s.noisyS;
  d["clipped_s"] = s.clippedS;
  d["dominant_hz"] = (int)s.dominantHz;
  send(d);
}

void linkSendResult() {
  ScanInfo s = scanSnapshot();
  if (s.state != ScanState::Completed) return;
  JsonDocument d;
  d["type"] = "result";
  d["device_id"] = DEVICE_ID;
  d["scan_id"] = s.scanId;
  d["tree_id"] = s.treeId;
  d["result_seq"] = s.resultSeq;
  d["experimental"] = true;                    // always: not a validated detector
  d["outcome"] = outcomeName(s.outcome);
  d["reason"] = s.reason;
  d["mode"] = s.fast ? "fast" : "thorough";
  d["duration_s"] = s.durationS;
  d["usable_recording_s"] = s.usableS;
  d["noisy_s"] = s.noisyS;
  d["clipped_s"] = s.clippedS;
  d["missing_s"] = s.missingS;
  d["candidate_bursts"] = s.candidateBursts;
  d["bursts_per_usable_min"] = serialized(String(s.burstsPerUsableMin, 2));
  d["rate_lower_bound_per_min"] = serialized(String(s.rateLowerBound, 2));
  d["evidence_confidence"] = serialized(String(EVIDENCE_CONFIDENCE, 2));
  d["threshold_per_min"] = serialized(String(SUSPICIOUS_BURSTS_PER_MIN, 1));
  d["usable_periods"] = s.usablePeriods;
  d["active_periods"] = s.activePeriods;
  d["median_filtered_rms_adc"] = serialized(String(s.medianRms, 1));
  d["actual_sample_rate_hz"] = (int)acqMeasuredRateHz();
  d["dropped_samples"] = acqDroppedSamples();
  d["band_low_hz"] = (int)BAND_LOW_HZ;
  d["band_high_hz"] = (int)BAND_HIGH_HZ;
  d["fw"] = FW_VERSION;
  send(d);
  s_lastResultSend = millis();
}

static void handle(const char *line) {
  JsonDocument d;
  if (deserializeJson(d, line)) { linkSendStatus("bad_json"); return; }
  s_lastHeard = millis();
  const char *cmd = d["cmd"] | "";
  const char *scanId = d["scan_id"] | "";
  if (!strcmp(cmd, "start")) {
    const char *why = "";
    uint32_t duration = d["duration_s"] | (uint32_t)SCAN_THOROUGH_S;
    if (scanStart(scanId, d["tree_id"] | "", duration, &why)) {
      linkSendStatus();
    } else if (!strcmp(why, "already_completed")) {
      linkSendResult();                          // duplicate start: re-send, never rescan
    } else {
      linkSendStatus(why);
    }
  } else if (!strcmp(cmd, "cancel")) {
    scanCancel(scanId);
    linkSendStatus();
  } else if (!strcmp(cmd, "ack")) {
    ScanInfo s = scanSnapshot();
    if (!strcmp(scanId, s.scanId)) s_ackedSeq = s.resultSeq;
  } else if (!strcmp(cmd, "ping")) {
    linkSendStatus();
    ScanInfo s = scanSnapshot();
    if (s.state == ScanState::Completed && s.resultSeq != s_ackedSeq) linkSendResult();
  } else {
    linkSendStatus("unknown_cmd");
  }
}

void linkBegin() {
  Serial.setTxTimeoutMs(0);                      // writing never blocks when no app is listening
}

void linkLoop() {
  while (Serial.available()) {
    char c = (char)Serial.read();
    if (c == '\n' || c == '\r') {
      if (s_len) { s_line[s_len] = 0; handle(s_line); s_len = 0; }
    } else if (s_len < sizeof(s_line) - 1) {
      s_line[s_len++] = c;
    } else {
      s_len = 0;                                 // over-long line: drop it
    }
  }
  uint32_t now = millis();
  ScanInfo s = scanSnapshot();
  if (s.state != ScanState::Scanning && now - s_lastHeartbeat > 2000) {   // idle heartbeat
    s_lastHeartbeat = now;
    linkSendStatus();
  }
  if (s.state == ScanState::Completed && s.resultSeq != s_ackedSeq && now - s_lastResultSend > RESULT_RESEND_MS)
    linkSendResult();                            // re-send until the app acknowledges
}
