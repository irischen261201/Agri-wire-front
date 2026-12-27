"""產生首頁手作風素材（布料、緞帶、木框、貼紙），輸出到 public/assets/craft/。

全部由程式畫出，貼紙則以 public/assets/illust/ 的自有插畫加白邊。
用法：python scripts/build_craft_assets.py（需要 numpy、pillow）
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent / 'public/assets'
OUT = ROOT / 'craft'
S = 2  # 2 倍解析度
GREEN = (63, 125, 58)
WOOD = (185, 139, 82)


def noise(w, h, sx, sy, seed, angle=0.0):
    """可無縫拼接的雜訊；sx、sy 是兩個方向的平滑長度（像素），標準差為 1。"""
    f = np.fft.fft2(np.random.default_rng(seed).normal(size=(h, w)))
    fy, fx = np.meshgrid(np.fft.fftfreq(h), np.fft.fftfreq(w), indexing='ij')
    u, v = fx * np.cos(angle) + fy * np.sin(angle), -fx * np.sin(angle) + fy * np.cos(angle)
    n = np.fft.ifft2(f * np.exp(-2 * np.pi**2 * ((u * sx) ** 2 + (v * sy) ** 2))).real
    return (n - n.mean()) / n.std()


def felt(w, h, base=GREEN, seed=1):
    """不織布：大塊深淺＋多方向短纖維。"""
    fibre = sum(noise(w, h, 7, 0.8, seed + i, i * np.pi / 5) for i in range(5)) / 5**0.5
    k = 1 + 0.028 * noise(w, h, 38, 38, seed + 9) + 0.034 * fibre + 0.018 * noise(w, h, 0.6, 0.6, seed + 10)
    return np.clip(np.array(base)[None, None] * k[..., None], 0, 255)


def smooth(img, blur, seed, wobble=0.0, length=26):
    """把遮罩邊緣變成手剪的樣子：角略圓、線條有很輕的起伏。"""
    a = np.asarray(img.filter(ImageFilter.GaussianBlur(blur)), float) / 255
    if wobble:
        a = a + wobble * noise(img.width, img.height, length, length, seed) * (4 * a * (1 - a))
    return np.clip((a - 0.5) * blur * 2.2 + 0.5, 0, 1)


def shape(w, h, draw, blur=2.2, seed=0, wobble=0.25):
    im = Image.new('L', (w, h))
    draw(ImageDraw.Draw(im))
    return smooth(im, blur, seed, wobble)


def layer(rgb, a):
    rgb = np.broadcast_to(np.asarray(rgb, float), (*a.shape, 3))
    return Image.fromarray(np.dstack([rgb, a * 255]).round().astype('uint8'), 'RGBA')


def shadow(a, dx, dy, blur, alpha, color=(66, 58, 30)):
    im = Image.fromarray((a * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(blur))
    return layer(color, np.roll(np.asarray(im, float) / 255, (dy, dx), (0, 1)) * alpha)


def stitches(size, y, x0, x1, seed, dash=15, gap=11, slope=0.0, wrap=False):
    """一排縫線：每針長短、角度略有不同，下方帶一點壓痕。"""
    k, r = 4, np.random.default_rng(seed)
    im = Image.new('L', (size[0] * k, size[1] * k))
    d = ImageDraw.Draw(im)
    n = round((x1 - x0) / (dash + gap))
    step = (x1 - x0) / n
    for i in range(n):
        a = x0 + i * step + step * gap / (dash + gap) / 2 + r.normal(0, 0.7)
        b = a + dash + r.normal(0, 1.2)
        ya, yb = y + (a - x0) * slope + r.normal(0, 0.5), y + (b - x0) * slope + r.normal(0, 0.5)
        d.line([(a * k, ya * k), (b * k, yb * k)], fill=255, width=int(2.3 * k))
        for px, py in ((a, ya), (b, yb)):
            d.ellipse([(px - 1.15) * k, (py - 1.15) * k, (px + 1.15) * k, (py + 1.15) * k], fill=255)
    a = np.asarray(im.resize(size, Image.LANCZOS), float) / 255
    out = shadow(a, 0, 2, 1, 0.35, (30, 60, 20))
    out.alpha_composite(layer((250, 252, 238), a * 0.92))
    return out


def save(im, name, q=86, alpha_q=90):
    im.save(OUT / name, quality=q, method=6, alpha_quality=alpha_q)


def textures():
    n = 512
    save(Image.fromarray(felt(n, n).astype('uint8')), 'felt.webp', 80)
    # 亞麻織紋：疊在任何底色上的半透明層
    v = 0.55 * (noise(n, n, 60, 0.75, 21) + noise(n, n, 0.75, 60, 22)) + 0.25 * noise(n, n, 16, 0.6, 23) + 0.25 * noise(n, n, 0.6, 16, 24)
    v += 0.9 * (np.clip(noise(n, n, 34, 0.9, 25) - 1.7, 0, 2) + np.clip(noise(n, n, 0.9, 34, 26) - 1.7, 0, 2))
    a = np.where(v > 0, v * 0.11, -v * 0.024)
    save(layer(np.where(v[..., None] > 0, 255, np.array([120, 88, 40])), np.clip(a, 0, 0.6)), 'linen.webp', 50, 55)


def ribbon():
    W, H = 660 * S, 72 * S
    top, bot = 4 * S, 62 * S
    a = shape(W, H, lambda d: d.rectangle([-40, top, W + 40, bot], fill=255), seed=3, wobble=0.3)
    im = shadow(a, 0, 3 * S, 5, 0.28)
    im.alpha_composite(layer(felt(W, H, seed=30), a))
    for y, s in ((top + 13, 1), (bot - 13, 2)):
        im.alpha_composite(stitches((W, H), y, 0, W, s))
    save(im, 'ribbon.webp')

    # 尾端：燕尾剪口，靠中央的下緣有摺到後面的深色三角
    W, H = 78 * S, 84 * S
    y0, y1, x1 = 18 * S, 74 * S, 72 * S
    tail = shape(W, H, lambda d: d.polygon([(5 * S, y0 + 3), (W + 20, y0), (W + 20, y1 - 2), (4 * S, y1), (22 * S, (y0 + y1) / 2 + 2)], fill=255), seed=5)
    cut = shape(W, H, lambda d: d.rectangle([-9, -9, x1, H + 9], fill=255), wobble=0)
    tail = tail * cut
    im = shadow(tail, 0, 3 * S, 5, 0.28)
    f = felt(W, H, tuple(c * 0.93 for c in GREEN), 50)
    im.alpha_composite(layer(f, tail))
    for y, s in ((y0 + 13, 6), (y1 - 13, 7)):
        st = np.asarray(stitches((W, H), y, 14 * S, 50 * S, s)).copy()
        st[..., 3] = (st[..., 3] * tail).astype('uint8')
        im.alpha_composite(Image.fromarray(st))
    fold = shape(W, H, lambda d: d.polygon([(40 * S, 61 * S), (x1, 61 * S), (x1, y1)], fill=255), blur=1.4, wobble=0)
    im.alpha_composite(layer(felt(W, H, (38, 80, 36), 60), fold))
    save(im, 'ribbon-tail.webp')


def header_edge():
    W, H = 512 * S, 24 * S
    wave = 14 * S + 1.7 * noise(W, 8, 34, 9, 71)[0]
    y = np.arange(H)[:, None]
    a = np.clip(wave[None] - y + 0.5, 0, 1)
    im = shadow(a, 0, 2 * S, 3, 0.3)
    a = a * np.clip(y / (5 * S), 0, 1)
    im.alpha_composite(layer(felt(W, H, seed=70), a))
    im.alpha_composite(stitches((W, H), 8 * S, 0, W, 8, dash=14, gap=10))
    save(im, 'header-edge.webp')


def wood(w, h, axis, seed):
    sx, sy = (70, 1.1) if axis == 0 else (1.1, 70)
    k = 1 + 0.05 * noise(w, h, sx, sy, seed) + 0.03 * noise(w, h, 20, 20, seed + 1) + 0.02 * noise(w, h, 0.7, 0.7, seed + 2)
    return np.clip(np.array(WOOD)[None, None] * k[..., None], 0, 255)


def board():
    W, H = 360 * S, 280 * S
    m, t, r = 10 * S, 9 * S, 25 * S

    def rr(inset, rad, seed, wobble):
        return shape(W, H, lambda d: d.rounded_rectangle([m + inset, m + inset, W - m - inset, H - m - inset], rad, fill=255), 3, seed, wobble)

    outer, inner = rr(0, r, 80, 0.2), rr(t, r - t + 6, 81, 0.28)
    y, x = np.mgrid[0:H, 0:W]
    side = np.clip((np.minimum(y, H - y) - np.minimum(x, W - x)) / (6 * S) + 0.5, 0, 1)[..., None]
    grain = wood(W, H, 0, 82) * (1 - side) + wood(W, H, 1, 85) * side
    edge = np.asarray(Image.fromarray((outer * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(5)), float) / 255
    grain = grain * (0.80 + 0.22 * np.clip(edge * 1.25 - 0.15, 0, 1))[..., None]
    im = shadow(outer, 0, 3 * S, 7, 0.34)
    im.alpha_composite(layer(grain, outer))
    paper = np.array([255, 254, 249]) * (1 + 0.006 * noise(W, H, 3, 3, 88))[..., None]
    im.alpha_composite(shadow(inner, 0, 0, 3, 0.25, (110, 78, 34)))
    im.alpha_composite(layer(np.clip(paper, 0, 255), inner))
    save(im, 'board.webp', 90)

    # 桌緣木條
    W, H = 512 * S, 20 * S
    wave = 3 * S + 1.0 * noise(W, 8, 40, 9, 90)[0]
    low = 13 * S + 1.0 * noise(W, 8, 40, 9, 91)[0]
    y = np.arange(H)[:, None]
    a = np.clip(y - wave + 0.5, 0, 1) * np.clip(low - y + 0.5, 0, 1)
    im = shadow(a, 0, 2 * S, 4, 0.35)
    light = 1.06 - 0.16 * np.clip((y - 3 * S) / (10 * S), 0, 1)
    im.alpha_composite(layer(np.clip(wood(W, H, 0, 92) * light[..., None], 0, 255), a))
    save(im, 'shelf.webp')


def stamp():
    n = 84 * S
    a = shape(n, n, lambda d: d.ellipse([4 * S, 4 * S, 76 * S, 76 * S], fill=255), 3, 95, 0.18)
    im = layer((200, 216, 178), np.roll(a, (3 * S, 3 * S), (0, 1)))
    im.alpha_composite(layer(felt(n, n, seed=96), a))
    save(im, 'stamp.webp')


def stickers():
    toned = [OUT / 'tone-step-3-margin.webp', OUT / 'tone-reason-05-magnifier.webp']
    for f in [*sorted((ROOT / 'illust').glob('crop-*.webp')), *toned]:
        im = Image.open(f).convert('RGBA')
        up = 1 if f.name.startswith('crop-') else 2
        pad, r = 14 * up, 5.5 * up
        big = Image.new('RGBA', (im.width * up + 2 * pad, im.height * up + 2 * pad))
        big.paste(im.resize((im.width * up, im.height * up), Image.LANCZOS), (pad, pad))
        # 圓滑外擴：先外擴再模糊取中線，不會有方角
        al = big.getchannel('A').point(lambda v: 255 if v > 110 else 0)
        k = 2 * round(r * 0.55) + 1
        wide = np.asarray(al.filter(ImageFilter.GaussianBlur(r * 0.9)).point(lambda v: 255 if v > 14 else 0).filter(ImageFilter.MedianFilter(min(k, 9))).filter(ImageFilter.GaussianBlur(1.6 * up)), float) / 255
        a = np.clip((wide - 0.5) * 2.4 * up + 0.5, 0, 1)
        out = shadow(a, 0, 3 * up, 3 * up, 0.32)
        out.alpha_composite(layer((255, 255, 252), a))
        out.alpha_composite(big)
        save(out, f'sticker-{f.name.removeprefix("tone-").removeprefix("reason-05-")}', 88)


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    for job in (textures, ribbon, header_edge, board, stamp, stickers):
        job()
