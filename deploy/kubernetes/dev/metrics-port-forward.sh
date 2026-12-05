#!/usr/bin/env bash
# Starts or stops the local-only dev port-forwards for Grafana, Prometheus and
# the raw backend metrics. Usage: metrics-port-forward.sh start|stop
set -euo pipefail

action="${1:-}"
namespace="restaurant-dev"
repository_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../../.." && pwd)"
state_directory="${repository_root}/tmp"
state_file="${state_directory}/metrics-port-forwards.pid"

# Windows PIDs are stored on Windows so that the Bash and PowerShell scripts can stop each other's forwards.
is_kubectl_process() {
  local pid="$1"
  if command -v tasklist >/dev/null 2>&1; then
    tasklist //FI "PID eq ${pid}" //FO CSV //NH 2>/dev/null | grep -qi '"kubectl.exe"'
  else
    [[ "$(ps -p "${pid}" -o comm= 2>/dev/null || true)" == "kubectl" ]]
  fi
}

kill_process() {
  if command -v taskkill >/dev/null 2>&1; then
    taskkill //PID "$1" //F >/dev/null 2>&1 || true
  else
    kill "$1" 2>/dev/null || true
  fi
}

stop_port_forwards() {
  [[ -f "${state_file}" ]] || return 0
  local pid
  while IFS= read -r pid || [[ -n "${pid}" ]]; do
    pid="${pid//[$'\r\n ']/}"
    [[ "${pid}" =~ ^[0-9]+$ ]] || continue
    if is_kubectl_process "${pid}"; then
      kill_process "${pid}"
    fi
  done < "${state_file}"
  rm -f "${state_file}"
}

start_port_forward() {
  local service="$1"
  local mapping="$2"
  local url="$3"
  local pid native_pid attempt

  nohup kubectl -n "${namespace}" port-forward --address 127.0.0.1 \
    "service/${service}" "${mapping}" \
    >"${state_directory}/${service}-port-forward.log" 2>&1 &
  pid=$!
  disown "${pid}"
  native_pid="$(cat "/proc/${pid}/winpid" 2>/dev/null || echo "${pid}")"
  echo "${native_pid}" >> "${state_file}"

  for ((attempt = 0; attempt < 30; attempt++)); do
    if ! is_kubectl_process "${native_pid}"; then
      echo "Port-forward for ${service} exited. See tmp/${service}-port-forward.log." >&2
      return 1
    fi
    if curl --silent --fail --max-time 1 "${url}" >/dev/null 2>&1; then
      echo "Ready: ${url}"
      return 0
    fi
    sleep 1
  done
  echo "Timed out waiting for ${service} at ${url}." >&2
  return 1
}

case "${action}" in
  stop)
    stop_port_forwards
    ;;
  start)
    if ! command -v curl >/dev/null 2>&1; then
      echo "curl is required to verify local metrics port-forwards." >&2
      exit 1
    fi
    mkdir -p "${state_directory}"
    stop_port_forwards
    trap 'stop_port_forwards' ERR
    start_port_forward restaurant-grafana 3000:3000 http://127.0.0.1:3000/api/health
    start_port_forward restaurant-prometheus 9090:9090 http://127.0.0.1:9090/-/ready
    start_port_forward restaurant-backend-metrics 9464:9464 http://127.0.0.1:9464/metrics
    trap - ERR
    echo "Grafana: http://127.0.0.1:3000"
    echo "Prometheus: http://127.0.0.1:9090/graph"
    echo "Prometheus targets: http://127.0.0.1:9090/targets"
    echo "Raw backend metrics: http://127.0.0.1:9464/metrics"
    echo "The port-forwards run in the background. Stop them with ./stop.sh --dev or ./cleanup.sh --dev."
    ;;
  *)
    echo "Usage: $0 start|stop" >&2
    exit 2
    ;;
esac
