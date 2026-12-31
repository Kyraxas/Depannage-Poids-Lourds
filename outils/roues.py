#!/usr/bin/env python3
# Fabrique les roues du jeu : pneus sculptés, jantes à trous de main, écrous et moyeux, avec leur ombre de contact.
# Axe X, face visible vers -X, rayon .536 (poids lourd) ou .354 (utilitaire). Sortie : jeu/m/roues.json, jeu/m/roues.bin
import json, math, os, sys
import numpy as np, trimesh
from collections import defaultdict
ICI = os.path.dirname(os.path.abspath(__file__)); M = os.path.join(ICI, '..', 'jeu', 'm'); PI = math.pi

class Piece:
    def __init__(s): s.g = defaultdict(list)   # matière : [(sommets, triangles, uv, teinte, pli)]
    def add(s, m, v, f, uv, t=1., pli=38): s.g[m].append((np.asarray(v, float), np.asarray(f, int), np.asarray(uv, float), t, pli))
    # profil [(r, x)] : la face visible est à gauche quand on avance (x croissant : vers l'extérieur ; r croissant : vers -X)
    def tour(s, m, q, n=96, t=1., pli=38, uv=None, th=None, cx=0.):
        th = np.linspace(0, 2 * PI, n + 1) if th is None else np.asarray(th); k = len(th); q = np.asarray(q, float); L = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(q, axis=0).T))])
        v, w = [], []
        for i, (r, x) in enumerate(q):
            for j, a in enumerate(th): v.append((x + cx, r * math.cos(a), r * math.sin(a))); w.append(uv(i, a, j) if uv else (a / (2 * PI) * 8, L[i] * 4))
        f = []
        for i in range(len(q) - 1):
            for j in range(k - 1): a, b, c, d = i * k + j, i * k + j + 1, (i + 1) * k + j, (i + 1) * k + j + 1; f += [(a, b, d), (a, d, c)]
        s.add(m, v, f, w, t, pli)

def interp(P): P = np.array(P, float); return lambda r: float(np.interp(r, P[:, 0], P[:, 1]))
def lisse(P, n=6):
    from scipy.interpolate import PchipInterpolator as I
    P = np.array(P, float); return I(P[:, 0], P[:, 1])

# voile percé : n secteurs, un trou de main dans chacun, bord arrondi
def voile(p, m, F, r1, r2, rc, a, b, n, seg=12, cote=4, couches=4, ep=.013, arr=.0045):
    da = PI / n; bas = [(r1, x) for x in np.linspace(-da, da, seg + 1)]; dr = [(x, da) for x in np.linspace(r1, r2, cote + 1)[1:]]; ha = [(r2, x) for x in np.linspace(da, -da, seg + 1)[1:]]; ga = [(x, -da) for x in np.linspace(r2, r1, cote + 1)[1:-1]]
    B = bas + dr + ha + ga; N = len(B); tot = (seg + cote) * 2; ang0 = math.atan2(-(rc - r1), -da * rc)
    # angle du trou : régulier, calé sur les coins
    A = [-PI / 2 + (i - seg / 2) / tot * 2 * PI for i in range(N)]
    for s in range(n):
        th0 = (s + .5) * 2 * da; v, uv, f = [], [], []; prof = [(0., ep), (0., arr)] + [(arr * (1 - math.cos(k * PI / 6)), arr * (1 - math.sin(k * PI / 6))) for k in (1, 2, 3)]
        def pt(r, th, dx): x = float(F(r)) + dx; v.append((x, r * math.cos(th0 + th), r * math.sin(th0 + th))); uv.append(((th0 + th) / (2 * PI) * 8, r * 4))
        for (e, dx) in prof:
            for i in range(N): c, t = math.cos(A[i]), math.sin(A[i]); pt(rc + (b + e) * t, (a + e) * c / rc, dx)
        for k in range(1, couches + 1):
            q = (k / couches) ** 1.25
            for i in range(N): c, t = math.cos(A[i]), math.sin(A[i]); r0, h0 = rc + (b + arr) * t, (a + arr) * c / rc; pt(r0 + (B[i][0] - r0) * q, h0 + (B[i][1] - h0) * q, 0.)
        for k in range(len(prof) + couches - 1):
            for i in range(N): j = (i + 1) % N; a0, b0, c0, d0 = k * N + i, k * N + j, (k + 1) * N + i, (k + 1) * N + j; f += [(a0, d0, b0), (a0, c0, d0)]
        p.add(m, v, f, uv)
    return np.concatenate([np.linspace(k * 2 * da, (k + 1) * 2 * da, seg + 1)[(0 if k == 0 else 1):] for k in range(n)])

