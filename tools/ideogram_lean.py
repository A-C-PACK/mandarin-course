"""Ideogram 4 (nf4) with a lower memory peak, for when other models share the Spark's memory.

Same result as ~/ideogram4/repo/run_inference.py --no-magic-prompt --quantization nf4
(same weights, sampler presets and seed handling); run with ~/ideogram4/.venv/bin/python
from ~/ideogram4/repo with HF_HUB_CACHE set (tools/images.py does this).

Why: the stock loader reads both transformer state dicts, then builds each 9.3B-parameter
transformer densely in float32 (~37 GB) before swapping in the 4-bit layers; with vLLM and
the TTS servers resident (2026-12-05) that peak (~41 GB) was OOM-killed. Here each
transformer's skeleton is built on the meta device and its tensors assigned from the
checkpoint, one transformer at a time, so the peak is about the weights themselves.
~/ideogram4 itself is not modified.
"""
import argparse
import gc

import torch

from ideogram4 import PRESETS, Ideogram4Pipeline, Ideogram4PipelineConfig
from ideogram4 import pipeline_ideogram4 as P
from ideogram4 import quantized_loading as Q
from ideogram4 import modeling_ideogram4 as M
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
        """Skeleton on the meta device (no dense weights ever allocated), 4-bit layers
        swapped in there, then every tensor assigned straight from the state dict; this is
        quantized_loading.load_bnb4bit_state_dict with assign=True."""
        sd = P._load_indexed_or_single_state_dict(config.weights_repo, index)
        with torch.device("meta"):
            model = P.Ideogram4Transformer(tcfg)
            Q.swap_linears_to_bnb4bit(model, compute_dtype=dtype)
        consumed = set()
        for name, t in sd.items():
            if ".quant_state." in name or name.endswith(Q._BNB_SIBLING_SUFFIXES):
                continue
            parent_path, _, leaf = name.rpartition(".")
            parent = model.get_submodule(parent_path) if parent_path else model
            if not isinstance(parent._parameters.get(leaf), Q.bnb.nn.Params4bit):
                continue
            stats = {k: v for k, v in sd.items() if k.startswith(name + ".")}
            consumed.add(name)
            consumed.update(stats)
            parent._parameters[leaf] = Q.bnb.nn.Params4bit.from_prequantized(
                data=t, quantized_stats=stats, requires_grad=False, device=dev)
        rest = {k: (v.to(device=dev, dtype=dtype) if v.is_floating_point() else v.to(dev))
                for k, v in sd.items() if k not in consumed}
        missing, unexpected = model.load_state_dict(rest, strict=False, assign=True)
        missing = [m for m in missing if m not in consumed]
        if missing or unexpected:
            raise RuntimeError(f"load: missing {missing[:5]} unexpected {unexpected[:5]}")
        for p in model.parameters():
            if not isinstance(p, Q.bnb.nn.Params4bit) and p.is_floating_point() and p.dtype != dtype:
                p.data = p.data.to(dtype=dtype)
        # the one non-persistent buffer (RoPE inv_freq) is not in the checkpoint: recompute it
        # exactly as the module does, then cast like the stock loader casts float buffers
        for m in model.modules():
            if isinstance(m, M.Ideogram4MRoPE):
                inv = 1.0 / (tcfg.rope_theta ** (torch.arange(0, m.head_dim, 2, dtype=torch.float32) / m.head_dim))
                m.register_buffer("inv_freq", inv.to(device=dev, dtype=dtype), persistent=False)
        left = [n for n, t in list(model.named_parameters()) + list(model.named_buffers()) if t.is_meta]
        if left:
            raise RuntimeError(f"still on meta: {left[:5]}")
        model.eval()
        del sd, rest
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
