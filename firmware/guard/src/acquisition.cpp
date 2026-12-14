#include "acquisition.h"
#include "config.h"
#include <Arduino.h>
#include "esp_idf_version.h"

// Works with both ESP32 Arduino setups:
//   • standard PlatformIO "espressif32" (Arduino 2.x, ESP-IDF 4.4): driver/adc.h
//   • pioarduino (Arduino 3.x, ESP-IDF 5.x): esp_adc/adc_continuous.h
#if ESP_IDF_VERSION_MAJOR >= 5
#include "esp_adc/adc_continuous.h"
#define GUARD_IDF5 1
static adc_continuous_handle_t s_handle = nullptr;
#else
#include "driver/adc.h"
#define GUARD_IDF5 0
#endif
static SampleSink s_sink = nullptr;
static volatile uint32_t s_overflows = 0;
static volatile uint64_t s_total = 0;
static volatile float s_rate = 0;
static const char *s_error = "";

static constexpr uint32_t kBytesPerResult = SOC_ADC_DIGI_RESULT_BYTES;   // 4 on ESP32-C3
static constexpr uint32_t kSamplesPerFrame = ADC_FRAME_BYTES / kBytesPerResult;

#if GUARD_IDF5
// Called from the ADC ISR when the DMA pool is full and data is discarded.
static bool IRAM_ATTR onPoolOverflow(adc_continuous_handle_t, const adc_continuous_evt_data_t *, void *) {
  s_overflows = s_overflows + 1;
  return false;
}
static inline esp_err_t readFrame(uint8_t *buf, uint32_t len, uint32_t *got) {
  return adc_continuous_read(s_handle, buf, len, got, 200);
}
#else
static inline esp_err_t readFrame(uint8_t *buf, uint32_t len, uint32_t *got) {
  esp_err_t err = adc_digi_read_bytes(buf, len, got, 200);
  // IDF 4.4 reports lost data as INVALID_STATE but still returns the bytes it has
  if (err == ESP_ERR_INVALID_STATE) { s_overflows = s_overflows + 1; err = ESP_OK; }
  return err;
}
#endif

static void acqTask(void *) {
  static uint8_t raw[ADC_FRAME_BYTES];
  static uint16_t samples[ADC_FRAME_BYTES / SOC_ADC_DIGI_RESULT_BYTES];
  uint64_t rateCount = 0;
  uint32_t rateStart = micros();

  for (;;) {
    uint32_t got = 0;
    esp_err_t err = readFrame(raw, sizeof(raw), &got);
    if (err == ESP_ERR_TIMEOUT) continue;
    if (err != ESP_OK) { s_error = "adc read failed"; vTaskDelay(1); continue; }

    uint32_t n = 0;
    for (uint32_t i = 0; i + kBytesPerResult <= got; i += kBytesPerResult) {
      const adc_digi_output_data_t *p = reinterpret_cast<const adc_digi_output_data_t *>(&raw[i]);
      if (p->type2.unit != 0 || p->type2.channel != (PIN_PIEZO & 0x7)) continue;   // ADC1, our channel only
      samples[n++] = p->type2.data;
    }
    if (n == 0) continue;
    s_total = s_total + n;
    rateCount += n;
    uint32_t now = micros();
    if (now - rateStart >= 2000000UL) {   // update the measured rate every ~2 s
      s_rate = rateCount * 1e6f / (float)(now - rateStart);
      rateCount = 0;
      rateStart = now;
    }
    if (s_sink) s_sink(samples, n);
  }
}

bool acqBegin(SampleSink sink) {
  s_sink = sink;
#if GUARD_IDF5
  adc_continuous_handle_cfg_t hcfg = {};
  hcfg.max_store_buf_size = ADC_POOL_BYTES;
  hcfg.conv_frame_size = ADC_FRAME_BYTES;
  if (adc_continuous_new_handle(&hcfg, &s_handle) != ESP_OK) { s_error = "adc handle failed"; return false; }

  adc_digi_pattern_config_t pattern = {};
  pattern.atten = ADC_ATTEN_DB_12;           // widest input range; real usable range ~0.1–2.5 V, check your module
  pattern.channel = PIN_PIEZO & 0x7;         // GPIO4 = ADC1_CH4 on ESP32-C3
  pattern.unit = ADC_UNIT_1;
  pattern.bit_width = SOC_ADC_DIGI_MAX_BITWIDTH;

  adc_continuous_config_t cfg = {};
  cfg.pattern_num = 1;
  cfg.adc_pattern = &pattern;
  cfg.sample_freq_hz = SAMPLE_RATE_HZ;
  cfg.conv_mode = ADC_CONV_SINGLE_UNIT_1;
  cfg.format = ADC_DIGI_OUTPUT_FORMAT_TYPE2;
  if (adc_continuous_config(s_handle, &cfg) != ESP_OK) { s_error = "adc config failed"; return false; }

  adc_continuous_evt_cbs_t cbs = {};
  cbs.on_pool_ovf = onPoolOverflow;
  adc_continuous_register_event_callbacks(s_handle, &cbs, nullptr);

  if (adc_continuous_start(s_handle) != ESP_OK) { s_error = "adc start failed"; return false; }
#else
  adc_digi_init_config_t icfg = {};
  icfg.max_store_buf_size = ADC_POOL_BYTES;
  icfg.conv_num_each_intr = ADC_FRAME_BYTES;
  icfg.adc1_chan_mask = BIT(PIN_PIEZO & 0x7);   // GPIO4 = ADC1_CH4 on ESP32-C3
  icfg.adc2_chan_mask = 0;
  if (adc_digi_initialize(&icfg) != ESP_OK) { s_error = "adc init failed"; return false; }

  static adc_digi_pattern_config_t pattern = {};
  pattern.atten = ADC_ATTEN_DB_11;            // widest input range in IDF 4.4
  pattern.channel = PIN_PIEZO & 0x7;
  pattern.unit = 0;                           // 0 = ADC1 in the IDF 4.4 pattern format
  pattern.bit_width = SOC_ADC_DIGI_MAX_BITWIDTH;

  adc_digi_configuration_t cfg = {};
  cfg.conv_limit_en = false;                  // ESP32-C3: no conversion limit
  cfg.conv_limit_num = 250;
  cfg.pattern_num = 1;
  cfg.adc_pattern = &pattern;
  cfg.sample_freq_hz = SAMPLE_RATE_HZ;
  cfg.conv_mode = ADC_CONV_SINGLE_UNIT_1;
  cfg.format = ADC_DIGI_OUTPUT_FORMAT_TYPE2;
  if (adc_digi_controller_configure(&cfg) != ESP_OK) { s_error = "adc config failed"; return false; }
  if (adc_digi_start() != ESP_OK) { s_error = "adc start failed"; return false; }
#endif
  // Priority 5: above loop() (1), so screen and USB work don't interrupt sampling.
  if (xTaskCreate(acqTask, "acq", 8192, nullptr, 5, nullptr) != pdPASS) { s_error = "task create failed"; return false; }
  return true;
}

uint32_t acqDroppedSamples() { return s_overflows * kSamplesPerFrame; }
uint64_t acqTotalSamples() { return s_total; }
float acqMeasuredRateHz() { return s_rate; }
const char *acqError() { return s_error; }
