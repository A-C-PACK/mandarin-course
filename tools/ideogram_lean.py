"""Ideogram 4 (nf4) with a lower memory peak, for when other models share the Spark's memory.

Same result as ~/ideogram4/repo/run_inference.py --no-magic-prompt --quantization nf4
(same weights, sampler presets and seed handling); run with ~/ideogram4/.venv/bin/python
from ~/ideogram4/repo with HF_HUB_CACHE set (tools/images.py does this).

Why: the stock loader reads both transformer state dicts, then builds each 9.3B-parameter
transformer densely in float32 (~37 GB) before swapping in the 4-bit layers; with vLLM and
the TTS servers resident (2026-12-05) that peak (~41 GB) was OOM-killed. Here each
transformer is built in bfloat16 and loaded one at a time, which keeps the peak near 25 GB.
~/ideogram4 itself is not modified.
"""
import argparse
import gc

import torch

from ideogram4 import PRESETS, Ideogram4Pipeline, Ideogram4PipelineConfig
from ideogram4 import pipeline_ideogram4 as P
from huggingface_hub import snapshot_download
P.snapshot_download = snapshot_download


def _free():
    gc.collect()
    torch.cuda.empty_cache()


def lean_pipeline(device="cuda", dtype=torch.bfloat16):
    config = Ideogram4PipelineConfig(weights_repo="ideogram-ai/ideogram-4-nf4")
    tcfg = P.Ideogram4Config()
    dev = torch.device(device)

    def build(index):
        sd = P._load_indexed_or_single_state_dict(config.weights_repo, index)
        prev = torch.get_default_dtype()
        torch.set_default_dtype(dtype)  # the dense skeleton is built in bf16, not fp32
        try:
            model = P._build_transformer(tcfg, sd, dev, dtype)
        finally:
            torch.set_default_dtype(prev)
        del sd
        _free()
        return model

    cond = build(config.conditional_index_filename)
    uncond = build(config.unconditional_index_filename)
    # tokenizer + text encoder from the local snapshot: by repo id, transformers looks for a
    # root config.json that was never cached, and the gated repo refuses the lookup offline
    snap = P.snapshot_download(config.weights_repo, local_files_only=True)
    tok = P.AutoTokenizer.from_pretrained(f"{snap}/{config.tokenizer_subfolder}")
    enc = P.AutoModel.from_pretrained(f"{snap}/{config.text_encoder_subfolder}", torch_dtype=dtype,
                                      trust_remote_code=True, device_map={"": dev}).eval()
    ae = P._load_autoencoder(P.hf_hub_download(repo_id=config.weights_repo,
                                               filename=config.autoencoder_filename), dev, dtype)
    _free()
    return Ideogram4Pipeline(conditional_transformer=cond, unconditional_transformer=uncond,
                             text_encoder=enc, text_tokenizer=tok, autoencoder=ae,
                             config=config, device=dev, dtype=dtype)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--prompt", required=True)
    ap.add_argument("--output", required=True)
    ap.add_argument("--height", type=int, default=768)
    ap.add_argument("--width", type=int, default=1344)
    ap.add_argument("--seed", type=int, default=7)
    ap.add_argument("--sampler-preset", default="V4_DEFAULT_20", choices=sorted(PRESETS))
    a = ap.parse_args()
    preset = PRESETS[a.sampler_preset]
    pipe = lean_pipeline()
    with torch.inference_mode():
        images = pipe(a.prompt, height=a.height, width=a.width, num_steps=preset.num_steps,
                      guidance_schedule=preset.guidance_schedule, mu=preset.mu, std=preset.std,
                      seed=a.seed)
    images[0].save(a.output)
    print("Saved", a.output, "peak GPU alloc %.1f GB" % (torch.cuda.max_memory_allocated() / 1e9))


if __name__ == "__main__":
    main()
