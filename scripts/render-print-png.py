#!/usr/bin/env python3
"""
Renders an exact 3600x4800 (12x16" @ 300 DPI) transparent RGBA PNG back-print
artboard matching cold.fax's browser canvas exporter.

Usage:
  python3 scripts/render-print-png.py '<json-spec>' <output-png-path> <font-ttf-path>
"""
import json
import sys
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

    step_y = int(font_size * line_height_mult)
    total_text_h = step_y * (len(lines) - 1) + line_metrics[-1][3]
    pad = 80
    strip_w = strip_max_w + pad * 2
    strip_h = total_text_h + pad * 2

    strip = Image.new("RGBA", (strip_w, strip_h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(strip)

    y_cursor = pad
    for line, bbox, lw, lh in line_metrics:
        x = (strip_w - lw) // 2 - bbox[0]
        y = y_cursor - bbox[1]
        draw.text((x, y), line, font=font, fill=ink)
        y_cursor += step_y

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
    artboard.paste(strip, (paste_x, paste_y), strip)
    artboard.save(out_path, "PNG", optimize=True)


def main():
    if len(sys.argv) != 4:
        print("Usage: render-print-png.py '<json-spec>' <out.png> <font.ttf>", file=sys.stderr)
        sys.exit(1)
    spec = json.loads(sys.argv[1])
    render_artboard(spec, sys.argv[2], sys.argv[3])


if __name__ == "__main__":
    main()
