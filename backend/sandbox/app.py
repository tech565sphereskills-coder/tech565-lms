import hmac
import json
import os
import subprocess
import sys
import tempfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


API_KEY = os.environ.get("CODE_SANDBOX_API_KEY", "").strip()
TIMEOUT_CAP = 5


def run_code_against_cases(language: str, source_code: str, test_cases: list[dict], timeout: int = 5) -> dict:
    lang = (language or "python").strip().lower()
    capped_timeout = max(1, min(int(timeout or TIMEOUT_CAP), 10))
    results = []
    any_error = ""

    with tempfile.TemporaryDirectory(prefix="t565_exec_") as workdir:
        if lang == "python":
            script_path = os.path.join(workdir, "solution.py")
            with open(script_path, "w", encoding="utf-8") as fh:
                fh.write(source_code)
            cmd = [sys.executable, "-I", script_path]
        elif lang in ("javascript", "js", "node"):
            script_path = os.path.join(workdir, "solution.js")
            with open(script_path, "w", encoding="utf-8") as fh:
                fh.write(source_code)
            cmd = ["node", script_path]
        else:
            return {
                "available": False,
                "execution_status": "unsupported_language",
                "stderr": f"Language '{lang}' runner is not installed in sandbox container.",
                "results": [],
            }

        for idx, tc in enumerate(test_cases or [{"name": "Run", "input_data": "", "expected_output": ""}]):
            stdin_val = str(tc.get("input_data", ""))
            expected = str(tc.get("expected_output", "")).strip()
            try:
                proc = subprocess.run(
                    cmd,
                    input=stdin_val,
                    capture_output=True,
                    text=True,
                    timeout=capped_timeout,
                    cwd=workdir,
                    env={"PATH": "/usr/local/bin:/usr/bin:/bin"},
                )
                stdout = (proc.stdout or "").strip()
                stderr = (proc.stderr or "").strip()
                if stderr and not any_error:
                    any_error = stderr
                passed = proc.returncode == 0 and (stdout == expected if expected else True)
                results.append(
                    {
                        "name": tc.get("name", f"Case {idx + 1}"),
                        "expected_output": expected,
                        "stdout": stdout,
                        "stderr": stderr,
                        "passed": passed,
                        "marks_weight": int(tc.get("marks_weight", 1)),
                    }
                )
            except subprocess.TimeoutExpired:
                any_error = "Execution timed out."
                results.append(
                    {
                        "name": tc.get("name", f"Case {idx + 1}"),
                        "expected_output": expected,
                        "stdout": "",
                        "stderr": "TimeoutExpired",
                        "passed": False,
                        "marks_weight": int(tc.get("marks_weight", 1)),
                    }
                )

    return {
        "available": True,
        "execution_status": "completed",
        "stderr": any_error,
        "results": results,
    }


class SandboxHandler(BaseHTTPRequestHandler):
    def do_POST(self):
        if self.path.rstrip("/") not in ("/execute", ""):
            self.send_error(404)
            return

        if API_KEY:
            auth = self.headers.get("Authorization", "")
            expected = f"Bearer {API_KEY}"
            if not hmac.compare_digest(auth, expected):
                self.send_response(401)
                self.end_headers()
                self.wfile.write(b'{"detail":"Unauthorized"}')
                return

        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length)
        payload = json.loads(raw.decode("utf-8"))
        limits = payload.get("limits") or {}
        res = run_code_against_cases(
            language=payload.get("language", "python"),
            source_code=payload.get("source_code", ""),
            test_cases=payload.get("test_cases", []),
            timeout=limits.get("timeout_seconds", 5),
        )
        encoded = json.dumps(res).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(encoded)))
        self.end_headers()
        self.wfile.write(encoded)

    def log_message(self, format, *args):
        return


if __name__ == "__main__":
    port = int(os.environ.get("SANDBOX_PORT", "9000"))
    ThreadingHTTPServer(("0.0.0.0", port), SandboxHandler).serve_forever()
