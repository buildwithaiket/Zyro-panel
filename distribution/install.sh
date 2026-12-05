#!/usr/bin/env bash
set -euo pipefail

API_BASE="https://zyro-panel-distribution.aniketbanerjee12233.workers.dev"
CONFIG_DIR="/etc/zyro-panel"
ID_FILE="$CONFIG_DIR/installation-id"
TOKEN_FILE="$CONFIG_DIR/installation-token"
TMP_DIR=""

fail() { printf '[ZYRO] ERROR: %s\n' "$*" >&2; exit 1; }
cleanup() { [[ -z "$TMP_DIR" ]] || rm -rf "$TMP_DIR"; }
trap cleanup EXIT

[[ "$EUID" -eq 0 ]] || fail "Run this installer as root: sudo bash"
command -v curl >/dev/null 2>&1 || fail "curl is required."
if ! command -v python3 >/dev/null 2>&1; then
  command -v apt-get >/dev/null 2>&1 || fail "python3 is required; install it before running this installer."
  apt-get update -y
  apt-get install -y python3
fi

mkdir -p "$CONFIG_DIR"
chmod 700 "$CONFIG_DIR"

if [[ ! -s "$ID_FILE" ]]; then
  if [[ -r /proc/sys/kernel/random/uuid ]]; then
    cat /proc/sys/kernel/random/uuid > "$ID_FILE"
  else
    python3 -c 'import uuid; print(uuid.uuid4())' > "$ID_FILE"
  fi
  chmod 600 "$ID_FILE"
fi
INSTALLATION_ID="$(tr -d '\r\n' < "$ID_FILE")"

if [[ -s "$TOKEN_FILE" ]]; then
  INSTALLATION_TOKEN="$(tr -d '\r\n' < "$TOKEN_FILE")"
  printf '[ZYRO] Checking this server installation...\n'
  if ! curl -fsS -X POST "$API_BASE/v1/authorize" \
      -H "content-type: application/json" \
      --data-binary "$(python3 -c 'import json,sys; print(json.dumps({"token":sys.argv[1],"installationId":sys.argv[2]}))' "$INSTALLATION_TOKEN" "$INSTALLATION_ID")" >/dev/null; then
    fail "Saved installation authorisation was rejected. Contact Zyro support for a licence reset."
  fi
else
  printf 'Enter your Zyro Panel licence key: '
  IFS= read -r -s LICENCE_KEY </dev/tty
  printf '\n'
  [[ -n "$LICENCE_KEY" ]] || fail "No licence key was entered."

  RESPONSE="$(curl -fsS -X POST "$API_BASE/v1/redeem" \
    -H "content-type: application/json" \
    --data-binary "$(python3 -c 'import json,sys; print(json.dumps({"key":sys.argv[1],"installationId":sys.argv[2]}))' "$LICENCE_KEY" "$INSTALLATION_ID")")" \
    || fail "Licence activation failed. Check the key and try again."
  INSTALLATION_TOKEN="$(printf '%s' "$RESPONSE" | python3 -c 'import json,sys; print(json.load(sys.stdin)["installationToken"])' 2>/dev/null)" \
    || fail "The licence service returned an invalid activation response."
  printf '%s\n' "$INSTALLATION_TOKEN" > "$TOKEN_FILE"
  chmod 600 "$TOKEN_FILE"
  unset LICENCE_KEY RESPONSE
  printf '[ZYRO] Licence activated for this installation.\n'
fi

TMP_DIR="$(mktemp -d)"
RELEASE_JSON="$(curl -fsS "$API_BASE/v1/release/latest?installationId=$INSTALLATION_ID" \
  -H "Authorization: Bearer $INSTALLATION_TOKEN")" || fail "Could not retrieve the latest Zyro release."
DOWNLOAD_PATH="$(printf '%s' "$RELEASE_JSON" | python3 -c 'import json,sys; print(json.load(sys.stdin)["asset"]["url"])')" \
  || fail "Release metadata is invalid."
CHECKSUM_PATH="$(printf '%s' "$RELEASE_JSON" | python3 -c 'import json,sys; print(json.load(sys.stdin)["checksumUrl"])')" \
  || fail "Release checksum metadata is missing."
VERSION="$(printf '%s' "$RELEASE_JSON" | python3 -c 'import json,sys; print(json.load(sys.stdin)["version"])')"

printf '[ZYRO] Downloading Zyro Panel %s...\n' "$VERSION"
curl -fLsS "$API_BASE$DOWNLOAD_PATH" -H "Authorization: Bearer $INSTALLATION_TOKEN" -o "$TMP_DIR/zyro-panel-bundle.tar.gz" \
  || fail "Installer download failed."
curl -fLsS "$API_BASE$CHECKSUM_PATH" -H "Authorization: Bearer $INSTALLATION_TOKEN" -o "$TMP_DIR/SHA256SUMS" \
  || fail "Could not download release checksums."

(
  cd "$TMP_DIR"
  sha256sum -c SHA256SUMS
)

mkdir "$TMP_DIR/unpacked"
tar -xzf "$TMP_DIR/zyro-panel-bundle.tar.gz" -C "$TMP_DIR/unpacked"
SOURCE_DIR="$TMP_DIR/unpacked/zyro-panel"
[[ -f "$SOURCE_DIR/deploy/install.sh" ]] || fail "The release archive is missing deploy/install.sh."

printf '[ZYRO] Starting the Zyro Panel installer...\n'
export GP_ZYRO_DISTRIBUTION_API_URL="$API_BASE"
export GP_ZYRO_INSTALLATION_ID="$INSTALLATION_ID"
export GP_ZYRO_INSTALLATION_TOKEN="$INSTALLATION_TOKEN"
cd "$SOURCE_DIR"
bash deploy/install.sh "$@"
printf '\n[ZYRO] Installation process finished.\n'
