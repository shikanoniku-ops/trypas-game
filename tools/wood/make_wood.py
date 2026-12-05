# -*- coding: utf-8 -*-
"""
TRYPAS の木目の画像を作る道具（開発のときだけ使う。アプリの動作には関係しない）。

作るもの（src/assets/textures/ に置く）:
  wood-board.webp … 盤の木（ウォールナット）。盤と同じ遠近で描いてあるので、盤の枠いっぱいに重ねるだけで合う
  wood-table.webp … 卓の木（いぶした色の板張り）。縦横に並べても継ぎ目が出ない
  wood-plate.webp … ボタンや表示の地にする木（卓と同じ色の1枚板。すき間も継ぎ目も無い）

使い方（trypas-web の中で）:
  python -X utf8 tools/wood/make_wood.py            # 全部作る
  python -X utf8 tools/wood/make_wood.py board      # 盤だけ
  python -X utf8 tools/wood/make_wood.py table      # 卓だけ
  python -X utf8 tools/wood/make_wood.py plate      # 板だけ
  python -X utf8 tools/wood/make_wood.py board --preview C:/path/preview.png   # 確かめ用の PNG も出す

必要なもの: Python 3 / numpy / Pillow（numpy は基本の計算だけを使う。numpy.random と numpy.fft は使わない）

盤の見え方（傾き・目の距離）と枠の大きさは、src/components/board/projection.js の値と同じにしてある。
projection.js の VIEW や SHAPE を変えたら、下の BOARD の数字も合わせて作り直す
（数字は、開発サーバーの画面で projection.js を読み込み、FRAME と project(50, VIEW.pivot) から読む）。
"""
import math
import os
import random as pyrandom
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.normpath(os.path.join(HERE, '..', '..', 'src', 'assets', 'textures'))

# ---- projection.js と同じ数字 ----
BOARD = {
    'frame_w': 111.26534193563222,   # FRAME.width
    'frame_h': 87.49451206028041,    # FRAME.height
    'min_x': -55.63267096781611,     # 枠の左上が、寄せる前の座標でどこか
    'min_y': -47.84780754267063,
    'tilt': 36.0,                    # VIEW.tilt
    'distance': 380.0,               # VIEW.distance
}


# ---------- 部品 ----------
def white_noise(h, w, seed):
    """ばらばらの乱れ（-0.5〜0.5）。標準の random だけで作る（numpy.random は使わない）。"""
    raw = pyrandom.Random(seed).randbytes(h * w * 2)
    a = np.frombuffer(raw, dtype=np.uint16).astype(np.float64).reshape(h, w)
    return a / 65535.0 - 0.5


