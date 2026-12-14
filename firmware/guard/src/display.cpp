#include "display.h"
#include "config.h"
#include "scan.h"
#include "link.h"
#include "acquisition.h"
#include <Arduino.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

static Adafruit_SSD1306 s_oled(128, 64, &Wire, -1);
static uint8_t s_addr = 0;

static bool probe(uint8_t a) {
  Wire.beginTransmission(a);
  return Wire.endTransmission() == 0;
}

bool displayBegin() {
  Wire.begin(PIN_OLED_SDA, PIN_OLED_SCL);
  Wire.setClock(400000);
  if (probe(0x3C)) s_addr = 0x3C;
  else if (probe(0x3D)) s_addr = 0x3D;
  else return false;
  if (!s_oled.begin(SSD1306_SWITCHCAPVCC, s_addr)) { s_addr = 0; return false; }
  s_oled.setTextColor(SSD1306_WHITE);
  s_oled.setTextWrap(false);
  return true;
}

uint8_t displayAddress() { return s_addr; }

void displaySplash(const char *line) {
  if (!s_addr) return;
  s_oled.clearDisplay();
  s_oled.setTextSize(1);
  s_oled.setCursor(0, 0);  s_oled.print("NakhLink");
  s_oled.setTextSize(2);
  s_oled.setCursor(0, 14); s_oled.print("GUARD");
  s_oled.setTextSize(1);
  s_oled.setCursor(0, 40); s_oled.print(line);
  s_oled.setCursor(0, 54); s_oled.print("fw " FW_VERSION);
  s_oled.display();
}

// Horizontal bar 0..1
static void bar(int y, float frac) {
  if (frac < 0) frac = 0;
  if (frac > 1) frac = 1;
  s_oled.drawRect(0, y, 128, 7, SSD1306_WHITE);
  s_oled.fillRect(2, y + 2, (int)(124 * frac), 3, SSD1306_WHITE);
}

static void header() {
  s_oled.setTextSize(1);
  s_oled.setCursor(0, 0);
  s_oled.print(DEVICE_ID);
  s_oled.setCursor(74, 0);
  s_oled.print(linkAppConnected() ? "APP " : "    ");
  s_oled.print((int)(acqMeasuredRateHz() / 1000));
  s_oled.print("k");
  s_oled.drawFastHLine(0, 9, 128, SSD1306_WHITE);
}

void displayUpdate() {
  if (!s_addr) return;
  ScanInfo s = scanSnapshot();
  s_oled.clearDisplay();
  header();
  // live level bar: log-ish scale so quiet and loud signals both show
  float level = s.liveLevel <= 0 ? 0 : log10f(1 + s.liveLevel) / log10f(1 + QUALITY_MAX_RMS);

  switch (s.state) {
    case ScanState::Scanning: {
      uint32_t left = s.durationS - s.elapsedS;
      s_oled.setCursor(0, 12);
      s_oled.printf("%s %s", s.fast ? "FAST" : "THOROUGH", s.treeId);
      s_oled.setTextSize(2);
      s_oled.setCursor(0, 22);
      s_oled.printf("%02u:%02u", (unsigned)(left / 60), (unsigned)(left % 60));
      s_oled.setTextSize(1);
      s_oled.setCursor(72, 22); s_oled.printf("ok %us", (unsigned)s.usableS);
      s_oled.setCursor(72, 31); s_oled.printf("bu %u", (unsigned)s.candidateBursts);
      bar(41, s.progressPercent / 100.0f);
      bar(52, level);
      break;
    }
    case ScanState::Completed: {
      s_oled.setCursor(0, 12); s_oled.print("RESULT (experimental)");
      s_oled.setCursor(0, 24);
      s_oled.setTextSize(1);
      if (s.outcome == Outcome::Suspicious) s_oled.print("SUSPICIOUS ACTIVITY");
      else if (s.outcome == Outcome::NoSuspicious) s_oled.print("NO SUSPICIOUS ACTIV.");
      else s_oled.print("INCONCLUSIVE");
      s_oled.setCursor(0, 36); s_oled.printf("%s", s.reason);
      s_oled.setCursor(0, 48); s_oled.printf("use %us  %.1f/min", (unsigned)s.usableS, s.burstsPerUsableMin);
      s_oled.setCursor(0, 56); s_oled.print("BOOT: new scan");
      break;
    }
    case ScanState::Cancelled:
      s_oled.setCursor(0, 20); s_oled.print("Scan cancelled");
      s_oled.setCursor(0, 36); s_oled.print("BOOT: new scan");
      break;
    case ScanState::Error:
      s_oled.setCursor(0, 20); s_oled.print("ERROR");
      s_oled.setCursor(0, 32); s_oled.print(acqError());
      break;
    default: {
      s_oled.setCursor(0, 13); s_oled.print(linkAppConnected() ? "App connected (USB)" : "Ready - BOOT or app");
      s_oled.setCursor(0, 24); s_oled.print("BOOT short: Fast 2min");
      s_oled.setCursor(0, 33); s_oled.print("BOOT long: Thorough 15m");
      s_oled.setCursor(0, 44); s_oled.printf("level %.1f", s.liveLevel);
      bar(54, level);
      break;
    }
  }
  s_oled.display();
}
