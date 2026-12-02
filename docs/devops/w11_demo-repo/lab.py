#!/usr/bin/env python3
"""Week12 scoped lab helper. Python 3.10+, Linux/macOS/WSL, Compose v2."""

import argparse
import fcntl
import hashlib
import json
import math
import os
import re
import signal
import subprocess
import sys
import time
import uuid
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import urlopen

from app.domain import validate_config
from app.gate import gate, save


ROOT = Path(__file__).resolve().parent
PROJECT = "week12-" + hashlib.sha256(str(ROOT).encode()).hexdigest()[:12]

PORTS = {
    name: int(os.environ.get(f"W12_{name.upper()}_PORT", default))
    for name, default in (
        ("api", 18112),
        ("prom", 19112),
        ("grafana", 13112),
    )
}
URL = {name: f"http://127.0.0.1:{port}" for name, port in PORTS.items()}

CFG = ROOT / "config/runtime.json"
QUERIES = {
    "up": 'up{job="api"}',
    "rate": 'sum(rate(reliability_requests_total{job="api"}[15s]))',
    "errors": (
        'sum(rate(reliability_requests_total{job="api",status="503"}[15s])) '
        '/ sum(rate(reliability_requests_total{job="api"}[15s]))'
    ),
    "active": 'reliability_active{job="api"}',
    "waiting": 'reliability_waiting{job="api"}',
}


def dump(value):
    """Print a value as readable JSON."""
    print(json.dumps(value, ensure_ascii=False, indent=2))


def write(path, value):
    """Write a value as readable JSON, creating its parent directory."""
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n")


def command(*args):
    """Build a Docker Compose command scoped to this lab directory."""
    return [
        "docker",
        "compose",
        "-p",
        PROJECT,
        "-f",
        str(ROOT / "compose.yaml"),
        *args,
    ]


def compose(*args, capture=False, check=True, timeout=180):
    """Run Docker Compose with the lab's project name and working directory."""
    environment = dict(os.environ, COMPOSE_PROJECT_NAME=PROJECT)
    return subprocess.run(
        command(*args),
        cwd=ROOT,
        env=environment,
        capture_output=capture,
        text=True,
        check=check,
        timeout=timeout,
    )


def http(url):
    """Make an HTTP request and return the status and raw response body."""
    try:
        with urlopen(url, timeout=5) as response:
            return response.status, response.read()
    except HTTPError as response:
        return response.code, response.read()


def get(url):
    """Read a successful JSON response."""
    status, raw_body = http(url)
    if status != 200:
        raise RuntimeError(f"HTTP {status}: {url}")
    return json.loads(raw_body)


def current():
    """Return the validated active runtime configuration."""
    return validate_config(json.loads(CFG.read_text()))


def query(expression):
    """Run a named or literal Prometheus query."""
    prometheus_expression = QUERIES.get(expression, expression)
    query_string = urlencode({"query": prometheus_expression})
    response = get(URL["prom"] + "/api/v1/query?" + query_string)
    return response["data"]["result"]


def ready():
    """Wait until all long-running services report readiness."""
    services = (
        ("api", "/readyz"),
        ("prom", "/-/ready"),
        ("grafana", "/api/health"),
    )

    for service, path in services:
        deadline = time.monotonic() + 60
        while True:
            try:
                if http(URL[service] + path)[0] == 200:
                    break
            except (URLError, TimeoutError):
                pass

            if time.monotonic() > deadline:
                raise RuntimeError(service + " not ready")
            time.sleep(1)


def probe():
    """Call the business endpoint and print its response."""
    status, raw_body = http(URL["api"] + "/quotes/42")
    result = {
        "status": status,
        "body": json.loads(raw_body),
    }
    dump(result)
    return result


def profile_check():
    """Validate the k6 scenario and acceptance thresholds."""
    process = compose(
        "run",
        "--rm",
        "--no-deps",
        "-T",
        "k6",
        "inspect",
        "/scripts/load.js",
        capture=True,
    )
    data = json.loads(process.stdout)
    scenarios = data.get("scenarios") or {}
    steady = scenarios.get("steady", {})
    expected = {
        "executor": "constant-arrival-rate",
        "rate": 20,
        "timeUnit": "1s",
        "duration": "30s",
        "preAllocatedVUs": 20,
        "maxVUs": 40,
        "gracefulStop": "5s",
    }

    invalid_scenario = set(scenarios) != {"steady"} or any(
        steady.get(key) != value for key, value in expected.items()
    )
    if invalid_scenario:
        raise RuntimeError(
            "A mérési szerződés még nincs kész: 20 iteráció/s, 30 s, "
            "20/40 VU, 5 s gracefulStop kell."
        )

    thresholds = {
        "business_success": ["rate>0.99"],
        "http_req_duration": ["p(95)<250"],
        "dropped_iterations": ["count==0"],
    }
    if data.get("thresholds") != thresholds:
        raise RuntimeError(
            "A három elfogadási küszöb eltér a FELADAT.md szerződésétől."
        )

    return data


