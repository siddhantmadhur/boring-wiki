import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const stateSrc = fs.readFileSync(path.join(rootDir, 'src/shared/state.js'), 'utf8');
const cleanerSrc = fs.readFileSync(path.join(rootDir, 'src/content/cleaner.js'), 'utf8');
const shellSrc = fs.readFileSync(path.join(rootDir, 'src/content/wikipedia-shell.js'), 'utf8');

const FANDOM_ARTICLE_FIXTURE = `<!DOCTYPE html>
<html lang="en" class="noscroll" style="overflow: hidden;">
<head>
  <title>Whiterun | Elder Scrolls | Fandom</title>
  <meta property="og:site_name" content="The Elder Scrolls Wiki | Fandom">
</head>
<body class="modal-open" style="overflow: hidden; position: fixed; top: -120px;">
  <div class="global-navigation">Global Nav</div>
  <div class="top-ads-container"><div id="top_leaderboard">Ad</div></div>
  <div id="signin-modal" class="fandom-signin-modal">Sign in to Fandom!</div>
  <div class="wds-dialog__curtain" role="dialog">
    <div>Personalize your experience — Create an account</div>
  </div>
  <div class="featured-video__wrapper">
    <video autoplay src="https://cdn.jwplayer.com/video.mp4"></video>
  </div>

  <div class="main-container">
    <div class="resizable-container">
      <div class="community-header-wrapper">
        <a class="fandom-community-header__community-name" href="/wiki/The_Elder_Scrolls_Wiki">
          The Elder Scrolls Wiki
        </a>
      </div>
      <div class="page has-right-rail">
        <main class="page__main">
          <div class="page-header">
            <h1 id="firstHeading" class="page-header__title">Whiterun</h1>
            <a id="ca-edit" href="/wiki/Whiterun?action=edit">Edit</a>
            <a id="ca-history" href="/wiki/Whiterun?action=history">History</a>
          </div>
          <div id="content" class="page-content">
            <div id="mw-content-text">
              <div class="mw-parser-output">
                <aside class="portable-infobox">
                  <h2 class="pi-title">Whiterun</h2>
                  <figure class="pi-image">
                    <img class="lazyload" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" data-src="https://static.wikia.nocookie.net/elderscrolls/images/whiterun.jpg" alt="Whiterun">
                  </figure>
                  <div class="pi-data">
                    <h3 class="pi-data-label">Hold</h3>
                    <div class="pi-data-value">Whiterun Hold</div>
                  </div>
                </aside>
                <p>Whiterun is a central hold capital in Skyrim.</p>
                <div id="toc" class="toc">Old inline ToC</div>
                <h2><span class="mw-headline" id="Geography">Geography</span><span class="mw-editsection">[edit]</span></h2>
                <p>Located in the central tundra plains.</p>
                <h3><span class="mw-headline" id="Districts">Districts</span></h3>
                <p>Plains District, Wind District, and Cloud District.</p>
                <h2>History</h2>
                <p>Founded by the Companions around Jorrvaskr.</p>
                <table class="wikitable">
                  <tr><th>District</th><th>Landmark</th></tr>
                  <tr><td>Cloud</td><td>Dragonsreach</td></tr>
                </table>
                <img class="lazyload" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" data-src="https://static.wikia.nocookie.net/elderscrolls/images/map.png" alt="Map">
              </div>
            </div>
          </div>
          <div class="page-footer">
            <div class="page-footer__categories">Categories: <a href="/wiki/Category:Cities">Cities</a></div>
          </div>
        </main>
        <aside class="page__right-rail">Right Rail Bloat</aside>
      </div>
    </div>
  </div>
  <div id="mixed-content-footer">Fan Feed</div>
</body>
</html>`;

function createSandboxDom(html, url = 'https://elderscrolls.fandom.com/wiki/Whiterun') {
  const dom = new JSDOM(html, {
    url,
    runScripts: 'outside-only',
  });
  dom.window._pausedVideos = 0;
  dom.window.HTMLMediaElement.prototype.pause = function pauseStub() {
    dom.window._pausedVideos += 1;
  };
  dom.window.eval(stateSrc);
  dom.window.eval(cleanerSrc);
  dom.window.eval(shellSrc);
  return dom;
}

