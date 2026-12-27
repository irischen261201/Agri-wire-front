"""畫首頁功能介紹區的木牌零件與兩張情境插畫，輸出到 public/assets/craft/，
物件位置與出現順序寫到 src/data/scenes.json。

道具（桌子、層板、木箱、磅秤、紙張）由程式畫，蔬果與儀器用 public/assets/ 的自有插畫。
用法：python scripts/build_scene_assets.py
"""
import json

import numpy as np
from PIL import Image

from build_craft_assets import ROOT, S, layer, noise, save, shadow, shape, wood

W, H = 420 * S, 540 * S


def put(im, a, rgb, drop=0.28):
    im.alpha_composite(shadow(a, 2, 3 * S, 6, drop))
    im.alpha_composite(layer(rgb, a))


def poly(pts, seed, blur=1.8, wobble=0.18, w=W, h=H):
    return shape(w, h, lambda d: d.polygon([(x * S, y * S) for x, y in pts], fill=255), blur, seed, wobble)


def box(x0, y0, x1, y1, seed, r=2, **k):
    return shape(W, H, lambda d: d.rounded_rectangle([x0 * S, y0 * S, x1 * S, y1 * S], r * S, fill=255), 1.8, seed, k.get('wobble', 0.18))


def tint(rgb, seed, w=W, h=H, grit=1.0):
    k = 1 + grit * (0.02 * noise(w, h, 20, 20, seed) + 0.03 * noise(w, h, 5, 0.8, seed + 1) + 0.025 * noise(w, h, 0.8, 5, seed + 2))
    return np.clip(np.array(rgb)[None, None] * k[..., None], 0, 255)


def pic(im, path, x, y, width, drop=0.2):
    """貼一張插畫，y 是底邊位置。"""
    p = Image.open(ROOT / path).convert('RGBA')
    p = p.crop(p.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
    p = p.resize((width * S, round(p.height * width * S / p.width)), Image.LANCZOS)
    full = Image.new('RGBA', im.size)
    full.paste(p, (x * S, y * S - p.height))
    im.alpha_composite(shadow(np.asarray(full.getchannel('A'), float) / 255, 2, 2 * S, 5, drop))
    im.alpha_composite(full)


def floor(im, x0, x1, y, rgb):
    a = shape(W, H, lambda d: d.ellipse([x0 * S, (y - 13) * S, x1 * S, (y + 13) * S], fill=255), 5, 7, 0.2)
    im.alpha_composite(layer(rgb, a * 0.5))


def table(im, y, seed, legs):
    grain, side = wood(W, H, 0, seed), wood(W, H, 1, seed + 3)
    for x in (62, 344):
        put(im, poly([(x, y + 6), (x + 15, y + 6), (x + 12, legs), (x + 3, legs)], seed + x), side * 0.9)
    put(im, box(56, y + 8, 366, y + 26, seed + 5), grain * 0.84)
    put(im, box(38, y, 384, y + 12, seed + 6, r=4), np.clip(grain * 1.08, 0, 255))


def shelf(im, x0, x1, y, seed):
    grain = wood(W, H, 0, seed)
    for x in (x0 + 14, x1 - 20):
        put(im, poly([(x, y + 4), (x + 7, y + 4), (x + 5, y + 19), (x + 1, y + 19)], seed + x), grain * 0.82)
    put(im, box(x0, y, x1, y + 8, seed + 1), grain)


def crate(im, x0, y0, x1, y1, seed):
    grain = wood(W, H, 0, seed)
    put(im, box(x0 + 3, y0 + 3, x1 - 3, y1 - 2, seed), grain * 0.55)
    step = (y1 - y0) / 3
    for i in range(3):
        put(im, box(x0, y0 + i * step, x1, y0 + (i + 1) * step - 4, seed + i + 1), grain * (1.02 - i * 0.03))
    for x in (x0 + 4, x1 - 13):
        put(im, box(x, y0 - 3, x + 9, y1, seed + 7), wood(W, H, 1, seed + 8) * 0.92)


def frame(im, x0, y0, x1, y1, seed, paper=(255, 254, 247)):
    put(im, box(x0, y0, x1, y1, seed, r=4), wood(W, H, 0, seed + 1))
    im.alpha_composite(layer(tint(paper, seed + 2, grit=0.2), box(x0 + 7, y0 + 7, x1 - 7, y1 - 7, seed + 3)))


def line(im, pts, rgb, width, seed):
    a = shape(W, H, lambda d: d.line([(x * S, y * S) for x, y in pts], fill=255, width=int(width * S), joint='curve'), 1.1, seed, 0.1)
    im.alpha_composite(layer(rgb, a))


def dot(im, x, y, r, rgb, seed):
    a = shape(W, H, lambda d: d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], fill=255), 1.1, seed, 0.1)
    im.alpha_composite(layer(rgb, a))