def values(summary):
    """Extract the values used by the acceptance decision from a k6 summary."""
    metrics = summary["metrics"]

    def metric_value(name, key):
        return float(metrics[name]["values"][key])

    dropped = (
        metrics.get("dropped_iterations", {}).get("values", {}).get("count", 0)
    )
    return {
        "requests": metric_value("http_reqs", "count"),
        "iterations": metric_value("iterations", "count"),
        "success": metric_value("business_success", "rate"),
        "p95_ms": metric_value("http_req_duration", "p(95)"),
        "dropped": float(dropped),
    }


def accepted(measured_values):
    """Return whether a complete k6 run meets the measurement contract."""
    return (
        all(math.isfinite(value) for value in measured_values.values())
        and 590 <= measured_values["requests"] <= 610
        and measured_values["requests"] == measured_values["iterations"]
        and measured_values["success"] > 0.99
        and measured_values["p95_ms"] < 250
        and measured_values["dropped"] == 0
    )


def load(label):
    """Run k6 and persist its report, logs, configuration, and queries."""
    if not re.fullmatch(r"[A-Za-z0-9_-]{1,40}", label):
        raise ValueError("label: betű/szám/kötőjel, max40")

    run_id = (
        time.strftime("%Y%m%dT%H%M%S", time.gmtime())
        + "-"
        + label
        + "-"
        + uuid.uuid4().hex[:6]
    )
    folder = ROOT / ".lab/runs" / run_id
    folder.mkdir(parents=True)

    runtime_before = current()
    started_at = time.time()
    container_name = PROJECT + "-k6-" + uuid.uuid4().hex[:8]

    try:
        process = compose(
            "run",
            "--rm",
            "--no-deps",
            "-T",
            "--name",
            container_name,
            "--user",
            f"{os.getuid()}:{os.getgid()}",
            "-v",
            str(folder) + ":/results",
            "k6",
            "run",
            "/scripts/load.js",
            capture=True,
            check=False,
            timeout=100,
        )
        (folder / "k6.log").write_text(process.stdout + process.stderr)
    finally:
        subprocess.run(
            ["docker", "rm", "-f", container_name],
            capture_output=True,
            text=True,
        )

    summary_path = folder / "summary.json"
    if not summary_path.exists():
        raise RuntimeError("k6 nem adott riportot: " + str(folder / "k6.log"))

    summary = json.loads(summary_path.read_text())
    measured_values = values(summary)
    result = {
        "run_id": run_id,
        "started_at": started_at,
        "finished_at": time.time(),
        "runtime_before": runtime_before,
        "runtime_after": current(),
        "script_sha256": hashlib.sha256((ROOT / "load.js").read_bytes()).hexdigest(),
        "exit_code": process.returncode,
        "values": measured_values,
        "summary_path": str(summary_path.relative_to(ROOT)),
    }
    write(folder / "result.json", result)
    write(ROOT / ".lab/latest.json", result)

    api_logs = compose(
        "logs",
        "--no-color",
        "--since",
        str(int(started_at)),
        "api",
        capture=True,
    ).stdout
    (folder / "api.log").write_text(api_logs)
    write(folder / "queries.json", {key: query(key) for key in QUERIES})
    dump(result)

    if process.returncode not in (0, 99):
        raise RuntimeError("k6 futtatási hiba; exit=" + str(process.returncode))
    return result


def verify(phase):
    """Verify service health and the evidence required by a lab phase."""
    ready()
    probe_result = probe()
    expected_body = {
        "quote_id": "42",
        "amount_cents": 4200,
        "currency": "EUR",
    }
    invalid_probe = probe_result["status"] != 200 or any(
        probe_result["body"].get(key) != value
        for key, value in expected_body.items()
    )
    if invalid_probe:
        raise RuntimeError(
            "A különálló próbakérés üzleti szerződése nem teljesül."
        )

    deadline = time.monotonic() + 10
    while True:
        up_result = query("up")
        if len(up_result) == 1 and float(up_result[0]["value"][1]) == 1:
            break
        if time.monotonic() > deadline:
            raise RuntimeError("API scrape nem UP")
        time.sleep(1)

    dashboard = get(
        URL["grafana"] + "/api/dashboards/uid/week12-reliability"
    )["dashboard"]
    if len(dashboard["panels"]) != 6:
        raise RuntimeError("Dashboard hiányos")

    if phase != "start":
        verify_measurement(phase)

    dump(
        {
            "status": "PASS",
            "phase": phase,
            "runtime": current(),
            "project": PROJECT,
        }
    )


def verify_measurement(phase):
    """Validate that the latest measurement is current and phase-appropriate."""
    profile_check()
    result = json.loads((ROOT / ".lab/latest.json").read_text())
    measured_values = result["values"]
    active_config = current()

    if (
        result["runtime_before"] != active_config
        or result["runtime_after"] != active_config
    ):
        raise RuntimeError("Nem a jelenlegi konfiguráció mérése.")

    script_hash = hashlib.sha256((ROOT / "load.js").read_bytes()).hexdigest()
    if result["script_sha256"] != script_hash:
        raise RuntimeError("A script a mérés óta megváltozott.")
    if time.time() - result["finished_at"] > 300:
        raise RuntimeError("A mérés 5 percnél régebbi; futtasd újra.")

    if phase == "ready" and (
        result["exit_code"] != 0 or not accepted(measured_values)
    ):
        raise RuntimeError("A helyreállítási szerződés nem teljesül.")

    incident_is_proven = (
        result["exit_code"] == 99
        and measured_values["success"] < 0.99
        and measured_values["p95_ms"] > 250
        and measured_values["requests"] >= 590
        and measured_values["dropped"] == 0
    )
    if phase == "incident" and not incident_is_proven:
        raise RuntimeError("A tervezett túlterhelési incidens nem igazolt.")


