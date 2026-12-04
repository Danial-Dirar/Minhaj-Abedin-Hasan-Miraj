"""Build web-ready portfolio assets from the curated list.

    ~/AI/ComfyUI/venv/bin/python work/workflows/build_assets.py   # from the repo root (needs PIL)

Reads  work/curation/projects.json + work/curation/sheet-index.json
       source files under _src/social (extracted from social.zip)
Writes web/public/work/<slug>/NN.webp      long edge <= 2000 px
       web/public/work/<slug>/NN-sm.webp   long edge <= 820 px (grid)
       web/public/work/<slug>/v-<name>.mp4 + .webp poster (H.264, <= 1280 px)
       web/src/content/works.json
Skips any output that already exists, so re-runs are cheap. After reordering a
project's "pick" list, delete web/public/work/<slug> first (files are numbered).
"""
import json
import pathlib
import re
import subprocess

from PIL import Image, ImageOps

Image.MAX_IMAGE_PIXELS = None
ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = ROOT / "_src" / "social"
CUR = ROOT / "work" / "curation"
PUB = ROOT / "web" / "public" / "work"
OUT_JSON = ROOT / "web" / "src" / "content" / "works.json"

VIDEO_TITLES = {
    "golpo kotha__logo animation  output.mp4": "Golpo Kotha logo reveal",
    "Kabbik Football(2).mp4": "World Cup quiz spot",
    "Comp 1_3.mp4": "World Cup badge loop",
    "outro (1).mp4": "Campaign outro",
    "PROMOTON_BHOOTH.COM _is_03.mp4": "Bhoot.com promo",
    "10 book (1).mp4": "Classic stories offer",
    "Best Salling.mp4": "Best sellers offer",
    "Moner golpo (2).mp4": "Moner Golpo offer",
    "No time to read-copy 1.mp4": "No time to read?",
    "Render 2.mp4": "Kabbik Voice Academy logo reveal",
    "Output-3.mp4": "Kabbik promo film",
}


def slugify(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def save_webp(im: Image.Image, path: pathlib.Path, edge: int, q: int) -> tuple[int, int]:
    im = im.copy()
    im.thumbnail((edge, edge), Image.LANCZOS)
    if not path.exists():
        im.save(path, "WEBP", quality=q, method=6)
    return im.size


def image_entry(src: pathlib.Path, dest: pathlib.Path, n: int) -> dict:
    im = Image.open(src)
    im = ImageOps.exif_transpose(im)
    im = im.convert("RGBA") if im.mode in ("RGBA", "LA", "P") else im.convert("RGB")
    if im.mode == "RGBA":  # flatten onto white: these are print/social files
        bg = Image.new("RGB", im.size, (255, 255, 255))
        bg.paste(im, mask=im.getchannel("A"))
        im = bg
    w, h = save_webp(im, dest / f"{n:02d}.webp", 2000, 80)
    save_webp(im, dest / f"{n:02d}-sm.webp", 820, 74)
    return {"src": f"/work/{dest.name}/{n:02d}.webp", "sm": f"/work/{dest.name}/{n:02d}-sm.webp", "w": w, "h": h}


def probe(path: pathlib.Path) -> dict:
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                          "stream=width,height:format=duration", "-of", "json", str(path)],
                         capture_output=True, text=True, check=True).stdout
    j = json.loads(out)
    return {"w": j["streams"][0]["width"], "h": j["streams"][0]["height"], "d": float(j["format"]["duration"])}


def video_entry(src: pathlib.Path, dest: pathlib.Path) -> dict:
    name = slugify(src.stem)
    mp4, poster = dest / f"v-{name}.mp4", dest / f"v-{name}.webp"
    info = probe(src)
    scale = "scale='if(gt(iw,ih),min(1280,iw),-2)':'if(gt(iw,ih),-2,min(1080,ih))'"
    if not mp4.exists():
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-vf", f"{scale},fps=30,format=yuv420p",
                        "-c:v", "libx264", "-preset", "slow", "-crf", "27", "-profile:v", "high",
                        "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", str(mp4)], check=True)
    if not poster.exists():
        tmp = dest / f"v-{name}.png"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{info['d'] * 0.45:.2f}", "-i", str(src),
                        "-frames:v", "1", "-vf", scale, str(tmp)], check=True)
        Image.open(tmp).convert("RGB").save(poster, "WEBP", quality=78, method=6)
        tmp.unlink()
    out = probe(mp4)
    return {"src": f"/work/{dest.name}/{mp4.name}", "poster": f"/work/{dest.name}/{poster.name}",
            "w": out["w"], "h": out["h"], "duration": round(out["d"], 1),
            "title": VIDEO_TITLES.get(src.name, src.stem)}


def main() -> None:
    cur = json.loads((CUR / "projects.json").read_text())
    index = json.loads((CUR / "sheet-index.json").read_text())
    projects = []
    for p in cur["projects"]:
        dest = PUB / p["slug"]
        dest.mkdir(parents=True, exist_ok=True)
        images = [image_entry(SRC / index[key], dest, n) for n, key in enumerate(p.get("pick", []), 1)]
        videos = [video_entry(SRC / v, dest) for v in p.get("videos", [])]
        cover = images[0] if images else {"src": videos[0]["poster"], "sm": videos[0]["poster"],
                                          "w": videos[0]["w"], "h": videos[0]["h"]}
        projects.append({k: p[k] for k in ("slug", "category", "title", "client", "year", "kind", "summary")}
                        | {"cover": cover, "images": images, "videos": videos})
        print(f"{p['slug']}: {len(images)} images, {len(videos)} videos", flush=True)
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps({"categories": cur["categories"], "projects": projects}, indent=1, ensure_ascii=False))
    total = sum(f.stat().st_size for f in PUB.rglob("*") if f.is_file())
    print(f"wrote {OUT_JSON.relative_to(ROOT)}; public/work = {total / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
