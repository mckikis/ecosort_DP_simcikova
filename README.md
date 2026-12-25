# EcoSort 

Mobilná aplikácia pre inteligentnú klasifikáciu odpadu a lokalizáciu zberných miest v Bratislave.
Súčasť diplomovej práce, Ekonomická univerzita v Bratislave, FHI.

Dostupná na: https://mckikis.github.io/ecosort_DP_simcikova/

Funkcie: rozpoznanie odpadu z fotky (TensorFlow.js),
OCR textu z obalu (tesseract.js), najbližšie zberné miesto (poloha + Haversine), test presnosti s metrikami.


## Štruktúra
- `src/ai/` – klasifikátory, mapovanie tried, OCR a rozpoznanie recyklačných symbolov, pipeline
- `src/lib/` – slovník, verdikt, poloha, história (Dexie), Supabase (fotky)
- `src/data/` – návody na triedenie, konfigurácia mapy, geo pomocné funkcie
- `src/eval/` – metriky testu presnosti
- `src/ui/` – obrazovky (domov, scan, mapa, info, úvodné obrazovky)
- `public/data/` – slovník (polozky.json), kategórie, triedy modelu, typy zberných miest, preklady
- `public/recycleSymbols/` – obrázky recyklačných symbolov
- `public/models/ecosort/` – vlastný dotrénovaný model

## Spustenie
```
npm install
npm run dev
npm test
```
Databáza fotiek a mapa: pozri `SUPABASE_NAVOD.md`.
