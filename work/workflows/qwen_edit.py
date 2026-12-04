"""Edit one photo with Qwen-Image 2.1 through a running ComfyUI (127.0.0.1:8188).

Each output is saved next to a .json with the exact prompt, seed and settings,
so any result can be made again.

    python qwen_edit.py INPUT OUT_PREFIX "prompt" [--seed N] [--steps N] [--res N] [--ref IMG ...]
"""
import argparse
import json
import pathlib
import time
import urllib.parse
import urllib.request
import uuid

HOST = "http://127.0.0.1:8188"


def upload(path: pathlib.Path) -> str:
    boundary = uuid.uuid4().hex
    body = (
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"image\"; filename=\"{path.name}\"\r\n"
        f"Content-Type: application/octet-stream\r\n\r\n"
    ).encode() + path.read_bytes() + f"\r\n--{boundary}\r\nContent-Disposition: form-data; name=\"overwrite\"\r\n\r\ntrue\r\n--{boundary}--\r\n".encode()
    req = urllib.request.Request(f"{HOST}/upload/image", data=body,
                                 headers={"Content-Type": f"multipart/form-data; boundary={boundary}"})
    return json.load(urllib.request.urlopen(req))["name"]


def graph(images: list[str], prompt: str, seed: int, steps: int, res: int) -> dict:
    g = {
        "unet": {"class_type": "UNETLoader", "inputs": {"unet_name": "qwen_image_2.1_int8_convrot.safetensors", "weight_dtype": "default"}},
        "cache": {"class_type": "QwenImage21Cache", "inputs": {"model": ["unet", 0], "device": "auto", "dtype": "default"}},
        "clip": {"class_type": "CLIPLoader", "inputs": {"clip_name": "qwen3vl_8b_int8_convrot.safetensors", "type": "qwen_image", "device": "default"}},
        "vae": {"class_type": "VAELoader", "inputs": {"vae_name": "qwen_image_2.1_vae_bf16.safetensors"}},
        "encode": {"class_type": "TextEncodeQwenImage21", "inputs": {
            "clip": ["clip", 0], "vae": ["vae", 0], "prompt": prompt, "negative_prompt": "", "resolution": res}},
        "sample": {"class_type": "KSampler", "inputs": {
            "model": ["cache", 0], "positive": ["encode", 0], "negative": ["encode", 1], "latent_image": ["encode", 2],
            "seed": seed, "steps": steps, "cfg": 1.0, "sampler_name": "euler", "scheduler": "simple", "denoise": 1.0}},
        "decode": {"class_type": "VAEDecode", "inputs": {"samples": ["sample", 0], "vae": ["vae", 0]}},
        "save": {"class_type": "SaveImage", "inputs": {"images": ["decode", 0], "filename_prefix": "mirage/edit"}},
    }
    for i, name in enumerate(images, 1):
        g[f"img{i}"] = {"class_type": "LoadImage", "inputs": {"image": name}}
        g["encode"]["inputs"][f"images.image_{i}"] = [f"img{i}", 0]
    return g


def run(g: dict) -> bytes:
    req = urllib.request.Request(f"{HOST}/prompt", data=json.dumps({"prompt": g}).encode(),
                                 headers={"Content-Type": "application/json"})
    pid = json.load(urllib.request.urlopen(req))["prompt_id"]
    while True:
        hist = json.load(urllib.request.urlopen(f"{HOST}/history/{pid}"))
        if pid in hist:
            entry = hist[pid]
            if entry.get("status", {}).get("status_str") == "error":
                raise SystemExit(json.dumps(entry["status"], indent=1)[:3000])
            img = entry["outputs"]["save"]["images"][0]
            q = urllib.parse.urlencode({"filename": img["filename"], "subfolder": img["subfolder"], "type": img["type"]})
            return urllib.request.urlopen(f"{HOST}/view?{q}").read()
        time.sleep(2)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("input")
    ap.add_argument("out_prefix")
    ap.add_argument("prompt")
    ap.add_argument("--seed", type=int, default=20261019)
    ap.add_argument("--steps", type=int, default=25)
    ap.add_argument("--res", type=int, default=1024)
    ap.add_argument("--ref", nargs="*", default=[])
    a = ap.parse_args()

    inputs = [pathlib.Path(a.input), *map(pathlib.Path, a.ref)]
    names = [upload(p) for p in inputs]
    started = time.time()
    png = run(graph(names, a.prompt, a.seed, a.steps, a.res))
    out = pathlib.Path(f"{a.out_prefix}.png")
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(png)
    out.with_suffix(".json").write_text(json.dumps({
        "model": "qwen_image_2.1_int8_convrot", "text_encoder": "qwen3vl_8b_int8_convrot",
        "inputs": [str(p) for p in inputs], "prompt": a.prompt, "seed": a.seed, "steps": a.steps,
        "cfg": 1.0, "sampler": "euler/simple", "resolution": a.res, "seconds": round(time.time() - started),
    }, indent=1, ensure_ascii=False))
    print(out, f"{round(time.time() - started)}s")


if __name__ == "__main__":
    main()
