"""把插畫調成首頁的四色調（米白、深綠、木色、橘紅），輸出到 public/assets/craft/。

藍色改成灰綠、亮黃往橄欖綠靠；蔬果插畫不調色。原圖不動，其他頁面仍用原色。
要在 build_craft_assets.py、build_scene_assets.py 之前執行。
"""
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image, ImageFilter

from build_craft_assets import OUT, ROOT, save

# 臺灣地圖的三階綠
MAP_GREENS = np.array([[72, 124, 62], [126, 162, 92], [178, 200, 138]], float)


def ramp(h, a, b, c, d):
    """色相 a→b 由 0 升到 1，c→d 降回 0。"""
    return np.clip(np.minimum((h - a) / (b - a), (d - h) / (d - c)), 0, 1)


def tone(im, yellow=0.0, warm=1.0, blue_sat=0.3, blue_hue=118):
    """yellow：黃色往橄欖綠靠的程度；warm：紅橘色保留的彩度。"""
    im = im.convert('RGBA')
    hsv = np.asarray(im.convert('RGB').convert('HSV'), float)
    h, s, v = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
    cool, sun = ramp(h, 135, 175, 265, 300), ramp(h, 36, 46, 66, 95) * yellow
    red = np.clip(np.maximum((40 - h) / 12, (h - 300) / 20), 0, 1)
    h2 = h + (blue_hue - h) * cool + 9 * sun
    s2 = s * (1 - (1 - blue_sat) * cool) * (1 - 0.36 * sun) * (1 - (1 - warm) * red)
    v2 = v * (1 - 0.1 * sun)
    f = lambda n: v2 * (1 - s2 * np.clip(np.minimum((n + h2 / 60) % 6, 4 - (n + h2 / 60) % 6), 0, 1))
    rgb = np.dstack([f(5), f(3), f(1)]) * 255
    out = Image.fromarray(rgb.round().astype('uint8')).convert('RGBA')
    out.putalpha(im.getchannel('A'))
    return out


def illust(name):
    save(tone(Image.open(ROOT / f'illust/{name}.webp'), warm=0.72), f'tone-{name}.webp', 88)


def hero():
    save(tone(Image.open(ROOT / 'hero/hero-mobile.webp'), yellow=1, warm=0.8, blue_sat=0.36, blue_hue=150), 'hero.webp', 82)
    save(tone(Image.open(ROOT / 'web/cloud.webp'), blue_sat=0.25), 'cloud.webp', 84)


def taiwan():
    """每塊田收成最接近的一階綠，保留紙張顆粒與白色縣市界線。"""
    im = Image.open(ROOT / 'source/taiwan.webp').convert('RGBA')
    rgb = np.asarray(im.convert('RGB'), float)
    lum = rgb @ [0.299, 0.587, 0.114]
    flat = np.asarray(im.convert('RGB').convert('L').filter(ImageFilter.MedianFilter(15)), float).clip(1)
    level = np.digitize(flat, [127, 169])
    out = MAP_GREENS[level] * np.clip(lum / flat, 0.82, 1.16)[..., None]
    line = np.clip((rgb.min(-1) - 185) / 40, 0, 1)[..., None]
    out = out * (1 - line) + np.array([255, 254, 250]) * line
    save(Image.fromarray(np.dstack([np.clip(out, 0, 255), im.getchannel('A')]).round().astype('uint8'), 'RGBA'), 'taiwan.webp', 84)


if __name__ == '__main__':
    names = ['step-1-calendar', 'step-2-quote', 'step-3-margin', 'reason-02-station', 'reason-03-typhoon', 'reason-04-ship', 'reason-05-magnifier']
    with ProcessPoolExecutor(4) as pool:
        for done in [pool.submit(hero), pool.submit(taiwan), *(pool.submit(illust, n) for n in names)]:
            done.result()
