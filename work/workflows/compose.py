"""Put the client's logo on a piece's two views, at the same spot in both.

    ~/AI/ComfyUI/venv/bin/python compose.py COVER.png SECOND.png|- OUT_DIR [X,Y] [light]

SECOND may be "-" when there is only a cover. The logo is originals/logo-cut.png
in the job folder: the client's real logo with a transparent background.

The spot is the quietest stretch of wall near the top right of what the site
shows (its 4:5 frame, centred), judged across both images, so the logo holds
still while the views cross-fade. The logo is the real file with a soft
shadow, never drawn by the model. Writes OUT_DIR/cover.png, second.png and
placement.json.
"""
import json
import pathlib
import sys

import numpy as np
from PIL import Image, ImageFilter

LOGO = pathlib.Path(__file__).resolve().parent.parent / "originals" / "logo-cut.png"
FRAME = 4 / 5  # the site's card and product-page frame


def visible(w: int, h: int) -> tuple[int, int, int, int]:
    if w / h > FRAME:
        vw = round(h * FRAME)
        return (w - vw) // 2, 0, vw, h
    vh = round(w / FRAME)
    return 0, (h - vh) // 2, w, vh


def quiet(gray: np.ndarray, x: int, y: int, w: int, h: int) -> float:
    pad_x, pad_y = w // 4, h // 4
    patch = gray[max(0, y - pad_y): y + h + pad_y, max(0, x - pad_x): x + w + pad_x]
    gy, gx = np.gradient(patch)
    return float(patch.std() + 4 * np.abs(gx).mean() + 4 * np.abs(gy).mean())