def chart(im, x, y):
    """牆上的走勢紙：只是裝飾，不放數字。"""
    put(im, poly([(x, y + 3), (x + 116, y), (x + 119, y + 142), (x + 3, y + 145)], 201), tint((255, 254, 248), 202, grit=0.2), 0.22)
    for i in range(1, 6):
        line(im, [(x + 8, y + 5 + i * 23), (x + 111, y + 3 + i * 23)], (206, 220, 204), 1.25, 210 + i)
        line(im, [(x + 6 + i * 18, y + 10), (x + 8 + i * 18, y + 136)], (206, 220, 204), 1.25, 220 + i)
    pts = [(x + 16, y + 110), (x + 38, y + 84), (x + 58, y + 95), (x + 80, y + 52), (x + 102, y + 34)]
    line(im, pts, (110, 154, 92), 1.8, 230)
    for i, (px, py) in enumerate(pts):
        dot(im, px, py, 3.3, (63, 125, 58), 231 + i)
    put(im, poly([(x + 44, y - 7), (x + 78, y - 9), (x + 79, y + 4), (x + 45, y + 6)], 240), (214, 196, 150), 0.1)


def note(im, x, y, rgb, seed):
    put(im, poly([(x, y + 1), (x + 25, y), (x + 26, y + 24), (x + 1, y + 26)], seed), tint(rgb, seed + 1, grit=0.2), 0.2)
    for i in range(3):
        line(im, [(x + 5, y + 7 + i * 5), (x + 20 - i * 3, y + 7 + i * 5)], (150, 150, 130), 1.4, seed + 2 + i)


def scale(im, x, y):
    """桌上磅秤，y 是底邊。"""
    body = tint((118, 142, 112), 250)
    put(im, poly([(x + 8, y - 54), (x + 72, y - 54), (x + 80, y), (x, y)], 251), body)
    put(im, box(x + 32, y - 64, x + 48, y - 50, 252), body * 0.8)
    put(im, box(x - 7, y - 71, x + 87, y - 63, 253, r=4), tint((214, 218, 212), 254, grit=0.3))
    dot(im, x + 40, y - 27, 21, (246, 246, 238), 255)
    for i in range(9):
        t = np.pi * (0.85 + i * 1.3 / 8)
        c, s = np.cos(t), np.sin(t)
        line(im, [(x + 40 + 15 * c, y - 27 + 15 * s), (x + 40 + 18 * c, y - 27 + 18 * s)], (90, 96, 90), 1.1, 256 + i)
    line(im, [(x + 40, y - 27), (x + 50, y - 38)], (196, 83, 44), 2, 270)
    dot(im, x + 40, y - 27, 2.8, (196, 83, 44), 271)


class Scene:
    """一張情境插畫：每個物件各存一張圖，網頁才能依序讓它們出現。加入的先後就是上下層順序。"""

    def __init__(self, name):
        self.name, self.parts = name, []

    def add(self, part, motion, order, draw):
        """motion：rise 牆上的東西、drop 放到桌上或架上的東西、fade 影子。order：第幾個出現。"""
        im = Image.new('RGBA', (W, H))
        draw(im)
        x0, y0, x1, y1 = im.getchannel('A').point(lambda v: 255 if v > 2 else 0).getbbox()
        file = f'scene-{self.name}-{part}.webp'
        save(im.crop((x0, y0, x1, y1)), file, 84)
        pct = lambda v, full: round(v * 100 / full, 3)
        self.parts.append({'src': f'./assets/craft/{file}', 'motion': motion, 'order': order, 'w': x1 - x0, 'h': y1 - y0,
                           'left': pct(x0, W), 'top': pct(y0, H), 'width': pct(x1 - x0, W)})


