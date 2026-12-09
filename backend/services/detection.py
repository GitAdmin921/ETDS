def inspect_readings(readings: dict) -> list[dict]:
    # Illustrative demo rules only; calibrate against reference instruments before use.
    events = []
    current = readings.get("current", {}).get("value")
    voltage = readings.get("voltage", {}).get("value")
    if current is not None and current < 0:
        events.append(dict(category="sensor_anomaly", severity="warning",
            title="Unexpected current reading",
            description="Negative current received. Verify sensor orientation and calibration."))
    if current is not None and current > 20:
        events.append(dict(category="abnormal_current", severity="critical",
            title="High current reading",
            description=f"{current} A exceeded the illustrative demo threshold of 20 A. Verify safely."))
    if voltage is not None and (voltage < 200 or voltage > 250):
        events.append(dict(category="voltage_event", severity="warning",
            title="Voltage outside demo range",
            description=f"{voltage} V is outside the illustrative 200–250 V range. Verify calibration."))
    return events