def ecrou(p, m, x, r, th, R=.0165, h=.030, rond=.0225, t=.86):
    cy, cz = r * math.cos(th), r * math.sin(th)
    def tour(q, n, t, pli=38, dec=0.):
        v, f, uv = [], [], []
        for (e, d) in q:
            for k in range(n): a = k / n * 2 * PI + dec; v.append((x - d, cy + e * math.cos(a), cz + e * math.sin(a))); uv.append((.2, .2))
        for i in range(len(q) - 1):
            for k in range(n): j = (k + 1) % n; a, b, c, d = i * n + k, i * n + j, (i + 1) * n + k, (i + 1) * n + j; f += [(a, b, d), (a, d, c)]
        p.add(m, v, f, uv, t, pli)
    tour([(0, .0062), (rond * .9, .0062), (rond, .0045), (rond, 0)], 18, t * .92); H = h
    tour([(0, H), (R * .55, H), (R * .80, H - .0015)], 6, t, 20, th); tour([(R * .80, H - .0015), (R, H - .006), (R, .006)], 6, t, 20, th)
    tour([(0, H + .006), (R * .30, H + .006), (R * .42, H + .003), (R * .42, H - .001)], 10, t * .7)

def disque(p, m, x, r, th, R, h, n=6, t=.8):
    cy, cz = r * math.cos(th), r * math.sin(th); v, f, uv = [], [], []
    for (e, d) in [(0, h), (R * .86, h), (R, h * .8), (R, 0)]:
        for k in range(n): a = k / n * 2 * PI; v.append((x - d, cy + e * math.cos(a), cz + e * math.sin(a))); uv.append((.2, .2))
    for i in range(3):
        for k in range(n): j = (k + 1) % n; a, b, c, d = i * n + k, i * n + j, (i + 1) * n + k, (i + 1) * n + j; f += [(a, b, d), (a, d, c)]
    p.add(m, v, f, uv, t, 25)

