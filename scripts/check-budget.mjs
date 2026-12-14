import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const DIST_DIR = path.resolve(process.cwd(), "dist");
const ASSETS_DIR = path.join(DIST_DIR, "assets");

const BUDGETS = {
  maxAppJsGzipKB: 120,
  maxTotalJsGzipKB: 260,
  maxCssGzipKB: 25,
};

if (!fs.existsSync(ASSETS_DIR)) {
  console.error("HATA: dist/assets bulunamadı. Önce `npm run build` çalıştırın.");
  process.exit(1);
}

const files = fs.readdirSync(ASSETS_DIR);
let totalJsGzip = 0;
let appJsGzip = 0;
let totalCssGzip = 0;

const report = [];

for (const file of files) {
  const fullPath = path.join(ASSETS_DIR, file);
  const stat = fs.statSync(fullPath);
  if (!stat.isFile()) continue;

  const content = fs.readFileSync(fullPath);
  const gzipBytes = zlib.gzipSync(content, { level: 9 }).length;
  const rawKB = (content.length / 1024).toFixed(1);
  const gzKB = (gzipBytes / 1024).toFixed(1);

  if (file.endsWith(".js")) {
    totalJsGzip += gzipBytes;
    if (file.startsWith("index-")) {
      appJsGzip += gzipBytes;
    }
    report.push(`  JS   ${file.padEnd(36)} raw=${rawKB.padStart(6)} KB  gzip=${gzKB.padStart(5)} KB`);
  } else if (file.endsWith(".css")) {
    totalCssGzip += gzipBytes;
    report.push(`  CSS  ${file.padEnd(36)} raw=${rawKB.padStart(6)} KB  gzip=${gzKB.padStart(5)} KB`);
  }
}

console.log("BozkırEdu Ekran Stüdyosu — Paket Boyutu Bütçe Raporu:");
for (const line of report) console.log(line);

const appJsKB = appJsGzip / 1024;
const totalJsKB = totalJsGzip / 1024;
const cssKB = totalCssGzip / 1024;

console.log(
  `\nÖzet (gzip): App JS=${appJsKB.toFixed(1)} KB (limit ${BUDGETS.maxAppJsGzipKB} KB) | Toplam JS=${totalJsKB.toFixed(1)} KB (limit ${BUDGETS.maxTotalJsGzipKB} KB) | CSS=${cssKB.toFixed(1)} KB (limit ${BUDGETS.maxCssGzipKB} KB)`,
);

const failures = [];
if (appJsKB > BUDGETS.maxAppJsGzipKB) {
  failures.push(`App JS gzip (${appJsKB.toFixed(1)} KB) > ${BUDGETS.maxAppJsGzipKB} KB`);
}
if (totalJsKB > BUDGETS.maxTotalJsGzipKB) {
  failures.push(`Toplam JS gzip (${totalJsKB.toFixed(1)} KB) > ${BUDGETS.maxTotalJsGzipKB} KB`);
}
if (cssKB > BUDGETS.maxCssGzipKB) {
  failures.push(`CSS gzip (${cssKB.toFixed(1)} KB) > ${BUDGETS.maxCssGzipKB} KB`);
}

if (failures.length > 0) {
  console.error("\nBÜTÇE AŞILDI:");
  for (const f of failures) console.error(" - " + f);
  process.exit(1);
}

console.log("✓ Tüm paket boyutu bütçeleri başarıyla geçti.");
