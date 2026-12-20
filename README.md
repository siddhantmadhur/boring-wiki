# Boring Wiki

A lightweight **Chrome + Firefox (Manifest V3)** browser extension that strips ads, trackers, autoplay videos, side rails, sticky bars, and login popups from `*.fandom.com` pages and transforms them into a minimal, Wikipedia-inspired reading experience.

## Features

- **Network-level bloat blocking (`declarativeNetRequest`)**: Blocks ad exchanges, trackers, JWPlayer/Connatix autoplay video players, and age-gate scripts strictly on `fandom.com` initiators without touching other websites.
- **Wikipedia Vector 2022 layout**: Clean wiki header with working search (`/` shortcut to focus), sticky left Table of Contents sidebar with active-section scroll tracking, centered readable article column, and Wikipedia-styled infoboxes, tables, and categories.
- **Zero-FOUC & reversible**: Injects scoped CSS at `document_start`, hydrates lazy-loaded images, neutralizes login/consent overlays and scroll locks, and cleanly reverts live if toggled off.
- **Light & Dark Wikipedia themes**: Uses Wikipedia Light mode by default (to stay compatible with custom Fandom wiki inline text colors), toggleable between `Light`, `Auto`, and `Dark` from the toolbar popup.
- **Global & per-wiki bypass**: Pause Boring Wiki globally or bypass individual wikis from the popup (or the inline `Original` button in the header). Editor and login routes (`?action=edit`, `?veaction=edit`, `/wiki/Special:UserLogin`) auto-bypass automatically.

## Build & Package

```bash
npm install
npm run build      # Builds dist/chrome/ and dist/firefox/
npm test           # Runs manifest, DNR, state, and DOM integration tests
npm run package    # Creates dist/boring-wiki-chrome.zip and dist/boring-wiki-firefox.xpi
```

## Loading Locally

### Chrome / Edge / Brave
1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select `dist/chrome`.

### Firefox
1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…** and select `dist/firefox/manifest.json`.