def run_gate(profile):
    """Measure a candidate configuration and roll it back if rejected."""
    profile_check()
    candidate_path = ROOT / "config/profiles" / f"{profile}.json"
    candidate = json.loads(candidate_path.read_text())
    previous = current()
    result = None

    def measure():
        nonlocal result
        result = load("gate-" + profile)
        return (
            result["exit_code"] == 0
            and result["runtime_before"] == candidate
            and result["runtime_after"] == candidate
            and accepted(result["values"])
        )

    is_accepted = gate(CFG, candidate, measure)
    record = {
        "accepted": is_accepted,
        "previous": previous,
        "candidate": candidate,
        "current": current(),
        "run_id": result["run_id"] if result else None,
    }
    write(ROOT / ".lab/gate.json", record)
    dump(record)

    if not is_accepted:
        print(
            "ELUTASÍTVA: az előző konfiguráció visszaállt. "
            "Friss terheléssel igazold a recoveryt."
        )
        return 3
    return 0


def build_parser():
    """Create the command-line parser."""
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="cmd", required=True)

    for name in (
        "up",
        "down",
        "urls",
        "probe",
        "incident",
        "recover",
        "logs",
        "metrics",
        "test",
        "profile-check",
    ):
        commands.add_parser(name)

    load_parser = commands.add_parser("load")
    load_parser.add_argument("label", nargs="?", default="measurement")

    verify_parser = commands.add_parser("verify")
    verify_parser.add_argument(
        "--phase",
        choices=("start", "ready", "incident"),
        default="ready",
    )

    query_parser = commands.add_parser("query")
    query_parser.add_argument("expr")

    gate_parser = commands.add_parser("gate")
    gate_parser.add_argument("profile", choices=("good", "slow"))

    return parser


def apply_profile(profile):
    """Apply one of the predefined runtime profiles."""
    profile_path = ROOT / "config/profiles" / f"{profile}.json"
    config = json.loads(profile_path.read_text())
    save(CFG, config)
    dump(config)


def run_command(args):
    """Execute the selected CLI command."""
    if args.cmd == "up":
        compose("up", "-d", "--build", "--wait", "--wait-timeout", "120")
        ready()
        dump({"project": PROJECT, **URL})
    elif args.cmd == "down":
        compose("down", "--volumes", "--remove-orphans")
    elif args.cmd == "urls":
        dump({"project": PROJECT, **URL})
    elif args.cmd == "probe":
        probe()
    elif args.cmd == "incident":
        apply_profile("slow")
    elif args.cmd == "recover":
        apply_profile("good")
    elif args.cmd == "profile-check":
        profile_check()
        print("PASS: mérési profil és küszöbök")
    elif args.cmd == "load":
        return load(args.label)["exit_code"]
    elif args.cmd == "verify":
        verify(args.phase)
    elif args.cmd == "gate":
        return run_gate(args.profile)
    elif args.cmd == "query":
        dump(query(args.expr))
    elif args.cmd == "logs":
        logs = compose(
            "logs", "--no-color", "--tail", "100", "api", capture=True
        ).stdout
        print(logs)
    elif args.cmd == "metrics":
        print(http(URL["api"] + "/metrics")[1].decode())
    elif args.cmd == "test":
        compose(
            "run",
            "--rm",
            "--no-deps",
            "-T",
            "api",
            "python",
            "-m",
            "unittest",
            "discover",
            "-s",
            "tests",
            "-v",
        )
    return 0


def main():
    args = build_parser().parse_args()
    lab_directory = ROOT / ".lab"
    lab_directory.mkdir(exist_ok=True)

    with (lab_directory / "operation.lock").open("a") as lock:
        read_only_commands = {"urls", "query", "logs", "metrics", "probe"}
        if args.cmd not in read_only_commands:
            try:
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError:
                raise RuntimeError("Másik lab művelet fut ebben a mappában.")

        return run_command(args)


def terminate(signum, frame):
    """Convert SIGTERM into the same cleanup path used for Ctrl-C."""
    raise KeyboardInterrupt()


if __name__ == "__main__":
    signal.signal(signal.SIGTERM, terminate)
    try:
        sys.exit(main())
    except (
        RuntimeError,
        ValueError,
        OSError,
        KeyError,
        subprocess.SubprocessError,
    ) as error:
        print("HIBA: " + str(error), file=sys.stderr)
        sys.exit(1)
    except KeyboardInterrupt:
        print(
            "Megszakítva; kapufuttatásnál az előző konfiguráció visszaállt.",
            file=sys.stderr,
        )
        sys.exit(130)
