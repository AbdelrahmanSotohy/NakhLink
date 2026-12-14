// NakhLink GUARD — SSD1306 128×64 OLED status screens
#pragma once
#include <stdint.h>

bool displayBegin();            // scans 0x3C / 0x3D; false if no screen found
uint8_t displayAddress();
void displaySplash(const char *line);
void displayUpdate();           // draws the screen for the current state (call ~4×/s)
