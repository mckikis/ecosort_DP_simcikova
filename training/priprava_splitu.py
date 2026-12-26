"""priprava_splitu.py - cisty split train / val / test bez unikov medzi castami.

proti starej verzii (04_dataset) riesi dva problemy:
  1) rovnaky alebo takmer rovnaky obrazok bol naraz v train aj v test (percepcny hash)
  2) viac fotiek jedneho predmetu (rozne strany) musi skoncit v jednej casti (skupina)

vstup:  02_kandidati - PRETRIEDENE JA/<trieda>/*.jpg   (tvoj rucne pretriedeny priecinok)
vystup: 04_dataset/split_v2.csv            zoznam fotiek, trieda, kategoria, split, skupina, zdroj
        04_dataset/vyradene_v2.csv         co sa vyradilo a preco
        04_dataset/suhrn_splitu_v2.txt     pocty a kontrola, ze unik je nulovy

fotky sa NEKOPIRUJU, trenovanie cita cesty priamo z csv. pouzitie:
    python priprava_splitu.py
    python priprava_splitu.py --src "cesta/k/priecinku" --out "cesta/k/04_dataset"
postup sa da kedykolvek zopakovat po pridani fotiek (hash sa pocita len pre nove subory).
"""
import argparse
import csv
import json
import os
import random
import re
import sys
import time
from collections import Counter, defaultdict
from multiprocessing import Pool
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]  # priecinok DIPLOMOVKA
EXT = {".jpg", ".jpeg", ".png"}   # tensorflow nacita jpg a png (webp nie)
SEED = 42
RATIOS = {"val": 0.15, "test": 0.15}   # zvysok je train
DUP_BITS = 4      # kandidat na rovnaky obrazok: hash vzdialenost <= 4 z 64 bitov
SAME_BITS = 2     # kandidat na identicky obrazok: <= 2 bity
GROUP_MAD = 12.0  # kandidat sa potvrdi, ak sa aj pixely lisia v priemere najviac o 12 z 255 -> jedna skupina
SAME_MAD = 4.0    # ... a najviac o 4 -> prakticky identicky obrazok (jeden sa vyradi)
THUMB = 32        # nahlad 32x32 na porovnanie pixelov (hash sam zamienia rozne flase na bielom pozadi)
MIN_IMAGES = 15   # trieda s menej fotkami po ocisteni sa do modelu nedava
MIN_GROUPS = 6    # trieda s menej skupinami ide cela do train (bez vlastneho testu)

POP16 = np.array([bin(i).count("1") for i in range(65536)], dtype=np.uint8)


def popcount64(x: np.ndarray) -> np.ndarray:
    out = np.zeros(x.shape, dtype=np.uint16)
    for s in (0, 16, 32, 48):
        out += POP16[((x >> np.uint64(s)) & np.uint64(0xFFFF)).astype(np.int64)]
    return out


def dhash(path: str) -> str:
    # 64-bitovy rozdielovy hash: obrazok -> sedotonovy 9x8, porovnanie susednych pixelov
    try:
        im = Image.open(path)
        im.draft("L", (64, 64))
        im = im.convert("L").resize((9, 8), Image.BILINEAR)
        a = np.asarray(im, dtype=np.int16)
        bits = (a[:, :-1] > a[:, 1:]).flatten()
        v = 0
        for b in bits:
            v = (v << 1) | int(b)
        return "%016x" % v
    except Exception:
        return ""


def _job(args):
    rel, full = args
    return rel, dhash(full)


def thumb(path: str):
    try:
        im = Image.open(path)
        im.draft("RGB", (128, 128))
        return np.asarray(im.convert("RGB").resize((THUMB, THUMB), Image.BILINEAR), dtype=np.uint8).flatten()
    except Exception:
        return np.zeros(THUMB * THUMB * 3, dtype=np.uint8)


def _tjob(args):
    rel, full = args
    return rel, thumb(full)


