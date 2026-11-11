#!/usr/bin/env python3
"""Export Laya's local encoder and decision head as an ONNX graph."""

import argparse
import json
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
LAYA_DIR = ROOT / "laya"


def require_weights(path: Path) -> None:
    if not path.is_file():
        raise FileNotFoundError(f"Model weights not found: {path}")
    with path.open("rb") as weights:
        header = weights.read(128)
    if header.startswith(b"version https://git-lfs.github.com/spec/v1"):
        raise RuntimeError(f"{path} is an LFS pointer; run `git lfs pull` in laya/ first")


def export(model_dir: Path, output_path: Path) -> None:
    model_dir = model_dir.resolve()
    weights_path = model_dir / "model.safetensors"
    encoder_dir = model_dir / "encoder"
    config_path = model_dir / "rl_agent_config.json"
    require_weights(weights_path)
    if not config_path.is_file() or not (encoder_dir / "config.json").is_file():
        raise FileNotFoundError("Expected rl_agent_config.json and encoder/config.json")

    sys.path.insert(0, str(LAYA_DIR))
    import torch
    from safetensors.torch import load_file
    from transformers import AutoConfig, AutoModel
    from rl_common import DecisionModel

    config = json.loads(config_path.read_text(encoding="utf-8"))
    encoder_config = AutoConfig.from_pretrained(encoder_dir, local_files_only=True)
    encoder = AutoModel.from_config(encoder_config, attn_implementation="eager")
    model = DecisionModel(encoder, config["head_layers"], len(config["act_costs"]) + 1)
    # The Hub checkpoints do not all carry the fitted `temperature` buffer, which
    # this graph never uses: the service applies the calibration from
    # rl_agent_config.json at inference time. Accept that one missing buffer and
    # keep every other key strict, so a real architecture mismatch still fails.
    missing, unexpected = model.load_state_dict(
        load_file(str(weights_path), device="cpu"), strict=False
    )
    missing = [key for key in missing if key != "temperature"]
    if missing or unexpected:
        raise RuntimeError(
            f"checkpoint does not match DecisionModel: missing={missing} unexpected={unexpected}"
        )
    model.eval()

    class OnnxDecisionModel(torch.nn.Module):
        def __init__(self, wrapped):
            super().__init__()
            self.wrapped = wrapped

        def forward(self, input_ids, attention_mask, marker_pos, marker_mask, qtype):
            return self.wrapped(input_ids, attention_mask, marker_pos, marker_mask, qtype)

    batch_size, sequence_length, option_count = 1, 32, 2
    sample = (
        torch.ones((batch_size, sequence_length), dtype=torch.long),
        torch.ones((batch_size, sequence_length), dtype=torch.long),
        torch.tensor([[2, 5]], dtype=torch.long),
        torch.ones((batch_size, option_count), dtype=torch.bool),
        torch.zeros((batch_size,), dtype=torch.long),
    )
    output_path.parent.mkdir(parents=True, exist_ok=True)
    torch.onnx.export(
        OnnxDecisionModel(model),
        sample,
        str(output_path),
        input_names=["input_ids", "attention_mask", "marker_pos", "marker_mask", "qtype"],
        output_names=["option_logits", "act_logits"],
        dynamic_axes={
            "input_ids": {0: "batch", 1: "sequence"},
            "attention_mask": {0: "batch", 1: "sequence"},
            "marker_pos": {0: "batch", 1: "options"},
            "marker_mask": {0: "batch", 1: "options"},
            "qtype": {0: "batch"},
            "option_logits": {0: "batch", 1: "options"},
            "act_logits": {0: "batch"},
        },
        opset_version=18,
        dynamo=False,
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model-dir", type=Path, default=LAYA_DIR)
    parser.add_argument("--output", type=Path, default=ROOT / "model-artifacts" / "laya.onnx")
    args = parser.parse_args()
    export(args.model_dir, args.output)
    print(f"Exported ONNX graph to {args.output}")


if __name__ == "__main__":
    main()
