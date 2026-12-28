"""由正式 Logo 產生 App 圖示、網頁圖示和啟動畫面。用法：python scripts/build_app_icons.py

只取 Logo 左邊的蔬果與房子圖案，因為手機上圖示很小，文字會看不清楚；名稱由手機寫在圖示下方。
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
RES = ROOT / "android/app/src/main/res"
IOS = ROOT / "ios/App"
PAPER = (247, 245, 236, 255)


def symbol() -> Image.Image:
    """依相連的色塊分開圖案和文字；文字和底線的中心都在右邊。"""
    logo = Image.open(ROOT / "public/assets/brand/logo-original.png").convert("RGBA")
    a = np.array(logo)
    solid = (a[..., 3] > 60) & (a[..., :3].min(axis=2) < 235)
    labels, count = ndimage.label(ndimage.binary_dilation(solid, iterations=1))
    keep = np.zeros(labels.shape, bool)
    for i, box in enumerate(ndimage.find_objects(labels), 1):
        if box[1].start < 700 and (labels[box] == i).sum() > 60:
            keep |= labels == i
    # 白色房子和紙紋是圖案裡的洞，要一起留下
    keep = ndimage.binary_fill_holes(keep)
    a[~keep] = 0
    out = Image.fromarray(a)
    return out.crop(out.getbbox())


def place(mark: Image.Image, size: int, share: float, background=None, shape: str = "square") -> Image.Image:
    """share：圖案寬度占畫布的比例。先畫 4 倍再縮小，邊緣才平滑。"""
    big = size * 4
    canvas = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    if background:
        draw = ImageDraw.Draw(canvas)
        if shape == "circle":
            draw.ellipse((0, 0, big - 1, big - 1), fill=background)
        elif shape == "round":
            draw.rounded_rectangle((0, 0, big - 1, big - 1), radius=big * 0.22, fill=background)
        else:
            canvas.paste(background, (0, 0, big, big))
    width = round(big * share)
    art = mark.resize((width, round(width * mark.height / mark.width)), Image.LANCZOS)
    canvas.alpha_composite(art, ((big - art.width) // 2, (big - art.height) // 2))
    return canvas.resize((size, size), Image.LANCZOS)


def main() -> None:
    mark = symbol()
    icons = ROOT / "public/icons"
    for size in (192, 512):
        place(mark, size, 0.82, PAPER, "round").save(icons / f"logo-{size}.png")
    # iPhone 會自己切圓角，底色要滿版
    place(mark, 180, 0.8, PAPER).convert("RGB").save(icons / "logo-apple-180.png")
    # 手機可能切成圓形，圖案要在中間八成以內
    place(mark, 512, 0.62, PAPER).convert("RGB").save(icons / "logo-maskable-512.png")
    place(mark, 64, 0.96).save(ROOT / "public/favicon.png")

    for name, scale in {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}.items():
        folder = RES / f"mipmap-{name}"
        place(mark, round(48 * scale), 0.82, PAPER, "round").save(folder / "ic_launcher.png")
        place(mark, round(48 * scale), 0.72, PAPER, "circle").save(folder / "ic_launcher_round.png")
        # 自動裁切的圖示：108dp 畫布，中間 66dp 的圓一定看得到
        place(mark, round(108 * scale), 0.53).save(folder / "ic_launcher_foreground.png")
    place(mark, 256, 1).save(RES / "drawable-nodpi/app_logo.png")

    for path in RES.glob("drawable*/splash.png"):
        width, height = Image.open(path).size
        side = min(width, height)
        splash = Image.new("RGB", (width, height), PAPER[:3])
        art = place(mark, side // 2, 1)
        splash.paste(art, ((width - art.width) // 2, (height - art.height) // 2), art)
        splash.save(path)

    app = IOS / "App/Assets.xcassets"
    place(mark, 1024, 0.8, PAPER).convert("RGB").save(app / "AppIcon.appiconset/AppIcon-512@2x.png")
    place(mark, 176, 1).save(IOS / "QuoteWidget/Assets.xcassets/Logo.imageset/logo.png")
    # 手機會裁掉左右兩邊，圖案要小一點
    splash = place(mark, 2732, 0.2, PAPER).convert("RGB")
    for path in (app / "Splash.imageset").glob("*.png"):
        splash.save(path)


if __name__ == "__main__":
    main()
