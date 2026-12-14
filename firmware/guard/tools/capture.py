#!/usr/bin/env python3
"""Record raw GUARD samples from the ESP32 to a WAV file (development tool).

1. Upload the raw firmware:   pio run -e guard-raw -t upload
2. Close the serial monitor, then run:
       pip install pyserial
       python tools/capture.py COM5 quiet_baseline.wav --seconds 60      (Windows)
       python tools/capture.py /dev/ttyACM0 scratch_near.wav --seconds 60 (Linux/macOS)
3. Open the WAV in Audacity to listen and view the spectrum.

The file keeps the raw 12-bit ADC values (centred, scaled to 16-bit) at the
measured sample rate, so recordings can be re-processed later with any filter.
"""
import argparse
import struct
import sys
import time
import wave

import serial  # pip install pyserial


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("port")
    ap.add_argument("out")
    ap.add_argument("--seconds", type=float, default=30)
    ap.add_argument("--rate", type=int, default=16000, help="nominal rate written to the WAV header")
    args = ap.parse_args()

    ser = serial.Serial(args.port, 115200, timeout=1)  # USB CDC ignores the baud rate
    ser.reset_input_buffer()
    samples, frames, bad = [], 0, 0
    buf = bytearray()
    start = time.time()
    while time.time() - start < args.seconds:
        buf += ser.read(4096)
        while True:
            i = buf.find(b"\xa5\x5a")
            if i < 0:
                del buf[:-1]
                break
            if len(buf) < i + 4:
                break
            n = buf[i + 2] | (buf[i + 3] << 8)
            if n == 0 or n > 1024:
                bad += 1
                del buf[: i + 2]
                continue
            end = i + 4 + 2 * n
            if len(buf) < end:
                break
            samples.extend(struct.unpack_from("<%dH" % n, buf, i + 4))
            frames += 1
            del buf[:end]
        sys.stdout.write("\r%.0f s  %d samples" % (time.time() - start, len(samples)))
    elapsed = time.time() - start
    measured = len(samples) / elapsed if elapsed else 0
    print("\nframes %d, bad headers %d, measured rate %.0f Hz" % (frames, bad, measured))
    if not samples:
        sys.exit("no samples received: is the guard-raw firmware uploaded and the monitor closed?")
    clipped = sum(1 for s in samples if s <= 8 or s >= 4087)
    print("min %d  max %d  clipped %.3f%%" % (min(samples), max(samples), 100.0 * clipped / len(samples)))
    mean = sum(samples) / len(samples)
    with wave.open(args.out, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(args.rate)
        w.writeframes(b"".join(struct.pack("<h", max(-32768, min(32767, int((s - mean) * 16)))) for s in samples))
    print("saved", args.out)


if __name__ == "__main__":
    main()