def list_images(src: Path, valid_classes: set):
    files, skipped = [], Counter()
    for cdir in sorted(d for d in src.iterdir() if d.is_dir()):
        name = cdir.name
        if name.startswith("_") or name not in valid_classes:
            n = sum(1 for f in cdir.rglob("*") if f.suffix.lower() in EXT)
            if n:
                skipped[name] = n
            continue
        for f in sorted(cdir.iterdir()):
            if f.is_file() and f.suffix.lower() in EXT:
                files.append((name, f.name))
    return files, skipped


class UF:
    def __init__(self, n):
        self.p = list(range(n))

    def find(self, a):
        while self.p[a] != a:
            self.p[a] = self.p[self.p[a]]
            a = self.p[a]
        return a

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra != rb:
            self.p[rb] = ra


def own_group(cls: str, fname: str):
    # vlastne fotky: trieda__vlastne__<skupina>-<povodny nazov>  ->  (trieda, skupina)
    m = re.match(r"^.+?__vlastne__(.+?)-", fname)
    return (cls, m.group(1)) if m else None


def assign_split(groups, rnd):
    # groups: zoznam (gid, [indexy]); vrati dict gid -> split
    n = sum(len(g[1]) for g in groups)
    target = {"val": RATIOS["val"] * n, "test": RATIOS["test"] * n}
    target["train"] = n - target["val"] - target["test"]
    cur = {"train": 0, "val": 0, "test": 0}
    order = sorted(groups, key=lambda g: (-len(g[1]), rnd.random()))
    res = {}
    for gid, idx in order:
        # do casti, ktorej najviac chyba do ciela (v obrazkoch)
        s = max(cur, key=lambda k: target[k] - cur[k])
        res[gid] = s
        cur[s] += len(idx)
    for s in ("val", "test"):  # kazda cast musi mat aspon jednu skupinu
        if s not in res.values():
            small = min((g for g in order if res[g[0]] == "train"), key=lambda g: len(g[1]))
            res[small[0]] = s
    return res


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", default=str(ROOT / "02_kandidati - PRETRIEDENE JA"))
    ap.add_argument("--out", default=str(ROOT / "04_dataset"))
    ap.add_argument("--triedy", default=str(HERE.parent / "public" / "data" / "triedy.json"))
    ap.add_argument("--max-seconds", type=float, default=0, help="prerusi hashovanie po case (na dlhe ulohy), pokracuje cache")
    a = ap.parse_args()

    src, out = Path(a.src), Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    triedy = json.load(open(a.triedy, encoding="utf-8"))
    files, skipped = list_images(src, set(triedy))
    print("fotiek v triedach:", len(files), "| preskocene priecinky:", dict(skipped))

    # --- hash s cache (nepocita sa znova pre subory, ktore sa nezmenili)
    cache_path = out / "hash_cache.csv"
    cache = {}
    if cache_path.exists():
        with open(cache_path, encoding="utf-8-sig", newline="") as f:
            for r in csv.DictReader(f, delimiter=";"):
                cache[r["cesta"]] = (r["velkost"], r["mtime"], r["dhash"])
    todo, meta = [], {}
    for cls, fn in files:
        rel = f"{cls}/{fn}"
        full = src / cls / fn
        st = full.stat()
        meta[rel] = (str(st.st_size), str(int(st.st_mtime)))
        if rel not in cache or cache[rel][:2] != meta[rel]:
            todo.append((rel, str(full)))
    print("treba nahashovat:", len(todo))
    t0 = time.time()

    def save_cache():
        with open(cache_path, "w", encoding="utf-8-sig", newline="") as f:
            w = csv.writer(f, delimiter=";")
            w.writerow(["cesta", "velkost", "mtime", "dhash"])
            for rel, (s, m, h) in cache.items():
                w.writerow([rel, s, m, h])

    if todo:
        pool = Pool(max(1, os.cpu_count() or 2))
        try:
            for k, (rel, h) in enumerate(pool.imap(_job, todo, chunksize=16)):
                cache[rel] = (meta[rel][0], meta[rel][1], h)
                if k % 1000 == 999:
                    save_cache()
                if a.max_seconds and time.time() - t0 > a.max_seconds:
                    break
        finally:
            pool.terminate()
        save_cache()
        left = sum(1 for rel, _ in todo if rel not in cache or cache[rel][:2] != meta[rel])
        if left:
            print("cas vyprsal, zostava", left, "- spusti znova (pokracuje)")
            return

    # --- obrazky bez citatelneho hashu sa vyradia
    items, vyradene = [], []
    for cls, fn in files:
        rel = f"{cls}/{fn}"
        h = cache[rel][2]
        if not h:
            vyradene.append((cls, fn, "necitatelny_subor"))
        else:
            items.append({"cls": cls, "fn": fn, "rel": rel, "h": int(h, 16)})
    N = len(items)
    H = np.array([it["h"] for it in items], dtype=np.uint64)
    cls_arr = np.array([it["cls"] for it in items])

    # --- hladanie podobnych obrazkov: najprv kandidati podla hashu (kazdy s kazdym po blokoch)
    cand = []
    for k0 in range(0, N, 400):
        d = popcount64(H[k0:k0 + 400, None] ^ H[None, :])
        ii, jj = np.where(d <= DUP_BITS)
        for i, j in zip(ii + k0, jj):
            if i < j:
                cand.append((int(i), int(j), int(d[i - k0, j])))
    print("kandidatov na podobnost podla hashu:", len(cand))

    # ... potom sa potvrdi porovnanim pixelov (nahlady 32x32), s cache
    need = sorted({i for c in cand for i in c[:2]})
    tpath = out / "thumb_cache.npz"
    tcache = {}
    if tpath.exists():
        z = np.load(tpath, allow_pickle=False)
        tcache = {str(k): v for k, v in zip(z["paths"], z["data"])}
    todo_t = [(items[i]["rel"], str(src / items[i]["rel"])) for i in need if items[i]["rel"] not in tcache]
    print("nahladov treba spocitat:", len(todo_t))
    t1 = time.time()
    if todo_t:
        pool = Pool(max(1, os.cpu_count() or 2))
        try:
            for rel, v in pool.imap(_tjob, todo_t, chunksize=16):
                tcache[rel] = v
                if a.max_seconds and time.time() - t1 > a.max_seconds:
                    break
        finally:
            pool.terminate()
        keys = list(tcache)
        np.savez(tpath, paths=np.array(keys), data=np.stack([tcache[k] for k in keys]))
        if any(items[i]["rel"] not in tcache for i in need):
            print("cas vyprsal, spusti znova (pokracuje)")
            return

    uf = UF(N)
    cross_same = set()  # rovnaky obrazok v dvoch roznych triedach -> nejednoznacne
    same_pairs = []     # prakticky identicke obrazky v rovnakej triede
    confirmed = []      # potvrdene podobne dvojice v rovnakej triede
    for i, j, d in cand:
        mad = float(np.abs(tcache[items[i]["rel"]].astype(np.int16) - tcache[items[j]["rel"]].astype(np.int16)).mean())
        if cls_arr[i] == cls_arr[j]:
            if mad <= GROUP_MAD:
                uf.union(i, j)
                confirmed.append((i, j))
            if d <= SAME_BITS and mad <= SAME_MAD:
                same_pairs.append((i, j))
        elif d <= SAME_BITS and mad <= SAME_MAD:
            cross_same.add(i)
            cross_same.add(j)
    # skupiny podla nazvu (vlastne fotky jedneho predmetu)
    byname = defaultdict(list)
    for i, it in enumerate(items):
        g = own_group(it["cls"], it["fn"])
        if g:
            byname[g].append(i)
    for idx in byname.values():
        for i in idx[1:]:
            uf.union(idx[0], i)

    # --- nejednoznacne a duplicitne obrazky
    drop = {}
    for i in cross_same:
        drop[i] = "rovnaky_obrazok_v_dvoch_triedach"
    comp = defaultdict(list)
    for i in range(N):
        comp[uf.find(i)].append(i)
    same_of = defaultdict(set)
    for i, j in same_pairs:
        same_of[i].add(j)
        same_of[j].add(i)
    for idx in comp.values():
        kept = set()
        for i in sorted(idx, key=lambda x: items[x]["rel"]):
            if i in drop:
                continue
            if same_of[i] & kept:
                drop[i] = "duplikat"
            else:
                kept.add(i)
    for i, why in drop.items():
        vyradene.append((items[i]["cls"], items[i]["fn"], why))

    # --- delenie po triedach
    rnd = random.Random(SEED)
    split_of, gid_of = {}, {}
    per_class = defaultdict(lambda: defaultdict(list))
    for r, idx in comp.items():
        for i in idx:
            if i not in drop:
                per_class[items[i]["cls"]][r].append(i)
    status = {}
    for cls in sorted(per_class):
        groups = [(gid, idx) for gid, idx in per_class[cls].items()]
        n = sum(len(g[1]) for g in groups)
        if n < MIN_IMAGES:
            for _, idx in groups:
                for i in idx:
                    vyradene.append((cls, items[i]["fn"], "trieda_ma_malo_fotiek"))
            status[cls] = "VYRADENA (malo fotiek)"
            continue
        if len(groups) < MIN_GROUPS:
            res = {gid: "train" for gid, _ in groups}
            status[cls] = "BEZ TESTU (malo skupin)"
        else:
            res = assign_split(groups, rnd)
            status[cls] = "OK"
        for gid, idx in groups:
            for i in idx:
                split_of[i] = res[gid]
                gid_of[i] = f"{cls}_g{gid}"

    rows = []
    for i, s in split_of.items():
        it = items[i]
        parts = it["fn"].split("__")
        zdroj = parts[1] if len(parts) > 2 else "neznamy"
        rows.append((it["cls"], triedy[it["cls"]]["kategoria"], s, gid_of[i], zdroj, it["rel"]))
    rows.sort()
    with open(out / "split_v2.csv", "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f, delimiter=";")
        w.writerow(["trieda", "kategoria", "split", "skupina", "zdroj", "cesta"])
        w.writerows(rows)
    with open(out / "vyradene_v2.csv", "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f, delimiter=";")
        w.writerow(["trieda", "subor", "dovod"])
        w.writerows(sorted(vyradene))

    # --- kontrola unikov: potvrdena podobna dvojica nesmie mat jeden obrazok v train a druhy vo val/test
    leak = Counter()
    for i, j in confirmed:
        if i in split_of and j in split_of and split_of[i] != split_of[j]:
            parts = {split_of[i], split_of[j]}
            if "train" in parts:
                leak[(parts - {"train"}).pop()] += 1

    cnt = defaultdict(Counter)
    grp = defaultdict(set)
    srcs = Counter()
    for r in rows:
        cnt[r[0]][r[2]] += 1
        grp[r[0]].add(r[3])
        srcs[(r[4], r[2])] += 1
    lines = []
    tot = Counter()
    lines.append(f"{'trieda':28s} {'kateg.':16s} {'train':>6s} {'val':>5s} {'test':>5s} {'skup.':>6s}  stav")
    for cls in sorted(status):
        c = cnt[cls]
        tot.update(c)
        lines.append(f"{cls:28s} {triedy[cls]['kategoria']:16s} {c['train']:6d} {c['val']:5d} {c['test']:5d} {len(grp[cls]):6d}  {status[cls]}")
    lines.append("")
    lines.append(f"SPOLU: train {tot['train']}, val {tot['val']}, test {tot['test']}  (tried v modeli: {sum(1 for s in status.values() if not s.startswith('VYRADENA'))})")
    lines.append(f"vyradene: {Counter(v[2] for v in vyradene)}")
    lines.append(f"potvrdene podobne dvojice medzi train a val/test: val {leak['val']}, test {leak['test']}  (ma byt 0)")
    lines.append("zdroje a delenie: " + ", ".join(f"{k[0]}/{k[1]}={v}" for k, v in sorted(srcs.items())))
    big = sorted(((len(v), k) for k, v in comp.items()), reverse=True)[:3]
    lines.append(f"najvacsie skupiny (pocet obrazkov): {[b[0] for b in big]}")
    text = "\n".join(lines)
    (out / "suhrn_splitu_v2.txt").write_text(text, encoding="utf-8")
    print(text)


if __name__ == "__main__":
    main()
