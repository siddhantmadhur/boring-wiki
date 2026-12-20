import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const extensionPath = path.join(rootDir, 'dist', 'chrome');
const reportPath = path.join(rootDir, 'monitor-report.json');

const TARGET_URLS = [
  'https://elderscrolls.fandom.com/wiki/Whiterun',
  'https://starwars.fandom.com/wiki/Luke_Skywalker',
  'https://wowpedia.fandom.com/wiki/Arthas_Menethil',
];

async function runMonitor() {
  if (!fs.existsSync(path.join(extensionPath, 'manifest.json'))) {
    throw new Error('dist/chrome/manifest.json not found. Run `npm run build` first.');
  }

  let playwright;
  try {
    playwright = await import('playwright');
  } catch {
    throw new Error('Playwright is required to run monitor-live.mjs (e.g. `npm install --no-save playwright`).');
  }

  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'boring-wiki-monitor-'));
  const results = [];

  const context = await playwright.chromium.launchPersistentContext(userDataDir, {
    headless: true,
    channel: 'chromium',
    viewport: { width: 1440, height: 900 },
    args: [
      `--disable-extensions-except=${extensionPath}`,
      `--load-extension=${extensionPath}`,
      '--no-sandbox',
    ],
  });

  try {
    for (const url of TARGET_URLS) {
      const page = await context.newPage();
      const entry = { url, status: 'ok', checks: {}, failures: [] };

      let confirmNag = null;
      page.on('dialog', async (dialog) => {
        confirmNag = dialog.message();
        await dialog.dismiss().catch(() => {});
      });

      try {
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
        await page.waitForTimeout(4500);

        const finalUrl = page.url();
        const title = await page.title();
        entry.finalUrl = finalUrl;
        entry.title = title;

        // Detect Cloudflare/anti-bot interstitials on CI datacenter IPs (not an extension bug)
        const isChallenge =
          /just a moment|attention required|verify you are human/i.test(title) ||
          (await page.locator('#challenge-running, #cf-challenge-running, .cf-turnstile').count()) > 0;

        if (isChallenge) {
          entry.status = 'bot_challenge';
          results.push(entry);
          await page.close();
          continue;
        }

        if (finalUrl.includes('error-report.com')) {
          entry.failures.push(`Redirected to anti-adblock wall: ${finalUrl}`);
        }

        if (confirmNag && /allow ads|ad\s*-?\s*block/i.test(confirmNag)) {
          entry.failures.push(`Anti-adblock native dialog fired: "${confirmNag}"`);
        }

        const metrics = await page.evaluate(() => {
          const html = document.documentElement;
          const header = document.querySelector('#ff-header');
          const articleHeader = document.querySelector('#ff-article-header');
          const toc = document.querySelector('#ff-toc-sidebar');
          const rightRail = document.querySelector('.page__right-rail, .right-rail-wrapper, aside.WikiaRail');

          const headerRect = header?.getBoundingClientRect() || null;
          const articleRect = articleHeader?.getBoundingClientRect() || null;
          const railRect = rightRail?.getBoundingClientRect() || null;
          const railVisible = Boolean(
            rightRail &&
              getComputedStyle(rightRail).display !== 'none' &&
              railRect &&
              railRect.width > 10 &&
              railRect.height > 10,
          );

          const bodyStyle = getComputedStyle(document.body);
          const doubleScrollbar =
            bodyStyle.overflowY === 'auto' || bodyStyle.overflowY === 'scroll';

          const stuckLazyImgs = Array.from(document.querySelectorAll('#mw-content-text img[data-src]')).filter(
            (img) => (img.getAttribute('src') || '').startsWith('data:image/gif'),
          ).length;

          return {
            active: html.getAttribute('data-fixfandom') === 'active',
            mounted: html.getAttribute('data-ff-mounted') === '1',
            hasHeader: Boolean(header && headerRect && headerRect.height > 20),
            hasArticleHeader: Boolean(articleHeader && articleRect && articleRect.height > 20),
            hasToc: Boolean(toc),
            topGapPx:
              headerRect && articleRect ? Math.round(articleRect.top - headerRect.bottom) : null,
            railVisible,
            doubleScrollbar,
            stuckLazyImgs,
          };
        });

        entry.checks = metrics;

        if (!metrics.active) entry.failures.push('data-fixfandom="active" not set on <html>');
        if (!metrics.mounted) entry.failures.push('Boring Wiki shell did not mount (data-ff-mounted != 1)');
        if (!metrics.hasHeader) entry.failures.push('#ff-header missing or zero height');
        if (!metrics.hasArticleHeader) entry.failures.push('#ff-article-header missing or zero height');
        if (metrics.topGapPx !== null && metrics.topGapPx > 180) {
          entry.failures.push(`Large top gap detected between header and article (${metrics.topGapPx}px)`);
        }
        if (metrics.railVisible) entry.failures.push('Fandom right rail is still visible');
        if (metrics.doubleScrollbar) entry.failures.push('Body overflowY creates a double scrollbar');
        if (metrics.stuckLazyImgs > 0) {
          entry.failures.push(`${metrics.stuckLazyImgs} lazy-loaded article image(s) stuck on placeholder GIF`);
        }

        if (entry.failures.length > 0) {
          entry.status = 'regression';
        }
      } catch (err) {
        entry.status = 'error';
        entry.failures.push(err instanceof Error ? err.message : String(err));
      }

      results.push(entry);
      await page.close();
    }
  } finally {
    await context.close();
    fs.rmSync(userDataDir, { recursive: true, force: true });
  }

  const regressions = results.filter((r) => r.status === 'regression');
  const summary = {
    timestamp: new Date().toISOString(),
    checked: results.length,
    ok: results.filter((r) => r.status === 'ok').length,
    botChallenges: results.filter((r) => r.status === 'bot_challenge').length,
    regressions: regressions.length,
    results,
  };

  fs.writeFileSync(reportPath, JSON.stringify(summary, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify(summary, null, 2));

  if (regressions.length > 0) {
    process.exitCode = 1;
  }
}

runMonitor().catch((err) => {
  console.error('[monitor-live] Fatal error:', err);
  process.exit(1);
});
