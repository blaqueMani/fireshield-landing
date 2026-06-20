#!/usr/bin/env bash
# validate-apis.sh - Quick connectivity smoke-test for all FireShield external APIs.
# Usage: ./scripts/validate-apis.sh
# Run from the repo root. Loads .env automatically.

set -uo pipefail

# Load .env if present
if [[ -f .env ]]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi

PASS=0
FAIL=0
SKIP=0

green()  { printf '\033[0;32mPASS %s\033[0m\n' "$*"; }
red()    { printf '\033[0;31mFAIL %s\033[0m\n' "$*"; }
yellow() { printf '\033[0;33mSKIP %s\033[0m\n' "$*"; }

pass() { green "$1"; PASS=$((PASS+1)); }
fail() { red   "$1"; FAIL=$((FAIL+1)); }
skip() { yellow "$1 (set env var to enable)"; SKIP=$((SKIP+1)); }

echo ""
echo "=== FireShield API Validation ==="
echo "Date: $(date -u +"%Y-%m-%dT%H:%M:%SZ")"
echo ""

# ----------------------------
# 1. NASA FIRMS
# ----------------------------
# Free API. Requires registration at firms.modaps.eosdis.nasa.gov/api/
# DEMO_KEY in .env is a placeholder - replace after registration.
echo "--- NASA FIRMS ---"
FIRMS_KEY="${NASA_FIRMS_API_KEY:-}"
if [[ -z "$FIRMS_KEY" ]]; then
  skip "NASA FIRMS: NASA_FIRMS_API_KEY not set"
elif [[ "$FIRMS_KEY" == "DEMO_KEY" ]]; then
  skip "NASA FIRMS: key is DEMO_KEY placeholder"
  yellow "  -> Register a real MAP_KEY at: https://firms.modaps.eosdis.nasa.gov/api/"
  yellow "  -> Registration is free and instant"
else
  # Western Cape bbox: minLng,minLat,maxLng,maxLat (ASCII hyphens for negative lat)
  BBOX="17.8,-34.8,23.0,-31.5"
  URL="https://firms.modaps.eosdis.nasa.gov/api/area/csv/${FIRMS_KEY}/VIIRS_SNPP_NRT/${BBOX}/1"
  HTTP=$(curl -s -o /tmp/firms_resp.txt -w "%{http_code}" --max-time 15 "$URL" || echo "000")
  if [[ "$HTTP" == "200" ]]; then
    LINES=$(wc -l < /tmp/firms_resp.txt || echo "?")
    pass "NASA FIRMS: HTTP 200 - ${LINES} lines returned (VIIRS SNPP NRT, Western Cape)"
  elif [[ "$HTTP" == "429" ]]; then
    pass "NASA FIRMS: HTTP 429 - key valid but rate-limited"
  else
    fail "NASA FIRMS: HTTP $HTTP"
    head -3 /tmp/firms_resp.txt 2>/dev/null || true
  fi
fi

echo ""

