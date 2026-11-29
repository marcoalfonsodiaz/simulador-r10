#!/usr/bin/env python3
"""Generate PWA icons. Original mark, no third-party artwork."""

import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parents[1] / "public"
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
RED = (200, 16, 46, 255)
INK = (28, 26, 23, 255)
WHITE = (255, 255, 255, 255)


def icon(size: int, maskable: bool) -> Image.Image:
    image = Image.new("RGBA", (size, size), RED)
    draw = ImageDraw.Draw(image)
    pad = int(size * (0.14 if maskable else 0.08))
    draw.rounded_rectangle((pad, pad, size - pad - 1, size - pad - 1), radius=int(size * 0.18), fill=INK)
    cx = size / 2
    ring_y = size * (0.38 if maskable else 0.36)
    radius = size * (0.13 if maskable else 0.145)
    width = max(2, int(size * 0.028))
    draw.ellipse((cx - radius, ring_y - radius, cx + radius, ring_y + radius), outline=WHITE, width=width)
    inner = radius * 0.38
    draw.ellipse((cx - inner, ring_y - inner, cx + inner, ring_y + inner), outline=WHITE, width=max(2, width - 1))
    arm = radius * 1.42
    for angle in range(0, 360, 45):
        rad = math.radians(angle - 90)
        x1 = cx + math.cos(rad) * (radius + width * 0.4)
        y1 = ring_y + math.sin(rad) * (radius + width * 0.4)
        x2 = cx + math.cos(rad) * arm
        y2 = ring_y + math.sin(rad) * arm
        draw.line((x1, y1, x2, y2), fill=WHITE, width=width)
    font = ImageFont.truetype(FONT, int(size * (0.16 if maskable else 0.18)))
    label = "R10"
    box = draw.textbbox((0, 0), label, font=font)
    tw = box[2] - box[0]
    draw.text((cx - tw / 2, size * (0.62 if maskable else 0.60)), label, font=font, fill=WHITE)
    return image


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    icon(180, False).save(OUT / "apple-touch-icon.png")
    icon(192, False).save(OUT / "pwa-192.png")
    icon(512, False).save(OUT / "pwa-512.png")
    icon(512, True).save(OUT / "pwa-512-maskable.png")


if __name__ == "__main__":
    main()