test('cleaner neutralizes modals, unlocks scroll, and hydrates lazy images', () => {
  const dom = createSandboxDom(FANDOM_ARTICLE_FIXTURE);
  const { document, FixFandomCleaner } = dom.window;

  FixFandomCleaner.start(document);

  // Scroll lock cleared on html and body
  assert.equal(document.documentElement.classList.contains('noscroll'), false);
  assert.equal(document.documentElement.style.overflow, '');
  assert.equal(document.body.classList.contains('modal-open'), false);
  assert.equal(document.body.style.overflow, '');
  assert.equal(document.body.style.position, '');

  // Modals and featured video marked hidden
  assert.equal(document.querySelector('#signin-modal').getAttribute('data-ff-hidden'), '1');
  assert.equal(document.querySelector('.wds-dialog__curtain').getAttribute('data-ff-hidden'), '1');
  assert.equal(document.querySelector('.featured-video__wrapper').getAttribute('data-ff-hidden'), '1');

  // Lazy images hydrated cleanly
  const imgs = Array.from(document.querySelectorAll('#mw-content-text img'));
  assert.equal(imgs.length, 2);
  for (const img of imgs) {
    assert.equal(img.getAttribute('src'), img.getAttribute('data-src'));
    assert.equal(img.getAttribute('loading'), 'lazy');
    assert.equal(img.classList.contains('lazyload'), false);
    assert.equal(img.classList.contains('lazyloaded'), true);
  }

  // Teardown restores hidden attributes
  FixFandomCleaner.stop(document);
  assert.equal(document.querySelector('#signin-modal').getAttribute('data-ff-hidden'), null);
});

test('cleaner does NOT neutralize genuine image lightbox modals', () => {
  const dom = createSandboxDom(
    `<!DOCTYPE html><html><body style="overflow: hidden;">
      <div class="LightboxModal" role="dialog"><img src="https://example.com/hi.jpg"></div>
      <div id="mw-content-text"><div class="mw-parser-output"><p>Article</p></div></div>
    </body></html>`,
  );
  const { document, FixFandomCleaner } = dom.window;

  FixFandomCleaner.runPass(document);

  // Lightbox remains untouched and scroll stays locked while lightbox is open
  assert.equal(document.querySelector('.LightboxModal').getAttribute('data-ff-hidden'), null);
  assert.equal(document.body.style.overflow, 'hidden');
});

test('wikipedia shell mounts header, search, article tabs, sticky ToC, and tears down cleanly', () => {
  const dom = createSandboxDom(FANDOM_ARTICLE_FIXTURE);
  const { document, location, FixFandomShell, FixFandomState } = dom.window;

  let bypassClicked = false;
  const didMount = FixFandomShell.mount({
    doc: document,
    location,
    stateHelper: FixFandomState,
    onBypassWiki: () => {
      bypassClicked = true;
    },
  });

  assert.equal(didMount, true);
  assert.equal(document.documentElement.getAttribute('data-ff-mounted'), '1');
  assert.equal(document.documentElement.getAttribute('data-ff-has-toc'), '1');

  // Header & search bar
  const header = document.querySelector('#ff-header');
  assert.ok(header);
  assert.equal(header.querySelector('.ff-brand-title').textContent, 'The Elder Scrolls Wiki');
  assert.equal(header.querySelector('.ff-search-form').getAttribute('action'), '/wiki/Special:Search');
  assert.equal(header.querySelector('.ff-search-input').getAttribute('name'), 'query');

  // Quick bypass button fires callback
  header.querySelector('.ff-bypass-btn').click();
  assert.equal(bypassClicked, true);

  // Article header & tabs
  const articleHeader = document.querySelector('#ff-article-header');
  assert.ok(articleHeader);
  assert.equal(articleHeader.querySelector('.ff-article-title').textContent, 'Whiterun');
  assert.equal(articleHeader.querySelector('.ff-article-tagline').textContent, 'From The Elder Scrolls Wiki');
  const tabLinks = Array.from(articleHeader.querySelectorAll('a.ff-tab')).map((a) => a.getAttribute('href'));
  assert.deepEqual(tabLinks, ['/wiki/Whiterun?action=history', '/wiki/Whiterun?action=edit']);

  // Sticky ToC omits infobox h2/h3 and strips [edit] suffix
  const tocLinks = Array.from(document.querySelectorAll('#ff-toc-sidebar .ff-toc-item a')).map((a) => a.textContent);
  assert.deepEqual(tocLinks, ['(Top)', 'Geography', 'Districts', 'History']);

  // Heading without an existing id received a stable anchor id
  const historyHeading = Array.from(document.querySelectorAll('.mw-parser-output h2')).find(
    (h) => h.textContent === 'History',
  );
  assert.equal(historyHeading.id, 'ff-sec-history');

  // Clean reversible teardown
  FixFandomShell.unmount(document);
  assert.equal(FixFandomShell.isMounted(), false);
  assert.equal(document.querySelector('#ff-header'), null);
  assert.equal(document.querySelector('#ff-article-header'), null);
  assert.equal(document.querySelector('#ff-toc-sidebar'), null);
  assert.equal(document.querySelector('[data-ff-ancestor="1"]'), null);
  assert.equal(document.documentElement.getAttribute('data-ff-mounted'), null);
  assert.equal(document.documentElement.getAttribute('data-ff-has-toc'), null);
});

