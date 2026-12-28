#!/usr/bin/env python3
"""
Wait for the Mizan API to become healthy before proceeding.

Usage:
    python scripts/wait_for_api.py
    python scripts/wait_for_api.py --url http://localhost:8000 --timeout 120
    python scripts/wait_for_api.py --then "python scripts/bulk_ingest.py data/"
"""

import argparse
import subprocess
import sys
import time
import urllib.error
import urllib.request


def wait_for(url: str, timeout: int) -> bool:
    deadline = time.time() + timeout
    attempt = 0
    while time.time() < deadline:
        attempt += 1
        try:
            with urllib.request.urlopen(url, timeout=5) as resp:
                if resp.status == 200:
                    print(f"\r  API is ready after {attempt} attempts ✓          ")
                    return True
        except Exception:
            pass
        print(f"\r  Waiting for {url} … (attempt {attempt})", end="", flush=True)
        time.sleep(3)
    return False


def main() -> None:
    parser = argparse.ArgumentParser(description="Wait for the Mizan API health endpoint.")
    parser.add_argument("--url", default="http://localhost:8000/health")
    parser.add_argument("--timeout", type=int, default=120, help="Seconds to wait (default 120)")
    parser.add_argument("--then", help="Shell command to run after the API is ready")
    args = parser.parse_args()

    print(f"Waiting for {args.url} (timeout: {args.timeout}s) …")
    if not wait_for(args.url, args.timeout):
        sys.exit(f"\nTimed out waiting for {args.url}")

    if args.then:
        print(f"Running: {args.then}")
        result = subprocess.run(args.then, shell=True)
        sys.exit(result.returncode)


if __name__ == "__main__":
    main()