def place(images: list[Image.Image]) -> tuple[int, int, int, int]:
    w, h = images[0].size
    x0, y0, vw, vh = visible(w, h)
    lw = round(vw * 0.14)
    logo_w, logo_h = Image.open(LOGO).size
    lh = round(lw * logo_h / logo_w)
    margin_x, margin_y = round(vw * 0.06), round(vh * 0.06)
    grays = [np.asarray(im.convert("L"), dtype=np.float32) for im in images]
    best = None
    step = max(8, lw // 12)
    for x in range(x0 + vw - margin_x - lw, x0 + vw // 2, -step):
        for y in range(y0 + margin_y, y0 + round(vh * 0.4), step):
            score = sum(quiet(g, x, y, lw, lh) for g in grays)
            # Of two equally quiet spots, the one nearer the top right corner.
            score += 0.004 * ((x0 + vw - margin_x - lw - x) + (y - y0 - margin_y))
            if best is None or score < best[0]:
                best = (score, x, y)
    return best[1], best[2], lw, lh


def plain(band: np.ndarray, where: str) -> None:
    """Refuse to mirror an edge that is not empty wall or floor: mirroring a
    piece of the product would print a ghost copy of it."""
    g = band.astype(np.float32).mean(axis=2) if band.ndim == 3 else band.astype(np.float32)
    gy, gx = np.gradient(g)
    if g.std() >= 15 and np.abs(gx).mean() + np.abs(gy).mean() >= 1.2:
        raise SystemExit(f"the {where} edge is not plain wall or floor; regenerate with more room around the piece")


def to_frame(image: Image.Image, top_share: float = 0.65) -> Image.Image:
    """Make a wide photo 4:5 by carrying its wall up and its floor down.

    The plain wall along the top and the floor along the bottom are reflected
    outward, which keeps their texture and leaves no seam. Only those bands are
    used; the furniture is untouched.
    """
    w, h = image.size
    if w / h < 0.7:
        # Much taller than the frame (a 9:16 phone shot), which the card would
        # cut top and bottom: carry the side walls out. A 3:4 photo loses only
        # about 3% at each end and is left alone.
        extra = round(h * FRAME) - w
        src = np.asarray(image)
        left = extra // 2
        side = round(w * 0.15)
        def outward(from_edge: np.ndarray, size: int) -> np.ndarray:
            # from_edge starts at the photo's edge and runs inward; mirror it
            # outward again and again, the column next to the edge first.
            reps = [from_edge if i % 2 == 0 else from_edge[:, ::-1] for i in range(size // from_edge.shape[1] + 2)]
            return np.concatenate(reps, axis=1)[:, :size]
        plain(src[:, :side], "left")
        plain(src[:, w - side:], "right")
        l_part = outward(src[:, :side], left)[:, ::-1]
        r_part = outward(src[:, w - side:][:, ::-1], extra - left)
        return Image.fromarray(np.concatenate([l_part, src, r_part], axis=1))
    if w / h <= FRAME + 0.02:
        return image
    extra = round(w / FRAME) - h
    if extra > h:
        # Past about 16:10, more wall and floor would be invented than photographed.
        raise SystemExit("too wide to extend to 4:5 by mirroring; regenerate with the camera further back")
    top = round(extra * top_share)
    bottom = extra - top
    src = np.asarray(image)

    def reflect(band: np.ndarray, size: int, upward: bool) -> np.ndarray:
        # Mirror the band away from the photo, again and again until it is long enough.
        rows = []
        piece = band[::-1] if upward else band
        flip = True
        while sum(r.shape[0] for r in rows) < size:
            rows.append(piece[::-1] if flip else piece)
            flip = not flip
        out = np.concatenate(rows, axis=0)
        return out[:size][::-1] if upward else out[:size]

    wall = src[: round(h * 0.2)]
    floor = src[h - round(h * 0.15):]
    plain(wall, "top")
    plain(floor, "bottom")
    canvas = np.concatenate([reflect(wall, top, True), src, reflect(floor, bottom, False)], axis=0)
    return Image.fromarray(canvas)


def light_logo() -> Image.Image:
    """The logo for a dark or coloured wall: its dark parts turned to cream."""
    logo = Image.open(LOGO).convert("RGBA")
    px = np.asarray(logo).copy()
    dark = px[:, :, :3].max(axis=2) < 90
    px[dark, :3] = (243, 237, 226)
    return Image.fromarray(px)


def stamp(image: Image.Image, x: int, y: int, lw: int, lh: int, light: bool = False) -> Image.Image:
    logo = (light_logo() if light else Image.open(LOGO).convert("RGBA")).resize((lw, lh), Image.LANCZOS)
    alpha = logo.getchannel("A")
    shadow = Image.new("RGBA", logo.size, (0, 0, 0, 0))
    shadow.putalpha(alpha.point(lambda a: int(a * 0.28)).filter(ImageFilter.GaussianBlur(lw * 0.02)))
    out = image.convert("RGBA")
    off = max(2, round(lw * 0.028))
    out.alpha_composite(shadow, (x + off, y + off))
    out.alpha_composite(logo, (x, y))
    return out.convert("RGB")


def main() -> None:
    """Optional fourth argument X,Y (fractions of the image) sets the spot by
    hand, for a piece whose top right is not wall, or "auto"; "light" after it
    uses the cream logo."""
    cover, out_dir = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[3])
    second = None if sys.argv[2] == "-" else pathlib.Path(sys.argv[2])
    a = to_frame(Image.open(cover).convert("RGB"))
    b = to_frame(Image.open(second).convert("RGB")) if second else None
    if b is not None and a.size != b.size:
        raise SystemExit(f"the two views differ in size: {a.size} {b.size}")
    views = [a] if b is None else [a, b]
    x, y, lw, lh = place(views)
    if len(sys.argv) > 4 and sys.argv[4] != "auto":
        fx, fy = (float(v) for v in sys.argv[4].split(","))
        x, y = round(fx * a.size[0]), round(fy * a.size[1])
    light = len(sys.argv) > 5 and sys.argv[5] == "light"
    out_dir.mkdir(parents=True, exist_ok=True)
    stamp(a, x, y, lw, lh, light).save(out_dir / "cover.png")
    if b is not None:
        stamp(b, x, y, lw, lh, light).save(out_dir / "second.png")
    wall = [float(np.asarray(im.convert("L"))[y:y + lh, x:x + lw].mean()) for im in views]
    (out_dir / "placement.json").write_text(json.dumps({
        "cover": str(cover), "second": str(second), "x": x, "y": y, "width": lw, "height": lh,
        "wall_brightness": [round(v) for v in wall],
    }, indent=1))
    print(out_dir, x, y, lw, lh, [round(v) for v in wall])


if __name__ == "__main__":
    main()
