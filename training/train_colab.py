"""train_colab.py - dotrenovanie MobileNetV2 na odpad (transfer learning).

cita split z priprava_splitu.py (split_v2.csv), nie z priecinkov train/val/test.
vystup: model.json + group1-shard*.bin + labels.json  ->  public/models/ecosort/

priklad (colab, po nahrati dat, pozri SUBORY MD/POSTUP_TRENOVANIA.md):
    python train_colab.py --split data/split_v2.csv --images data/obrazky \
        --triedy data/triedy.json --extern data/hrube_kategorie --out vystup

lokalne na pc (ak mas tensorflow):
    python train_colab.py            (vsetky cesty sa predvyplnia podla priecinka DIPLOMOVKA)
"""
import argparse
import csv
import json
import os
import sys
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path

# keras 2 (legacy) je potrebny, aby tfjs konvertor nacital model; musi byt nastavene pred importom tensorflow
os.environ.setdefault("TF_USE_LEGACY_KERAS", "1")

import numpy as np
import tensorflow as tf

IMG = (224, 224)
BATCH = 32
SEED = 42
HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]

# hrube kategorie z trashnetu -> kategoria v appke (vyhodnotenie na urovni kategorie)
EXTERN_MAP = {
    "hrube_karton": "PAPIER",
    "hrube_papier": "PAPIER",
    "hrube_plast": "PLAST",
    "hrube_kov": "KOV",
    "hrube_sklo": "SKLO",
    "hrube_zmesovy": "ZMESOVY",
}