# pneu : flancs, épaules, gorges. v de 0 à .625 : flanc (talon en 0) ; de .63 à .99 : bande de roulement
FLANC = [(.293, .108), (.3005, .119), (.306, .1275), (.312, .1335), (.3165, .1385), (.321, .1395), (.3255, .1375), (.336, .1425), (.360, .1500), (.390, .1553), (.420, .1570), (.450, .1558), (.478, .1520), (.498, .1475), (.512, .1440), (.5215, .1385)]
def pneu(p, R, W, jr, cx, moteur, n=96, fin=True, prof=.0145, pas=52, bas=False):
    k = (R - jr) / (.536 - .3025); fl = [(jr + (r - .3025) * k, x * W / .314) for r, x in FLANC]
    if bas: fl = [fl[i] for i in (0, 3, 6, 8, 10, 12, 15)]
    L = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(np.array(fl), axis=0).T))]); L = L / L[-1]; b = .124 * W / .314; ro = lambda x: R - .0022 * (x / b) ** 2
    # l'image du flanc fait un demi-tour : la première moitié pour les poids lourds, la seconde pour les utilitaires
    n += n % 2; demi = n // 2 + 1; thF = np.r_[np.linspace(0, PI, demi), np.linspace(PI, 2 * PI, demi)]; u0 = 0. if R > .5 else .5; uF = lambda a, j: u0 + (a - (PI if j >= demi else 0.)) / (2 * PI)
    p.tour('pneu', [(r, -x) for r, x in fl], n, uv=lambda i, a, j: (uF(a, j), 1 - .625 * L[i]), cx=cx, pli=50, th=thF)
    p.tour('pneu', [(r, x) for r, x in fl][::-1], n, uv=lambda i, a, j: (uF(a, j), 1 - .625 * L[len(fl) - 1 - i]), cx=cx, pli=50, th=thF)
    tv = lambda x: 1 - (.81 + .18 * x / (b * 1.12)); rep = 5; uvT = lambda q: (lambda i, a, l: (a / (2 * PI) * rep, tv(q[i][1]))); bord = [(fl[-1][0], -fl[-1][1])]; g = .0055 * W / .314
    if bas: q = bord + [(ro(b), -b), (ro(0), 0), (ro(b), b), (fl[-1][0], fl[-1][1])]; p.tour('pneu', q, n, uv=uvT(q), cx=cx); return
    if not moteur:
        q = bord + [(ro(b) - .0015, -b - .003 * k), (ro(b), -b + .003)]
        for gx in (-.62, -.21, .21, .62): c = gx * b; q += [(ro(c), c - g), (R - prof, c - g * .62), (R - prof, c + g * .62), (ro(c), c + g)]
        q += [(ro(b), b - .003), (ro(b) - .0015, b + .003 * k), (fl[-1][0], fl[-1][1])]; p.tour('pneu', q, n, uv=uvT(q), cx=cx, pli=28); return
    f0 = R - prof * 1.15; q = bord + [(f0, -b * .99), (f0, b * .99), (fl[-1][0], fl[-1][1])]; p.tour('pneu', q, n, uv=uvT(q), cx=cx, t=.55, pli=28)
    v, f, w = [], [], []; pa = 2 * PI / pas; e = .0042 * W / .314
    # quatre rangées de pavés décalées, bords biais et arêtes cassées
    for li, (x0, x1, dec, bi) in enumerate([(-1.045, -.53, 0, .16), (-.47, -.03, .5, -.13), (.03, .47, 0, .13), (.53, 1.045, .5, -.16)]):
        x0 *= b; x1 *= b; ext = li in (0, 3)
        for i in range(pas):
            a = (i + dec) * pa; d = pa * .5 * (.80 if ext else .84); o = bi * pa; base = len(v)
            for (h, m1) in ((R - prof * 1.2, 0.), (None, 0.), (None, 1.)):
                for (x, s, z) in ((x0, -1, -1), (x1, -1, 1), (x1, 1, 1), (x0, 1, -1)):
                    xx = x - z * e * m1; r = (ro(xx) - (.0025 if m1 == 0. else 0.)) if h is None else h
                    if ext and h is not None and abs(x) > b: r = fl[-1][0] - .012 * k; xx = math.copysign(fl[-1][1] * .995, x)
                    aa = a + s * (d - e * .55 / R * m1) + z * o * .5; v.append((xx + cx, r * math.cos(aa), r * math.sin(aa))); w.append((aa / (2 * PI) * rep, tv(max(-b * 1.1, min(b * 1.1, xx)))))
            for (lo, up) in ((0, 4), (4, 8)):
                for j in range(4): c, d_ = j, (j + 1) % 4; A_, B_, C_, D_ = base + lo + c, base + lo + d_, base + up + c, base + up + d_; f += [(A_, D_, B_), (A_, C_, D_)]
            f += [(base + 8, base + 10, base + 9), (base + 8, base + 11, base + 10)]
    p.add('pneu', v, f, w, 1., 20)

def tambour(p, r, x0, x1, n=36, t=.09): p.tour('moyeu', [(r * .98, x0), (r, x0 + .004), (r, x1 - .02), (r * .93, x1), (r * .35, x1 + .004), (0.02, x1 + .004)], n, t)

