#!/usr/bin/env python3
"""
Renders an exact 3600x4800 (12x16" @ 300 DPI) transparent RGBA PNG back-print
artboard matching cold.fax's browser canvas exporter.

Usage:
  python3 scripts/render-print-png.py '<json-spec>' <output-png-path> <font-ttf-path>
  python3 scripts/render-print-png.py --check-catalog automation/catalog.json automation/fonts
"""
import json
import os
import sys
import tempfile
from PIL import Image, ImageDraw, ImageFont

ARTBOARD_W = 3600
ARTBOARD_H = 4800


def hex_to_rgba(hex_str: str):
    h = hex_str.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255)


def render_artboard(spec: dict, out_path: str, font_path: str):
    lines = spec["lines"]
    ink = hex_to_rgba(spec.get("inkHex", "#141413"))
    scale_x = float(spec.get("scaleX", 0.84))
    line_height_mult = float(spec.get("lineHeight", 0.96))
    width_ratio = float(spec.get("artboardWidthRatio", 0.86))
    top_ratio = float(spec.get("artboardTopRatio", 0.16))

    target_w = int(ARTBOARD_W * width_ratio)
    probe_size = 320
    probe_font = ImageFont.truetype(font_path, probe_size)

    # Measure widest line at probe size (before horizontal condense scale_x)
    tmp_img = Image.new("RGBA", (10, 10), (0, 0, 0, 0))
    tmp_draw = ImageDraw.Draw(tmp_img)
    max_raw_w = 1
    for line in lines:
        bbox = tmp_draw.textbbox((0, 0), line, font=probe_font)
        max_raw_w = max(max_raw_w, bbox[2] - bbox[0])

    effective_max_w = max_raw_w * scale_x
    font_size = max(40, int(probe_size * (target_w / effective_max_w)))
    font = ImageFont.truetype(font_path, font_size)

    # Render lines onto a wide un-condensed strip, then horizontally condense by scale_x
    line_metrics = []
    strip_max_w = 1
    for line in lines:
        bbox = tmp_draw.textbbox((0, 0), line, font=font)
        lw = max(1, bbox[2] - bbox[0])
        lh = max(1, bbox[3] - bbox[1])
        strip_max_w = max(strip_max_w, lw)
        line_metrics.append((line, bbox, lw, lh))

    # Advance every line from a shared baseline, as the browser canvas does. Aligning
    # each line by its own ink top left gaps around lines with no tall letters.
    step_y = int(font_size * line_height_mult)
    ink_top = min(i * step_y + bbox[1] for i, (_, bbox, _, _) in enumerate(line_metrics))
    ink_bottom = max(i * step_y + bbox[3] for i, (_, bbox, _, _) in enumerate(line_metrics))
    total_text_h = ink_bottom - ink_top
    pad = 80
    strip_w = strip_max_w + pad * 2
    strip_h = total_text_h + pad * 2

    strip = Image.new("RGBA", (strip_w, strip_h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(strip)

    for i, (line, bbox, lw, lh) in enumerate(line_metrics):
        x = (strip_w - lw) // 2 - bbox[0]
        y = pad + i * step_y - ink_top
        draw.text((x, y), line, font=font, fill=ink)

    # Apply horizontal condense matching scaleX in browser canvas
    condensed_w = max(1, int(strip_w * scale_x))
    strip = strip.resize((condensed_w, strip_h), Image.Resampling.LANCZOS)

    # Trim transparent padding cleanly before placing onto 3600x4800 artboard
    alpha_bbox = strip.getbbox()
    if alpha_bbox:
        strip = strip.crop(alpha_bbox)

    # Safety clamp to fit inside target_w
    if strip.width > target_w:
        ratio = target_w / strip.width
        strip = strip.resize(
            (target_w, max(1, int(strip.height * ratio))),
            Image.Resampling.LANCZOS,
        )

    artboard = Image.new("RGBA", (ARTBOARD_W, ARTBOARD_H), (0, 0, 0, 0))
    paste_x = (ARTBOARD_W - strip.width) // 2
    paste_y = int(ARTBOARD_H * top_ratio)
    if paste_y + strip.height > ARTBOARD_H:
        raise ValueError(
            f"text runs {paste_y + strip.height - ARTBOARD_H}px past the bottom of the artboard"
        )
    artboard.paste(strip, (paste_x, paste_y), strip)
    artboard.save(out_path, "PNG", optimize=True)
    # Nominal baseline-to-baseline step in final pixels, used by the catalog check.
    return step_y * strip.height / max(1, total_text_h)


def count_ink_lines(alpha, top: int, bottom: int, step: float, n: int) -> int:
    """Counts line slots, one step tall, whose x-height area contains ink."""
    found = 0
    first_h = (bottom - top) - step * (n - 1)
    for i in range(n):
        mid = int(top + i * step + first_h * 0.45)
        half = max(2, int(step * 0.1))
        if alpha.crop((0, mid - half, ARTBOARD_W, mid + half)).getbbox():
            found += 1
    return found


def check_item(item: dict, fonts_dir: str, out_path: str):
    spec = item["print"]
    lines = spec["lines"]
    errors = []
    if not lines or any(not line.strip() for line in lines):
        return ["empty print line"]
    if " ".join(lines).lower() != item["title"].lower():
        # Punctuation may differ, but words may not.
        words = lambda t: "".join(c for c in t.lower() if c.isalnum() or c == " ").split()
        if words(" ".join(lines)) != words(item["title"]):
            errors.append("print lines do not match the title")
    italic = spec.get("fontStyle") == "italic"
    font = os.path.join(fonts_dir, "PTSerif-BoldItalic.ttf" if italic else "PTSerif-Bold.ttf")
    try:
        step = render_artboard(spec, out_path, font)
    except ValueError as err:
        return errors + [str(err)]
    with Image.open(out_path) as img:
        if img.mode != "RGBA" or img.size != (ARTBOARD_W, ARTBOARD_H):
            errors.append(f"expected {ARTBOARD_W}x{ARTBOARD_H} RGBA, got {img.size} {img.mode}")
        alpha = img.getchannel("A")
    box = alpha.getbbox()
    if not box:
        return errors + ["render is fully transparent"]
    left, top, right, bottom = box
    if left <= 0 or top <= 0 or right >= ARTBOARD_W or bottom >= ARTBOARD_H:
        errors.append(f"ink touches the artboard edge: {box}")
    found = count_ink_lines(alpha, top, bottom, step, len(lines))
    if found != len(lines):
        errors.append(f"expected {len(lines)} lines, found {found}")
    return errors


def check_catalog(catalog_path: str, fonts_dir: str) -> int:
    with open(catalog_path, encoding="utf-8") as fh:
        catalog = json.load(fh)
    failed = 0
    with tempfile.TemporaryDirectory() as tmp:
        for item in catalog:
            errors = check_item(item, fonts_dir, os.path.join(tmp, "check.png"))
            if errors:
                failed += 1
                print(f"FAIL {item['id']}: {'; '.join(errors)}")
    print(f"Print check: {len(catalog) - failed}/{len(catalog)} passed.")
    return 1 if failed else 0


def main():
    if len(sys.argv) == 4 and sys.argv[1] == "--check-catalog":
        sys.exit(check_catalog(sys.argv[2], sys.argv[3]))
    if len(sys.argv) != 4:
        print("Usage: render-print-png.py '<json-spec>' <out.png> <font.ttf>", file=sys.stderr)
        sys.exit(1)
    spec = json.loads(sys.argv[1])
    render_artboard(spec, sys.argv[2], sys.argv[3])


if __name__ == "__main__":
    main()
