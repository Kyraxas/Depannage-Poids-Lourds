#!/usr/bin/env python3
# Dessine le flanc et la bande de roulement des pneus (couleur, relief, rugosité) et le poli tourné des jantes. Marque inventée.
import math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import gaussian_filter, gaussian_filter1d
from roues import FLANC
M = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'jeu', 'm'); W, H, H0 = 4096, 1024, 384; HF = H - H0; g = np.random.default_rng(7)
F = np.array(FLANC); L = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(F, axis=0).T))]); LT = L[-1]
lig = lambda r: H - 1 - np.interp(r, F[:, 0], L) / LT * HF      # rayon -> ligne de l'image
ray = np.interp((H - 1 - np.arange(H)) / HF * LT, L, F[:, 0]); ray[:H0] = 1
mmy = LT * 1000 / HF; mmx = 2 * math.pi * .42 * 1000 / W
h = np.zeros((H, W)); masque = np.zeros((H, W))
P = '/usr/share/fonts/truetype/google-fonts/ofl/'
def police(px, gras=900, ch=100):
    f = ImageFont.truetype(P + 'roboto/Roboto[wdth,wght].ttf', px); f.set_variation_by_axes([ch, gras] if f.get_variation_axes()[0]['name'] in (b'Width', 'Width') else [gras, ch]); return f
def ecrit(t, r0, r1, u, haut=.9, gras=900, ch=100, esp=0, creux=False):
    a, b = lig(r1), lig(r0); hp = b - a; f = police(200, gras, ch); bb = f.getbbox('H'); hh = bb[3] - bb[1]; w = sum(f.getlength(c) + esp * 200 for c in t); im = Image.new('L', (int(w) + 40, hh + 120)); d = ImageDraw.Draw(im); x = 20
    for c in t: d.text((x, 60 - bb[1]), c, 255, font=f); x += f.getlength(c) + esp * 200
    k = hp / hh; rm = (r0 + r1) / 2; kx = k * mmy / (2 * math.pi * rm * 1000 / W); im = im.resize((max(1, int(im.width * kx)), max(1, int(im.height * k))), Image.LANCZOS); A = np.asarray(im, float) / 255; y0 = int(a - 60 * k); x0 = int(u * W - A.shape[1] / 2); ix = np.arange(x0, x0 + A.shape[1]) % W
    y1 = max(0, y0); B = A[y1 - y0:]; n = min(B.shape[0], H - y1); 
    if creux: s = np.asarray(Image.fromarray((A * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9)), float) / 255; e = np.asarray(Image.fromarray((A * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5)), float) / 255; B = np.clip(s - e, 0, 1)[y1 - y0:]
    h[y1:y1 + n, ix] = np.maximum(h[y1:y1 + n, ix], B[:n] * haut); masque[y1:y1 + n, ix] = np.maximum(masque[y1:y1 + n, ix], B[:n])
def cercle(r, l, haut): y = np.arange(H); d = np.abs(ray - r) / (l / 2); b = np.clip(1.6 - 1.6 * d, 0, 1) ; b[:H0] = 0; h[:] += b[:, None] * haut
# grands textes, deux fois autour du flanc
for k in (0, .5):
    ecrit('KYRAX', .408, .452, .125 + k, 1.3, 900, 100, .06); ecrit('ROUTE HD', .414, .446, .285 + k, .9, 800, 88, .03, True); ecrit('205/65 R 17.5' if k else '315/80 R 22.5', .412, .446, .415 + k, 1.0, 800, 88, .01)
    ecrit('129/127 J' if k else '156/150 L', .378, .396, .125 + k, .7, 700, 90, .02); ecrit('TUBELESS', .378, .394, .235 + k, .7, 700, 90, .05); ecrit('M+S', .376, .397, .31 + k, .8, 800, 100, .03); ecrit('REGROOVABLE', .378, .394, .415 + k, .7, 700, 90, .04)