def blur_axis(a, sigma, axis):
    """1方向のぼかし（端は反対側へ回り込むので、並べても継ぎ目が出ない）。"""
    if sigma < 0.25:
        return a
    n = a.shape[axis]
    if sigma < 4.0:
        r = int(math.ceil(3 * sigma))
        out = np.zeros_like(a)
        total = 0.0
        for k in range(-r, r + 1):
            wk = math.exp(-0.5 * (k / sigma) ** 2)
            out += wk * np.roll(a, k, axis=axis)
            total += wk
        return out / total
    # 幅の広いぼかしは、箱のぼかし3回で近づける（累積和で速く計算する）
    ideal = math.sqrt(12.0 * sigma * sigma / 3.0 + 1.0)
    wl = int(math.floor(ideal))
    if wl % 2 == 0:
        wl -= 1
    wu = wl + 2
    m = int(round((12.0 * sigma * sigma - 3.0 * wl * wl - 12.0 * wl - 9.0) / (-4.0 * wl - 4.0)))
    for i in range(3):
        r = min((wl if i < m else wu) // 2, n - 1)
        padded = np.concatenate(
            [np.take(a, range(n - r - 1, n), axis=axis), a, np.take(a, range(0, r), axis=axis)], axis=axis
        )
        c = np.cumsum(padded, axis=axis)
        hi = np.take(c, range(2 * r + 1, 2 * r + 1 + n), axis=axis)
        lo = np.take(c, range(0, n), axis=axis)
        a = (hi - lo) / (2 * r + 1)
    return a


def smooth_noise(h, w, sy, sx, seed):
    """なめらかな乱れ（縦横に並べても継ぎ目が出ない）。sy・sx は模様の大きさ（px）。平均0・ばらつき1。"""
    n = white_noise(h, w, seed)
    n = blur_axis(n, sy, 0)
    n = blur_axis(n, sx, 1)
    n -= n.mean()
    n /= (n.std() + 1e-9)
    return n


def sample(grid, x, y):
    """乱れの表を、小数の位置で読む（はみ出したら反対側へ回り込む）。"""
    h, w = grid.shape
    x0 = np.floor(x).astype(np.int64)
    y0 = np.floor(y).astype(np.int64)
    fx = x - x0
    fy = y - y0
    x0 %= w
    y0 %= h
    x1 = (x0 + 1) % w
    y1 = (y0 + 1) % h
    top = grid[y0, x0] * (1 - fx) + grid[y0, x1] * fx
    bot = grid[y1, x0] * (1 - fx) + grid[y1, x1] * fx
    return top * (1 - fy) + bot * fy


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def ramp(v, stops):
    """0〜1 の明るさを、木の色へ（stops は (位置, (r, g, b)) の並び）。"""
    v = np.clip(v, 0.0, 1.0)
    pos = np.array([s[0] for s in stops], dtype=float)
    cols = np.array([s[1] for s in stops], dtype=float)
    out = np.empty(v.shape + (3,), dtype=float)
    for c in range(3):
        out[..., c] = np.interp(v, pos, cols[:, c])
    return out


def to_image(rgb):
    return Image.fromarray(np.clip(rgb + 0.5, 0, 255).astype(np.uint8), 'RGB')


# ---------- 盤の木（ウォールナット） ----------
WALNUT = [
    (0.00, (40, 24, 14)),
    (0.30, (74, 47, 28)),
    (0.55, (106, 70, 43)),
    (0.78, (134, 93, 59)),
    (1.00, (164, 120, 80)),
]


def make_board(width=1280, supersample=2):
    b = BOARD
    out_w = width * supersample
    out_h = int(round(width * b['frame_h'] / b['frame_w'])) * supersample

    # 画像の点 → 枠の中の座標 → 寄せる前の座標 → 盤の平面の上の座標（遠近を逆にたどる）
    xs = (np.arange(out_w) + 0.5) / out_w * b['frame_w'] + b['min_x']
    ys = (np.arange(out_h) + 0.5) / out_h * b['frame_h'] + b['min_y']
    xr, yr = np.meshgrid(xs, ys)
    sin_t = math.sin(math.radians(b['tilt']))
    cos_t = math.cos(math.radians(b['tilt']))
    d = b['distance']
    Y = yr * d / (cos_t * d + yr * sin_t)        # 平面の上の奥行き（手前が＋）
    s = d / (d - Y * sin_t)
    X = xr / s                                    # 平面の上の左右

    ppu = 12.0   # 乱れの表の細かさ（盤の単位1つあたりの px）
    size = 2048
    warp_lo = smooth_noise(size, size, 7.0 * ppu, 30.0 * ppu, 11)
    warp_mid = smooth_noise(size, size, 1.5 * ppu, 9.0 * ppu, 12)
    tone = smooth_noise(size, size, 14.0 * ppu, 44.0 * ppu, 13)
    fibre = smooth_noise(size, size, 0.10 * ppu, 7.0 * ppu, 14)
    fibre2 = smooth_noise(size, size, 0.055 * ppu, 2.4 * ppu, 15)
    pores = smooth_noise(size, size, 0.07 * ppu, 1.0 * ppu, 16)

    px = X * ppu + 4000.0
    py = Y * ppu + 4000.0
    n_lo = sample(warp_lo, px, py)
    n_mid = sample(warp_mid, px, py)
    n_tone = sample(tone, px, py)
    n_fib = sample(fibre, px, py)
    n_fib2 = sample(fibre2, px, py)
    n_pore = sample(pores, px, py)

    # 年輪：幹の芯は盤のやや奥を左右に走り、盤の面は芯から少し離れた所を、わずかに斜めに切っている。
    # → 真ん中にゆったりした山形（板目）、手前と奥はまっすぐな目（柾目に近い）になる。
    v0 = -9.0
    depth = 15.0 + 0.085 * (X + 10.0)
    r = np.sqrt((Y - v0) ** 2 + depth ** 2)
    r = r + 1.25 * n_lo + 0.3 * n_mid
    t = r * 0.5
    frac = t - np.floor(t)
    # 夏目（濃い線）：年輪の終わりへ向かって濃くなり、次の年輪でぱっと明るく戻る
    late = smoothstep(0.42, 0.95, frac) * (1.0 - smoothstep(0.95, 1.0, frac))
    # 年輪ごとの濃さのむら
    ring_id = np.floor(t)
    ring_var = 0.75 + 0.25 * np.sin(ring_id * 12.9898 + 4.1)

    pore_mask = smoothstep(1.35, 2.2, n_pore)

    val = (
        0.63
        + 0.085 * n_tone
        - 0.30 * late * ring_var
        + 0.05 * n_fib
        + 0.028 * n_fib2
        - 0.10 * pore_mask
    )
    rgb = ramp(val, WALNUT)
    # 明るいところはわずかに黄みへ、暗いところは赤みへ（木らしい色の幅）
    rgb[..., 0] += 5.0 * n_tone
    rgb[..., 2] -= 3.0 * n_tone

    img = to_image(rgb)
    if supersample > 1:
        img = img.resize((out_w // supersample, out_h // supersample), Image.LANCZOS)
    return img


# ---------- 卓の木（いぶした色の板張り。盤より一段暗いが、木だと分かる明るさにする） ----------
SMOKED = [
    (0.00, (20, 13, 8)),
    (0.35, (50, 34, 22)),
    (0.60, (76, 53, 35)),
    (0.82, (100, 71, 47)),
    (1.00, (126, 92, 61)),
]


def make_table(size=1280, planks=6, supersample=2):
    n = size * supersample
    ph = n / planks
    ys, xs = np.meshgrid(np.arange(n) + 0.5, np.arange(n) + 0.5, indexing='ij')

    row = np.floor(ys / ph).astype(np.int64)
    v = ys - row * ph

    rng = pyrandom.Random(31)
    pick = lambda lo, hi: np.array([rng.uniform(lo, hi) for _ in range(planks)])
    off_x = np.array([rng.randrange(n) for _ in range(planks)])
    off_y = np.array([rng.randrange(n) for _ in range(planks)])
    tone_row = pick(-0.07, 0.07)
    dens_row = pick(9.0, 15.0)
    phase_row = pick(0.0, 1.0)
    lean_row = pick(-0.35, 0.35)
    joint_x = pick(0.12, 0.88) * n

    k = supersample
    warp = smooth_noise(n, n, 34.0 * k, 520.0 * k, 21)
    warp2 = smooth_noise(n, n, 9.0 * k, 150.0 * k, 22)
    tone = smooth_noise(n, n, 150.0 * k, 520.0 * k, 23)
    fibre = smooth_noise(n, n, 1.1 * k, 90.0 * k, 24)
    fibre2 = smooth_noise(n, n, 0.6 * k, 28.0 * k, 25)

    sx = xs + off_x[row]
    sy = ys + off_y[row]
    n_w = sample(warp, sx, sy)
    n_w2 = sample(warp2, sx, sy)
    n_t = sample(tone, sx, sy)
    n_f = sample(fibre, sx, sy)
    n_f2 = sample(fibre2, sx, sy)

    # まっすぐな目（柾目に近い）。板ごとに、目の細かさと傾きが少しずつ違う
    t = (v / ph) * dens_row[row] + phase_row[row] + lean_row[row] * (xs / n) * 2.0 + 0.55 * n_w + 0.16 * n_w2
    frac = t - np.floor(t)
    late = smoothstep(0.35, 0.93, frac) * (1.0 - smoothstep(0.93, 1.0, frac))

    val = 0.5 + tone_row[row] + 0.06 * n_t - 0.2 * late + 0.045 * n_f + 0.03 * n_f2

    # 板と板のすき間（暗い線）と、その下の面取りに当たる光
    edge = np.minimum(v, ph - v)
    gap = 1.0 - smoothstep(0.0, 2.4 * k, edge)
    bevel = smoothstep(1.5 * k, 3.5 * k, v) * (1.0 - smoothstep(3.5 * k, 8.0 * k, v))
    val = val - 0.42 * gap + 0.05 * bevel

    # 板の継ぎ目（板ごとに1か所。左右の端をまたいでも合うように、回り込んだ距離で測る）
    dx = np.abs(xs - joint_x[row])
    dx = np.minimum(dx, n - dx)
    joint = 1.0 - smoothstep(0.0, 1.8 * k, dx)
    val = val - 0.36 * joint

    rgb = ramp(val, SMOKED)
    img = to_image(rgb)
    if supersample > 1:
        img = img.resize((size, size), Image.LANCZOS)
    return img


# ---------- 板（ボタンや表示の地にする木。1枚板なので、すき間も継ぎ目も無い） ----------
def make_plate(size=640, rings=44, supersample=2):
    """卓と同じ木の、すき間と継ぎ目の無い1枚板。目は横に走る。縦横に並べても継ぎ目が出ない
    （年輪の本数 rings を整数にして、上下の端で目がつながるようにしてある）。"""
    n = size * supersample
    ys, xs = np.meshgrid(np.arange(n) + 0.5, np.arange(n) + 0.5, indexing='ij')

    k = supersample
    warp = smooth_noise(n, n, 30.0 * k, 300.0 * k, 41)
    warp2 = smooth_noise(n, n, 8.0 * k, 110.0 * k, 42)
    tone = smooth_noise(n, n, 110.0 * k, 300.0 * k, 43)
    fibre = smooth_noise(n, n, 1.1 * k, 90.0 * k, 44)
    fibre2 = smooth_noise(n, n, 0.6 * k, 28.0 * k, 45)

    t = (ys / n) * rings + 0.5 * warp + 0.15 * warp2
    frac = t - np.floor(t)
    late = smoothstep(0.35, 0.93, frac) * (1.0 - smoothstep(0.93, 1.0, frac))
    # 年輪ごとの濃さのむら（本数で割った余りで決めるので、上下の端でもつながる）
    ring_id = np.mod(np.floor(t), rings)
    ring_var = 0.7 + 0.3 * np.sin(ring_id * 12.9898 + 1.7)

    val = 0.5 + 0.06 * tone - 0.2 * late * ring_var + 0.045 * fibre + 0.03 * fibre2

    rgb = ramp(val, SMOKED)
    img = to_image(rgb)
    if supersample > 1:
        img = img.resize((size, size), Image.LANCZOS)
    return img


def main(argv):
    names = ('board', 'table', 'plate')
    targets = [a for a in argv if not a.startswith('--') and a in names]
    if not targets:
        targets = list(names)
    preview = None
    if '--preview' in argv:
        preview = argv[argv.index('--preview') + 1]
    os.makedirs(OUT_DIR, exist_ok=True)
    for name in targets:
        if name == 'board':
            img = make_board()
            path = os.path.join(OUT_DIR, 'wood-board.webp')
            img.save(path, 'WEBP', quality=80, method=6)
        elif name == 'plate':
            img = make_plate()
            path = os.path.join(OUT_DIR, 'wood-plate.webp')
            img.save(path, 'WEBP', quality=72, method=6)
        else:
            img = make_table()
            path = os.path.join(OUT_DIR, 'wood-table.webp')
            img.save(path, 'WEBP', quality=72, method=6)
        print(name, img.size, os.path.getsize(path), 'bytes ->', path)
        if preview:
            root, ext = os.path.splitext(preview)
            p = f'{root}-{name}{ext}'
            small = img.copy()
            small.thumbnail((900, 900), Image.LANCZOS)
            small.save(p)
            print('preview ->', p)


if __name__ == '__main__':
    main(sys.argv[1:])
