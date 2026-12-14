// NakhLink GUARD — hardware-timed continuous ADC acquisition (DMA)
// Runs in its own FreeRTOS task at a higher priority than Wi-Fi/OLED code in
// loop(), so screen updates and USB messages don't interrupt sampling.
// The ESP32-C3 is single-core, so dropped samples are still possible under
// heavy load: they are counted and reported, never hidden.
#pragma once
#include <stdint.h>

typedef void (*SampleSink)(const uint16_t *samples, uint32_t count);

bool acqBegin(SampleSink sink);   // configure ADC + start task; false on failure
uint32_t acqDroppedSamples();     // estimated samples lost to DMA pool overflow
uint64_t acqTotalSamples();       // samples delivered since start
float acqMeasuredRateHz();        // measured over the last few seconds
const char *acqError();           // last error text, or "" if none
