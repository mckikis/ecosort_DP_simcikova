"""zbal_pre_colab.py - zbali len to, co treba na trenovanie, do jedneho zip suboru na nahratie do colabu.

v zipe bude:
    split_v2.csv, triedy.json
    obrazky/<trieda>/<subor>          (len fotky zo split_v2.csv, bez vyradenych duplikatov)
    hrube_kategorie/hrube_*/<subor>   (externy test, ak existuje)

pouzitie (z priecinka training):   python zbal_pre_colab.py
vystup: DIPLOMOVKA/ecosort_data.zip  (cca 0.8 GB, fotky su uz komprimovane, preto sa len ukladaju)
"""
import argparse
import csv
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--split", default=str(ROOT / "04_dataset" / "split_v2.csv"))
    ap.add_argument("--images", default=str(ROOT / "02_kandidati - PRETRIEDENE JA"))
    ap.add_argument("--triedy", default=str(HERE.parent / "public" / "data" / "triedy.json"))
    ap.add_argument("--out", default=str(ROOT / "ecosort_data.zip"))
    a = ap.parse_args()
    images = Path(a.images)
    with open(a.split, encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f, delimiter=";"))
    with zipfile.ZipFile(a.out, "w", zipfile.ZIP_STORED) as z:
        z.write(a.split, "split_v2.csv")
        z.write(a.triedy, "triedy.json")
        for k, r in enumerate(rows):
            z.write(images / r["cesta"], "obrazky/" + r["cesta"])
            if k % 2000 == 0:
                print(k, "/", len(rows))
        ext = images / "_hrube_kategorie"
        n = 0
        if ext.exists():
            for d in sorted(p for p in ext.iterdir() if p.is_dir()):
                for fl in sorted(d.iterdir()):
                    if fl.suffix.lower() in {".jpg", ".jpeg", ".png"}:
                        z.write(fl, f"hrube_kategorie/{d.name}/{fl.name}")
                        n += 1
    print(f"hotovo: {a.out} ({len(rows)} fotiek + {n} z externeho testu)")


if __name__ == "__main__":
    main()
