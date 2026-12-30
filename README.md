# Stride Studio 3D

A local, zero-env sneaker storefront for the **Kix** asset pack: browse 12 sneakers, filter by lane, colour and price, view real product photography, inspect the 3D GLB model, and recolor named mesh zones in the browser.

No login, database, payment provider or third-party analytics keys are required. Cart, saved designs and demo order receipts are stored in `localStorage`.

## Asset pack (`./assest`)

The source assets live in **`./assest`** — yes, spelled `assest`, matching the supplied pack. Keep that spelling; the sync script checks for it and errors if it finds `./assets` instead.

```text
assest/
  categories/                 # 5 category banners (basketball, lifestyle, running, skate, training)
  products/<slug>/
    product.json              # catalogue metadata, variants, zones, mesh map, presets
    model.glb                 # meshopt-compressed GLB with named tripo_part_N meshes
    photos/*.png              # colourway product photography
```

Run the sync step whenever the pack changes:

```bash
npm run sync:assets
```

It copies the pack into `public/categories/` and `public/products/<slug>/{photos,model.glb,product.json}` and removes stale synced files. `npm run dev` and `npm run build` also run the sync automatically (`predev` / `prebuild`).

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Checks

```bash
npm run lint
npx tsc --noEmit
npm run build
```