def lourd(dbl, bas=False):
    p = Piece(); N = 32 if bas else 84; R, W, jr = .536, .314, .3025; op = dict(seg=10, cote=4, couches=3) if not bas else dict(seg=4, cote=2, couches=1)
    if not dbl:
        F = lisse([(.09, -.1765), (.150, -.1765), (.196, -.1762), (.203, -.1745), (.212, -.1690), (.255, -.1235), (.262, -.1175), (.30, -.1175)]); r2, m0 = .2625, .1353
        th = voile(p, 'jante', F, .201, r2, .2315, .0265, .0245, 10, **op)
        q = [(r, float(F(r))) for r in (np.linspace(m0, .201, 7) if not bas else (m0, .201))]; p.tour('jante', q, th=th)
        lev = [(r2, float(F(r2))), (.2660, -.1158), (.2700, -.1152), (.2740, -.1166), (.2790, -.1210), (.2850, -.1262), (.2900, -.1300), (.2950, -.1318), (.2992, -.1312), (.3018, -.1285), (.3025, -.1245), (.3020, -.1170), (.2960, -.1080)]
        p.tour('jante', lev if not bas else [lev[i] for i in (0, 2, 5, 7, 9, 11)], th=th); pneu(p, R, W, jr, 0, False, N, bas=bas)
        p.tour('jante', [(.302, .113), (.3025, .121), (.3010, .1265), (.2960, .1275), (.2900, .1220), (.2720, .100), (.2700, -.060), (.2500, -.085), (.2050, -.120)][:: 2 if bas else 1], 24 if bas else 48, .62)
        tambour(p, .205, -.095, .084); xe = float(F(.1675))
        p.tour('moyeu', [(0, -.2230), (.046, -.2230), (.0525, -.2205), (.0565, -.2150), (.0580, -.2050)][:: 2 if bas else 1], 14 if bas else 40, .74); p.tour('moyeu', [(.0580, -.2050), (.0860, -.2030), (.0920, -.1990), (.0950, -.1920), (.0970, -.1850)][:: 2 if bas else 1], 14 if bas else 40, .30); p.tour('moyeu', [(.0970, -.1850), (.1290, -.1838), (.1330, -.1815), (.1345, -.1765)], 14 if bas else 40, .055)
        if not bas:
            for i in range(6): disque(p, 'moyeu', -.2035, .0735, i * PI / 3 + .3, .0062, .0055)
            for i in range(10): disque(p, 'moyeu', -.1836, .1135, (i + .5) * PI / 5, .0068, .0055, t=.35)
    else:
        c = .170; F = lisse([(.09, -.0230), (.150, -.0230), (.196, -.0233), (.203, -.0250), (.212, -.0305), (.250, -.0680), (.262, -.0815), (.30, -.0815)]); r2, m0 = .2600, .1392
        th = voile(p, 'jante', F, .201, r2, .2305, .0265, .0235, 10, **op); q = [(r, float(F(r))) for r in (np.linspace(m0, .201, 7) if not bas else (m0, .201))]; p.tour('jante', q, th=th)
        lev = [(r2, float(F(r2))), (.2650, -.0880), (.2685, -.0970), (.2700, -.1100), (.2700, -.1500), (.2700, -.1900), (.2700, -.2260), (.2715, -.2340), (.2760, -.2420), (.2820, -.2490), (.2850, -.2560), (.2862, -.2720), (.2885, -.2820), (.2930, -.2890), (.2980, -.2905), (.3015, -.2875), (.3025, -.2820), (.3020, -.2740), (.2960, -.2660)]
        p.tour('jante', lev if not bas else [lev[i] for i in (0, 3, 6, 9, 11, 13, 15, 17)], th=th); pneu(p, R, W, jr, -c, True, N, bas=bas); pneu(p, R, W, jr, c, True, 48 if not bas else 24, bas=bas)
        p.tour('jante', [(.302, .274), (.3025, .282), (.3010, .2875), (.2960, .2885), (.2900, .2830), (.2700, .255), (.2700, .100), (.2500, .078), (.2050, .035)][:: 2 if bas else 1], 24 if bas else 48, .62); p.tour('moyeu', [(.284, -.066), (.284, .066)], 24, .05); tambour(p, .205, .03, .235); xe = float(F(.1675))
        p.tour('moyeu', [(0, -.1720), (.040, -.1720), (.0460, -.1690), (.0480, -.1640), (.0960, -.1625), (.1050, -.1600), (.1105, -.1540), (.1130, -.1450)][:: 2 if bas else 1], 14 if bas else 44, .20); p.tour('moyeu', [(.1130 if not bas else .1105, -.1450 if not bas else -.1540), (.1160, -.0700), (.1210, -.0560), (.1330, -.0480), (.1375, -.0420), (.1385, -.0230)], 14 if bas else 44, .11)
        if not bas:
            for i in range(10): disque(p, 'moyeu', -.1624, .0800, i * PI / 5, .0085, .0075, t=.62)
    if not bas:
        for i in range(10): ecrou(p, 'moyeu', xe, .1675, i * PI / 5)
        valve(p, .2480, (.5 + 0) * PI / 5 + PI / 10, float(F(.248)))
    else:
        for i in range(10): disque(p, 'moyeu', xe, .1675, i * PI / 5, .019, .030, 5, .8)
    return p

