// NakhLink GUARD — USB link to the NakhLink app
//
// GUARD talks to the app only over the USB cable: no Wi-Fi, no Bluetooth,
// no internet, no accounts. Messages are one JSON object per line.
//   app → device : {"cmd":"start"|"cancel"|"ack"|"ping", ...}
//   device → app : {"type":"status"|"progress"|"result", ...}
// Lines that do not start with '{' are human-readable diagnostics ("# ...")
// and are ignored by the app. See docs/guard-protocol.md.
#pragma once
#include <stdint.h>

void linkBegin();
void linkLoop();            // read commands, heartbeat, result re-sending
bool linkAppConnected();    // true if the app has talked to us in the last 10 s
void linkSendStatus(const char *error = nullptr);
void linkSendProgress();
void linkSendResult();
