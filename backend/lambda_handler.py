"""
shai.services Serverless API (AWS Lambda + API Gateway + DynamoDB)
Endpoints:
  - GET  /visits   -> returns current atomic visit count from DynamoDB
  - POST /visits   -> atomically increments visit count & returns updated count
  - POST /contact  -> validates & persists recruiter inquiry to DynamoDB (+ optional Slack alert)
  - GET  /health   -> lightweight health/smoke-test probe for CI/CD
"""
import datetime
import json
import os
import re
import urllib.request
import uuid
import boto3
from botocore.exceptions import BotoCoreError, ClientError

TABLE_NAME = os.environ.get("DYNAMODB_TABLE_NAME", "shai-services-telemetry")
ALLOWED_ORIGIN = os.environ.get("ALLOWED_ORIGIN", "https://shai.services")
SLACK_WEBHOOK_URL = os.environ.get("SLACK_WEBHOOK_URL", "").strip()
AWS_ENDPOINT_URL = os.environ.get("AWS_ENDPOINT_URL", "").strip()
AWS_REGION = os.environ.get("AWS_REGION", os.environ.get("AWS_DEFAULT_REGION", "il-central-1"))

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
_TABLE = None


def get_table():
    global _TABLE
    if _TABLE is None:
        kwargs = {"region_name": AWS_REGION}
        if AWS_ENDPOINT_URL:
            kwargs["endpoint_url"] = AWS_ENDPOINT_URL
        ddb = boto3.resource("dynamodb", **kwargs)
        _TABLE = ddb.Table(TABLE_NAME)
    return _TABLE


def cors_headers(event: dict) -> dict:
    headers = event.get("headers") or {}
    origin = headers.get("origin") or headers.get("Origin") or ""
    allowed = ALLOWED_ORIGIN
    # Allow both custom domain, GitHub Pages preview, and local dev during testing
    if origin in (
        "https://shai.services",
        "https://www.shai.services",
        "https://shaititelbaum.github.io",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ):
        allowed = origin
    return {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": allowed,
        "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Cache-Control": "no-store",
    }


def response(event: dict, status_code: int, payload: dict) -> dict:
    return {
        "statusCode": status_code,
        "headers": cors_headers(event),
        "body": json.dumps(payload),
    }


def notify_slack(name: str, email: str, message: str) -> None:
    if not SLACK_WEBHOOK_URL:
        return
    body = json.dumps({
        "attachments": [
            {
                "color": "#22D3EE",
                "mrkdwn_in": ["text", "fields"],
                "text": ":envelope_with_arrow: *New Contact Form Inquiry — shai.services*",
                "fields": [
                    {"title": "From", "value": f"{name} (`{email}`)", "short": False},
                    {"title": "Message", "value": message[:500], "short": False},
                ],
                "footer": f"AWS Lambda ({AWS_REGION}) | DynamoDB: {TABLE_NAME}",
            }
        ]
    }).encode("utf-8")
    req = urllib.request.Request(
        SLACK_WEBHOOK_URL,
        data=body,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=4):
            pass
    except Exception:
        pass


def handle_visits(event: dict, method: str) -> dict:
    table = get_table()
    if method == "POST":
        res = table.update_item(
            Key={"pk": "COUNTER", "sk": "VISITS"},
            UpdateExpression="SET #c = if_not_exists(#c, :zero) + :inc, updated_at = :ts",
            ExpressionAttributeNames={"#c": "count"},
            ExpressionAttributeValues={
                ":zero": 0,
                ":inc": 1,
                ":ts": datetime.datetime.now(datetime.timezone.utc).isoformat(),
            },
            ReturnValues="UPDATED_NEW",
        )
        count = int(res["Attributes"]["count"])
    else:
        res = table.get_item(Key={"pk": "COUNTER", "sk": "VISITS"})
        count = int(res.get("Item", {}).get("count", 0))

    return response(event, 200, {"visits": count, "region": AWS_REGION, "status": "ok"})


def handle_contact(event: dict) -> dict:
    raw_body = event.get("body") or "{}"
    try:
        data = json.loads(raw_body)
    except json.JSONDecodeError:
        return response(event, 400, {"error": "Invalid JSON payload"})

    # Simple honeypot anti-spam trap (hidden field must stay empty)
    if str(data.get("website", "")).strip():
        return response(event, 200, {"status": "accepted"})

    name = str(data.get("name", "")).strip()[:100]
    email = str(data.get("email", "")).strip()[:160]
    message = str(data.get("message", "")).strip()[:1500]

    if len(name) < 2:
        return response(event, 400, {"error": "Please enter your name (at least 2 characters)."})
    if not EMAIL_RE.match(email):
        return response(event, 400, {"error": "Please enter a valid email address."})
    if len(message) < 5:
        return response(event, 400, {"error": "Please enter a short message (at least 5 characters)."})

    now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()
    msg_id = f"MSG#{now_iso}#{uuid.uuid4().hex[:8]}"
    table = get_table()
    table.put_item(
        Item={
            "pk": "CONTACT",
            "sk": msg_id,
            "name": name,
            "email": email,
            "message": message,
            "created_at": now_iso,
        }
    )
    notify_slack(name, email, message)
    return response(event, 201, {"status": "received", "id": msg_id})


def lambda_handler(event: dict, context=None) -> dict:
    method = (
        event.get("httpMethod")
        or event.get("requestContext", {}).get("http", {}).get("method")
        or "GET"
    ).upper()
    path = (
        event.get("path")
        or event.get("rawPath")
        or "/"
    ).rstrip("/") or "/"

    if method == "OPTIONS":
        return response(event, 204, {})

    try:
        if path.endswith("/health"):
            return response(event, 200, {"status": "healthy", "service": "shai.services-api", "region": AWS_REGION})
        if path.endswith("/visits"):
            return handle_visits(event, method)
        if path.endswith("/contact") and method == "POST":
            return handle_contact(event)
        return response(event, 404, {"error": f"Route not found: {method} {path}"})
    except (BotoCoreError, ClientError) as exc:
        return response(event, 500, {"error": "Backend storage error", "detail": str(exc)})
