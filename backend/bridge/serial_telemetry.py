"""Forward newline-delimited microcontroller readings to the ETDS telemetry API."""
import argparse
import csv
import json
import math
import os
import time
from datetime import datetime, timezone
from urllib.error import URLError
from urllib.request import Request, urlopen


def parse_readings(line, columns=None):
    if columns:
        values = next(csv.reader([line]))
        if len(values) != len(columns):
            raise ValueError("CSV column count does not match --columns")
        readings = {name: {"value": float(value), "unit": unit}
                    for (name, unit), value in zip(columns, values)}
    else:
        payload = json.loads(line)
        readings = payload.get("readings") if isinstance(payload, dict) else None
    if not isinstance(readings, dict) or not readings:
        raise ValueError("Expected a nonempty readings object")
    result = {}
    for name, reading in readings.items():
        if not isinstance(name, str) or not name or not isinstance(reading, dict):
            raise ValueError("Invalid reading")
        value, unit = reading.get("value"), reading.get("unit")
        if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
            raise ValueError("Reading values must be finite numbers")
        if not isinstance(unit, str) or not unit.strip():
            raise ValueError("Each reading needs a unit")
        result[name] = {"value": value, "unit": unit}
    return result


def parse_columns(text):
    if not text:
        return None
    columns = []
    for item in text.split(","):
        parts = item.split(":", 1)
        if len(parts) != 2 or not all(p.strip() for p in parts):
            raise ValueError("Use columns such as voltage:V,current:A")
        columns.append(tuple(p.strip() for p in parts))
    if len({name for name, _ in columns}) != len(columns):
        raise ValueError("Column names must be unique")
    return columns


def send_readings(url, device_id, device_key, readings, device_type="arduino_uno"):
    body = {
        "device_id": device_id, "device_type": device_type, "schema_version": 1,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "capabilities": list(readings), "readings": readings,
    }
    request = Request(url.rstrip("/") + "/api/ingest/telemetry",
                      data=json.dumps(body).encode(), method="POST",
                      headers={"Content-Type": "application/json", "X-Device-Key": device_key})
    with urlopen(request, timeout=10) as response:
        response.read()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", required=True, help="Serial port, for example COM3")
    parser.add_argument("--baud", type=int, default=9600)
    parser.add_argument("--device-type", default="arduino_uno", help="For example arduino_uno or esp32")
    parser.add_argument("--columns", help="CSV field names and units, for example voltage:V,current:A")
    args = parser.parse_args()
    try:
        columns = parse_columns(args.columns)
    except ValueError as exc:
        parser.error(str(exc))
    device_id = os.getenv("ETDS_DEVICE_ID")
    device_key = os.getenv("ETDS_DEVICE_KEY")
    if not device_id or not device_key:
        parser.error("Set ETDS_DEVICE_ID and ETDS_DEVICE_KEY for the registered meter")
    url = os.getenv("ETDS_API_URL", "http://localhost:8000")
    import serial
    print(f"Reading {args.port} at {args.baud} baud. Press Ctrl+C to stop.")
    try:
        while True:
            try:
                with serial.Serial(args.port, args.baud, timeout=1) as port:
                    pending = b""
                    while True:
                        raw = port.readline()
                        if not raw:
                            continue
                        pending += raw
                        if not pending.endswith(b"\n"):
                            if len(pending) > 65536:
                                pending = b""
                            continue
                        raw, pending = pending, b""
                        try:
                            readings = parse_readings(raw.decode("utf-8").strip(), columns)
                            send_readings(url, device_id, device_key, readings, args.device_type)
                            print("Reading forwarded")
                        except (ValueError, UnicodeError, csv.Error) as exc:
                            print(f"Skipped invalid serial line: {exc}")
                        except (URLError, TimeoutError, OSError) as exc:
                            print(f"Could not forward reading: {exc}")
            except serial.SerialException as exc:
                print(f"Serial port unavailable: {exc}. Retrying in 3 seconds.")
                time.sleep(3)
    except KeyboardInterrupt:
        print("Stopped.")


if __name__ == "__main__":
    main()