def valve(p, r, th, x):
    cy, cz = r * math.cos(th), r * math.sin(th); v, f, uv = [], [], []; n = 8
    for (e, d) in [(0, .034), (.0032, .034), (.0040, .0325), (.0040, .020), (.0030, .0195), (.0030, -.002)]:
        for k in range(n): a = k / n * 2 * PI; v.append((x - d, cy + e * math.cos(a), cz + e * math.sin(a))); uv.append((.2, .2))
    for i in range(5):
        for k in range(n): j = (k + 1) % n; a, b, c, d = i * n + k, i * n + j, (i + 1) * n + k, (i + 1) * n + j; f += [(a, b, d), (a, d, c)]
    p.add('moyeu', v, f, uv, .55, 40)

def leger(dbl, bas=False):
    p = Piece(); N = 28 if bas else 72; R, jr = .354, .235; op = dict(seg=14, cote=4, couches=3) if not bas else dict(seg=4, cote=2, couches=1); W = .190 if dbl else .208; dx = 0.
    def bord(s): return [(.2085, -.070), (.2115, -.0755), (.2160, -.0800), (.2205, -.0850), (.2255, -.0893), (.2300, -.0905), (.2335, -.0890), (.2350, -.0850), (.2345, -.0790), (.2290, -.0720)]
    if not dbl:
        F = lisse([(.05, -.1120), (.128, -.1120), (.136, -.1112), (.144, -.1080), (.196, -.0730), (.203, -.0690), (.24, -.0690)]); r2, m0 = .2035, .0607; th = voile(p, 'jante', F, .1370, r2, .1700, .0290, .0195, 6, ep=.010, arr=.0038, **op)
        q = [(r, float(F(r))) for r in (np.linspace(m0, .137, 7) if not bas else (m0, .137))]; p.tour('jante', q, th=th); lev = [(r2, float(F(r2))), (.2060, -.0680)] + bord(0); p.tour('jante', lev[:: 2 if bas else 1] if not bas else [lev[i] for i in (0, 3, 6, 8, 10)], th=th); pneu(p, R, W, jr, 0, False, N, prof=.010, bas=bas)
        p.tour('jante', [(.2345, .079), (.2350, .085), (.2330, .0895), (.2290, .0900), (.2230, .086), (.2085, .070), (.2085, -.040), (.1900, -.060), (.1500, -.085)][:: 2 if bas else 1], 20 if bas else 40, .62); tambour(p, .150, -.070, .070, 28); xe = float(F(.1025))
        p.tour('moyeu', [(0, -.1500), (.0300, -.1500), (.0350, -.1480), (.0385, -.1430), (.0400, -.1200), (.0440, -.1160), (.0560, -.1150), (.0600, -.1120)][:: 2 if bas else 1] + ([(.0600, -.1120)] if bas else []), 12 if bas else 36, .16)
    else:
        c = .105; F = lisse([(.05, -.0150), (.128, -.0150), (.136, -.0158), (.144, -.0190), (.192, -.0480), (.203, -.0560), (.24, -.0560)]); r2, m0 = .2020, .0652; th = voile(p, 'jante', F, .1370, r2, .1690, .0290, .0190, 6, ep=.010, arr=.0038, **op)
        q = [(r, float(F(r))) for r in (np.linspace(m0, .137, 7) if not bas else (m0, .137))]; p.tour('jante', q, th=th); lev = [(r2, float(F(r2))), (.2060, -.0610), (.2080, -.0680), (.2085, -.0800), (.2085, -.1500)] + [(r, x - c - .0005) for r, x in bord(0)][1:]; p.tour('jante', lev if not bas else [lev[i] for i in (0, 3, 4, 7, 10, 12)], th=th)
        pneu(p, R, W, jr, -c, True, N, prof=.011, pas=46, bas=bas); pneu(p, R, W, jr, c, True, 40 if not bas else 24, prof=.011, pas=46, bas=bas)
        p.tour('jante', [(.2345, .184), (.2350, .190), (.2330, .1945), (.2290, .1950), (.2230, .191), (.2085, .172), (.2085, .070), (.1900, .050), (.1500, .022)][:: 2 if bas else 1], 20 if bas else 40, .62); p.tour('moyeu', [(.222, -.030), (.222, .030)], 20, .05); tambour(p, .150, .02, .150, 28); xe = float(F(.1025))
        p.tour('moyeu', [(0, -.1080), (.0240, -.1080), (.0280, -.1060), (.0300, -.1020), (.0500, -.1010), (.0545, -.0990), (.0570, -.0940), (.0590, -.0400), (.0635, -.0300), (.0645, -.0150)][:: 2 if bas else 1], 12 if bas else 36, .13)
        if not bas:
            for i in range(8): disque(p, 'moyeu', -.1008, .0410, i * PI / 4, .0055, .005, t=.6)
    for i in range(6):
        if bas: disque(p, 'moyeu', xe, .1025, i * PI / 3, .016, .024, 5, .8)
        else: ecrou(p, 'moyeu', xe, .1025, i * PI / 3, .0138, .024, .0185)
    if not bas: valve(p, .186, PI / 3, float(F(.186)))
    return p

