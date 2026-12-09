import os, time, random, requests
from datetime import datetime, timezone
api = os.getenv("ETDS_API_URL", "http://localhost:8000")
device = os.getenv("ETDS_DEVICE_ID", "ETDS-DEMO-001")
key = os.getenv("ETDS_DEVICE_KEY", "paste-device-key-here")
while True:
    body = {"device_id": device, "schema_version": 1, "device_type": "demo_meter_node",
      "timestamp": datetime.now(timezone.utc).isoformat(),
      "capabilities": ["current", "voltage", "power"],
      "readings": {"current": {"value": round(random.uniform(1,5),2), "unit":"A"},
                   "voltage": {"value": round(random.uniform(225,235),1), "unit":"V"},
                   "power": {"value": round(random.uniform(200,900),1), "unit":"W"}}}
    r = requests.post(f"{api}/api/ingest/telemetry", json=body,
                      headers={"X-Device-Key": key}, timeout=10)
    print(r.status_code, r.text)
    time.sleep(3)
