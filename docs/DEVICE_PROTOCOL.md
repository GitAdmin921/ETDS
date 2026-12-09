# ETDS Device Protocol v1

POST `/api/ingest/telemetry` over HTTPS.
Header: `X-Device-Key: <unique device secret>`

Example:
```json
{
  "device_id": "ETDS-M001",
  "schema_version": 1,
  "device_type": "smart_meter_node",
  "timestamp": "2026-12-09T15:00:00Z",
  "capabilities": ["current", "voltage"],
  "readings": {
    "current": {"value": 2.45, "unit": "A"},
    "voltage": {"value": 230.0, "unit": "V"}
  }
}
```

The device must first be registered by an administrator. The device secret is returned
once and must remain on the device, never in frontend code. Capabilities are merged into
the registry when valid telemetry arrives. Firmware and a compatible decoder are still
required for each new hardware type. Use UTC timestamps and truthful units.