def ombre(tout, P, N, n=96, dmax=.34):
    I = trimesh.ray.ray_pyembree.RayMeshIntersector(tout); g = np.random.default_rng(3); u = np.arange(n) + .5; z = np.sqrt(1 - u / n); s = np.sqrt(u / n); ph = u * PI * (3 - math.sqrt(5)); D = np.c_[s * np.cos(ph), s * np.sin(ph), z]; res = np.zeros(len(P))
    up = np.where(np.abs(N[:, :1]) < .9, [[1., 0, 0]], [[0, 1., 0]]); T = np.cross(up, N); T /= np.linalg.norm(T, axis=1, keepdims=True); Bi = np.cross(N, T)
    for d in D:
        w = T * d[0] + Bi * d[1] + N * d[2]; o = P + N * 8e-4; loc, ir, _ = I.intersects_location(o, w, multiple_hits=False); l = np.full(len(P), 9.); l[ir] = np.linalg.norm(loc - o[ir], axis=1); res += np.clip(l / dmax, 0, 1) ** .6
    return res / n

def finir(p, ao=True, n=96):
    S = {}
    for m, L in p.g.items():
        V, F_, U, T, Pl = [], [], [], [], []; o = 0
        for v, f, uv, t, pli in L: V.append(v); F_.append(f + o); U.append(uv); T.append(np.full(len(v), t)); Pl.append(np.full(len(f), pli)); o += len(v)
        V, F_, U, T, Pl = np.concatenate(V), np.concatenate(F_), np.concatenate(U), np.concatenate(T), np.concatenate(Pl)
        n_ = np.cross(V[F_[:, 1]] - V[F_[:, 0]], V[F_[:, 2]] - V[F_[:, 0]]); A = np.linalg.norm(n_, axis=1); ok = A > 1e-10; F_, n_, A, Pl = F_[ok], n_[ok], A[ok], Pl[ok]; u = n_ / A[:, None]
        key = np.unique(np.round(V / 2e-5).astype(np.int64), axis=0, return_inverse=True)[1].ravel(); par = defaultdict(list)
        for i, t in enumerate(F_):
            for c in t: par[key[c]].append(i)
        mp, P, N, W, K, X = {}, [], [], [], [], []; an = []
        E = [V[F_[:, (k + 1) % 3]] - V[F_[:, k]] for k in range(3)]; E = [e / np.maximum(np.linalg.norm(e, axis=1, keepdims=True), 1e-12) for e in E]; ang = np.stack([np.arccos(np.clip(-(E[k] * E[(k + 2) % 3]).sum(1), -1, 1)) for k in range(3)], 1)
        for i, t in enumerate(F_):
            co = math.cos(math.radians(Pl[i]))
            for c in t:
                l = [q for q in par[key[c]] if u[q] @ u[i] > co]; nn = np.zeros(3)
                for q in l: s = [z for z in range(3) if key[F_[q][z]] == key[c]][0]; nn += u[q] * ang[q][s]
                nn /= max(np.linalg.norm(nn), 1e-9); k = (key[c], *np.round(nn * 60).astype(int), *np.round(U[c] * 4000).astype(int), round(T[c] * 200))
                if k not in mp: mp[k] = len(P); P.append(V[c]); N.append(nn); W.append(U[c]); K.append(T[c])
                X.append(mp[k])
        S[m] = [np.array(P), np.array(N), np.array(W), np.array(K), np.array(X).reshape(-1, 3)]
    if ao:
        o = 0; v, f = [], []
        for m in S: v.append(S[m][0]); f.append(S[m][4] + o); o += len(S[m][0])
        tout = trimesh.Trimesh(np.concatenate(v), np.concatenate(f), process=False)
        for m in S: a = ombre(tout, S[m][0], S[m][1], n); S[m].append(np.clip((a - .04) / .90, .03, 1))
    else:
        for m in S: S[m].append(np.ones(len(S[m][0])))
    return S

