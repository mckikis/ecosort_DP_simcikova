# generuje samostatne obrazky recyklacnych symbolov (priehladne pozadie, farba #1e1d1b)
# pouzitie: python generuj_symboly.py vystupny_priecinok
# vyzaduje: pip install cairosvg
import math, os, sys
import cairosvg

COL = '#1e1d1b'
FONT = 'Carlito, Calibri, Arial, sans-serif'

# (priecinok, nazov suboru, cislo v strede, popis pod trojuholnikom)
SYMBOLY = [
    ('plastic', 'plast_1_pet', '1', 'PET'),
    ('plastic', 'plast_2_hdpe', '2', 'HDPE'),
    ('plastic', 'plast_3_pvc', '3', 'PVC'),
    ('plastic', 'plast_4_ldpe', '4', 'LDPE'),
    ('plastic', 'plast_5_pp', '5', 'PP'),
    ('plastic', 'plast_6_ps', '6', 'PS'),
    ('plastic', 'kov_40_fe', '40', 'FE'),
    ('plastic', 'kov_41_alu', '41', 'ALU'),
    ('plastic', 'karton_81_cpap', '81', 'C/PAP'),
    ('plastic', 'karton_84_cpap', '84', 'C/PAP'),
    ('paper', 'papier_20_pap', '20', 'PAP'),
    ('paper', 'papier_21_pap', '21', 'PAP'),
    ('paper', 'papier_22_pap', '22', 'PAP'),
    ('glass', 'sklo_70_gl', '70', 'GL'),
    ('glass', 'sklo_71_gl', '71', 'GL'),
    ('glass', 'sklo_72_gl', '72', 'GL'),
]

T, BR, BL = (50.0, 9.0), (92.0, 80.0), (8.0, 80.0)
W = 7.2          # hrubka ciary
R = 7.0          # polomer zaoblenia rohov
HEAD_L, HEAD_W = 12.0, 17.0


def unit(a, b):
    d = math.hypot(b[0] - a[0], b[1] - a[1])
    return ((b[0] - a[0]) / d, (b[1] - a[1]) / d), d


