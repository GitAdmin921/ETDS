# Meter monitoring

Overview and Meters display readings received by the ETDS telemetry API.
Choose a meter to inspect its latest values, recent history, and gauges.
The chart can switch between the measurements reported by that meter.
Gauge scales adapt to observed values and do not represent safety limits.
The Live map groups devices by their registered location labels. Select a
location and open **Set location coordinates**. Enter latitude and longitude,
use the browser's location when appropriate, or choose **Place on map** and
click the location. Saved positions are shared with the workspace. Restart
the backend after updating so it creates the new location table.

The default map uses bundled Natural Earth country outlines. Enable **Street
map (OpenStreetMap)** for roads and street detail. This option requests tiles
from OpenStreetMap, which receives the viewed area and the browser's IP
address. The option is off by default. Preview positions are fictional and
changes in preview stay in the browser.
The 3D district remains available under the workspace menu.

## Arduino Uno serial bridge

The repository does not include the original Arduino sketch or its serial
format. The bridge supports newline-delimited JSON with a `readings` object:

```json
{"readings":{"voltage":{"value":230.0,"unit":"V"},"current":{"value":2.4,"unit":"A"}}}
```

Alternatively, use `--columns voltage:V,current:A` for CSV lines such as
`230.0,2.4`. Include only measurements that the sketch actually reports.
The bridge does not convert raw ADC counts into electrical measurements.

With the ETDS backend running and the meter already registered, install the
bridge dependency and run it from the repository root:

```powershell
python -m pip install -r backend/bridge/requirements.txt
$env:ETDS_DEVICE_ID = "YOUR_REGISTERED_DEVICE_ID"
$env:ETDS_DEVICE_KEY = "YOUR_EXISTING_DEVICE_KEY"
$env:ETDS_API_URL = "http://localhost:8000"
python backend/bridge/serial_telemetry.py --port COM3 --baud 9600
```

Use the port and baud rate for your sketch. For CSV, append
`--columns voltage:V,current:A` to the command. Sign in to the normal ETDS
workspace to view incoming readings. The `?preview=1` workspace generates
sample readings locally and does not connect to hardware.

The bridge forwards each valid line immediately. Lines received while the
backend is unavailable are not buffered. Keep the serial monitor closed while
the bridge is using the port.

## ESP32 and ESP8266

An ESP can use the same serial bridge if its firmware prints the JSON or CSV
format above. Add `--device-type esp32` or `--device-type esp8266` to the
bridge command. Use the corresponding registered device ID and key.

An ESP with its own network connection can also send the telemetry payload
described in [DEVICE_PROTOCOL.md](DEVICE_PROTOCOL.md) directly to ETDS.
If the Uno supplies measurements to the ESP, the ESP firmware must read
those values and forward them. Connecting boards alone does not start the
stream. The dashboard shows only the measurements actually sent.
