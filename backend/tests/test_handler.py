import json
import os
import sys
import unittest
from unittest.mock import MagicMock, patch

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
import lambda_handler as api  # noqa: E402


class TestShaiServicesApi(unittest.TestCase):
    def test_health_endpoint(self):
        res = api.lambda_handler({"httpMethod": "GET", "path": "/health"})
        self.assertEqual(res["statusCode"], 200)
        body = json.loads(res["body"])
        self.assertEqual(body["status"], "healthy")

    def test_cors_preflight(self):
        res = api.lambda_handler({
            "httpMethod": "OPTIONS",
            "path": "/visits",
            "headers": {"Origin": "https://shai.services"},
        })
        self.assertEqual(res["statusCode"], 204)
        self.assertEqual(res["headers"]["Access-Control-Allow-Origin"], "https://shai.services")

    def test_visits_post_increments_atomically(self):
        mock_table = MagicMock()
        mock_table.update_item.return_value = {"Attributes": {"count": 42}}
        with patch.object(api, "get_table", return_value=mock_table):
            res = api.lambda_handler({"httpMethod": "POST", "path": "/visits"})
        self.assertEqual(res["statusCode"], 200)
        self.assertEqual(json.loads(res["body"])["visits"], 42)
        mock_table.update_item.assert_called_once()

    def test_contact_validation_rejects_bad_email(self):
        res = api.lambda_handler({
            "httpMethod": "POST",
            "path": "/contact",
            "body": json.dumps({"name": "Alice", "email": "not-an-email", "message": "Hello there!"}),
        })
        self.assertEqual(res["statusCode"], 400)

    def test_contact_persists_valid_message(self):
        mock_table = MagicMock()
        with patch.object(api, "get_table", return_value=mock_table), patch.object(api, "notify_slack"):
            res = api.lambda_handler({
                "httpMethod": "POST",
                "path": "/contact",
                "body": json.dumps({
                    "name": "Recruiter",
                    "email": "hiring@example.com",
                    "message": "Loved your DevOps portfolio!",
                }),
            })
        self.assertEqual(res["statusCode"], 201)
        mock_table.put_item.assert_called_once()

    def test_contact_honeypot_silently_drops_spam(self):
        mock_table = MagicMock()
        with patch.object(api, "get_table", return_value=mock_table):
            res = api.lambda_handler({
                "httpMethod": "POST",
                "path": "/contact",
                "body": json.dumps({
                    "name": "Bot",
                    "email": "bot@spam.test",
                    "message": "Buy crypto",
                    "website": "http://spam.link",
                }),
            })
        self.assertEqual(res["statusCode"], 200)
        mock_table.put_item.assert_not_called()

    def test_telemetry_post_rejects_bad_key(self):
        with patch.object(api, "TELEMETRY_API_KEY", "super-secret"):
            res = api.lambda_handler({
                "httpMethod": "POST",
                "path": "/telemetry",
                "headers": {"X-Telemetry-Key": "wrong"},
                "body": json.dumps({"pi_uptime_sec": 1000}),
            })
        self.assertEqual(res["statusCode"], 401)

    def test_telemetry_post_persists_with_valid_key(self):
        mock_table = MagicMock()
        with patch.object(api, "TELEMETRY_API_KEY", "super-secret"), patch.object(api, "get_table", return_value=mock_table):
            res = api.lambda_handler({
                "httpMethod": "POST",
                "path": "/telemetry",
                "headers": {"X-Telemetry-Key": "super-secret"},
                "body": json.dumps({"pi_uptime_sec": 22832, "nas_uptime_sec": 8744798, "containers_running": 17}),
            })
        self.assertEqual(res["statusCode"], 200)
        self.assertEqual(json.loads(res["body"])["containers_running"], 17)
        mock_table.put_item.assert_called_once()

    def test_telemetry_get_returns_live_metrics(self):
        mock_table = MagicMock()
        mock_table.get_item.return_value = {
            "Item": {
                "pi_uptime_sec": 22832,
                "nas_uptime_sec": 8744798,
                "containers_running": 17,
                "updated_at": "2026-12-18T15:00:00+00:00",
            }
        }
        with patch.object(api, "get_table", return_value=mock_table):
            res = api.lambda_handler({"httpMethod": "GET", "path": "/telemetry"})
        self.assertEqual(res["statusCode"], 200)
        body = json.loads(res["body"])
        self.assertEqual(body["status"], "ok")
        self.assertEqual(body["nas_uptime_sec"], 8744798)


if __name__ == "__main__":
    unittest.main()
