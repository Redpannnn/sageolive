/**
 * ─────────────────────────────────────────────────────────────────────────
 *  prepare-pages.mjs — Post-build OpenNext → Cloudflare PAGES
 * ─────────────────────────────────────────────────────────────────────────
 *  Dipanggil SETELAH `opennextjs-cloudflare build --skipWranglerConfigCheck`.
 *
 *  Yang dilakukan:
 *   1. Bundle `.open-next/worker.js` + SELURUH sub-folder OpenNext yang
 *      di-refer (cloudflare/, middleware/, server-functions/, .build/)
 *      menjadi SATU file mandiri: `.open-next/assets/_worker.js`
 *      (Pages advanced mode mensyaratkan _worker.js single-file).
 *   2. Generate `.open-next/assets/_routes.json`:
 *      - include  : /*              → semua request masuk ke _worker.js
 *      - exclude  : /_next/static/* → aset statis dilayani langsung CDN
 *        (+ prefix file publik lain: fonts, music, assets, logo, robots).
 *   3. Hapus artefak yang tidak perlu dari folder assets agar upload bersih.
 *
 *  CATATAN PENTING: `nodejs_compat` TIDAK bisa diaktifkan lewat file —
 *  aktifkan di Dashboard → Pages project → Settings → Functions →
 *  Compatibility flags → tambahkan `nodejs_compat` (Production & Preview).
 * ─────────────────────────────────────────────────────────────────────────
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const OPEN_NEXT = path.join(ROOT, ".open-next");
const ASSETS = path.join(OPEN_NEXT, "assets");
const WORKER_ENTRY = path.join(OPEN_NEXT, "worker.js");
const OUT_WORKER = path.join(ASSETS, "_worker.js");
const OUT_ROUTES = path.join(ASSETS, "_routes.json");

function die(msg) {
  console.error(`\n❌ [prepare-pages] ${msg}`);
  process.exit(1);
}

function log(msg) {
  console.log(`[prepare-pages] ${msg}`);
}

// ─────────────────────────────────────────────────────────────
// 0. Validasi hasil build opennextjs-cloudflare
// ─────────────────────────────────────────────────────────────
if (!fs.existsSync(WORKER_ENTRY)) {
  die(
    `Tidak menemukan ${path.relative(ROOT, WORKER_ENTRY)}. ` +
      `Jalankan "opennextjs-cloudflare build --skipWranglerConfigCheck" dulu.`
  );
}
if (!fs.existsSync(ASSETS)) {
  die(`Tidak menemukan folder ${path.relative(ROOT, ASSETS)}.`);
}

// ─────────────────────────────────────────────────────────────
// 1. Bundle worker.js + seluruh sub-folder OpenNext → _worker.js
//    (single-file, ESM, node:* builtins tetap external utk nodejs_compat)
// ─────────────────────────────────────────────────────────────
log("Bundling _worker.js dari .open-next/worker.js + sub-folder OpenNext…");

// Re-export Durable Objects (DOQueueHandler, DOShardedTagCache,
// BucketCachePurge) hanya relevan untuk mode Workers — di Pages advanced
// mode hanya `export default { fetch }` yang dipakai. Line ini meng-import
// "cloudflare:workers" yang menarik kode DO + bikin esbuild gagal, jadi
// di-strip dari entry sebelum bundle.
const workerSource = fs.readFileSync(WORKER_ENTRY, "utf8");
const stripped = workerSource
  .split("\n")
  .filter((line) => !/export\s*\{[^}]*\}\s*from\s*["']\.\/\.build\/durable-objects\//.test(line))
  .join("\n");

// Patch resolver "external module" milik runtime Turbopack di handler.mjs.
// Next 16 (Turbopack) membuat DUA instance runtime; runtime route API tidak
// punya case resolver untuk @libsql/client sehingga jatuh ke `import(id)`
// yang gagal di workerd ("Module not found"). Kedua branch default dipatch
// agar cek dulu registry global yang diisi module @libsql/client/web
// (varian fetch, kompatibel workerd) yang di-bundle lewat import di bawah.
const HANDLER_MJS = path.join(OPEN_NEXT, "server-functions", "default", "handler.mjs");
const REGISTRY_EXPR =
  "raw=await (globalThis.__opennextExternalModules&&" +
  "Object.entries(globalThis.__opennextExternalModules).find(([k])=>id.startsWith(k))?.[1]||" +
  "import(id))";
let handlerSrc = fs.readFileSync(HANDLER_MJS, "utf8");
let resolverPatches = 0;
if (handlerSrc.includes("default:raw=await import(id)")) {
  handlerSrc = handlerSrc.replace(
    "default:raw=await import(id)",
    `default:${REGISTRY_EXPR}`
  );
  resolverPatches++;
}
if (handlerSrc.includes("throw_exports)):raw=await import(id)")) {
  handlerSrc = handlerSrc.replace(
    "throw_exports)):raw=await import(id)",
    `throw_exports)):${REGISTRY_EXPR}`
  );
  resolverPatches++;
}
if (resolverPatches < 2) {
  die(
    `Patch resolver external module hanya kena ${resolverPatches}/2 titik. ` +
      `Format output OpenNext mungkin berubah — periksa handler.mjs secara manual.`
  );
}
fs.writeFileSync(HANDLER_MJS, handlerSrc);
log(`handler.mjs dipatch: ${resolverPatches}/2 resolver external module → registry global.`);

// Import varian WEB @libsql/client (pure fetch, tanpa native) dan daftarkan
// ke registry global di atas — dievaluasi paling awal di _worker.js.
const pagesEntry = path.join(OPEN_NEXT, "_pages-entry.mjs");
const entryWithRegistry =
  [
    `import * as __opennextLibsqlWeb from "@libsql/client/web";`,
    `globalThis.__opennextExternalModules = Object.assign(globalThis.__opennextExternalModules || {}, { "@libsql/client-": __opennextLibsqlWeb });`,
    "",
  ].join("\n") + stripped;
fs.writeFileSync(pagesEntry, entryWithRegistry);
log("Re-export Durable Objects di-strip dari entry (tidak dipakai di Pages).");

// Bare node builtins → dipaksa pakai prefix "node:" agar resolved
// oleh runtime workerd dengan flag nodejs_compat.
const BARE_NODE_BUILTINS = [
  "async_hooks", "buffer", "child_process", "cluster", "crypto", "dgram",
  "dns", "events", "fs", "http", "http2", "https", "module", "net", "os",
  "path", "perf_hooks", "process", "querystring", "readline", "repl",
  "stream", "string_decoder", "sys", "timers", "tls", "tty", "url", "util",
  "v8", "vm", "worker_threads", "zlib",
];
const aliasArgs = BARE_NODE_BUILTINS.flatMap((m) => [
  `--alias:${m}=node:${m}`,
]);

const esbuildBin = path.join(ROOT, "node_modules", ".bin", "esbuild");

// Polyfill `require` global untuk runtime workerd (Pages tidak punya global
// require di ESM). Bundle OpenNext memakai shim __require yang memanggil
// require("node:*") — dengan nodejs_compat, createRequire bisa resolve
// node builtins. Tanpa ini muncul: Dynamic require of "node:fs" is not supported.
const requirePolyfillBanner = [
  "import { createRequire as __createRequirePolyfill } from 'node:module';",
  "if (typeof globalThis.require === 'undefined') {",
  "  globalThis.require = __createRequirePolyfill('file:///_worker.js');",
  "}",
].join("\n");

const esbuildResult = spawnSync(
  esbuildBin,
  [
    pagesEntry,
    "--bundle",
    "--format=esm",
    "--platform=neutral",
    "--target=es2022",
    "--minify",
    "--legal-comments=none",
    "--keep-names",
    "--loader:.wasm=file",
    `--banner:js=${requirePolyfillBanner}`,
    "--external:node:*",      // nodejs_compat di workerd yang resolve saat runtime
    "--external:cloudflare:*", // modul internal workerd, jangan di-bundle
    ...aliasArgs,
    `--outfile=${OUT_WORKER}`,
  ],
  { stdio: "inherit" }
);
if (esbuildResult.status !== 0) {
  die("esbuild gagal bundling _worker.js (lihat error di atas).");
}

const sizeMB = (fs.statSync(OUT_WORKER).size / (1024 * 1024)).toFixed(2);
log(`_worker.js selesai (${sizeMB} MB)`);

// ─────────────────────────────────────────────────────────────
// 2. Generate _routes.json (exclude /_next/static/* + file publik)
// ─────────────────────────────────────────────────────────────
const routes = {
  version: 1,
  include: ["/*"],
  exclude: [
    "/_next/static/*", // aset build Next.js → langsung CDN
    "/fonts/*",        // file publik di public/fonts
    "/music/*",        // file publik di public/music
    "/assets/*",       // file publik di public/assets
    "/logo.svg",
    "/robots.txt",
    "/favicon.ico",
  ],
};
fs.writeFileSync(OUT_ROUTES, JSON.stringify(routes, null, 2));
log(`_routes.json ditulis: exclude ${routes.exclude.join(", ")}`);

// ─────────────────────────────────────────────────────────────
// 3. Bersihkan artefak non-aset di dalam folder assets (kalau ada)
// ─────────────────────────────────────────────────────────────
const junkNames = new Set([".open-next", "server-functions", "middleware", "cloudflare-templates"]);
for (const name of fs.readdirSync(ASSETS)) {
  if (junkNames.has(name)) {
    fs.rmSync(path.join(ASSETS, name), { recursive: true, force: true });
    log(`Dihapus dari assets: ${name}/`);
  }
}

// ─────────────────────────────────────────────────────────────
// 4. Ringkasan verifikasi
// ─────────────────────────────────────────────────────────────
const entries = fs.readdirSync(ASSETS);
log(`Isi .open-next/assets (output dir Pages): ${entries.slice(0, 12).join(", ")}${entries.length > 12 ? " …" : ""}`);
console.log(`
──────────────────────────────────────────────────────────────
✅ Siap deploy ke Cloudflare PAGES (bukan Workers):
   • Build command  : opennextjs-cloudflare build --skipWranglerConfigCheck
                      && node scripts/prepare-pages.mjs
   • Output dir     : .open-next/assets
   • WAJIB di dashboard Pages:
     Settings → Functions → Compatibility flags → "nodejs_compat"
     (untuk Production dan Preview), lalu set env:
     DATABASE_URL (libsql://…), DATABASE_AUTH_TOKEN, NEXTAUTH_SECRET.
──────────────────────────────────────────────────────────────
`);