for k in range(4): ecrit(('CHARGE MAXI 1850 KG  -  7 BAR' if k > 1 else 'CHARGE MAXI 4000 KG  -  8,5 BAR') + '  -  RADIAL  -  DOT PL26 4826', .3515, .3595, .125 + k / 4, .45, 600, 90, .02)
# cannelures, filets et stries
for r, l, q in ((.3215, .0032, .8), (.3415, .0022, .7), (.3670, .0020, .7), (.4030, .0014, .45), (.4600, .0026, .9), (.4660, .0016, .6), (.4970, .0030, .9)): cercle(r, l, q)
u = np.arange(W)[None, :] / W; r2 = ray[:, None]
def bande(a, b): x = np.clip((r2 - a) / .0012, 0, 1) * np.clip((b - r2) / .0012, 0, 1); x[:H0] = 0; return x
h += bande(.3435, .3500) * (np.sin(u * 2 * math.pi * 512) * .5 + .5) * .35
libre = 1 - np.clip(gaussian_filter(np.pad(masque, ((0, 0), (30, 30)), 'wrap'), (7, 13))[:, 30:-30] * 6, 0, 1); vit = ((u * 2 + .0) % 1)
h += bande(.4070, .4560) * libre * np.clip((np.abs(vit - .41) < .052) * 1., 0, 1) * (np.sin((u * 2 * math.pi * 420) + (r2 - .43) * 260) > .1) * .45      # aile striée
# épaule : creux réguliers
e = (u * 52) % 1; h -= bande(.5010, .5205) * np.clip(np.minimum(e - .60, .98 - e) * 26, 0, 1) * 2.2
h += bande(.4690, .4950) * np.clip(np.minimum(((u * 26) % 1) - .47, .53 - ((u * 26) % 1)) * 60, 0, 1) * .8
# bande de roulement : lamelles et grain
y = (np.arange(H0) / H - .19) / .16; s = (np.arange(W) / W * 674) ; X, Y = np.meshgrid(s, y); t = np.zeros((H0, W)); pas = 674 / 56
z = ((X + 3.2 * np.sin(Y * 18)) % pas) / pas; bord = np.zeros_like(Y)
for c in (-.62, -.21, .21, .62): bord = np.maximum(bord, np.clip(1 - np.abs(np.abs(Y - c) - .10) / .055, 0, 1))
bord = np.maximum(bord, np.clip(1 - np.abs(np.abs(Y) - .93) / .06, 0, 1)); t -= (np.abs(z - .5) < .06) * (bord > .12) * 1.6; t += gaussian_filter(g.normal(size=t.shape), (1.0, 5), mode='wrap') * .55
h[:H0] = t
h[H0:] += gaussian_filter1d(g.normal(size=(HF, 1)), .8, axis=0) * .10 + gaussian_filter(g.normal(size=(HF, W)), (1.2, 1.8), mode='wrap') * .12
h = gaussian_filter(h, (.7, .8), mode=('nearest', 'wrap'))
dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2; dy = np.gradient(h, axis=0); mx = np.where(np.arange(H) < H0, 674 / W * 3.2, mmx)[:, None]; my = np.where(np.arange(H) < H0, .278 * 1000 / (H * .36), mmy)[:, None]
nx, ny = -dx / mx * 1.7, -dy / my * 1.7; nz = 1 / np.sqrt(1 + nx * nx + ny * ny); N = np.stack([nx * nz, ny * nz, nz], 2); Image.fromarray(((N * .5 + .5) * 255).round().clip(0, 255).astype(np.uint8)).save(M + '/c_roue_n.jpg', quality=91, subsampling=0)
# couleur : gomme noire, creux plus sombres, arêtes un peu usées
gros = gaussian_filter(g.normal(size=(H, W)), (22, 60), mode=('nearest', 'wrap')); gros /= gros.std(); creux = gaussian_filter(h, (5, 7), mode=('nearest', 'wrap')) - h
c = np.full((H, W), 31.); c[:H0] = 47 + 5 * np.clip(1 - np.abs(Y) ** 3, 0, 1); c += gros * 1.1; c -= np.clip(creux, 0, 2) * 7; c += np.clip(-creux, 0, 2) * 6; c[H0:] += masque[H0:] * 9; c += g.normal(size=c.shape) * 1.2
c[:H0] -= (t < -.9) * 16; j = np.abs(np.arange(H) - H0) < 26; c[j] = gaussian_filter1d(c, 16, axis=0)[j]
Image.fromarray(np.stack([c * .92, c * .985, c * 1.07], 2).clip(4, 255).astype(np.uint8)).save(M + '/c_roue_c.jpg', quality=88)
ro = np.where(np.arange(H)[:, None] < H0, .93, .74) - masque * .10 + np.clip(creux, 0, 1) * .1; ro = np.asarray(Image.fromarray((ro * 255).clip(0, 255).astype(np.uint8)).resize((2048, 512), Image.LANCZOS)); Image.fromarray(np.stack([ro * 0 + 255, ro, ro * 0], 2)).save(M + '/c_roue_r.jpg', quality=88)
# jante : passes de tour très fines
w, k = 256, 1024; p = gaussian_filter1d(g.normal(size=(k, 1)), .7, axis=0, mode='wrap') * .6 + gaussian_filter1d(g.normal(size=(k, 1)), 3, axis=0, mode='wrap') * 1.1; p = p + gaussian_filter(g.normal(size=(k, w)), (.6, 14), mode='wrap') * 1.0; p /= p.std()
Image.fromarray(np.stack([p * 0 + 128, 128 + p * 3.2, p * 0 + 255], 2).clip(0, 255).round().astype(np.uint8)).save(M + '/c_tour_n.jpg', quality=93, subsampling=0)
q = 176 + p * 16 + gaussian_filter(g.normal(size=(k, w)), (30, 30), mode='wrap') * 500; Image.fromarray(np.stack([q * 0 + 255, q, q * 0 + 255], 2).clip(0, 255).astype(np.uint8)).save(M + '/c_tour_r.jpg', quality=88)
