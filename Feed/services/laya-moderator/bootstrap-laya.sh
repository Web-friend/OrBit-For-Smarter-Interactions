#!/bin/sh
# Bring the local Laya moderation service up from a clean checkout.
#
#   sh services/laya-moderator/bootstrap-laya.sh
#
# It checks out/fetches the Git LFS weights, exports model-artifacts/laya.onnx, starts the
# service, waits for /health, and posts a spam sample to /v1/moderate so you can
# see real inference output. Add --no-start to stop after the export.
#
# No API key is needed: the service and the app both treat an empty
# LAYA_API_KEY as "no auth", and the port is bound to loopback only.
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/../.." && pwd)
cd "$ROOT"

PORT=8081
URL="http://127.0.0.1:$PORT"
WEIGHTS="laya/model.safetensors"
ONNX="model-artifacts/laya.onnx"

say() { printf '%s\n' "$*"; }
die() { printf 'error: %s\n' "$*" >&2; exit 1; }
is_pointer() { head -c 64 "$1" 2>/dev/null | grep -q 'git-lfs.github.com/spec/v1'; }
is_up() { curl -fsS -o /dev/null --max-time 2 "$URL/health" 2>/dev/null; }

command -v curl >/dev/null 2>&1 || die "curl is required for the health check and smoke test."

# 0. Point the app at the service, in development only.
if [ -f .env ]; then
	if ! grep -q '^LAYA_SERVICE_URL=' .env; then
		printf '\n# Local Laya moderation service (loopback only, no key needed).\nLAYA_SERVICE_URL=%s\n' "$URL" >> .env
		say "Added LAYA_SERVICE_URL=$URL to .env (restart bun run dev to pick it up)."
	fi
else
	say "No .env found. Add this line to the environment the app runs with:"
	say "  LAYA_SERVICE_URL=$URL"
fi

# 1. Real weights, not LFS pointers.
if [ ! -e laya/.git ]; then
	[ ! -e laya ] || die "laya exists but is not a Git checkout; move it aside and retry."
	command -v git >/dev/null 2>&1 || die "git is required to clone the Laya model."
	say "Cloning the Laya model checkout…"
	git clone https://huggingface.co/convaiinnovations/laya laya \
		|| die "could not clone the Laya model checkout."
fi

[ -f "$WEIGHTS" ] || die "$WEIGHTS is missing from the Laya checkout."
if is_pointer "$WEIGHTS"; then
	command -v git >/dev/null 2>&1 || die "git is required to fetch the LFS objects."
	git lfs version >/dev/null 2>&1 \
		|| die "git-lfs is required; run: sudo apt install git-lfs && git lfs install"
	say "Fetching Laya weights through Git LFS (several hundred MB from huggingface.co)…"
	git -C laya lfs pull || die "git lfs pull failed. Install git-lfs (git lfs install) and retry."
	if is_pointer "$WEIGHTS"; then
		die "$WEIGHTS is still an LFS pointer after git lfs pull."
	fi
fi

# 2. Export the ONNX graph once.
if [ -f "$ONNX" ]; then
	say "$ONNX already exists; skipping export."
else
	command -v python3 >/dev/null 2>&1 || die "python3 is required to export the ONNX graph."
	if [ ! -d .venv ]; then
		say "Creating .venv…"
		python3 -m venv .venv
	fi
	# shellcheck disable=SC1091
	. .venv/bin/activate
	say "Installing exporter dependencies (CPU build of torch)…"
	python -m pip install --quiet --upgrade pip
	python -m pip install --quiet torch --index-url https://download.pytorch.org/whl/cpu
	python -m pip install --quiet numpy transformers safetensors onnx
	say "Exporting $ONNX (this takes a couple of minutes)…"
	python services/laya-moderator/export_onnx.py
	[ -f "$ONNX" ] || die "the exporter finished but $ONNX is missing."
fi

if [ "${1:-}" = "--no-start" ]; then
	say "Export only; done."
	exit 0
fi

# 3. Start the service.
if is_up; then
	say "A service is already answering on $URL."
elif command -v docker >/dev/null 2>&1; then
	say "Starting laya-moderator with docker compose…"
	docker compose up -d --build laya-moderator
elif command -v podman >/dev/null 2>&1; then
	say "Starting laya-moderator with podman compose…"
	podman compose up -d --build laya-moderator
elif [ -x services/laya-moderator/target/release/laya-moderator ]; then
	say "Starting the prebuilt binary directly…"
	LAYA_ONNX_PATH="$ROOT/$ONNX" \
	LAYA_TOKENIZER_PATH="$ROOT/laya/tokenizer/tokenizer.json" \
	LAYA_CONFIG_PATH="$ROOT/laya/rl_agent_config.json" \
	LAYA_LISTEN_ADDR="127.0.0.1:$PORT" \
		services/laya-moderator/target/release/laya-moderator >/tmp/laya-moderator.log 2>&1 &
	say "Logs: /tmp/laya-moderator.log"
else
	die "no docker, no podman and no prebuilt binary. Install one, or run cargo build --release in services/laya-moderator."
fi

i=0
while [ "$i" -lt 60 ]; do
	is_up && break
	i=$((i + 1))
	sleep 1
done
is_up || die "the service is not healthy on $URL/health after 60s.
  container logs: docker compose logs laya-moderator
  binary logs:    cat /tmp/laya-moderator.log
  usual causes:   missing model-artifacts/laya.onnx, or the tokenizer/config mount paths."

# 4. Prove inference runs end to end.
say "Posting a spam sample to $URL/v1/moderate…"
payload='{"title":"Buy followers fast","content":"Cheap followers, instant delivery. DM me for promo codes, limited offer!","rules":"No advertising or promotion. Be civil."}'
response=$(curl -fsS --max-time 60 -X POST "$URL/v1/moderate" \
	-H 'content-type: application/json' -d "$payload") \
	|| die "the moderation request failed. If it returned 503, check the service log; 422 means the payload was rejected."

say "Response:"
say "$response"

case "$response" in
	*'"scores"'*) say "Inference is working. Enable AI review in a community's admin dashboard to use it." ;;
	*) die "unexpected response shape: $response" ;;
esac
