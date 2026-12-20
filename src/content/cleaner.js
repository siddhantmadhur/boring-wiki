(function initCleaner(globalScope) {
  'use strict';

  const BLOAT_SELECTORS = [
    '.fandom-signin-modal',
    '#signin-modal',
    '.signin-modal',
    '#onetrust-consent-sdk',
    '.onetrust-pc-dark-filter',
    '.ot-sdk-container',
    '.wds-banner-notification__container',
    '.notifications-placeholder',
    '.age-gate',
    '[data-testid*="age-gate"]',
    '[data-testid*="consent-banner"]',
    '.jwplayer',
    '.jw-wrapper',
    '#featured-video__player-container',
    '.featured-video__wrapper',
    '.featured-video',
    '.cnx-main-container',
    '.ad-slot-placeholder',
    '.top-ads-container',
    '.bottom-ads-container',
    '#mixed-content-footer',
    '.mcf-wrapper',
  ].join(', ');

  const MODAL_CANDIDATE_SELECTORS = [
    '.wds-dialog__curtain',
    '.modal-overlay',
    '.global-modal',
    '[role="dialog"]',
  ].join(', ');

  const LIGHTBOX_SELECTORS = [
    '.LightboxModal',
    '.media-gallery-wrapper',
    '.fandom-lightbox',
    '.MediaGalleryModal',
    '.lightbox-content',
    '.wds-lightbox',
  ].join(', ');

  const SCROLL_LOCK_CLASSES = ['noscroll', 'no-scroll', 'is-locked', 'modal-open', 'wds-no-scroll'];
  const SKIP_CONTRAST_TAGS = new Set([
    'SVG', 'PATH', 'G', 'CIRCLE', 'RECT', 'POLYGON', 'IMG', 'PICTURE', 'SOURCE',
    'VIDEO', 'AUDIO', 'CANVAS', 'IFRAME', 'SCRIPT', 'STYLE', 'NOSCRIPT', 'BR', 'HR',
    'META', 'LINK', 'INPUT', 'TEXTAREA', 'SELECT',
  ]);

  let observer = null;
  let scheduled = false;
  let running = false;

  function isLightboxElement(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.matches && el.matches(LIGHTBOX_SELECTORS)) return true;
    if (el.querySelector && el.querySelector(LIGHTBOX_SELECTORS)) return true;
    const cls = typeof el.className === 'string' ? el.className.toLowerCase() : '';
    return cls.includes('lightbox') || cls.includes('gallery-modal');
  }

  function hasOpenLightbox(doc) {
    const candidates = doc.querySelectorAll(LIGHTBOX_SELECTORS);
    for (const el of candidates) {
      if (el.getAttribute('data-ff-hidden') !== '1') {
        const style = el.style;
        if (!style || style.display !== 'none') {
          return true;
        }
      }
    }
    return false;
  }

  function looksLikeLoginOrGateModal(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.id && el.id.startsWith('ff-')) return false;
    if (isLightboxElement(el)) return false;

    const text = (el.textContent || '').toLowerCase();
    const clsAndId = `${el.id || ''} ${typeof el.className === 'string' ? el.className : ''}`.toLowerCase();

    if (
      clsAndId.includes('signin') ||
      clsAndId.includes('sign-in') ||
      clsAndId.includes('login') ||
      clsAndId.includes('register') ||
      clsAndId.includes('consent') ||
      clsAndId.includes('onetrust') ||
      clsAndId.includes('age-gate') ||
      clsAndId.includes('agegate')
    ) {
      return true;
    }

    if (
      text.includes('sign in') ||
      text.includes('log in') ||
      text.includes('create an account') ||
      text.includes('personalize your experience') ||
      text.includes('accept cookies') ||
      text.includes('confirm your age')
    ) {
      return true;
    }

    return false;
  }

  function stopMediaInside(el) {
    const mediaNodes = el.querySelectorAll ? el.querySelectorAll('video, audio') : [];
    for (const media of mediaNodes) {
      try {
        if (typeof media.pause === 'function') {
          media.pause();
        }
        media.autoplay = false;
        media.muted = true;
      } catch {
        // Ignore read-only media errors in restricted frames
      }
    }
  }

  function hideBloatNodes(doc) {
    const nodes = doc.querySelectorAll(BLOAT_SELECTORS);
    for (const el of nodes) {
      if (el.getAttribute('data-ff-hidden') !== '1') {
        el.setAttribute('data-ff-hidden', '1');
        stopMediaInside(el);
      }
    }

    const dialogs = doc.querySelectorAll(MODAL_CANDIDATE_SELECTORS);
    for (const dialog of dialogs) {
      if (dialog.getAttribute('data-ff-hidden') !== '1' && looksLikeLoginOrGateModal(dialog)) {
        dialog.setAttribute('data-ff-hidden', '1');
        stopMediaInside(dialog);
      }
    }
  }

  function unlockScroll(doc) {
    if (hasOpenLightbox(doc)) return;

    const targets = [doc.documentElement, doc.body].filter(Boolean);
    for (const target of targets) {
      for (const cls of SCROLL_LOCK_CLASSES) {
        if (target.classList.contains(cls)) {
          target.classList.remove(cls);
        }
      }
      if (target.style.overflow === 'hidden') {
        target.style.removeProperty('overflow');
      }
      if (target.style.overflowY === 'hidden') {
        target.style.removeProperty('overflow-y');
      }
      if (target === doc.body && target.style.position === 'fixed') {
        target.style.removeProperty('position');
        target.style.removeProperty('top');
        target.style.removeProperty('width');
      }
    }
  }

  function isPlaceholderSrc(src) {
    if (!src) return true;
    return src.startsWith('data:image/gif') || src.startsWith('data:image/svg+xml') || src === 'about:blank';
  }

  function hydrateLazyImages(doc) {
    const imgs = doc.querySelectorAll(
      '#mw-content-text img[data-src], .mw-parser-output img[data-src], .portable-infobox img[data-src], img.lazyload[data-src]',
    );

    for (const img of imgs) {
      const dataSrc = img.getAttribute('data-src');
      if (dataSrc && /^(https?:)?\/\//i.test(dataSrc)) {
        const currentSrc = img.getAttribute('src') || '';
        if (isPlaceholderSrc(currentSrc) || currentSrc !== dataSrc) {
          img.setAttribute('src', dataSrc);
        }
      }

      const dataSrcset = img.getAttribute('data-srcset');
      if (dataSrcset && !img.getAttribute('srcset')) {
        img.setAttribute('srcset', dataSrcset);
      }

      if (!img.getAttribute('loading')) {
        img.setAttribute('loading', 'lazy');
      }

      if (img.classList.contains('lazyload')) {
        img.classList.remove('lazyload');
        img.classList.add('lazyloaded');
      }
    }
  }

  function parseCssColor(colorStr) {
    if (!colorStr || typeof colorStr !== 'string') return null;
    const str = colorStr.trim().toLowerCase();
    if (str === 'transparent' || str === 'none') {
      return { r: 0, g: 0, b: 0, a: 0 };
    }
    const rgbMatch = str.match(
      /^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/,
    );
    if (!rgbMatch) return null;
    let a = 1;
    if (rgbMatch[4] !== undefined) {
      a = rgbMatch[4].endsWith('%') ? parseFloat(rgbMatch[4]) / 100 : parseFloat(rgbMatch[4]);
    }
    return {
      r: Math.min(255, Math.max(0, Number(rgbMatch[1]))),
      g: Math.min(255, Math.max(0, Number(rgbMatch[2]))),
      b: Math.min(255, Math.max(0, Number(rgbMatch[3]))),
      a: Number.isFinite(a) ? Math.min(1, Math.max(0, a)) : 1,
    };
  }

  function compositeOver(fg, bg) {
    const a = fg.a;
    if (a <= 0) return bg;
    if (a >= 1) return { r: fg.r, g: fg.g, b: fg.b, a: 1 };
    return {
      r: fg.r * a + bg.r * (1 - a),
      g: fg.g * a + bg.g * (1 - a),
      b: fg.b * a + bg.b * (1 - a),
      a: 1,
    };
  }

  function relativeLuminance(rgb) {
    const toLinear = (c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
  }

  function contrastRatio(l1, l2) {
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    return (lighter + 0.05) / (darker + 0.05);
  }

  function hasDirectText(el) {
    for (const node of el.childNodes) {
      if (node.nodeType === 3 && node.nodeValue && node.nodeValue.trim().length > 0) {
        return true;
      }
    }
    return false;
  }

  function clearContrastAttributes(doc) {
    if (!doc) return;
    for (const el of doc.querySelectorAll('[data-ff-surface], [data-ff-contrast]')) {
      el.removeAttribute('data-ff-surface');
      el.removeAttribute('data-ff-contrast');
    }
  }

  function fixContrast(doc = globalScope.document) {
    if (!doc) return;
    const win = doc.defaultView || globalScope;
    if (typeof win.getComputedStyle !== 'function') return;

    const root =
      doc.querySelector('#mw-content-text .mw-parser-output') ||
      doc.querySelector('.mw-parser-output');
    if (!root) return;

    // Clear previous contrast hints so theme switches recompute cleanly
    clearContrastAttributes(doc);

    const themeAttr = doc.documentElement?.getAttribute('data-fixfandom-theme') || 'light';
    const isDarkTheme =
      themeAttr === 'dark' ||
      (themeAttr === 'auto' &&
        typeof win.matchMedia === 'function' &&
        win.matchMedia('(prefers-color-scheme: dark)').matches);

    const fallbackRootBg = isDarkTheme
      ? { r: 16, g: 20, b: 24, a: 1 }
      : { r: 255, g: 255, b: 255, a: 1 };

    const bodyBg = doc.body ? parseCssColor(win.getComputedStyle(doc.body).backgroundColor) : null;
    const baseBg = bodyBg && bodyBg.a >= 0.5 ? bodyBg : fallbackRootBg;

    function walk(el, inheritedBg) {
      if (!el || el.nodeType !== 1 || SKIP_CONTRAST_TAGS.has(el.tagName)) return;
      if (el.getAttribute('data-ff-hidden') === '1') return;

      const computed = win.getComputedStyle(el);
      if (computed.display === 'none' || computed.visibility === 'hidden') return;

      const parsedBg = parseCssColor(computed.backgroundColor);
      let effectiveBg = parsedBg && parsedBg.a > 0 ? compositeOver(parsedBg, inheritedBg) : inheritedBg;
      let bgLum = relativeLuminance(effectiveBg);
      const inheritedLum = relativeLuminance(inheritedBg);

      // Detect custom dark/light card surfaces (either explicit dark/light bg or dark bg image with light heading)
      const hasOwnBg = Boolean(parsedBg && parsedBg.a >= 0.4);
      const hasBgImage = computed.backgroundImage && computed.backgroundImage !== 'none';

      if (hasOwnBg && bgLum < 0.25 && inheritedLum >= 0.35) {
        el.setAttribute('data-ff-surface', 'dark');
      } else if (hasOwnBg && bgLum > 0.65 && inheritedLum < 0.35) {
        el.setAttribute('data-ff-surface', 'light');
      } else if (hasBgImage && !hasOwnBg) {
        const ownColor = parseCssColor(computed.color);
        if (ownColor && ownColor.a >= 0.5 && relativeLuminance(ownColor) > 0.68) {
          effectiveBg = { r: 26, g: 31, b: 36, a: 1 };
          bgLum = relativeLuminance(effectiveBg);
          el.setAttribute('data-ff-surface', 'dark');
        }
      }

      // Check text readability against effective background
      if (hasDirectText(el) || el.tagName === 'A' || /^H[1-6]$/.test(el.tagName)) {
        const textColor = parseCssColor(computed.color);
        if (textColor && textColor.a >= 0.4) {
          const textLum = relativeLuminance(textColor);
          if (contrastRatio(textLum, bgLum) < 4.2) {
            el.setAttribute('data-ff-contrast', bgLum < 0.35 ? 'light' : 'dark');
          }
        }
      }

      for (let child = el.firstElementChild; child; child = child.nextElementSibling) {
        walk(child, effectiveBg);
      }
    }

    walk(root, baseBg);
  }

  function runPass(doc = globalScope.document) {
    if (!doc) return;
    hideBloatNodes(doc);
    unlockScroll(doc);
    hydrateLazyImages(doc);
    fixContrast(doc);
  }

  function schedulePass(doc) {
    if (scheduled || !running) return;
    scheduled = true;
    const flush = () => {
      scheduled = false;
      if (!running) return;
      runPass(doc);
    };
    if (typeof globalScope.requestAnimationFrame === 'function') {
      globalScope.requestAnimationFrame(flush);
    } else {
      globalScope.setTimeout(flush, 16);
    }
  }

  function start(doc = globalScope.document) {
    if (!doc || running) return;
    running = true;
    runPass(doc);

    if (typeof globalScope.MutationObserver === 'function' && doc.documentElement) {
      observer = new globalScope.MutationObserver((mutations) => {
        for (const m of mutations) {
          if (m.type === 'childList' && m.addedNodes.length > 0) {
            schedulePass(doc);
            return;
          }
          if (m.type === 'attributes' && (m.target === doc.documentElement || m.target === doc.body)) {
            schedulePass(doc);
            return;
          }
        }
      });

      observer.observe(doc.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['style', 'class'],
      });
    }
  }

  function stop(doc = globalScope.document) {
    running = false;
    scheduled = false;
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    if (!doc) return;
    const hidden = doc.querySelectorAll('[data-ff-hidden="1"]');
    for (const el of hidden) {
      el.removeAttribute('data-ff-hidden');
    }
    clearContrastAttributes(doc);
  }

  globalScope.FixFandomCleaner = {
    runPass,
    hydrateLazyImages,
    unlockScroll,
    hideBloatNodes,
    fixContrast,
    parseCssColor,
    relativeLuminance,
    contrastRatio,
    start,
    stop,
  };
})(globalThis);
