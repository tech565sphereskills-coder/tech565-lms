import json
import urllib.error
import urllib.request
from django.conf import settings


class SandboxExecutionClient:
    """
    HTTP client delegating untrusted student code execution to an isolated
    containerized sandbox service. Never executes untrusted code on the Django server.
    """

    @staticmethod
    def execute(
        language: str,
        source_code: str,
        test_cases: list[dict],
        timeout_seconds: int = 5,
    ) -> dict:
        lang = (language or "python").strip().lower()
        supported = set(getattr(settings, "SANDBOX_SUPPORTED_LANGUAGES", ["python"]))
        if lang not in supported:
            return {
                "available": False,
                "execution_status": "unsupported_language",
                "stderr": f"Language '{lang}' is not enabled in sandbox configuration.",
                "results": [],
            }

        sandbox_url = getattr(settings, "CODE_SANDBOX_URL", "").strip()
        if not sandbox_url:
            return {
                "available": False,
                "execution_status": "sandbox_unconfigured",
                "stderr": "CODE_SANDBOX_URL is not configured; queued for manual instructor grading.",
                "results": [],
            }

        payload = json.dumps(
            {
                "language": lang,
                "source_code": source_code,
                "test_cases": test_cases,
                "limits": {
                    "timeout_seconds": timeout_seconds,
                    "memory_mb": 128,
                    "cpu_limit": 1,
                    "network_disabled": True,
                    "readonly_fs": True,
                },
            }
        ).encode("utf-8")

        headers = {"Content-Type": "application/json"}
        api_key = getattr(settings, "CODE_SANDBOX_API_KEY", "").strip()
        if api_key:
            headers["Authorization"] = f"Bearer {api_key}"

        req = urllib.request.Request(
            sandbox_url,
            data=payload,
            headers=headers,
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout_seconds + 3) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                return {
                    "available": True,
                    "execution_status": data.get("status", "completed"),
                    "stderr": data.get("stderr", ""),
                    "results": data.get("results", []),
                }
        except Exception as exc:
            return {
                "available": False,
                "execution_status": "sandbox_error",
                "stderr": f"Sandbox execution failed: {exc}",
                "results": [],
            }