test('wikipedia shell omits ToC sidebar on short articles with fewer than 2 headings', () => {
  const dom = createSandboxDom(
    `<!DOCTYPE html><html><body>
      <div class="page">
        <main class="page__main">
          <div class="page-header"><h1 id="firstHeading">Stub Page</h1></div>
          <div id="mw-content-text"><div class="mw-parser-output"><p>Short stub.</p></div></div>
        </main>
      </div>
    </body></html>`,
  );
  const { document, location, FixFandomShell, FixFandomState } = dom.window;

  assert.equal(FixFandomShell.mount({ doc: document, location, stateHelper: FixFandomState }), true);
  assert.equal(document.querySelector('#ff-toc-sidebar'), null);
  assert.equal(document.documentElement.getAttribute('data-ff-has-toc'), '0');
});

test('wikipedia shell does not mount on non-wiki pages without article container', () => {
  const dom = createSandboxDom(
    `<!DOCTYPE html><html><body><div class="fandom-home">Marketing Page</div></body></html>`,
    'https://www.fandom.com/',
  );
  const { document, location, FixFandomShell, FixFandomState } = dom.window;

  assert.equal(FixFandomShell.mount({ doc: document, location, stateHelper: FixFandomState }), false);
  assert.equal(document.querySelector('#ff-header'), null);
});

test('cleaner auto-repairs dark cards on light theme, light text on light theme, and cleans up on stop', () => {
  const dom = createSandboxDom(
    `<!DOCTYPE html>
    <html data-fixfandom="active" data-fixfandom-theme="light">
    <body style="background-color: rgb(255, 255, 255);">
      <div id="mw-content-text">
        <div class="mw-parser-output">
          <div id="dark-card" style="background-color: rgb(22, 22, 22);">
            <h2 id="dark-card-heading" style="color: rgb(32, 33, 34);">News <a href="/wiki/News?action=edit">edit</a></h2>
            <p id="dark-card-text" style="color: rgb(32, 33, 34);">Unreadable dark text on dark card</p>
            <a id="dark-card-link" href="/wiki/Midnight" style="color: rgb(51, 102, 204);">Midnight</a>
          </div>
          <p id="washed-out-text" style="color: rgb(245, 245, 245);">Hardcoded white text on light page</p>
          <p id="good-text" style="color: rgb(32, 33, 34);">Normal readable paragraph</p>
        </div>
      </div>
    </body>
    </html>`,
    'https://wowpedia.fandom.com/wiki/Portal:Main',
  );
  const { document, FixFandomCleaner, FixFandomShell } = dom.window;

  FixFandomCleaner.fixContrast(document);

  // Hardcoded dark card marked as dark surface, dark text/links inside flipped to light ink
  assert.equal(document.querySelector('#dark-card').getAttribute('data-ff-surface'), 'dark');
  assert.equal(document.querySelector('#dark-card-heading').getAttribute('data-ff-contrast'), 'light');
  assert.equal(document.querySelector('#dark-card-text').getAttribute('data-ff-contrast'), 'light');
  assert.equal(document.querySelector('#dark-card-link').getAttribute('data-ff-contrast'), 'light');

  // Hardcoded white text directly on white page flipped to dark ink
  assert.equal(document.querySelector('#washed-out-text').getAttribute('data-ff-contrast'), 'dark');

  // Already high-contrast normal text untouched
  assert.equal(document.querySelector('#good-text').getAttribute('data-ff-contrast'), null);

  // Custom [edit] link inside heading stripped cleanly from ToC label
  const headings = FixFandomShell.collectHeadings(document.querySelector('.mw-parser-output'));
  assert.equal(headings[0].label, 'News');

  // Clean teardown removes contrast markers
  FixFandomCleaner.stop(document);
  assert.equal(document.querySelector('#dark-card').getAttribute('data-ff-surface'), null);
  assert.equal(document.querySelector('#dark-card-text').getAttribute('data-ff-contrast'), null);
  assert.equal(document.querySelector('#washed-out-text').getAttribute('data-ff-contrast'), null);
});

