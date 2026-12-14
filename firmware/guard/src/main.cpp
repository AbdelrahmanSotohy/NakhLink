// NakhLink GUARD — portable acoustic screening for red palm weevil activity
// ESP32-C3 Super Mini · piezo on GPIO4 · SSD1306 OLED on GPIO6/7
// Talks to the NakhLink app over the USB cable only: no Wi-Fi, no Bluetooth.
//
// EXPERIMENTAL: GUARD screens for vibration activity. It does not diagnose
// infestation and has not been validated against inspected palms.
#include <Arduino.h>
#include "config.h"
#include "acquisition.h"
#include "scan.h"
#include "display.h"
#include "link.h"

#ifdef GUARD_RAW_STREAM
// ---------- development mode: stream raw samples to a PC ----------
// Frame: 0xA5 0x5A, uint16 count (little endian), count × uint16 samples.
// Record with: python tools/capture.py <port> out.wav
static void rawSink(const uint16_t *samples, uint32_t count) {
  uint8_t hdr[4] = {0xA5, 0x5A, (uint8_t)(count & 0xFF), (uint8_t)(count >> 8)};
  Serial.write(hdr, 4);
  Serial.write(reinterpret_cast<const uint8_t *>(samples), count * 2);
}
#endif

static uint32_t s_lastProgress = 0, s_lastOled = 0, s_lastLog = 0;
static ScanState s_prevState = ScanState::Idle;
static uint32_t s_prevSeq = 0;

// BOOT button: short press = Fast scan (2 min), long press (>1.5 s) = Thorough
// scan (15 min), any press during a scan = cancel.
static void handleButton() {
  static bool wasDown = false;
  static uint32_t downAt = 0;
  bool down = digitalRead(PIN_BOOT_BUTTON) == LOW;
  if (down && !wasDown) downAt = millis();
  if (!down && wasDown && millis() - downAt > 40) {
    bool longPress = millis() - downAt > 1500;
    ScanInfo s = scanSnapshot();
    if (s.state == ScanState::Scanning) {
      scanCancel(nullptr);
      Serial.println("# button: scan cancelled");
    } else {
      char id[24];
      snprintf(id, sizeof id, "LOCAL-%08lX", (unsigned long)millis());
      const char *why;
      uint32_t dur = longPress ? SCAN_THOROUGH_S : SCAN_FAST_S;
      if (scanStart(id, "LOCAL-TREE", dur, &why)) Serial.printf("# button: started %s (%us)\n", id, (unsigned)dur);
    }
    linkSendStatus();
  }
  wasDown = down;
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_LED, OUTPUT);
  digitalWrite(PIN_LED, HIGH);              // off (active low)
  pinMode(PIN_BOOT_BUTTON, INPUT_PULLUP);
  delay(300);

  bool oled = displayBegin();
  displaySplash(oled ? "starting..." : "");
  scanInit();

#ifdef GUARD_RAW_STREAM
  Serial.setTxTimeoutMs(0);                 // never block sampling if no PC is reading
  if (!acqBegin(rawSink)) displaySplash(acqError());
  else displaySplash("RAW STREAM MODE");
  return;
#else
  Serial.printf("\n# NakhLink GUARD fw %s  device %s  (USB link, no wireless)\n", FW_VERSION, DEVICE_ID);
  Serial.printf("# OLED: %s (0x%02X)\n", oled ? "ok" : "not found", displayAddress());
  if (!acqBegin(scanProcess)) {
    Serial.printf("# ACQUISITION FAILED: %s\n", acqError());
    displaySplash(acqError());
  }
  linkBegin();
#endif
}

void loop() {
#ifdef GUARD_RAW_STREAM
  static uint32_t t = 0;
  if (millis() - t > 500) { t = millis(); digitalWrite(PIN_LED, !digitalRead(PIN_LED)); }
  delay(10);
  return;
#else
  handleButton();
  scanTick();
  linkLoop();

  ScanInfo s = scanSnapshot();
  uint32_t now = millis();

  // state changes → tell the app straight away
  if (s.state != s_prevState || s.resultSeq != s_prevSeq) {
    if (s.state == ScanState::Completed && s.resultSeq != s_prevSeq) {
      Serial.printf("# scan done: %s (%s) usable %us bursts %u (%.2f/min)\n", outcomeName(s.outcome), s.reason,
                    (unsigned)s.usableS, (unsigned)s.candidateBursts, s.burstsPerUsableMin);
      linkSendResult();
    }
    linkSendStatus();
    s_prevState = s.state;
    s_prevSeq = s.resultSeq;
  }

  if (now - s_lastProgress >= PROGRESS_INTERVAL_MS) {
    s_lastProgress = now;
    linkSendProgress();
  }
  if (now - s_lastOled >= OLED_INTERVAL_MS) {
    s_lastOled = now;
    displayUpdate();
  }
  if (now - s_lastLog >= 1000 && !linkAppConnected()) {   // human diagnostics when no app is attached
    s_lastLog = now;
    Serial.printf("# rate %.0f Hz | drop %u | rms %.1f | raw sd %.1f | peak f %.0f Hz | band %.0f%% | %s %u%%\n",
                  acqMeasuredRateHz(), (unsigned)acqDroppedSamples(), s.lastRms, s.rawStd, s.dominantHz,
                  s.bandFraction * 100, stateName(s.state), s.progressPercent);
  }

  // LED: slow blink idle, fast blink scanning, solid on result
  bool on = s.state == ScanState::Scanning ? (now / 150) % 2 : s.state == ScanState::Completed ? true : (now / 1000) % 2;
  digitalWrite(PIN_LED, on ? LOW : HIGH);
  delay(5);
#endif
}