# ----------------------------
# 2. Open-Meteo (no key required)
# ----------------------------
echo "--- Open-Meteo ---"
URL="https://api.open-meteo.com/v1/forecast?latitude=-33.9249&longitude=18.4241&current=wind_speed_10m,wind_direction_10m&forecast_days=1"
HTTP=$(curl -s -o /tmp/meteo_resp.txt -w "%{http_code}" --max-time 10 "$URL" || echo "000")
if [[ "$HTTP" == "200" ]]; then
  WIND=$(python3 -c "
import json, sys
d = json.load(open('/tmp/meteo_resp.txt'))
c = d.get('current', {})
print(c.get('wind_speed_10m','?'), 'km/h from', c.get('wind_direction_10m','?'), 'deg')
" 2>/dev/null || echo "JSON OK")
  pass "Open-Meteo: HTTP 200 - $WIND"
else
  fail "Open-Meteo: HTTP $HTTP"
fi

echo ""

# ----------------------------
# 3. Mapbox
# ----------------------------
# Free tier: 50,000 map tile loads/month.
# Register at: https://account.mapbox.com/auth/signup/
# Key name: NEXT_PUBLIC_MAPBOX_TOKEN (Next.js requires NEXT_PUBLIC_ prefix for client vars)
echo "--- Mapbox ---"
MAPBOX_KEY="${NEXT_PUBLIC_MAPBOX_TOKEN:-${MAPBOX_TOKEN:-}}"
if [[ -z "$MAPBOX_KEY" ]]; then
  skip "Mapbox: NEXT_PUBLIC_MAPBOX_TOKEN not set"
else
  HTTP=$(curl -s -o /tmp/mapbox_resp.txt -w "%{http_code}" --max-time 10 \
    "https://api.mapbox.com/tokens/v2?access_token=${MAPBOX_KEY}" || echo "000")
  if [[ "$HTTP" == "200" ]]; then
    pass "Mapbox: HTTP 200 - token valid"
  elif [[ "$HTTP" == "401" ]]; then
    fail "Mapbox: HTTP 401 - token invalid or expired"
    head -2 /tmp/mapbox_resp.txt 2>/dev/null || true
  else
    fail "Mapbox: HTTP $HTTP"
  fi
fi

echo ""

# ----------------------------
# 4. Vonage SMS
# ----------------------------
# Pay-per-SMS (~USD 0.007/SMS). Register at: https://www.vonage.com/communications-apis/
# Balance check only - no SMS sent, no cost.
echo "--- Vonage SMS ---"
VONAGE_KEY="${VONAGE_API_KEY:-}"
VONAGE_SECRET="${VONAGE_API_SECRET:-}"
if [[ -z "$VONAGE_KEY" || -z "$VONAGE_SECRET" ]]; then
  skip "Vonage SMS: VONAGE_API_KEY or VONAGE_API_SECRET not set"
else
  HTTP=$(curl -s -o /tmp/vonage_resp.txt -w "%{http_code}" --max-time 10 \
    "https://rest.nexmo.com/account/get-balance?api_key=${VONAGE_KEY}&api_secret=${VONAGE_SECRET}" \
    || echo "000")
  if [[ "$HTTP" == "200" ]]; then
    BALANCE=$(python3 -c "
import json
d = json.load(open('/tmp/vonage_resp.txt'))
print('EUR', d.get('value', '?'))
" 2>/dev/null || echo "balance OK")
    pass "Vonage SMS: HTTP 200 - balance: $BALANCE"
  elif [[ "$HTTP" == "401" ]]; then
    fail "Vonage SMS: HTTP 401 - credentials invalid"
  else
    fail "Vonage SMS: HTTP $HTTP"
    head -2 /tmp/vonage_resp.txt 2>/dev/null || true
  fi
fi

echo ""

# ----------------------------
# 5. DJI FlightHub 2
# ----------------------------
# Enterprise license required. Contact DJI Enterprise (enterprise@dji.com).
# MVP: mock mode is active when DJI_FLIGHTHUB_API_KEY is unset.
echo "--- DJI FlightHub 2 ---"
DJI_KEY="${DJI_FLIGHTHUB_API_KEY:-}"
DJI_WORKSPACE="${DJI_FLIGHTHUB_WORKSPACE_ID:-}"
DJI_BASE="${DJI_FLIGHTHUB_URL:-https://flighthub.dji.com/api/v2}"
if [[ -z "$DJI_KEY" || -z "$DJI_WORKSPACE" ]]; then
  skip "DJI FlightHub 2: DJI_FLIGHTHUB_API_KEY / DJI_FLIGHTHUB_WORKSPACE_ID not set"
  yellow "  -> MOCK MODE active: fleet-telemetry service generates 3 synthetic drones"
  yellow "  -> Set keys to switch to live telemetry"
else
  HTTP=$(curl -s -o /tmp/dji_resp.txt -w "%{http_code}" --max-time 10 \
    -H "X-Auth-Token: ${DJI_KEY}" \
    "${DJI_BASE}/workspaces/${DJI_WORKSPACE}/devices" \
    || echo "000")
  if [[ "$HTTP" == "200" ]]; then
    pass "DJI FlightHub 2: HTTP 200 - live telemetry reachable"
  elif [[ "$HTTP" == "401" ]]; then
    fail "DJI FlightHub 2: HTTP 401 - API key invalid"
  else
    fail "DJI FlightHub 2: HTTP $HTTP"
    head -2 /tmp/dji_resp.txt 2>/dev/null || true
  fi
fi

echo ""
echo "=== Results ==="
echo "  PASS: $PASS"
echo "  SKIP: $SKIP  (set env vars / register to test these)"
echo "  FAIL: $FAIL"
echo ""

if [[ $FAIL -gt 0 ]]; then
  echo "One or more API checks FAILED. Review output above."
  exit 1
fi
exit 0