test('extractWikiMeta prefers real wiki name over tagline slogans like Wookieepedia', () => {
  const dom = createSandboxDom(
    `<!DOCTYPE html>
    <html>
    <head>
      <title>Luke Skywalker | Wookieepedia | Fandom</title>
      <meta property="og:site_name" content="In a galaxy far, far away.... | Fandom">
    </head>
    <body>
      <a class="fandom-community-header__community-name" href="/wiki/Main_Page">In a galaxy far, far away....</a>
      <div id="mw-content-text"><div class="mw-parser-output"><p>Jedi Master</p></div></div>
    </body>
    </html>`,
    'https://starwars.fandom.com/wiki/Luke_Skywalker',
  );
  const { document, location, FixFandomShell, FixFandomState } = dom.window;

  const meta = FixFandomShell.extractWikiMeta(document, location, FixFandomState);
  assert.equal(meta.wikiName, 'Wookieepedia');
});

test('dialog-guard suppresses anti-adblock confirm/alert prompts without blocking normal dialogs', () => {
  const guardSrc = fs.readFileSync(path.join(rootDir, 'src/content/dialog-guard.js'), 'utf8');
  const dom = new JSDOM(
    '<!DOCTYPE html><html data-fixfandom="active"><body></body></html>',
    { url: 'https://starwars.fandom.com/wiki/Main_Page', runScripts: 'outside-only' },
  );

  const calls = [];
  dom.window.confirm = (msg) => {
    calls.push(['confirm', msg]);
    return true;
  };
  dom.window.alert = (msg) => {
    calls.push(['alert', msg]);
  };

  dom.window.eval(guardSrc);

  // Anti-adblock nag suppressed
  assert.equal(dom.window.confirm('Please allow ads on this site. Click OK to learn more.'), false);
  dom.window.alert('Please disable your ad blocker to continue.');
  assert.equal(calls.length, 0);

  // Normal dialogs pass through untouched
  assert.equal(dom.window.confirm('Discard unsaved edits?'), true);
  dom.window.alert('Saved successfully.');
  assert.deepEqual(calls, [
    ['confirm', 'Discard unsaved edits?'],
    ['alert', 'Saved successfully.'],
  ]);
});

test('wikipedia shell mounts structurally even when Fandom renames page wrapper, header, and rail classes', () => {
  const dom = createSandboxDom(
    `<!DOCTYPE html>
    <html>
    <head><title>Solitude | Elder Scrolls | Fandom</title></head>
    <body>
      <header class="renamed-sticky-nav">Sticky Nav</header>
      <div class="renamed-outer">
        <div class="renamed-page-grid">
          <main class="renamed-article-main">
            <header class="renamed-title-bar">
              <h1 id="firstHeading">Solitude</h1>
            </header>
            <div id="mw-content-text">
              <div class="mw-parser-output">
                <p>Capital city of Skyrim.</p>
                <h2><span class="mw-headline" id="Overview">Overview</span></h2>
                <p>Built on a natural stone arch.</p>
                <h2><span class="mw-headline" id="History">History</span></h2>
                <p>Seat of the High King.</p>
              </div>
            </div>
          </main>
          <aside class="renamed-right-rail">Sidebar Ads</aside>
        </div>
      </div>
      <footer class="renamed-global-footer">Footer</footer>
    </body>
    </html>`,
    'https://elderscrolls.fandom.com/wiki/Solitude',
  );
  const { document, location, FixFandomShell, FixFandomState } = dom.window;

  assert.equal(FixFandomShell.mount({ doc: document, location, stateHelper: FixFandomState }), true);
  assert.ok(document.querySelector('.renamed-page-grid.ff-layout-container'));
  assert.ok(document.querySelector('.renamed-article-main.ff-main-column'));
  assert.equal(document.querySelector('.renamed-title-bar').getAttribute('data-ff-orig-header'), '1');
  assert.ok(document.querySelector('#ff-toc-sidebar'));

  FixFandomShell.unmount(document);
  assert.equal(document.querySelector('[data-ff-orig-header="1"]'), null);
  assert.equal(document.querySelector('[data-ff-ancestor="1"]'), null);
});