def export_tfjs(h5_path: Path, out_dir: Path, shard_bytes: int = 4 * 1024 * 1024) -> None:
    """ulozi keras model (.h5) vo formate tensorflow.js (model.json + group1-shard*.bin).

    robi to iste ako tensorflowjs_converter, ale bez jeho zavislosti, ktore sa s novymi verziami
    tensorflow / numpy casto rozbiju (np.object, tf.estimator). cita len h5 subor.
    """
    import h5py

    def text(x):
        return x.decode("utf-8") if isinstance(x, bytes) else str(x)

    def leaf_weights(group):
        # rekurzivne: listy maju atribut weight_names, vyssie urovne su len priecinky
        if "weight_names" in group.attrs:
            names = [text(n) for n in group.attrs["weight_names"].tolist()]
            return [(n[:-2] if n.endswith(":0") else n, np.array(group[n], dtype=np.float32)) for n in names]
        res = []
        for k in group.keys():
            res += leaf_weights(group[k])
        return res

    with h5py.File(h5_path, "r") as f:
        topology = {
            "keras_version": text(f.attrs["keras_version"]),
            "backend": text(f.attrs["backend"]),
            "model_config": json.loads(text(f.attrs["model_config"])),
        }
        weights = []
        for layer in f["model_weights"]:
            weights += leaf_weights(f["model_weights"][layer])
    blob = b"".join(w.astype("<f4").tobytes() for _, w in weights)
    n = max(1, -(-len(blob) // shard_bytes))
    paths = []
    for i in range(n):
        name = f"group1-shard{i + 1}of{n}.bin"
        (out_dir / name).write_bytes(blob[i * shard_bytes:(i + 1) * shard_bytes])
        paths.append(name)
    model_json = {
        "format": "layers-model",
        "generatedBy": f"keras v{topology['keras_version']}",
        "convertedBy": "EcoSort export_tfjs",
        "modelTopology": topology,
        "weightsManifest": [{
            "paths": paths,
            "weights": [{"name": nm, "shape": list(w.shape), "dtype": "float32"} for nm, w in weights],
        }],
    }
    (out_dir / "model.json").write_text(json.dumps(model_json), encoding="utf-8")


def read_split(path: Path, images: Path):
    rows = defaultdict(list)
    with open(path, encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f, delimiter=";"):
            rows[r["split"]].append((str(images / r["cesta"]), r["trieda"]))
    return rows


def decode(path):
    raw = tf.io.read_file(path)
    img = tf.io.decode_image(raw, channels=3, expand_animations=False)
    img.set_shape([None, None, 3])
    # rovnako ako v appke: obrazok sa roztiahne na 224x224 (bez orezania), hodnoty ostanu 0..255
    return tf.image.resize(img, IMG)


def make_ds(paths, labels, n_classes, training):
    ds = tf.data.Dataset.from_tensor_slices((paths, labels))
    if training:
        ds = ds.shuffle(len(paths), seed=SEED, reshuffle_each_iteration=True)
    ds = ds.map(lambda p, y: (decode(p), tf.one_hot(y, n_classes)), num_parallel_calls=tf.data.AUTOTUNE)
    return ds


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--split", default=str(ROOT / "04_dataset" / "split_v2.csv"))
    ap.add_argument("--images", default=str(ROOT / "02_kandidati - PRETRIEDENE JA"))
    ap.add_argument("--triedy", default=str(HERE.parent / "public" / "data" / "triedy.json"))
    ap.add_argument("--extern", default=str(ROOT / "02_kandidati - PRETRIEDENE JA" / "_hrube_kategorie"))
    ap.add_argument("--out", default=str(HERE / "vystup"))
    ap.add_argument("--head_epochs", type=int, default=12)
    ap.add_argument("--finetune_epochs", type=int, default=12)
    ap.add_argument("--unfreeze", type=int, default=40, help="kolko poslednych vrstiev mobilenetu sa dotrenuje")
    ap.add_argument("--no_export", action="store_true", help="netransformovat do tfjs (len report)")
    ap.add_argument("--no_pretrained", action="store_true", help="len na skusku skriptu, bez vah z imagenetu")
    args = ap.parse_args()
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    tf.keras.utils.set_random_seed(SEED)

    triedy = json.load(open(args.triedy, encoding="utf-8"))
    rows = read_split(Path(args.split), Path(args.images))
    classes = sorted({c for _, c in rows["train"]})
    missing = [c for c in classes if c not in triedy]
    if missing:
        sys.exit(f"triedy chybaju v triedy.json (appka by ich nevedela priradit ku kategorii): {missing}")
    idx = {c: i for i, c in enumerate(classes)}
    cats = [triedy[c]["kategoria"] for c in classes]
    cat_names = sorted(set(cats))
    print(f"tried: {len(classes)}, train {len(rows['train'])}, val {len(rows['val'])}, test {len(rows['test'])}")

    def arrays(part):
        data = [(p, idx[c]) for p, c in rows[part] if c in idx]
        return [d[0] for d in data], np.array([d[1] for d in data], dtype=np.int32)

    p_tr, y_tr = arrays("train")
    p_va, y_va = arrays("val")
    p_te, y_te = arrays("test")
    K = len(classes)

    # vahy tried: mensie triedy dostanu vyssiu vahu (odmocnina z pomeru, aby to nebolo prehnane)
    cnt = np.bincount(y_tr, minlength=K).astype(np.float64)
    cw = {i: float((len(y_tr) / (K * cnt[i])) ** 0.5) for i in range(K)}

    train = make_ds(p_tr, y_tr, K, True)
    val = make_ds(p_va, y_va, K, False).batch(BATCH).prefetch(tf.data.AUTOTUNE)
    test = make_ds(p_te, y_te, K, False).batch(BATCH).prefetch(tf.data.AUTOTUNE)

    # augmentacia je mimo modelu (tfjs konvertor nepodporuje augmentacne vrstvy) a len pri trenovani
    augment = tf.keras.Sequential([
        tf.keras.layers.RandomFlip("horizontal"),
        tf.keras.layers.RandomRotation(0.08),
        tf.keras.layers.RandomZoom(0.15),
        tf.keras.layers.RandomContrast(0.2),
    ])
    train_aug = (
        train.map(lambda x, y: (augment(x, training=True), y), num_parallel_calls=tf.data.AUTOTUNE)
        .batch(BATCH)
        .prefetch(tf.data.AUTOTUNE)
    )

    base = tf.keras.applications.MobileNetV2(input_shape=IMG + (3,), include_top=False, weights=None if args.no_pretrained else "imagenet")
    base.trainable = False
    inputs = tf.keras.Input(shape=IMG + (3,))
    # normalizacia 0..255 -> -1..1 je v modeli, v appke teda davame surove pixely
    x = tf.keras.layers.Rescaling(1.0 / 127.5, offset=-1)(inputs)
    x = base(x, training=False)
    x = tf.keras.layers.GlobalAveragePooling2D()(x)
    x = tf.keras.layers.Dropout(0.3)(x)
    outputs = tf.keras.layers.Dense(K, activation="softmax")(x)
    model = tf.keras.Model(inputs, outputs)

    loss = tf.keras.losses.CategoricalCrossentropy(label_smoothing=0.1)
    cb = [tf.keras.callbacks.EarlyStopping(monitor="val_accuracy", patience=4, restore_best_weights=True)]

    # faza 1: iba nova hlava
    model.compile(optimizer=tf.keras.optimizers.Adam(1e-3), loss=loss, metrics=["accuracy"])
    h1 = model.fit(train_aug, validation_data=val, epochs=args.head_epochs, callbacks=cb, class_weight=cw)

    # faza 2: dotrenovanie poslednych vrstiev s malym learning rate
    base.trainable = True
    for layer in base.layers[:-args.unfreeze]:
        layer.trainable = False
    model.compile(optimizer=tf.keras.optimizers.Adam(1e-5), loss=loss, metrics=["accuracy"])
    h2 = model.fit(train_aug, validation_data=val, epochs=args.finetune_epochs, callbacks=cb, class_weight=cw)

    # ---- vyhodnotenie na test sete (fotky, ktore model pocas trenovania nevidel)
    probs = model.predict(test, verbose=0)
    pred = probs.argmax(axis=1)
    acc = float((pred == y_te).mean())
    M = np.zeros((K, len(cat_names)), dtype=np.float32)
    for i, c in enumerate(cats):
        M[i, cat_names.index(c)] = 1
    cat_true = np.array([cat_names.index(cats[i]) for i in y_te])
    cat_pred = (probs @ M).argmax(axis=1)
    cat_acc = float((cat_true == cat_pred).mean())

    from sklearn.metrics import classification_report, confusion_matrix, f1_score

    macro_f1 = float(f1_score(y_te, pred, average="macro", labels=list(range(K)), zero_division=0))
    present = sorted(set(y_te.tolist()) | set(pred.tolist()))
    rep = classification_report(y_te, pred, labels=present, target_names=[classes[i] for i in present], digits=3, zero_division=0)
    rep_cat = classification_report(cat_true, cat_pred, labels=list(range(len(cat_names))), target_names=cat_names, digits=3, zero_division=0)
    cm = confusion_matrix(y_te, pred, labels=list(range(K)))
    pairs = sorted(((int(cm[i, j]), classes[i], classes[j]) for i in range(K) for j in range(K) if i != j and cm[i, j] > 0), reverse=True)[:12]

    text = f"TEST (n={len(y_te)}): presnost na urovni triedy {acc:.4f}, na urovni kategorie {cat_acc:.4f}, macro-F1 {macro_f1:.4f}\n\n"
    text += "== triedy ==\n" + rep + "\n== kategorie (sucet pravdepodobnosti tried v kategorii) ==\n" + rep_cat
    text += "\nNajcastejsie zameny (pocet, pravda -> predikcia):\n" + "\n".join(f"  {n:3d}  {a} -> {b}" for n, a, b in pairs) + "\n"

    ext = {}
    if args.extern and Path(args.extern).exists():
        ep, ey = [], []
        for d, cat in EXTERN_MAP.items():
            for f in sorted((Path(args.extern) / d).glob("*")):
                if f.suffix.lower() in {".jpg", ".jpeg", ".png"} and cat in cat_names:
                    ep.append(str(f))
                    ey.append(cat_names.index(cat))
        if ep:
            ds = make_ds(ep, np.zeros(len(ep), dtype=np.int32), K, False).batch(BATCH).prefetch(tf.data.AUTOTUNE)
            pe = model.predict(ds, verbose=0)
            ey = np.array(ey)
            ext_acc = float(((pe @ M).argmax(axis=1) == ey).mean())
            ext = {"n": len(ey), "presnost_kategorie": round(ext_acc, 4)}
            text += f"\nEXTERNY TEST (TrashNet, hrube kategorie, n={len(ey)}): presnost na urovni kategorie {ext_acc:.4f}\n"
    print(text)
    (out / "training_report.txt").write_text(text, encoding="utf-8")
    np.savetxt(out / "confusion_matrix.csv", cm, fmt="%d", delimiter=";", header=";".join(classes), comments="")
    json.dump(classes, open(out / "labels.json", "w", encoding="utf-8"), ensure_ascii=False)
    metr = {
        "datum": datetime.now().isoformat(timespec="seconds"),
        "tried": K, "train": len(y_tr), "val": len(y_va), "test": len(y_te),
        "presnost_trieda": round(acc, 4), "presnost_kategoria": round(cat_acc, 4), "macro_f1": round(macro_f1, 4),
        "extern": ext, "epochy_hlava": len(h1.history["loss"]), "epochy_finetune": len(h2.history["loss"]),
        "nastavenia": {"batch": BATCH, "unfreeze": args.unfreeze, "seed": SEED, "label_smoothing": 0.1},
    }
    json.dump(metr, open(out / "metriky.json", "w", encoding="utf-8"), ensure_ascii=False, indent=2)

    if args.no_export:
        return
    h5 = out / "model.h5"
    model.save(h5)
    export_tfjs(h5, out)
    h5.unlink()
    print("hotovo. skopiruj model.json, group1-shard*.bin a labels.json do public/models/ecosort/")


if __name__ == "__main__":
    main()
