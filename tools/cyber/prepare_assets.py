# -*- coding: utf-8 -*-
"""Blender の書き出し（リポジトリの外の blender/export）から、ゲームで使う分だけを src/assets/cyber へ写す。

使い方（リポジトリの直下で）:
    python tools/cyber/prepare_assets.py [export フォルダ]

- models/*.glb と layout.json はそのまま写す。
- textures/sky_dusk.png はそのまま写す（街の窓と夕日の画像は background.glb の中に入っている）。
- images/*.png（透明な画像）は、画面で使う大きさに縮めて WebP にする（元は 1 枚 100KB〜1MB）。
- preview/ の見本の画像は写さない。
"""
import os
import shutil
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(REPO), "blender", "export")
DST = os.path.join(REPO, "src", "assets", "cyber")

# 画像ごとの、縮めたあとの横幅（px）
WIDTHS = {
    "piece_red": 256, "piece_yellow": 256, "piece_green": 256, "piece_blue": 256, "piece_white": 256,
    "logo_TRYPAS": 980,
    "ui_button_cyan": 652, "ui_button_magenta": 652, "ui_button_small": 332,
    "ui_score_p1": 332, "ui_score_p2": 332, "ui_panel": 692,
}


def main():
    for sub in ("models", "textures", "images"):
        os.makedirs(os.path.join(DST, sub), exist_ok=True)
    for name in sorted(os.listdir(os.path.join(SRC, "models"))):
        # ui_plates.glb（ボタンと枠の板の立体）は画面で使わない。板は images の透明な画像で出す
        if name.endswith(".glb") and name != "ui_plates.glb":
            shutil.copyfile(os.path.join(SRC, "models", name), os.path.join(DST, "models", name))
    shutil.copyfile(os.path.join(SRC, "layout.json"), os.path.join(DST, "layout.json"))
    shutil.copyfile(os.path.join(SRC, "textures", "sky_dusk.png"), os.path.join(DST, "textures", "sky_dusk.png"))
    for stem, width in WIDTHS.items():
        im = Image.open(os.path.join(SRC, "images", stem + ".png")).convert("RGBA")
        height = round(im.height * width / im.width)
        im = im.resize((width, height), Image.LANCZOS)
        out = os.path.join(DST, "images", stem + ".webp")
        im.save(out, "WEBP", quality=90, method=6)
        print(stem, im.size, os.path.getsize(out) // 1024, "KB")
    total = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(DST) for f in fs)
    print("total", total // 1024, "KB")


if __name__ == "__main__":
    main()
