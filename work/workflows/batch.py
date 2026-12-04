"""Make the same-angle (A) and front-view (B) versions of every product.

PRODUCTS below is the Home Inn job (2026-10-19), kept as the worked example:
rewrite it for each client, naming what you can see of every piece.

Outputs go to ../out/<slug>/a.png, b-<seed>.png, each with a .json of its
prompt and settings. Anything already made is skipped, so it can be re-run.
"""
import json
import pathlib
import sys
import time

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from qwen_edit import graph, run, upload  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
RES, STEPS = 2048, 40
SEED_A = 20261019
SEEDS_B = [20261019, 7]

BACKGROUND = (
    "Set it against a plain, smooth, soft warm off-white wall, a pale neutral cream close to white, "
    "not yellow, with a slim white skirting board, on a light grey polished stone floor. Soft natural "
    "daylight from the left and a gentle, realistic contact shadow. Leave clear, empty wall space in the "
    "upper right of the frame. A clean, minimal, professional furniture catalogue photograph."
)

PRODUCTS = {
    "mirrored-dressing-unit": {
        "name": "dressing table",
        "details": "the tall mirror with its stepped, carved wooden block frame and its stepped corners; the "
                   "wooden drawer chest with two drawers, a keyhole on the top drawer, and on each drawer one "
                   "carved handle made of two curved wooden blocks side by side;",
        "remove": "remove the door frame on the left and the dark wardrobe on the right; the mirror reflects "
                  "only the plain wall of the new room",
        "skip_a": True,  # the trial's a-bg-2k.png is the chosen A
    },
    "carved-wooden-wardrobe": {
        "name": "wardrobe",
        "details": "the three-door glossy teak wardrobe with its ornate carved crest of scrolls and leaves along "
                   "the top and a taller carved centrepiece; the carved floral panels inside arched oval frames "
                   "on each door; the cream bar handles, two where the left and middle doors meet and one on the "
                   "right door; the moulded plinth base;",
        "remove": "remove the tin shed, the bamboo roof, the workbench in front, the timber and all the "
                  "workshop clutter",
    },
    "steel-display-shelving": {
        "name": "steel display rack",
        "details": "the free-standing display rack of dark charcoal square steel tube, two bays side by side with "
                   "the narrower bay on the left, open rectangular shelf frames at mid height in both bays, and "
                   "a top hanging rail with the same clothes on wooden hangers in the right bay;",
        "remove": "remove the plastic wrapping and papers on the floor and the door edge on the right",
    },
    "office-workstation-desk": {
        "name": "L-shaped office workstation",
        "details": "the walnut-woodgrain desktop on a white body; the white three-drawer mobile pedestal with "
                   "round chrome knobs and a lock under the desktop on the left; the long low white side cabinet "
                   "with a walnut-woodgrain top behind it on the right, with an open shelf section with a slanted "
                   "divider and a two-door cabinet with round chrome knobs and a lock;",
        "remove": "remove the workshop, the timber boards, the blue-wrapped cabinets, the machine in the lower "
                  "right corner and everything else that is not part of the workstation; show the full length "
                  "of the side cabinet",
    },
    "executive-desk": {
        "name": "executive desk",
        "details": "the dark walnut-woodgrain rectangular desktop with a thin edge; the solid black slanted panel "
                   "leg on the right; the walnut-woodgrain and black cabinet pedestal on the left under the top;",
        "remove": "remove the clear protective plastic film from the desktop so its finish shows; remove the "
                  "loose black panel leaning against the desk and the chair behind it; remove the workshop, the "
                  "ladder in front, the tools, the nail gun, the boards, the cables and everything else that is "
                  "not part of the desk",
    },
    "bedroom-wardrobe-wall": {
        "name": "built-in bedroom wall unit",
        "details": "the glossy teal feature wall, the window in it with its rust-red grille, the backlit mirror "
                   "niche reflecting white wardrobe shelves with warm lights, the floating walnut vanity with two "
                   "drawers below the niche, the cove ceiling light and the black track spotlights;",
        "remove": "remove the loose red cable on the floor and the clutter in the niche; make the floor a clean "
                  "light grey polished stone and the other walls a plain soft off-white",
        "wall_unit": True,
    },
}


def prompt_a(p: dict) -> str:
    if p.get("wall_unit"):
        return (f"Keep the {p['name']} in <image1> exactly as it is: {p['details']} the same colours, materials, "
                f"finish, proportions and camera angle. Change only: {p['remove']}. Soft natural daylight. A clean, "
                f"minimal, professional interior photograph.")
    return (f"Keep the {p['name']} in <image1> exactly as it is: {p['details']} the same colours, materials, "
            f"finish, proportions and camera angle. Change only its surroundings: {p['remove']}. Zoom the camera "
            f"out a little so the whole {p['name']} is in the frame with some empty space around it. {BACKGROUND}")


def prompt_b(p: dict) -> str:
    if p.get("wall_unit"):
        return (f"Show the {p['name']} from <image1> photographed straight on: the camera faces it "
                f"squarely, centred, so it is level and symmetrical. Keep every detail identical to <image1>: "
                f"{p['details']} the same colours, materials, finish and proportions. Do not add, remove or "
                f"redesign any part. Also: {p['remove']}. Soft natural daylight. A clean, minimal, professional "
                f"interior photograph.")
    return (f"Show the {p['name']} from <image1> photographed straight on from the front: the camera faces it "
            f"squarely, centred, at about half its height, so its front is level and symmetrical. Keep every "
            f"detail of the furniture identical to <image1>: {p['details']} the same colours, materials, finish "
            f"and proportions. Do not add, remove or redesign any part. The whole {p['name']} is in the frame "
            f"with some empty space around it. {BACKGROUND}")


def make(src: pathlib.Path, out: pathlib.Path, prompt: str, seed: int) -> None:
    if out.exists():
        print("skip", out, flush=True)
        return
    started = time.time()
    png = run(graph([upload(src)], prompt, seed, STEPS, RES))
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(png)
    out.with_suffix(".json").write_text(json.dumps({
        "model": "qwen_image_2.1_int8_convrot", "text_encoder": "qwen3vl_8b_int8_convrot", "input": str(src),
        "prompt": prompt, "seed": seed, "steps": STEPS, "cfg": 1.0, "sampler": "euler/simple",
        "resolution": RES, "seconds": round(time.time() - started),
    }, indent=1))
    print(out, f"{round(time.time() - started)}s", flush=True)


def main() -> None:
    only = set(sys.argv[1:])
    for slug, p in PRODUCTS.items():
        if only and slug not in only:
            continue
        src = ROOT / "originals" / f"{slug}.jpg"
        # A retry for one piece: give it its own "seed_a" or "seeds_b" and
        # delete the image to remake.
        if not p.get("skip_a"):
            make(src, ROOT / "out" / slug / "a.png", prompt_a(p), p.get("seed_a", SEED_A))
        for seed in p.get("seeds_b", SEEDS_B):
            make(src, ROOT / "out" / slug / f"b-{seed}.png", prompt_b(p), seed)


if __name__ == "__main__":
    main()
