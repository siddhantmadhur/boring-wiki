(function initWikipediaShell(globalScope) {
  'use strict';

  let mounted = false;
  let tocObserver = null;
  let keydownHandler = null;
  let injectedNodes = [];
  let layoutParentEl = null;
  let mainContainerEl = null;
  let origHeaderEl = null;
  let ancestorEls = [];

  function cleanText(text) {
    return (text || '').replace(/\s+/g, ' ').trim();
  }

  function getArticleRoot(doc) {
    return (
      doc.querySelector('#mw-content-text .mw-parser-output') ||
      doc.querySelector('.mw-parser-output') ||
      doc.querySelector('#mw-content-text') ||
      doc.querySelector('#WikiaArticle') ||
      doc.querySelector('main [role="main"]') ||
      null
    );
  }

  function getMainContainer(doc, articleRoot) {
    return (
      doc.querySelector('main.page__main') ||
      articleRoot?.closest?.('main') ||
      doc.querySelector('#content') ||
      doc.querySelector('.page-content') ||
      doc.querySelector('#mw-content-text')?.parentElement ||
      null
    );
  }

  function looksLikeTagline(name) {
    if (!name) return true;
    return /\.{2,}$/.test(name) || name.length > 50;
  }

  function extractWikiNameFromTitle(docTitle) {
    if (!docTitle) return '';
    const parts = docTitle
      .split('|')
      .map((p) => cleanText(p))
      .filter(Boolean);
    if (parts.length >= 2 && /^fandom$/i.test(parts[parts.length - 1])) {
      const candidate = parts[parts.length - 2];
      if (candidate && !/^fandom$/i.test(candidate)) {
        return candidate;
      }
    }
    return '';
  }

  function extractWikiMeta(doc, loc, stateHelper) {
    const nameLink = doc.querySelector('.fandom-community-header__community-name');
    const logoAlt = cleanText(
      doc.querySelector('.fandom-community-header__image img[alt]')?.getAttribute('alt') || '',
    );
    const ogSiteName = doc.querySelector('meta[property="og:site_name"]')?.getAttribute('content');
    const cleanedOg = ogSiteName ? cleanText(ogSiteName.replace(/\s*\|\s*Fandom\s*$/i, '')) : '';
    const titleWikiName = extractWikiNameFromTitle(doc.title);
    const headerName = cleanText(nameLink?.textContent || '');

    const candidates = [
      logoAlt,
      !looksLikeTagline(cleanedOg) ? cleanedOg : '',
      !looksLikeTagline(titleWikiName) ? titleWikiName : '',
      !looksLikeTagline(headerName) ? headerName : '',
      titleWikiName,
      cleanedOg,
      headerName,
    ];

    let wikiName = candidates.find((c) => c && c.toLowerCase() !== 'fandom') || '';
    if (!wikiName) {
      wikiName = stateHelper
        ? stateHelper.formatWikiNameFromHost(loc.hostname)
        : loc.hostname;
    }

    const homeLink =
      nameLink?.getAttribute('href') ||
      doc.querySelector('.fandom-community-header__image')?.getAttribute('href') ||
      '/wiki/Main_Page';

    const titleEl =
      doc.querySelector('#firstHeading') ||
      doc.querySelector('h1.page-header__title') ||
      doc.querySelector('.page-header__title');

    let articleTitle = cleanText(titleEl?.textContent || '');
    if (!articleTitle && doc.title) {
      articleTitle = cleanText(
        doc.title
          .replace(/\s*\|\s*Fandom\s*$/i, '')
          .replace(new RegExp(`\\s*\\|\\s*${wikiName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'i'), ''),
      );
    }

    const pathname = loc.pathname || '';
    const isSpecialPage = /^\/wiki\/special:/i.test(pathname);

    const editHref =
      doc.querySelector('#ca-edit a, a[data-tracking-label="ca-edit"], a[href*="action=edit"]')?.getAttribute('href') ||
      (!isSpecialPage && pathname.startsWith('/wiki/') ? `${pathname}?action=edit` : '');

    const historyHref =
      doc.querySelector('#ca-history a, a[data-tracking-label="ca-history"], a[href*="action=history"]')?.getAttribute('href') ||
      (!isSpecialPage && pathname.startsWith('/wiki/') ? `${pathname}?action=history` : '');

    return {
      wikiName,
      homeLink,
      articleTitle: articleTitle || wikiName,
      editHref,
      historyHref,
      isSpecialPage,
    };
  }

  function extractHeadingLabel(heading) {
    const headline = heading.querySelector('.mw-headline');
    const source = headline ? headline.cloneNode(true) : heading.cloneNode(true);
    const junk = source.querySelectorAll(
      '.mw-editsection, .editsection, .section-edit-link, a[href*="action=edit"], a[href*="veaction=edit"], svg, button',
    );
    for (const node of junk) {
      node.remove();
    }
    return cleanText(source.textContent)
      .replace(/\s*\[\s*\]\s*$/g, '')
      .replace(/\s*\[?\s*edit\s*\]?\s*$/i, '')
      .trim();
  }

  function collectHeadings(articleRoot) {
    if (!articleRoot) return [];
    const rawHeadings = articleRoot.querySelectorAll('h2, h3, h4');
    const items = [];
    const usedIds = new Set();

    for (const h of rawHeadings) {
      if (h.closest('.portable-infobox, .toc, #toc, .navbox, .messagebox, .fandom-community-header, #ff-article-header')) {
        continue;
      }
      const label = extractHeadingLabel(h);
      if (!label) continue;

      const headline = h.querySelector('.mw-headline');
      let id = headline?.id || h.id;
      if (!id) {
        const slug = label
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'section';
        id = `ff-sec-${slug}`;
        let suffix = 2;
        while (usedIds.has(id)) {
          id = `ff-sec-${slug}-${suffix++}`;
        }
        h.id = id;
      }
      usedIds.add(id);

      const level = Number(h.tagName.slice(1)) || 2;
      items.push({ id, label, level, element: h });
    }

    return items;
  }

  function buildHeader(doc, meta, onBypassWiki) {
    const header = doc.createElement('header');
    header.id = 'ff-header';
    header.setAttribute('role', 'banner');

    const inner = doc.createElement('div');
    inner.className = 'ff-header-inner';

    // Left: Wiki wordmark
    const brand = doc.createElement('a');
    brand.className = 'ff-brand';
    brand.href = meta.homeLink;

    const brandTitle = doc.createElement('span');
    brandTitle.className = 'ff-brand-title';
    brandTitle.textContent = meta.wikiName;

    const brandSub = doc.createElement('span');
    brandSub.className = 'ff-brand-sub';
    brandSub.textContent = 'Wiki reader view';

    brand.append(brandTitle, brandSub);

    // Center: Search bar
    const searchForm = doc.createElement('form');
    searchForm.className = 'ff-search-form';
    searchForm.action = '/wiki/Special:Search';
    searchForm.method = 'get';
    searchForm.setAttribute('role', 'search');

    const searchInput = doc.createElement('input');
    searchInput.type = 'search';
    searchInput.name = 'query';
    searchInput.className = 'ff-search-input';
    searchInput.placeholder = `Search ${meta.wikiName}`;
    searchInput.setAttribute('aria-label', `Search ${meta.wikiName}`);
    searchInput.autocomplete = 'off';

    const searchBtn = doc.createElement('button');
    searchBtn.type = 'submit';
    searchBtn.className = 'ff-search-btn';
    searchBtn.textContent = 'Search';

    searchForm.append(searchInput, searchBtn);

    // Right: Minimal wiki links
    const nav = doc.createElement('nav');
    nav.className = 'ff-header-links';
    nav.setAttribute('aria-label', 'Wiki navigation');

    const mainLink = doc.createElement('a');
    mainLink.href = meta.homeLink;
    mainLink.textContent = 'Main page';

    const randomLink = doc.createElement('a');
    randomLink.href = '/wiki/Special:Random';
    randomLink.textContent = 'Random';

    const bypassBtn = doc.createElement('button');
    bypassBtn.type = 'button';
    bypassBtn.className = 'ff-bypass-btn';
    bypassBtn.textContent = 'Original';
    bypassBtn.title = 'Disable Boring Wiki';
    bypassBtn.addEventListener('click', () => {
      if (typeof onBypassWiki === 'function') {
        onBypassWiki();
      }
    });

    nav.append(mainLink, randomLink, bypassBtn);
    inner.append(brand, searchForm, nav);
    header.append(inner);

    return { header, searchInput };
  }

  function buildArticleHeader(doc, meta) {
    const wrap = doc.createElement('div');
    wrap.id = 'ff-article-header';

    const titleRow = doc.createElement('div');
    titleRow.className = 'ff-article-title-row';

    const h1 = doc.createElement('h1');
    h1.className = 'ff-article-title';
    h1.textContent = meta.articleTitle;
    titleRow.append(h1);

    const subRow = doc.createElement('div');
    subRow.className = 'ff-article-meta';

    const tagline = doc.createElement('span');
    tagline.className = 'ff-article-tagline';
    tagline.textContent = `From ${meta.wikiName}`;

    const tabs = doc.createElement('div');
    tabs.className = 'ff-article-tabs';

    const readTab = doc.createElement('span');
    readTab.className = 'ff-tab ff-tab-active';
    readTab.textContent = 'Article';
    tabs.append(readTab);

    if (meta.historyHref) {
      const historyTab = doc.createElement('a');
      historyTab.className = 'ff-tab';
      historyTab.href = meta.historyHref;
      historyTab.textContent = 'History';
      tabs.append(historyTab);
    }

    if (meta.editHref) {
      const editTab = doc.createElement('a');
      editTab.className = 'ff-tab';
      editTab.href = meta.editHref;
      editTab.textContent = 'Edit';
      tabs.append(editTab);
    }

    subRow.append(tagline, tabs);
    wrap.append(titleRow, subRow);
    return wrap;
  }

  function buildTocSidebar(doc, headings) {
    const nav = doc.createElement('nav');
    nav.id = 'ff-toc-sidebar';
    nav.setAttribute('aria-label', 'Table of contents');

    const title = doc.createElement('div');
    title.className = 'ff-toc-title';
    title.textContent = 'Contents';

    const list = doc.createElement('ul');
    list.className = 'ff-toc-list';

    const topItem = doc.createElement('li');
    topItem.className = 'ff-toc-item ff-toc-top';
    const topLink = doc.createElement('a');
    topLink.href = '#top';
    topLink.textContent = '(Top)';
    topLink.addEventListener('click', (e) => {
      e.preventDefault();
      if (typeof globalScope.scrollTo === 'function') {
        globalScope.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
    topItem.append(topLink);
    list.append(topItem);

    const linkById = new Map();

    for (const item of headings) {
      const li = doc.createElement('li');
      li.className = `ff-toc-item ff-toc-level-${item.level}`;

      const a = doc.createElement('a');
      a.href = `#${encodeURIComponent(item.id)}`;
      a.textContent = item.label;
      a.dataset.ffTarget = item.id;

      li.append(a);
      list.append(li);
      linkById.set(item.id, a);
    }

    nav.append(title, list);

    // Highlight active section on scroll
    if (typeof globalScope.IntersectionObserver === 'function' && headings.length > 0) {
      let activeLink = topLink;
      topLink.classList.add('is-active');

      tocObserver = new globalScope.IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((entry) => entry.isIntersecting)
            .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

          if (visible.length > 0) {
            const targetId = visible[0].target.id || visible[0].target.querySelector('.mw-headline')?.id;
            const nextLink = linkById.get(targetId);
            if (nextLink && nextLink !== activeLink) {
              activeLink?.classList.remove('is-active');
              nextLink.classList.add('is-active');
              activeLink = nextLink;
            }
          }
        },
        {
          rootMargin: '-64px 0px -70% 0px',
          threshold: 0,
        },
      );

      for (const item of headings) {
        tocObserver.observe(item.element);
      }
    }

    return nav;
  }

  function isEditableTarget(el) {
    if (!el) return false;
    const tag = (el.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || Boolean(el.isContentEditable);
  }

  function mount(options = {}) {
    const doc = options.doc || globalScope.document;
    const loc = options.location || globalScope.location;
    const stateHelper = options.stateHelper || globalScope.FixFandomState;
    const onBypassWiki = options.onBypassWiki;

    if (!doc || !doc.body || mounted) return false;

    const articleRoot = getArticleRoot(doc);
    const mainContainer = getMainContainer(doc, articleRoot);
    if (!articleRoot || !mainContainer) {
      return false;
    }

    // Mark the original article title header structurally so it hides even if .page-header is renamed
    const origHeading =
      mainContainer.querySelector('#firstHeading, h1.page-header__title, .page-header__title');
    if (origHeading) {
      const candidateHeader =
        origHeading.closest('.page-header, header') || origHeading;
      if (candidateHeader && candidateHeader !== mainContainer && !candidateHeader.contains(articleRoot)) {
        origHeaderEl = candidateHeader;
        origHeaderEl.setAttribute('data-ff-orig-header', '1');
      }
    }

    const meta = extractWikiMeta(doc, loc, stateHelper);
    const { header, searchInput } = buildHeader(doc, meta, onBypassWiki);
    const articleHeader = buildArticleHeader(doc, meta);
    const headings = collectHeadings(articleRoot);

    doc.body.insertBefore(header, doc.body.firstChild);
    injectedNodes.push(header);

    const contentAnchor =
      mainContainer.querySelector('#content, .page-content, #mw-content-text') || mainContainer.firstChild;
    if (contentAnchor && contentAnchor.parentNode) {
      contentAnchor.parentNode.insertBefore(articleHeader, contentAnchor);
      injectedNodes.push(articleHeader);
    }

    const layoutParent = mainContainer.parentNode || doc.body;
    layoutParentEl = layoutParent;
    mainContainerEl = mainContainer;
    layoutParent.classList?.add('ff-layout-container');
    mainContainer.classList?.add('ff-main-column');

    // Mark the ancestor chain from layoutParent up to body so unknown Fandom UAP/ad spacers collapse cleanly
    ancestorEls = [];
    let cur = layoutParent;
    while (cur && cur !== doc.body && cur.nodeType === 1) {
      cur.setAttribute('data-ff-ancestor', '1');
      ancestorEls.push(cur);
      cur = cur.parentNode;
    }

    if (headings.length >= 2) {
      const tocSidebar = buildTocSidebar(doc, headings);
      layoutParent.insertBefore(tocSidebar, mainContainer);
      injectedNodes.push(tocSidebar);
      doc.documentElement.setAttribute('data-ff-has-toc', '1');
    } else {
      doc.documentElement.setAttribute('data-ff-has-toc', '0');
    }

    doc.documentElement.setAttribute('data-ff-mounted', '1');

    keydownHandler = (e) => {
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !isEditableTarget(e.target)) {
        e.preventDefault();
        searchInput.focus();
        searchInput.select();
      } else if (e.key === 'Escape' && doc.activeElement === searchInput) {
        searchInput.blur();
      }
    };
    doc.addEventListener('keydown', keydownHandler);

    mounted = true;
    return true;
  }

  function unmount(doc = globalScope.document) {
    if (tocObserver) {
      tocObserver.disconnect();
      tocObserver = null;
    }
    if (keydownHandler && doc) {
      doc.removeEventListener('keydown', keydownHandler);
      keydownHandler = null;
    }
    for (const node of injectedNodes) {
      if (node && node.parentNode) {
        node.parentNode.removeChild(node);
      }
    }
    injectedNodes = [];
    layoutParentEl?.classList?.remove('ff-layout-container');
    mainContainerEl?.classList?.remove('ff-main-column');
    origHeaderEl?.removeAttribute('data-ff-orig-header');
    for (const el of ancestorEls) {
      el.removeAttribute('data-ff-ancestor');
    }
    ancestorEls = [];
    layoutParentEl = null;
    mainContainerEl = null;
    origHeaderEl = null;
    if (doc?.documentElement) {
      doc.documentElement.removeAttribute('data-ff-has-toc');
      doc.documentElement.removeAttribute('data-ff-mounted');
    }
    mounted = false;
  }

  globalScope.FixFandomShell = {
    mount,
    unmount,
    extractWikiMeta,
    collectHeadings,
    isMounted: () => mounted,
  };
})(globalThis);
