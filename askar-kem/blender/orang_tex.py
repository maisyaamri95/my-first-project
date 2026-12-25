"""Textures for the people: python orang_tex.py <makehuman-data 'public/data' dir> <orang.json/bin dir> <out dir>
Skin outside the parts the game shows (face, neck, hands, forearms, shins) is painted over with a flat tone."""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
D, G, O = sys.argv[1:4]; os.makedirs(O, exist_ok=True)
H = json.load(open(f'{G}/orang.json')); B = open(f'{G}/orang.bin', 'rb').read()
def arr(o, t, n): return np.frombuffer(B, t, n, o)
def mask(who, names, size, grow):
    im = Image.new('L', (size, size), 0); d = ImageDraw.Draw(im)
    for n in names:
        e = H['orang'][who]['near'][n]; uv = arr(e['uv'], '<u2', e['n'] * 2).reshape(-1, 2) / 65535 * e['uv0'][1] + e['uv0'][0]; x = arr(e['x'], '<u2', e['i']).reshape(-1, 3); P = np.c_[uv[:, 0], 1 - uv[:, 1]] * size
        for t in x: d.polygon([tuple(P[i]) for i in t], fill=255)
    return im.filter(ImageFilter.MaxFilter(grow)).filter(ImageFilter.GaussianBlur(2))
def out(im, name, q=82): im.save(f'{O}/{name}.webp', quality=q, method=6); print(name, im.size, os.path.getsize(f'{O}/{name}.webp') // 1024, 'KB')
rng = np.random.default_rng(3)
def skin(src, who, name):
    im = Image.open(f'{D}/skins/{src}').convert('RGB').resize((1024, 1024), Image.LANCZOS); m = mask(who, ['kepala', 'tangan', 'lengan', 'betis', 'dalam'], 1024, 9)
    a = np.asarray(im, float); k = np.asarray(m, float)[..., None] / 255; flat = np.median(a[k[..., 0] > .9], axis=0)
    n = np.asarray(Image.fromarray((rng.random((512, 512)) * 255).astype('u1')).resize((1024, 1024), Image.BICUBIC).filter(ImageFilter.GaussianBlur(.8)), float)[..., None] / 255 - .5
    # even out the tone so the game can tint it, keep the detail
    a = a * (1 + n * .09); a = np.clip(a / flat * np.array([226, 206, 194]), 0, 255); out(Image.fromarray((a * k + np.array([226, 206, 194]) * (1 - k)).astype('u1')), name, 80)
skin('young_asian_male/textures/young_lightskinned_male_diffuse3.png', 'L', 'kulit_l'); skin('young_asian_female/textures/young_lightskinned_female_diffuse3.png', 'P', 'kulit_p'); skin('old_asian_male/textures/old_lightskinned_male_diffuse2.png', 'L', 'kulit_t')
P = f'{D}/proxies'
out(Image.open(f'{P}/eyes/Low-Poly/textures/brown_eye.png').convert('RGB').resize((256, 256), Image.LANCZOS), 'mata', 86)
def hair(src, name, size=384, dark=.5, tone=(1, .93, .88)):
    im = Image.open(src).convert('RGBA').resize((size, size), Image.LANCZOS); a = np.asarray(im, float); l = a[..., :3].mean(2); al = a[..., 3]; m = l[al > 128].mean() if (al > 128).any() else 80
    l = np.clip((l / max(m, 20)) * 62 * dark + 6, 0, 150); out(Image.fromarray(np.dstack([l * tone[0], l * tone[1], l * tone[2], al]).clip(0, 255).astype('u1'), 'RGBA'), name, 82)
for n, s in dict(rambut_l_a='short04', rambut_l_b='short01', rambut_l_c='short02', rambut_p_a='ponytail01', rambut_p_b='bob02', rambut_p_c='long01').items(): hair(f'{P}/hair/{s}/textures/{s}_diffuse.png', n)
hair(f'{P}/hair/Moustache/textures/Moustache_black_diff.png', 'misai', 128)
for n, s in dict(kening_l='eyebrow010', kening_p='eyebrow001', kening_k='eyebrow011').items(): hair(f'{P}/eyebrows/{s}/textures/{s}.png', n, 192)
f = os.listdir(f'{P}/eyelashes/Eyelashes01/textures')[0]; hair(f'{P}/eyelashes/Eyelashes01/textures/{f}', 'bulu', 192, .3)
for n, s in dict(jaket='05', kemeja='03', baju='06', kain='02').items():
    q = f'{P}/clothes/male_casualsuit{s}/textures/male_casualsuit{s}_'; out(Image.open(q + 'normal.png').convert('RGB'), n + '_n', 86); out(Image.open(q + 'ao.png').convert('L').convert('RGB'), n + '_ao', 70)
def grey(src, name, tone, size=384):
    a = np.asarray(Image.open(src).convert('RGB').resize((size, size), Image.LANCZOS), float); l = a.mean(2); l = l / l.mean(); out(Image.fromarray(np.dstack([np.clip(l * c, 0, 255) for c in tone]).astype('u1')), name, 80)
grey(f'{P}/clothes/WinterBoots/textures/winterboots.png', 'but', (34, 32, 30)); im = Image.open(f'{P}/clothes/shoes02/textures/shoes02_diffuse.png').convert('RGB').resize((384, 384), Image.LANCZOS); out(im, 'kasut', 80)
