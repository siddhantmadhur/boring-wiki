import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildAll, normalizeVersion } from '../scripts/build.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

const VALID_RESOURCE_TYPES = new Set([
  'main_frame',
  'sub_frame',
  'stylesheet',
  'script',
  'image',
  'font',
  'object',
  'xmlhttprequest',
  'ping',
  'csp_report',
  'media',
  'websocket',
  'webtransport',
  'webbundle',
  'other',
]);

test('build produces valid Chrome and Firefox MV3 bundles', () => {
  buildAll({ shouldPackage: false });

  const chromeManifest = JSON.parse(fs.readFileSync(path.join(distDir, 'chrome/manifest.json'), 'utf8'));
  const firefoxManifest = JSON.parse(fs.readFileSync(path.join(distDir, 'firefox/manifest.json'), 'utf8'));

  // Chrome MV3 assertions (minimal permissions: storage + declarativeNetRequest only)
  assert.equal(chromeManifest.manifest_version, 3);
  assert.equal(chromeManifest.name, 'Boring Wiki');
  assert.ok(chromeManifest.description.length <= 132, 'Chrome Web Store caps description at 132 chars');
  assert.equal(chromeManifest.author, 'Siddhant Madhur');
  assert.equal(chromeManifest.homepage_url, 'https://smadhur.dev');
  assert.equal(chromeManifest.background.service_worker, 'background.js');
  assert.equal(chromeManifest.background.scripts, undefined);
  assert.equal(chromeManifest.browser_specific_settings, undefined);
  assert.deepEqual(chromeManifest.permissions, ['storage', 'declarativeNetRequest']);
  assert.equal(chromeManifest.host_permissions, undefined);

  // Firefox MV3 assertions
  assert.equal(firefoxManifest.manifest_version, 3);
  assert.equal(firefoxManifest.name, 'Boring Wiki');
  assert.equal(firefoxManifest.homepage_url, 'https://smadhur.dev');
  assert.deepEqual(firefoxManifest.permissions, ['storage', 'declarativeNetRequest']);
  assert.equal(firefoxManifest.host_permissions, undefined);
  assert.deepEqual(firefoxManifest.background.scripts, [
    'shared/compat.js',
    'shared/state.js',
    'background.js',
  ]);
  assert.equal(firefoxManifest.background.service_worker, undefined);
  assert.equal(firefoxManifest.browser_specific_settings.gecko.id, 'boring-wiki@smadhur.dev');
  assert.equal(firefoxManifest.browser_specific_settings.gecko.strict_min_version, '140.0');
  assert.equal(firefoxManifest.browser_specific_settings.gecko_android.strict_min_version, '142.0');
  assert.deepEqual(firefoxManifest.browser_specific_settings.gecko.data_collection_permissions, {
    required: ['none'],
  });

  // Content scripts run at document_start to prevent FOUC (ISOLATED + MAIN dialog guard)
  for (const manifest of [chromeManifest, firefoxManifest]) {
    assert.equal(manifest.content_scripts.length, 2);
    assert.equal(manifest.content_scripts[0].run_at, 'document_start');
    assert.ok(manifest.content_scripts[0].css.includes('content/styles/strip.css'));
    assert.ok(manifest.content_scripts[0].css.includes('content/styles/wikipedia.css'));
    assert.equal(manifest.content_scripts[1].world, 'MAIN');
    assert.equal(manifest.content_scripts[1].run_at, 'document_start');
    assert.deepEqual(manifest.content_scripts[1].js, ['content/dialog-guard.js']);
  }

  // Verify no macOS .DS_Store files leaked into dist bundles
  function assertNoJunkFiles(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      assert.notEqual(entry.name, '.DS_Store', `Found .DS_Store in ${dir}`);
      if (entry.isDirectory()) {
        assertNoJunkFiles(path.join(dir, entry.name));
      }
    }
  }
  assertNoJunkFiles(path.join(distDir, 'chrome'));
  assertNoJunkFiles(path.join(distDir, 'firefox'));
});

test('build derives and validates extension version from tag/flag override', () => {
  assert.equal(normalizeVersion('v1.2.3'), '1.2.3');
  assert.equal(normalizeVersion('2.0'), '2.0');
  assert.throws(() => normalizeVersion('v1.0.0-beta'), /Invalid extension version/);

  buildAll({ shouldPackage: false, version: 'v1.4.2' });
  const chromeManifest = JSON.parse(fs.readFileSync(path.join(distDir, 'chrome/manifest.json'), 'utf8'));
  const firefoxManifest = JSON.parse(fs.readFileSync(path.join(distDir, 'firefox/manifest.json'), 'utf8'));
  assert.equal(chromeManifest.version, '1.4.2');
  assert.equal(firefoxManifest.version, '1.4.2');

  // Restore default build output
  buildAll({ shouldPackage: false });
});

test('DNR bloat_rules.json is valid and strictly scoped to fandom.com', () => {
  const rulesPath = path.join(rootDir, 'src/rules/bloat_rules.json');
  const rules = JSON.parse(fs.readFileSync(rulesPath, 'utf8'));

  assert.ok(Array.isArray(rules) && rules.length >= 20, 'Expected comprehensive DNR rule list');

  const ids = new Set();
  for (const rule of rules) {
    assert.equal(typeof rule.id, 'number');
    assert.ok(Number.isInteger(rule.id) && rule.id > 0, `Invalid rule id: ${rule.id}`);
    assert.ok(!ids.has(rule.id), `Duplicate rule id: ${rule.id}`);
    ids.add(rule.id);

    assert.equal(rule.action?.type, 'block');
    assert.equal(typeof rule.condition?.urlFilter, 'string');
    assert.ok(rule.condition.urlFilter.length > 0);
    assert.deepEqual(
      rule.condition.initiatorDomains,
      ['fandom.com'],
      `Rule ${rule.id} must be scoped strictly to fandom.com initiators`,
    );

    assert.ok(Array.isArray(rule.condition.resourceTypes) && rule.condition.resourceTypes.length > 0);
    for (const rt of rule.condition.resourceTypes) {
      assert.ok(VALID_RESOURCE_TYPES.has(rt), `Invalid resourceType ${rt} in rule ${rule.id}`);
    }
  }
});