def loop_points():
    """uzavrety zaobleny trojuholnik v smere hodinovych ruciciek, zacina v hrote T; vrati body a kumulativnu dlzku"""
    verts = [T, BR, BL]
    pts = []
    marks = {}  # index bodu stredu rohu
    for i, v in enumerate(verts):
        p, n = verts[i - 1], verts[(i + 1) % 3]
        u1, _ = unit(v, p)
        u2, _ = unit(v, n)
        ang = math.acos(max(-1, min(1, u1[0] * u2[0] + u1[1] * u2[1])))
        d = R / math.tan(ang / 2)
        a = (v[0] + u1[0] * d, v[1] + u1[1] * d)
        b = (v[0] + u2[0] * d, v[1] + u2[1] * d)
        # kvadraticka krivka cez roh
        arc = []
        for k in range(13):
            t = k / 12
            x = (1 - t) ** 2 * a[0] + 2 * (1 - t) * t * v[0] + t ** 2 * b[0]
            y = (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * v[1] + t ** 2 * b[1]
            arc.append((x, y))
        marks[i] = len(pts) + 6
        pts.extend(arc)
    # zacni v hrote: uz je (vert 0 = T)
    cum = [0.0]
    for i in range(1, len(pts)):
        cum.append(cum[-1] + math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
    total = cum[-1] + math.hypot(pts[0][0] - pts[-1][0], pts[0][1] - pts[-1][1])
    return pts, cum, total, marks


def at(pts, cum, total, s):
    s %= total
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        c0 = cum[i]
        c1 = cum[j] if j else total
        if c0 <= s <= c1:
            t = (s - c0) / max(c1 - c0, 1e-9)
            return (pts[i][0] + (pts[j][0] - pts[i][0]) * t, pts[i][1] + (pts[j][1] - pts[i][1]) * t)
    return pts[0]


def path_between(pts, cum, total, s0, s1):
    """body slucky od s0 po s1 (s1 > s0, moze pretiect cez koniec slucky)"""
    out = [at(pts, cum, total, s0)]
    n = len(pts)
    step = 0.6
    s = s0 + step
    while s < s1:
        out.append(at(pts, cum, total, s))
        s += step
    out.append(at(pts, cum, total, s1))
    return out


def triangle_svg():
    pts, cum, total, marks = loop_points()
    sT, sBR, sBL = cum[marks[0]], cum[marks[1]], cum[marks[2]]
    sBL_ = sBL
    # dlzky hran (od stredu rohu po stred rohu)
    E = sBR - sT
    segs = []
    # 3 sipky: kazda zacina pred rohom, konci hlavou na dalsej hrane
    starts = [sT - 0.13 * E, sBR - 0.13 * E, sBL_ - 0.13 * E]
    ends = [sBR - 0.27 * E, sBL_ - 0.27 * E, total + sT - 0.27 * E]
    parts = []
    for s0, s1 in zip(starts, ends):
        if s0 < 0:
            s0 += total
            s1 += total
        body_end = s1 - HEAD_L * 0.9
        line = path_between(pts, cum, total, s0, body_end)
        d = 'M' + ' L'.join(f'{x:.2f},{y:.2f}' for x, y in line)
        parts.append(f'<path d="{d}" fill="none" stroke="{COL}" stroke-width="{W}" stroke-linejoin="round" stroke-linecap="butt"/>')
        tip = at(pts, cum, total, s1)
        base = at(pts, cum, total, s1 - HEAD_L)
        dx, dy = tip[0] - base[0], tip[1] - base[1]
        L = math.hypot(dx, dy)
        dx, dy = dx / L, dy / L
        nx, ny = -dy, dx
        b1 = (base[0] + nx * HEAD_W / 2, base[1] + ny * HEAD_W / 2)
        b2 = (base[0] - nx * HEAD_W / 2, base[1] - ny * HEAD_W / 2)
        parts.append(f'<polygon points="{tip[0]:.2f},{tip[1]:.2f} {b1[0]:.2f},{b1[1]:.2f} {b2[0]:.2f},{b2[1]:.2f}" fill="{COL}"/>')
    return '\n'.join(parts)


def symbol_svg(cislo, popis):
    fs = 29 if len(cislo) == 1 else 25
    ls = 25 if len(popis) <= 4 else 22
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 0 108 124" width="432" height="496">
{triangle_svg()}
<text x="50" y="{ 67 if len(cislo)==1 else 66 }" text-anchor="middle" font-family="{FONT}" font-weight="700" font-size="{fs}" fill="{COL}">{cislo}</text>
<text x="50" y="112" text-anchor="middle" font-family="{FONT}" font-weight="700" font-size="{ls}" fill="{COL}">{popis}</text>
</svg>'''


def zaloha_svg():
    # symbol Z: pismeno v strede, dve kruhove sipky okolo
    parts = []
    cx, cy, r = 50, 50, 34
    def arc_arrow(a0, a1):
        # oblúk od uhla a0 po a1 (stupne, v smere hodinovych ruciciek) + hlava
        pts = []
        n = 40
        for i in range(n + 1):
            a = math.radians(a0 + (a1 - a0) * i / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
        d = 'M' + ' L'.join(f'{x:.2f},{y:.2f}' for x, y in pts[:-2])
        parts.append(f'<path d="{d}" fill="none" stroke="{COL}" stroke-width="{W}" stroke-linecap="butt"/>')
        tip = pts[-1]; base = pts[-1 - 4]
        dx, dy = tip[0] - base[0], tip[1] - base[1]
        L = math.hypot(dx, dy); dx, dy = dx / L, dy / L
        tip = (tip[0] + dx * 4, tip[1] + dy * 4)
        base2 = (pts[-3][0], pts[-3][1])
        nx, ny = -dy, dx
        hw = 9.5
        b1 = (base2[0] + nx * hw, base2[1] + ny * hw)
        b2 = (base2[0] - nx * hw, base2[1] - ny * hw)
        parts.append(f'<polygon points="{tip[0]:.2f},{tip[1]:.2f} {b1[0]:.2f},{b1[1]:.2f} {b2[0]:.2f},{b2[1]:.2f}" fill="{COL}"/>')
    arc_arrow(200, 335)   # horna sipka (vlavo hore -> vpravo)
    arc_arrow(20, 155)    # dolna sipka
    parts.append(f'<text x="50" y="64" text-anchor="middle" font-family="{FONT}" font-weight="700" font-size="42" fill="{COL}">Z</text>')
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="400" height="400">
{chr(10).join(parts)}
</svg>'''


def main(out):
    n = 0
    for pr, nazov, cislo, popis in SYMBOLY:
        os.makedirs(os.path.join(out, pr), exist_ok=True)
        svg = symbol_svg(cislo, popis)
        cairosvg.svg2png(bytestring=svg.encode('utf-8'), write_to=os.path.join(out, pr, nazov + '.png'))
        n += 1
    os.makedirs(os.path.join(out, 'zalohovane'), exist_ok=True)
    cairosvg.svg2png(bytestring=zaloha_svg().encode('utf-8'), write_to=os.path.join(out, 'zalohovane', 'zaloha_z.png'))
    print('hotovo:', n + 1, 'obrazkov')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'recycleSymbols')
