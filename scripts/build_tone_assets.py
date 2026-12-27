"""把插畫調成首頁的四色調（米白、深綠、木色、橘紅），輸出到 public/assets/craft/。

藍色改成灰綠、紅橘降低彩度；蔬果插畫不調色。原圖不動，其他頁面仍用原色。
要在 build_craft_assets.py、build_scene_assets.py 之前執行。
"""
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image

from build_craft_assets import OUT, ROOT, save


def ramp(h, a, b, c, d):
    """色相 a→b 由 0 升到 1，c→d 降回 0。"""
    return np.clip(np.minimum((h - a) / (b - a), (d - h) / (d - c)), 0, 1)


def tone(im, warm=1.0, blue_sat=0.3, blue_hue=118):
    """warm：紅橘色保留的彩度。"""
    im = im.convert('RGBA')
    hsv = np.asarray(im.convert('RGB').convert('HSV'), float)
    h, s, v = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
    cool = ramp(h, 135, 175, 265, 300)
    red = np.clip(np.maximum((40 - h) / 12, (h - 300) / 20), 0, 1)
    h2 = h + (blue_hue - h) * cool
    s2 = s * (1 - (1 - blue_sat) * cool) * (1 - (1 - warm) * red)
    f = lambda n: v * (1 - s2 * np.clip(np.minimum((n + h2 / 60) % 6, 4 - (n + h2 / 60) % 6), 0, 1))
    rgb = np.dstack([f(5), f(3), f(1)]) * 255
    out = Image.fromarray(rgb.round().astype('uint8')).convert('RGBA')
    out.putalpha(im.getchannel('A'))
    return out


def illust(name):
    save(tone(Image.open(ROOT / f'illust/{name}.webp'), warm=0.72), f'tone-{name}.webp', 88)


def cloud():
    save(tone(Image.open(ROOT / 'web/cloud.webp'), blue_sat=0.25), 'cloud.webp', 84)


if __name__ == '__main__':
    names = ['step-1-calendar', 'step-2-quote', 'step-3-margin', 'reason-02-station', 'reason-03-typhoon', 'reason-04-ship', 'reason-05-magnifier']
    with ProcessPoolExecutor(4) as pool:
        for done in [pool.submit(cloud), *(pool.submit(illust, n) for n in names)]:
            done.result()
