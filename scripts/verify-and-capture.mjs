import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

// Resolve Playwright either from global/npx cache or local install via dynamic import helper
async function loadPlaywright() {
  try {
    return await import("playwright");
  } catch {
    // Try resolving from npx playwright path
    const { execSync } = await import("node:child_process");
    const globalRoot = execSync("npm root -g", { encoding: "utf8" }).trim();
    const candidates = [
      path.join(globalRoot, "playwright", "index.mjs"),
      path.join(globalRoot, "playwright", "index.js"),
    ];
    for (const c of candidates) {
      if (fs.existsSync(c)) {
        return createRequire(import.meta.url)(c);
      }
    }
    throw new Error("Playwright modülü bulunamadı.");
  }
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Sunucu hazır olmadı: ${url}`);
}

async function main() {
  const port = 4177;
  const baseUrl = `http://127.0.0.1:${port}`;
  const artifactsDir = path.resolve(process.cwd(), ".playwright-artifacts");
  fs.mkdirSync(artifactsDir, { recursive: true });
  fs.mkdirSync(path.resolve(process.cwd(), "docs", "assets"), { recursive: true });

  console.log("1) Vite preview sunucusu başlatılıyor...");
  const viteBin = path.resolve(process.cwd(), "node_modules", "vite", "bin", "vite.js");
  const server = spawn(process.execPath, [viteBin, "preview", "--port", String(port), "--host", "127.0.0.1"], {
    stdio: "pipe",
  });

  const consoleErrors = [];
  const pageErrors = [];

  try {
    await waitForServer(baseUrl);
    console.log("✓ Sunucu hazır:", baseUrl);

    const pw = await loadPlaywright();
    let browser;
    for (const opts of [
      { headless: true },
      { headless: true, channel: "chrome" },
      { headless: true, channel: "msedge" },
    ]) {
      try {
        browser = await pw.chromium.launch(opts);
        break;
      } catch {
        // try next installed Chromium channel
      }
    }
    if (!browser) {
      throw new Error("Chromium/Chrome/Edge başlatılamadı.");
    }

    try {
      // --- DESKTOP CHECK (1440x900) ---
      console.log("2) Masaüstü (1440×900) doğrulama başlatılıyor...");
      const desktopCtx = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        acceptDownloads: true,
      });
      const page = await desktopCtx.newPage();

      page.on("console", (msg) => {
        if (msg.type() === "error") consoleErrors.push(`[desktop] ${msg.text()}`);
      });
      page.on("pageerror", (err) => {
        pageErrors.push(`[desktop] ${err.message}`);
      });

      await page.goto(baseUrl, { waitUntil: "networkidle" });
      await page.waitForTimeout(600);

      // Verify zero horizontal overflow on landing
      const landingOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      if (landingOverflow) throw new Error("Masaüstü tanıtım sayfasında yatay taşma tespit edildi!");

      // Verify JSON-LD structured data present and valid
      const jsonLdCount = await page.evaluate(() => {
        const scripts = Array.from(document.querySelectorAll('script[type="application/ld+json"]'));
        scripts.forEach((s) => JSON.parse(s.textContent || "{}"));
        return scripts.length;
      });
      if (jsonLdCount < 1) throw new Error("JSON-LD yapısal veri bulunamadı!");

      await page.screenshot({ path: path.join(artifactsDir, "desktop-landing.png"), fullPage: false });

      // Verify EN language toggle works cleanly on Landing & syncs <html lang="en">
      await page.getByRole("button", { name: /İngilizce diline geç/i }).click();
      await page.waitForTimeout(200);
      const htmlLangEn = await page.evaluate(() => document.documentElement.lang);
      const enHeading = await page.locator("h1").textContent();
      if (htmlLangEn !== "en" || !enHeading?.includes("Cinematic screen recorder")) {
        throw new Error(`EN dil geçişi doğrulanamadı: lang=${htmlLangEn}, h1=${enHeading}`);
      }
      await page.screenshot({ path: path.join(artifactsDir, "desktop-landing-en.png"), fullPage: false });
      // Switch back to TR for default Turkish flow check
      await page.getByRole("button", { name: /Switch language to Turkish/i }).click();
      await page.waitForTimeout(150);

      // Generate brand raster PNG assets (og-cover.png, favicon.png, icon-192.png, icon-512.png)
      await generateBrandPngAssets(browser);

      // Click "Hazır Demo ile Stüdyoyu Dene" -> Enter Studio Workspace
      await page.getByRole("button", { name: /Hazır Demo ile Stüdyoyu Dene/i }).click();
      await page.waitForTimeout(500);

      // Verify Canvas is rendered and has non-zero dimensions
      const canvasRect = await page.locator("canvas[aria-label='Sinematik ekran sahne monitörü']").boundingBox();
      if (!canvasRect || canvasRect.width < 300 || canvasRect.height < 180) {
        throw new Error("Stüdyo sahne tuvali doğru boyutlanmadı.");
      }

      // Test Inspector Tabs with CSS spring pill
      for (const tabName of ["Çerçeve", "Kamera", "Webcam", "Katman", "Zemin"]) {
        await page.getByRole("tab", { name: tabName }).click();
        await page.waitForTimeout(140);
      }

      // Test Aspect Ratio FLIP switcher
      await page.getByRole("tab", { name: "9:16" }).click();
      await page.waitForTimeout(250);
      await page.getByRole("tab", { name: "1:1" }).click();
      await page.waitForTimeout(250);
      await page.getByRole("tab", { name: "GIF 960" }).click();
      await page.waitForTimeout(250);
      await page.getByRole("tab", { name: "16:9" }).click();
      await page.waitForTimeout(250);

      // Test Theme Ripple Toggle (Light <-> Dark)
      const themeBtn = page.locator("button[aria-label*='temaya geç']").first();
      await themeBtn.click();
      await page.waitForTimeout(350);
      await page.screenshot({ path: path.join(artifactsDir, "desktop-studio-dark.png") });
      await themeBtn.click();
      await page.waitForTimeout(350);
      await page.screenshot({ path: path.join(artifactsDir, "desktop-studio-light.png") });

      // Test Adding a Zoom Block & Undo/Redo
      await page.getByRole("button", { name: /Zoom Bloğu/i }).click();
      await page.waitForTimeout(200);
      await page.getByRole("button", { name: /Geri al/i }).click();
      await page.waitForTimeout(150);

      // REAL END-TO-END 960x540 README demo.gif EXPORT via our own app's Export Modal!
      console.log("3) Uygulamanın yerleşik GIF89a motoruyla gerçek 960×540 docs/assets/demo.gif üretiliyor...");
      // Set speed to 2x so the 8s demo renders cleanly as a brisk 4.0s loop (~48 frames, compact & crisp!)
      await page.getByRole("button", { name: "2×", exact: true }).click();
      await page.waitForTimeout(150);
      await page.getByRole("button", { name: "Dışa Aktar" }).click();
      await page.waitForTimeout(200);

      const downloadPromise = page.waitForEvent("download", { timeout: 60000 });
      await page.getByRole("button", { name: /GitHub README demo\.gif/i }).click();
      const download = await downloadPromise;
      const demoGifPath = path.resolve(process.cwd(), "docs", "assets", "demo.gif");
      await download.saveAs(demoGifPath);

      const gifStat = fs.statSync(demoGifPath);
      const gifHead = fs.readFileSync(demoGifPath).subarray(0, 10);
      const sig = gifHead.subarray(0, 6).toString("ascii");
      const gifW = gifHead[6] | (gifHead[7] << 8);
      const gifH = gifHead[8] | (gifHead[9] << 8);
      console.log(
        `✓ Gerçek demo.gif üretildi: ${demoGifPath} (${sig}, ${gifW}×${gifH}, ${(gifStat.size / 1024).toFixed(1)} KB)`,
      );
      if (sig !== "GIF89a" || gifW !== 960 || gifH !== 540 || gifStat.size < 10000) {
        throw new Error(`Üretilen demo.gif geçersiz: ${sig} ${gifW}x${gifH} ${gifStat.size}B`);
      }

      await desktopCtx.close();

      // --- MOBILE CHECK (390x844) ---
      console.log("4) Mobil (390×844) doğrulama başlatılıyor...");
      const mobileCtx = await browser.newContext({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
      });
      const mPage = await mobileCtx.newPage();
      mPage.on("console", (msg) => {
        if (msg.type() === "error") consoleErrors.push(`[mobile] ${msg.text()}`);
      });
      mPage.on("pageerror", (err) => {
        pageErrors.push(`[mobile] ${err.message}`);
      });

      await mPage.goto(baseUrl, { waitUntil: "networkidle" });
      await mPage.waitForTimeout(500);

      const mobileLandingOverflow = await mPage.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      if (mobileLandingOverflow) {
        throw new Error("Mobil tanıtım sayfasında yatay taşma tespit edildi!");
      }
      await mPage.screenshot({ path: path.join(artifactsDir, "mobile-landing.png") });

      await mPage.getByRole("button", { name: /Hazır Demo ile Stüdyoyu Dene/i }).click();
      await mPage.waitForTimeout(500);
      const mobileStudioOverflow = await mPage.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      if (mobileStudioOverflow) {
        throw new Error("Mobil stüdyo arayüzünde yatay taşma tespit edildi!");
      }
      await mPage.screenshot({ path: path.join(artifactsDir, "mobile-studio.png") });

      await mobileCtx.close();
    } finally {
      await browser.close();
    }

    if (consoleErrors.length > 0 || pageErrors.length > 0) {
      console.error("KONSOL / SAYFA HATALARI:", { consoleErrors, pageErrors });
      process.exit(1);
    }

    console.log("✓ Masaüstü (1440×900) ve Mobil (390×844) Playwright doğrulaması SIFIR konsol hatasıyla geçti!");
  } finally {
    server.kill();
  }
}

