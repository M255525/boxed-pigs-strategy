# 產生 PWA 圖示：穀倉紅底＋稻草色木牌＋程式自繪的豬臉（不用任何外部素材）
import os
from PIL import Image, ImageDraw

MAIN, STRAW, WOOD, PINK, PINK2, LINE = '#8E2F22', '#EFE2BF', '#7A4B2A', '#F2B8BE', '#E59AA2', '#B5626A'
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'icons')
os.makedirs(out, exist_ok=True)


def draw(size, pad):
    s = 4 * size
    im = Image.new('RGB', (s, s), MAIN)
    d = ImageDraw.Draw(im)
    x0, x1 = pad * s, (1 - pad) * s
    w = x1 - x0
    d.rounded_rectangle([x0, x0, x1, x1], radius=w * .16, fill=STRAW, outline=WOOD, width=int(w * .04))
    cx, cy, r = s / 2, s / 2 + w * .04, w * .3
    lw = max(2, int(w * .018))
    # 耳朵
    for sgn in (-1, 1):
        d.polygon([(cx + sgn * r * .45, cy - r * .7), (cx + sgn * r * 1.0, cy - r * 1.25), (cx + sgn * r * .95, cy - r * .35)], fill=PINK2, outline=LINE, width=lw)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=PINK, outline=LINE, width=lw)
    # 眼睛
    for sgn in (-1, 1):
        e = r * .1
        d.ellipse([cx + sgn * r * .42 - e, cy - r * .32 - e, cx + sgn * r * .42 + e, cy - r * .32 + e], fill='#3A2A20')
    # 鼻子
    d.ellipse([cx - r * .42, cy + r * .02, cx + r * .42, cy + r * .5], fill=PINK2, outline=LINE, width=lw)
    for sgn in (-1, 1):
        n = r * .07
        d.ellipse([cx + sgn * r * .16 - n, cy + r * .26 - n * 1.4, cx + sgn * r * .16 + n, cy + r * .26 + n * 1.4], fill='#7A3A40')
    return im.resize((size, size), Image.LANCZOS)


draw(192, .1).save(os.path.join(out, 'icon-192.png'))
draw(512, .1).save(os.path.join(out, 'icon-512.png'))
draw(512, .2).save(os.path.join(out, 'icon-maskable-512.png'))
print('ok')
