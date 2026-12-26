Sem patri vlastny model (dotrenovany MobileNetV2):
  public/models/ecosort/model.json
  public/models/ecosort/group1-shard1ofN.bin   (vsetky subory group1-shard*.bin)
  public/models/ecosort/labels.json
Vytvori ich training/train_colab.py (postup: SUBORY MD/POSTUP_TRENOVANIA.md).
Ked tu subory su, appka ich nacita sama a pouzije spojeny "EcoSort model" (vlastny + predtrenovany MobileNetV2).
Kym tu nie su, appka pouziva len predtrenovany MobileNet (baseline).
