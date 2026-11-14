"""A kapu: egyszerű, kifejezett oktatási szabály Trivy JSON-jelentésre (nem általános VEX-motor).

Kilépési kód: 0 = PASS (mehet), 1 = BLOCK (megáll), 2 = ERROR (nem lehet dönteni).
"""
import argparse
from datetime import date, datetime, timezone
import json
from pathlib import Path
import sys

FIELDS = ("target", "package", "version", "id")
SEVERITIES = {"UNKNOWN", "LOW", "MEDIUM", "HIGH", "CRITICAL"}

def evaluate(report, exceptions, today):
    if not isinstance(report, dict) or not isinstance(report.get("Results"), list):
        raise ValueError("Missing or invalid Results: scan data unavailable.")
    if not report["Results"]:
        raise ValueError("No inspected target: refuse to treat absent coverage as safe.")
    if not isinstance(exceptions, list):
        raise ValueError("Exceptions must be a list.")
    allowed = {}
    for item in exceptions:
        if not isinstance(item, dict):
            raise ValueError("Malformed exception.")
        for field in (*FIELDS, "owner", "reason", "evidence", "expires"):
            if not isinstance(item.get(field), str) or not item[field].strip():
                raise ValueError("Exception missing " + field)
        key = tuple(item[field] for field in FIELDS)
        if any("*" in part for part in key) or key in allowed:
            raise ValueError("Wildcard or duplicate exception.")
        expiry = date.fromisoformat(item["expires"])
        if today >= expiry:
            raise ValueError("Exception expired: valid only BEFORE " + item["expires"])
        allowed[key] = item
    blocked, accepted, observed = [], [], 0
    for target in report["Results"]:
        if not isinstance(target, dict) or not isinstance(target.get("Target"), str):
            raise ValueError("Missing scan target.")
        vulnerabilities = target.get("Vulnerabilities")
        if vulnerabilities is None:
            vulnerabilities = []
        if not isinstance(vulnerabilities, list):
            raise ValueError("Malformed vulnerability list.")
        for finding in vulnerabilities:
            if not isinstance(finding, dict):
                raise ValueError("Malformed finding.")
            for field in ("PkgName", "InstalledVersion", "VulnerabilityID", "Severity"):
                if not isinstance(finding.get(field), str) or not finding[field]:
                    raise ValueError("Finding missing " + field)
            severity = finding["Severity"]
            if severity not in SEVERITIES:
                raise ValueError("Unknown severity spelling.")
            observed += 1
            key = (target["Target"], finding["PkgName"], finding["InstalledVersion"], finding["VulnerabilityID"])
            if severity in ("HIGH", "CRITICAL", "UNKNOWN"):
                if severity == "HIGH" and key in allowed:
                    accepted.append(key)
                else:
                    blocked.append(key)
    return {"ok": not blocked, "observed": observed, "blocked": blocked, "exceptions_used": accepted,
            "policy": "Block HIGH/CRITICAL/UNKNOWN; exact unexpired exceptions for HIGH only."}

def print_result(code, result):
    if code == 2:
        print("ERROR – nem lehet dönteni:", result.get("error"))
        return
    blocked = result["blocked"]
    label = "PASS – mehet" if code == 0 else "BLOCK – megáll"
    print(f"{label}  (megfigyelt lelet: {result['observed']}, blokkoló: {len(blocked)}, "
          f"kivétellel elfogadott: {len(result['exceptions_used'])})")
    for target, package, version, vuln_id in blocked[:5]:
        print(f"             blokkoló: {package} {version} {vuln_id}")
    if len(blocked) > 5:
        print(f"             … és még {len(blocked) - 5} (a teljes lista a --out fájlban)")

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("report", type=Path)
    parser.add_argument("--exceptions", type=Path, default=Path("policy/exceptions.json"))
    parser.add_argument("--today", type=date.fromisoformat,
                        default=datetime.now(timezone.utc).date(),
                        help="Replay date for teaching/tests only. CI uses actual UTC date.")
    parser.add_argument("--out", type=Path, default=Path("reports/gate.json"))
    args = parser.parse_args()
    try:
        result = evaluate(json.loads(args.report.read_text()),
                          json.loads(args.exceptions.read_text()), args.today)
        code = 0 if result["ok"] else 1
    except (OSError, ValueError, TypeError) as error:
        result, code = {"ok": False, "error": str(error)}, 2
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
    print_result(code, result)
    return code

if __name__ == "__main__":
    sys.exit(main())
