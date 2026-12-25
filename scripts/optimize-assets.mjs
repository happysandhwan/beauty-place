#!/usr/bin/env node
/**
 * Asset pipeline for /public.
 *
 *   npm run optimize:assets            convert new source photos in assets-src/ into web images in public/
 *   npm run optimize:assets -- --force re-encode every output, even ones that already exist
 *   npm run audit:assets               report sizes, budgets and unreferenced files in public/ (changes nothing)
 *   npm run audit:assets -- --strict   same, but exit 1 when a budget is exceeded (for CI)
 *
 * Originals live in assets-src/ (never served, never deleted). Outputs that already exist are left alone unless
 * --force is passed, so running this never changes an image the site already shows.
 * Uses sharp, which Next.js already installs for image optimisation: no extra dependency.
 * The 3D model is compressed by `npm run assets` (gltf-transform meshopt); this script only audits it.
 */
import { readdir, stat, readFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, relative, extname, basename, dirname, sep } from "node:path";

const ROOT = process.cwd(), PUBLIC = join(ROOT, "public"), SRC = join(ROOT, "assets-src");
const args = new Set(process.argv.slice(2)), AUDIT = args.has("--audit"), FORCE = args.has("--force"), STRICT = args.has("--strict");

/** source folder → output folder and encoding. Long edge capped at 2000px (the lookbook's largest display); next/image makes every smaller size on request. */
const JOBS = [
  { from: "images/nail-images", to: "images/looks", maxW: 2000, maxH: 2000, quality: 80, name: (f) => slug(basename(f, extname(f)).replace(/-\d+$/, "")) },
];
/** per-file budgets in KB for what is served from /public */
const BUDGET = [
  { test: (p) => p.startsWith("models/"), kb: 1024, label: "3D model" },
  { test: (p) => p.startsWith("textures/"), kb: 300, label: "texture" },
  { test: (p) => /\.(webp|avif|png|jpe?g)$/i.test(p), kb: 250, label: "image" },
];
const TOTAL_BUDGET_KB = 6 * 1024;

const slug = (s) => s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-");
const kb = (n) => (n / 1024).toFixed(1).padStart(8) + " KB";
async function* walk(dir) { if (!existsSync(dir)) return; for (const e of await readdir(dir, { withFileTypes: true })) { const p = join(dir, e.name); if (e.isDirectory()) yield* walk(p); else yield p; } }

async function loadSharp() {
  try { return (await import("sharp")).default; }
  catch { console.error("sharp is not installed. It normally comes with Next.js; run `npm install` (or `npm i -D sharp`) and try again."); process.exit(1); }
}

async function optimize() {
  const sharp = await loadSharp(); let made = 0, kept = 0, saved = 0;
  for (const job of JOBS) {
    const from = join(SRC, job.from), to = join(PUBLIC, job.to);
    if (!existsSync(from)) { console.log(`skip ${job.from}: no source folder`); continue; }
    await mkdir(to, { recursive: true });
    for await (const file of walk(from)) {
      if (!/\.(png|jpe?g|tiff?|webp)$/i.test(file)) continue;
      const out = join(to, job.name(file) + ".webp");
      if (existsSync(out) && !FORCE) { kept++; continue; }
      const before = (await stat(file)).size;
      const info = await sharp(file).rotate().resize({ width: job.maxW, height: job.maxH, fit: "inside", withoutEnlargement: true }).webp({ quality: job.quality, effort: 6, smartSubsample: true }).toFile(out);
      made++; saved += before - info.size;
      console.log(`${relative(ROOT, file)} → ${relative(ROOT, out)}  ${info.width}x${info.height}${kb(info.size)}`);
    }
  }
  console.log(`\n${made} written, ${kept} already present (use --force to re-encode)${made ? `, ${(saved / 1048576).toFixed(1)} MB smaller than the sources` : ""}.`);
}

async function audit() {
  // every string in the app's source that could point at a public file
  let code = "";
  for (const dir of ["app", "components", "lib", "data", "store"]) for await (const f of walk(join(ROOT, dir))) if (/\.(tsx?|css|mjs)$/.test(f)) code += await readFile(f, "utf8");
  const rows = [], issues = []; let total = 0;
  for await (const file of walk(PUBLIC)) {
    const rel = relative(PUBLIC, file).split(sep).join("/"), size = (await stat(file)).size; total += size;
    const b = BUDGET.find((x) => x.test(rel)), over = b && size / 1024 > b.kb;
    // looks are referenced by id through data/collections.ts, so match on the file's stem as well as its path
    const used = code.includes("/" + rel) || code.includes(basename(rel, extname(rel)));
    if (over) issues.push(`${rel}: ${b.label} over budget (${(size / 1024).toFixed(0)} KB > ${b.kb} KB)`);
    if (!used) issues.push(`${rel}: not referenced by the app (move the original to assets-src/ if it is a source file)`);
    if (/\.(png|jpe?g)$/i.test(rel) && size > 100 * 1024) issues.push(`${rel}: large ${extname(rel)}; serve WebP/AVIF instead`);
    rows.push([rel, size, over ? "OVER" : used ? "" : "unused"]);
  }
  rows.sort((a, b) => b[1] - a[1]);
  console.log("public/ assets, largest first\n");
  for (const [rel, size, flag] of rows) console.log(`${kb(size)}  ${flag.padEnd(6)}  ${rel}`);
  console.log(`\n${kb(total)}  total in public/ (budget ${TOTAL_BUDGET_KB / 1024} MB)`);
  if (total / 1024 > TOTAL_BUDGET_KB) issues.push(`public/ total over budget`);
  let src = 0; for await (const f of walk(SRC)) src += (await stat(f)).size;
  if (src) console.log(`${kb(src)}  originals kept in assets-src/ (not served)`);
  console.log(issues.length ? `\n${issues.length} issue(s):\n  - ${issues.join("\n  - ")}` : "\nNo issues: every file is referenced and within budget.");
  if (STRICT && issues.length) process.exit(1);
}

await (AUDIT ? audit() : optimize());
