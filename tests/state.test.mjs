import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const stateScript = fs.readFileSync(path.resolve(__dirname, '../src/shared/state.js'), 'utf8');

function loadStateModule() {
  const sandbox = { URL };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(stateScript, sandbox);
  return sandbox.FixFandomState;
}

const state = loadStateModule();

test('isFandomWikiHost accepts wiki subdomains and rejects non-wiki/root hosts', () => {
  assert.equal(state.isFandomWikiHost('elderscrolls.fandom.com'), true);
  assert.equal(state.isFandomWikiHost('minecraft.fandom.com'), true);
  assert.equal(state.isFandomWikiHost('star-wars.fandom.com'), true);
  assert.equal(state.isFandomWikiHost('ELDERSCROLLS.FANDOM.COM'), true);

  assert.equal(state.isFandomWikiHost('fandom.com'), false);
  assert.equal(state.isFandomWikiHost('www.fandom.com'), false);
  assert.equal(state.isFandomWikiHost('auth.fandom.com'), false);
  assert.equal(state.isFandomWikiHost('community.fandom.com'), false);
  assert.equal(state.isFandomWikiHost('en.wikipedia.org'), false);
  assert.equal(state.isFandomWikiHost('notfandom.com'), false);
});

test('shouldAutoBypassUrl bypasses editor and login routes', () => {
  assert.equal(state.shouldAutoBypassUrl('https://minecraft.fandom.com/wiki/Creeper?action=edit'), true);
  assert.equal(state.shouldAutoBypassUrl('https://minecraft.fandom.com/wiki/Creeper?veaction=edit'), true);
  assert.equal(state.shouldAutoBypassUrl('https://minecraft.fandom.com/wiki/Creeper?action=submit'), true);
  assert.equal(state.shouldAutoBypassUrl('https://minecraft.fandom.com/wiki/Special:UserLogin'), true);
  assert.equal(state.shouldAutoBypassUrl('https://minecraft.fandom.com/wiki/Special:CreateAccount'), true);

  assert.equal(state.shouldAutoBypassUrl('https://minecraft.fandom.com/wiki/Creeper'), false);
  assert.equal(state.shouldAutoBypassUrl('https://minecraft.fandom.com/wiki/Creeper?action=history'), false);
  assert.equal(state.shouldAutoBypassUrl('https://minecraft.fandom.com/wiki/Special:Search?query=creeper'), false);
});

test('isActiveForUrl respects global toggle and editor/login auto-bypass', () => {
  const active = { enabled: true, theme: 'light' };

  assert.equal(state.isActiveForUrl(active, 'https://elderscrolls.fandom.com/wiki/Skyrim'), true);
  assert.equal(state.isActiveForUrl(active, 'https://minecraft.fandom.com/wiki/Creeper'), true);
  assert.equal(state.isActiveForUrl(active, 'https://elderscrolls.fandom.com/wiki/Skyrim?action=edit'), false);
  assert.equal(state.isActiveForUrl(active, 'https://www.fandom.com/articles/news'), false);

  const disabled = { enabled: false, theme: 'light' };
  assert.equal(state.isActiveForUrl(disabled, 'https://elderscrolls.fandom.com/wiki/Skyrim'), false);
});

test('normalizeSettings sanitizes invalid theme and defaults to light', () => {
  const clean = state.normalizeSettings({
    enabled: true,
    theme: 'neon-pink',
  });
  assert.equal(clean.enabled, true);
  assert.equal(clean.theme, 'light');
});

test('formatWikiNameFromHost creates clean fallback title', () => {
  assert.equal(state.formatWikiNameFromHost('star-wars.fandom.com'), 'Star Wars Wiki');
  assert.equal(state.formatWikiNameFromHost('elderscrolls.fandom.com'), 'Elderscrolls Wiki');
});