if __name__ == '__main__':
    J, B = {}, bytearray()
    def met(a):
        while len(B) % 4: B.append(0)
        o = len(B); B.extend(a.tobytes()); return o
    for nom, p in (('pl_av', lourd(0)), ('pl_ar', lourd(1)), ('ul_av', leger(0)), ('ul_ar', leger(1)), ('pl_av_l', lourd(0, True)), ('pl_ar_l', lourd(1, True)), ('ul_av_l', leger(0, True)), ('ul_ar_l', leger(1, True))):
        S = finir(p); J[nom] = {}; tri = 0
        for m, (P, N, W, K, X, a) in S.items():
            c = np.clip(K * (a if m != 'pneu' else .25 + .75 * a), 0, 1); col = np.repeat((c * 255).round().astype(np.uint8)[:, None], 4, 1); col[:, 3] = 255; nn = np.zeros((len(N), 4), np.int8); nn[:, :3] = (N * 127).round()
            J[nom][m] = [len(P), int(X.size), met(P.astype(np.float32)), met(nn), met(W.astype(np.float32)), met(X.astype(np.uint32)), met(col)]; tri += len(X)
        print(nom, tri, 'triangles', {m: len(S[m][4]) for m in S}, 'x', round(min(S[m][0][:, 0].min() for m in S), 3), round(max(S[m][0][:, 0].max() for m in S), 3))
    json.dump(J, open(os.path.join(M, 'roues.json'), 'w'), separators=(',', ':')); open(os.path.join(M, 'roues.bin'), 'wb').write(B); print(len(B) // 1024, 'Ko')