async function generateBrandPngAssets(browser) {
  const brandDir = path.resolve(process.cwd(), "public", "brand");
  const svgFavicon = fs.readFileSync(path.join(brandDir, "favicon.svg"), "utf8");

  const page = await browser.newPage();
  try {
    // 1. Favicon & PWA icons (64, 192, 512)
    for (const [name, size] of [
      ["favicon.png", 64],
      ["icon-192.png", 192],
      ["icon-512.png", 512],
    ]) {
      await page.setViewportSize({ width: size, height: size });
      await page.setContent(
        `<html><body style="margin:0;background:transparent;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center">${svgFavicon.replace(
          "<svg ",
          `<svg width="${size}" height="${size}" `,
        )}</body></html>`,
      );
      await page.screenshot({ path: path.join(brandDir, name), omitBackground: true });
    }

    // 2. Social OpenGraph Cover (1200x630) using the exact uploaded BozkırEdu | KonPLR lockup
    const lockupB64 = fs.readFileSync(path.join(brandDir, "lockup-black.png")).toString("base64");
    await page.setViewportSize({ width: 1200, height: 630 });
    await page.setContent(`
      <html>
        <body style="margin:0;width:1200px;height:630px;background:#ffffff;color:#000000;font-family:system-ui,-apple-system,Segoe UI,sans-serif;display:flex;flex-direction:column;justify-content:space-between;padding:56px 64px;box-sizing:border-box;background-image:radial-gradient(rgba(0,0,0,0.08) 1px, transparent 1px);background-size:24px 24px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div style="display:flex;align-items:center;gap:18px;">
              <img src="data:image/png;base64,${lockupB64}" style="height:40px;width:auto;display:block;" />
              <span style="font-family:ui-monospace,monospace;font-size:15px;font-weight:700;border:1.5px solid #000;border-radius:8px;padding:6px 12px;">ekran.bozkiredu.org</span>
            </div>
            <div style="font-family:ui-monospace,monospace;font-size:14px;font-weight:700;background:#000;color:#fff;padding:8px 16px;border-radius:8px;">ÜCRETSİZ · FİLİGRANSIZ · PWA</div>
          </div>
          <div>
            <h1 style="margin:0;font-size:66px;line-height:1.06;letter-spacing:-0.035em;font-weight:800;max-width:960px;">
              Sinematik ekran kaydı ve README demo GIF stüdyosu.
            </h1>
            <p style="margin:22px 0 0;font-size:24px;color:#4a4a4a;max-width:860px;line-height:1.45;">
              %100 tarayıcı içi · Yay fizikli kamera zoom · Pencere çerçeveleri · 960×540 Median-Cut GIF ve 4K PNG kapak.
            </p>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;border-top:1.5px solid #dcdcdc;padding-top:22px;font-size:17px;color:#555;">
            <span>Geliştirici: <strong style="color:#000">Deniz Çınar Güven</strong> (BozkırAI / BozkırEdu)</span>
            <span style="font-family:ui-monospace,monospace;font-weight:700;color:#000;">MIT · SIFIR SUNUCU</span>
          </div>
        </body>
      </html>
    `);
    await page.screenshot({ path: path.join(brandDir, "og-cover.png") });
    console.log("✓ Marka PNG görselleri (favicon.png, icon-192.png, icon-512.png, og-cover.png) oluşturuldu.");
  } finally {
    await page.close();
  }
}

main().catch((err) => {
  console.error("DOĞRULAMA HATASI:", err);
  process.exit(1);
});
