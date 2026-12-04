"""Cut a person out of a flat-backdrop image with ComfyUI's rembg node.

    python cutout.py INPUT.png OUT.png [model]

Saves an RGBA PNG: original RGB pixels + the predicted alpha mask.
"""
import json
import pathlib
import sys
import time
import urllib.parse
import urllib.request
from io import BytesIO

from PIL import Image

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from qwen_edit import HOST, upload  # noqa: E402

src, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
model = sys.argv[3] if len(sys.argv) > 3 else "isnet-general-use: general purpose"

name = upload(src)
g = {
    "img": {"class_type": "LoadImage", "inputs": {"image": name}},
    "sess": {"class_type": "RemBGSession+", "inputs": {"model": model, "providers": "CUDA"}},
    "rm": {"class_type": "ImageRemoveBackground+", "inputs": {"rembg_session": ["sess", 0], "image": ["img", 0]}},
    "m2i": {"class_type": "MaskToImage", "inputs": {"mask": ["rm", 1]}},
    "save": {"class_type": "SaveImage", "inputs": {"images": ["m2i", 0], "filename_prefix": "mirage/mask"}},
}
req = urllib.request.Request(f"{HOST}/prompt", data=json.dumps({"prompt": g}).encode(),
                             headers={"Content-Type": "application/json"})
pid = json.load(urllib.request.urlopen(req))["prompt_id"]
while True:
    hist = json.load(urllib.request.urlopen(f"{HOST}/history/{pid}"))
    if pid in hist:
        e = hist[pid]
        if e.get("status", {}).get("status_str") == "error":
            raise SystemExit(json.dumps(e["status"], indent=1)[:3000])
        img = e["outputs"]["save"]["images"][0]
        q = urllib.parse.urlencode({"filename": img["filename"], "subfolder": img["subfolder"], "type": img["type"]})
        mask_png = urllib.request.urlopen(f"{HOST}/view?{q}").read()
        break
    time.sleep(1)

rgb = Image.open(src).convert("RGB")
mask = Image.open(BytesIO(mask_png)).convert("L").resize(rgb.size, Image.LANCZOS)
rgb.putalpha(mask)
out.parent.mkdir(parents=True, exist_ok=True)
rgb.save(out)
print(out, rgb.size)
