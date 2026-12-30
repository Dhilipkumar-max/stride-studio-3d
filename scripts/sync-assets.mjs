/**
 * Copies the local asset pack in ./assest into ./public so Next.js can serve it.
 *
 *   node scripts/sync-assets.mjs
 *
 * The source folder is intentionally spelled `assest` (as supplied by the asset pack).
 * Do not rename it to `assets`; this script fails loudly if the expected folder is missing.
 */
import { cp, mkdir, readdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_DIR = path.join(ROOT, "assest");
const PUBLIC_DIR = path.join(ROOT, "public");
const CATEGORIES_SRC = path.join(SOURCE_DIR, "categories");
const PRODUCTS_SRC = path.join(SOURCE_DIR, "products");
const CATEGORIES_DEST = path.join(PUBLIC_DIR, "categories");
const PRODUCTS_DEST = path.join(PUBLIC_DIR, "products");

const EXPECTED_CATEGORIES = ["basketball.png", "lifestyle.png", "running.png", "skate.png", "training.png"];

async function exists(target) {
  try {
    await stat(target);
    return true;
  } catch {
    return false;
  }
}

if (!(await exists(SOURCE_DIR))) {
  if (await exists(path.join(ROOT, "assets"))) {
    throw new Error(
      "Found ./assets, but this project expects the asset pack in ./assest (the supplied spelling). Rename ./assets back to ./assest.",
    );
  }
  throw new Error("Missing ./assest asset pack. Expected ./assest/categories and ./assest/products.");
}

if (!(await exists(CATEGORIES_SRC)) || !(await exists(PRODUCTS_SRC))) {
  throw new Error("The ./assest folder must contain both categories/ and products/ subfolders.");
}

for (const file of EXPECTED_CATEGORIES) {
  if (!(await exists(path.join(CATEGORIES_SRC, file)))) {
    throw new Error(`Missing category banner: assest/categories/${file}`);
  }
}

const productSlugs = (await readdir(PRODUCTS_SRC, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

if (productSlugs.length === 0) {
  throw new Error("No product folders found in ./assest/products.");
}

for (const slug of productSlugs) {
  for (const required of ["product.json", "model.glb", "photos"]) {
    if (!(await exists(path.join(PRODUCTS_SRC, slug, required)))) {
      throw new Error(`Missing ${required} in assest/products/${slug}.`);
    }
  }
}

// Rebuild the synced public copies so stale legacy art never lingers.
await rm(CATEGORIES_DEST, { recursive: true, force: true });
await rm(PRODUCTS_DEST, { recursive: true, force: true });
await mkdir(CATEGORIES_DEST, { recursive: true });
await mkdir(PRODUCTS_DEST, { recursive: true });

for (const file of EXPECTED_CATEGORIES) {
  await cp(path.join(CATEGORIES_SRC, file), path.join(CATEGORIES_DEST, file));
}

for (const slug of productSlugs) {
  const src = path.join(PRODUCTS_SRC, slug);
  const dest = path.join(PRODUCTS_DEST, slug);
  await mkdir(dest, { recursive: true });
  await cp(path.join(src, "photos"), path.join(dest, "photos"), { recursive: true });
  await cp(path.join(src, "model.glb"), path.join(dest, "model.glb"));
  await cp(path.join(src, "product.json"), path.join(dest, "product.json"));
}

console.log(
  `[sync-assets] Synced ${EXPECTED_CATEGORIES.length} category banners and ${productSlugs.length} product folders from ./assest to ./public.`,
);
