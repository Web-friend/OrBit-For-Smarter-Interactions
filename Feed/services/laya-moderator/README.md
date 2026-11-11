# Laya Moderator

A local Rust service that runs the English Laya decision model through ONNX Runtime. Feed calls it only when a community has enabled AI review. New posts are held until an absolute admin reviews them; model scores never publish, reject, or delete posts on their own.

## One command

From the repository root:

```sh
sh services/laya-moderator/bootstrap-laya.sh
```

It checks out the Laya model if needed, pulls its Git LFS weights, exports `model-artifacts/laya.onnx` into `.venv`, starts the service (Docker/Podman Compose, or the prebuilt binary when neither is installed), waits for `/health`, posts a spam sample to `/v1/moderate`, and prints the scores. `--no-start` stops after the export.

No API key is needed: an empty `LAYA_API_KEY` means no auth on both sides, and the port is loopback-bound.

## Model files

The model checkout lives in `laya/`. The bootstrap command checks it out if missing and pulls the checkpoint objects automatically. To do those steps manually, install Git LFS and run:

```sh
git lfs install
if [ ! -d laya/.git ]; then git clone https://huggingface.co/convaiinnovations/laya laya; fi
git -C laya lfs pull
```

The exporter refuses LFS pointer files. Install the Python export dependencies in a virtual environment, then export the graph:

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install laya torch safetensors onnx
python services/laya-moderator/export_onnx.py
```

The generated graph is written to `model-artifacts/laya.onnx`, which is intentionally git-ignored along with `.onnx` and `.safetensors` artifacts in the Feed repository. The Rust service reads the tokenizer and per-option calibration from `laya/tokenizer/tokenizer.json` and `laya/rl_agent_config.json`.

## Run locally

Set server-only values in the repository `.env`:

```dotenv
LAYA_SERVICE_URL=http://127.0.0.1:8081
LAYA_API_KEY=choose-a-local-random-secret
```

Then build and start the service:

```sh
docker compose up --build laya-moderator
```

The service starts as part of the default Compose configuration and binds to loopback port `8081`; it is not publicly exposed. The app defaults to `http://127.0.0.1:8081` if `LAYA_SERVICE_URL` is unset. If inference fails, policy-enabled submissions remain pending for manual review. Never put the service key in a `PUBLIC_` or `VITE_` variable.

## API

`POST /v1/moderate` accepts JSON with `title`, `content`, and `rules`. The Rust service evaluates guideline compliance, spam, and toxicity separately and returns `flags` (any of `guidelines`, `spam`, and `toxicity`), one probability per category in `scores`, an overall confidence, and the model version. Each flagged category is a recommendation for a human reviewer; it never decides whether content is published or rejected. `GET /health` reports service availability. The API key is optional for the loopback-only local setup and required by configuration when exposing the service beyond that boundary.

The service follows the checked-in Python sequence builder and rejects policy instructions that exceed Laya's head-token budget. It returns no generated rationale. The same Laya decision model is prompted separately for each category; evaluate these signals on human-labeled community examples before relying on them for review prioritization.