def desk():
    """行口的工作桌。"""
    s = Scene('desk')
    s.add('chart', 'rise', 0, lambda im: chart(im, 34, 66))
    s.add('note-1', 'rise', 1, lambda im: note(im, 168, 158, (248, 240, 220), 280))
    s.add('note-2', 'rise', 2, lambda im: note(im, 198, 178, (255, 254, 246), 290))
    for k, (y, names) in enumerate(((112, ('cabbage', 'napa')), (204, ('orange', 'cherry')))):
        s.add(f'shelf-{k + 1}', 'rise', 3 + k, lambda im: shelf(im, 248, 398, y, 300 + y))
        for i, n in enumerate(names):
            s.add(n, 'drop', 5 + 2 * k + i, lambda im: pic(im, f'illust/crop-{n}.webp', 258 + i * 68, y + 2, 60))
    s.add('floor', 'fade', 9, lambda im: floor(im, 40, 390, 516, (150, 178, 128)))
    s.add('table', 'drop', 9, lambda im: table(im, 352, 320, 516))
    s.add('harvest', 'drop', 13, lambda im: pic(im, 'web/harvest.webp', 42, 356, 142))
    s.add('scale', 'drop', 14, lambda im: scale(im, 192, 352))
    s.add('quote', 'drop', 15, lambda im: pic(im, 'craft/tone-step-2-quote.webp', 286, 355, 94))
    s.add('cauliflower', 'drop', 11, lambda im: pic(im, 'illust/crop-cauliflower.webp', 142, 462, 62))
    s.add('scallion', 'drop', 12, lambda im: pic(im, 'illust/crop-scallion.webp', 206, 462, 66))
    s.add('crate', 'drop', 10, lambda im: crate(im, 132, 448, 284, 514, 340))
    return s


def lab():
    """看上游、產地、事件、進口、出處的觀察桌。"""
    def framed(im, box4, seed, path, x, y, width):
        frame(im, *box4, seed)
        pic(im, path, x, y, width, 0)

    s = Scene('lab')
    s.add('typhoon', 'rise', 0, lambda im: framed(im, (30, 52, 196, 178), 400, 'craft/tone-reason-03-typhoon.webp', 48, 162, 130))
    s.add('ship', 'rise', 1, lambda im: framed(im, (226, 84, 392, 206), 410, 'craft/tone-reason-04-ship.webp', 246, 190, 126))
    s.add('note-1', 'rise', 2, lambda im: note(im, 112, 200, (248, 240, 220), 420))
    s.add('note-2', 'rise', 3, lambda im: note(im, 144, 216, (255, 254, 246), 430))
    s.add('floor', 'fade', 4, lambda im: floor(im, 40, 390, 516, (200, 180, 140)))
    s.add('table', 'drop', 4, lambda im: table(im, 352, 440, 516))
    s.add('station', 'drop', 8, lambda im: pic(im, 'craft/tone-reason-02-station.webp', 44, 355, 150))
    s.add('seedling', 'drop', 9, lambda im: pic(im, 'illust/reason-01-seedling.webp', 186, 356, 104))
    s.add('magnifier', 'drop', 10, lambda im: pic(im, 'craft/tone-reason-05-magnifier.webp', 294, 355, 86))
    s.add('apple', 'drop', 6, lambda im: pic(im, 'illust/crop-apple.webp', 146, 464, 62))
    s.add('orange', 'drop', 7, lambda im: pic(im, 'illust/crop-orange.webp', 208, 464, 64))
    s.add('crate', 'drop', 5, lambda im: crate(im, 132, 448, 284, 514, 460))
    return s


def sign():
    # 木牌上緣的小標籤
    w, h = 340 * S, 38 * S
    a = shape(w, h, lambda d: d.polygon([(4 * S, h + 9), (10 * S, 20 * S), (22 * S, 5 * S), (w - 22 * S, 4 * S), (w - 10 * S, 20 * S), (w - 4 * S, h + 9)], fill=255), 3, 500, 0.25)
    im = shadow(a, 0, 2 * S, 4, 0.25)
    im.paste((0, 0, 0, 0), (0, 0, w, 3 * S))
    im.alpha_composite(layer(np.clip(wood(w, h, 0, 501) * 1.05, 0, 255), a))
    save(im, 'sign-tab.webp')
    # 麻繩：斜紋可上下拼接
    w, h = 6 * S, 48 * S
    y, x = np.mgrid[0:h, 0:w]
    t = (x - (w - 1) / 2) / (w / 2)
    tw = 0.5 + 0.5 * np.sin(2 * np.pi * (y / (8 * S) + t * 0.55))
    rope = np.array([196, 168, 122]) * (0.74 + 0.36 * tw * np.sqrt(np.clip(1 - t**2, 0, 1)))[..., None]
    save(layer(np.clip(rope, 0, 255), np.clip((0.82 - np.abs(t)) * w, 0, 1)), 'rope.webp')


if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor

    with ProcessPoolExecutor(3) as pool:
        scenes, tab = [pool.submit(job) for job in (desk, lab)], pool.submit(sign)
        tab.result()
        data = {r.name: r.parts for r in (f.result() for f in scenes)}
    out = ROOT.parent.parent / 'src/data/scenes.json'
    out.write_text(json.dumps(data, indent=1) + '\n')
