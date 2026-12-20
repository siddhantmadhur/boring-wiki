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

test('isActiveForUrl respects global toggle, per-wiki bypass, and auto-bypass', () => {
  const base = { enabled: true, theme: 'auto', disabledWikis: ['minecraft.fandom.com'] };

  assert.equal(state.isActiveForUrl(base, 'https://elderscrolls.fandom.com/wiki/Skyrim'), true);
  assert.equal(state.isActiveForUrl(base, 'https://minecraft.fandom.com/wiki/Creeper'), false);
  assert.equal(state.isActiveForUrl(base, 'https://elderscrolls.fandom.com/wiki/Skyrim?action=edit'), false);
  assert.equal(state.isActiveForUrl(base, 'https://www.fandom.com/articles/news'), false);

  const disabled = { ...base, enabled: false };
  assert.equal(state.isActiveForUrl(disabled, 'https://elderscrolls.fandom.com/wiki/Skyrim'), false);
});

test('toggleWikiBypass adds and removes wiki hostnames cleanly', () => {
  const s1 = state.toggleWikiBypass(state.DEFAULT_SETTINGS, 'Minecraft.Fandom.com');
  assert.deepEqual([...s1.disabledWikis], ['minecraft.fandom.com']);

  const s2 = state.toggleWikiBypass(s1, 'elderscrolls.fandom.com');
  assert.deepEqual([...s2.disabledWikis], ['elderscrolls.fandom.com', 'minecraft.fandom.com']);

  const s3 = state.toggleWikiBypass(s2, 'minecraft.fandom.com');
  assert.deepEqual([...s3.disabledWikis], ['elderscrolls.fandom.com']);
});

test('normalizeSettings sanitizes invalid theme and duplicate/non-fandom hosts', () => {
  const clean = state.normalizeSettings({
    enabled: true,
    theme: 'neon-pink',
    disabledWikis: ['minecraft.fandom.com', 'MINECRAFT.fandom.com', 'evil.example.com', 'www.fandom.com'],
  });
  assert.equal(clean.theme, 'light');
  assert.deepEqual([...clean.disabledWikis], ['minecraft.fandom.com']);
});

test('formatWikiNameFromHost creates clean fallback title', () => {
  assert.equal(state.formatWikiNameFromHost('star-wars.fandom.com'), 'Star Wars Wiki');
  assert.equal(state.formatWikiNameFromHost('elderscrolls.fandom.com'), 'Elderscrolls Wiki');
});
