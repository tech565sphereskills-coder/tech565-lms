import hashlib
import hmac
import json
import urllib.error
import urllib.request
from decimal import Decimal
from django.conf import settings
from rest_framework import status
from rest_framework.exceptions import APIException


class GatewayNotConfiguredError(APIException):
    status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    default_detail = "Payment gateway credentials are not configured on this server."
    default_code = "gateway_not_configured"


class GatewayRequestError(APIException):
    status_code = status.HTTP_502_BAD_GATEWAY
    default_detail = "Unable to communicate with payment gateway."
    default_code = "gateway_error"


def _post_json(url: str, payload: dict, bearer_token: str) -> dict:
    body = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url=url,
        data=body,
        method="POST",
        headers={
            "Authorization": f"Bearer {bearer_token}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        raise GatewayRequestError(f"Gateway rejected initialization request ({exc.code}).") from exc
    except Exception as exc:
        raise GatewayRequestError("Gateway communication failure.") from exc


class PaystackGatewayClient:
    BASE_URL = "https://api.paystack.co"

    @classmethod
    def initialize_transaction(
        cls,
        email: str,
        amount_ngn: Decimal,
        reference: str,
        callback_url: str = "",
        metadata: dict | None = None,
    ) -> dict:
        secret = (getattr(settings, "PAYSTACK_SECRET_KEY", "") or "").strip()
        if not secret:
            raise GatewayNotConfiguredError(
                "Paystack is not configured. Set PAYSTACK_SECRET_KEY in environment variables."
            )
        payload = {
            "email": email,
            "amount": int(Decimal(amount_ngn) * 100),
            "reference": reference,
            "metadata": metadata or {},
        }
        if callback_url:
            payload["callback_url"] = callback_url
        res = _post_json(f"{cls.BASE_URL}/transaction/initialize", payload, secret)
        if not res.get("status") or not isinstance(res.get("data"), dict):
            raise GatewayRequestError("Unexpected Paystack initialization response.")
        data = res["data"]
        return {
            "checkout_url": data.get("authorization_url", ""),
            "access_code": data.get("access_code", ""),
            "reference": data.get("reference", reference),
        }

    @staticmethod
    def verify_webhook_signature(raw_body: bytes, signature_header: str) -> bool:
        secret = (getattr(settings, "PAYSTACK_SECRET_KEY", "") or "").strip()
        if not secret or not signature_header:
            return False
        computed = hmac.new(
            secret.encode("utf-8"), raw_body, hashlib.sha512
        ).hexdigest()
        return hmac.compare_digest(computed, signature_header.strip())


class FlutterwaveGatewayClient:
    BASE_URL = "https://api.flutterwave.com/v3"

    @classmethod
    def initialize_transaction(
        cls,
        email: str,
        customer_name: str,
        amount_ngn: Decimal,
        reference: str,
        callback_url: str = "",
        metadata: dict | None = None,
    ) -> dict:
        secret = (getattr(settings, "FLUTTERWAVE_SECRET_KEY", "") or "").strip()
        if not secret:
            raise GatewayNotConfiguredError(
                "Flutterwave is not configured. Set FLUTTERWAVE_SECRET_KEY in environment variables."
            )
        payload = {
            "tx_ref": reference,
            "amount": str(amount_ngn),
            "currency": "NGN",
            "redirect_url": callback_url or getattr(settings, "FRONTEND_URL", "http://localhost:5173"),
            "customer": {"email": email, "name": customer_name or email},
            "meta": metadata or {},
        }
        res = _post_json(f"{cls.BASE_URL}/payments", payload, secret)
        if res.get("status") != "success" or not isinstance(res.get("data"), dict):
            raise GatewayRequestError("Unexpected Flutterwave initialization response.")
        return {
            "checkout_url": res["data"].get("link", ""),
            "reference": reference,
        }

    @staticmethod
    def verify_webhook_hash(verif_hash_header: str) -> bool:
        expected = (getattr(settings, "FLUTTERWAVE_WEBHOOK_HASH", "") or "").strip()
        if not expected or not verif_hash_header:
            return False
        return hmac.compare_digest(expected, verif_hash_header.strip())
