import unittest
from serial_telemetry import parse_columns, parse_readings


class ReadingTests(unittest.TestCase):
    def test_json(self):
        result = parse_readings('{"readings":{"voltage":{"value":230,"unit":"V"}}}')
        self.assertEqual(result["voltage"], {"value": 230, "unit": "V"})

    def test_csv(self):
        result = parse_readings("230,2.4", parse_columns("voltage:V,current:A"))
        self.assertEqual(result["current"], {"value": 2.4, "unit": "A"})

    def test_invalid(self):
        for line in ('{"readings":{}}', '{"readings":{"x":{"value":true,"unit":"V"}}}'):
            with self.assertRaises(ValueError):
                parse_readings(line)
        with self.assertRaises(ValueError):
            parse_readings("230", parse_columns("voltage:V,current:A"))


if __name__ == "__main__":
    unittest.main()
