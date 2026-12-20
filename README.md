# Boring Wiki

A Chrome and Firefox (Manifest V3) extension that strips ads, popups, autoplay videos, and sidebars from `*.fandom.com` pages and restyles them like Wikipedia.

![Before and after Boring Wiki](store-assets/screenshot-2-before-after.png)

## Screenshots

| Light theme (default) | Dark theme & toolbar popup |
| --- | --- |
| ![Boring Wiki light theme](store-assets/screenshot-1-light.png) | ![Boring Wiki dark theme and popup](store-assets/screenshot-3-dark-popup.png) |

## What It Does

- **Blocks Fandom bloat at the network level**: Uses `declarativeNetRequest` rules scoped strictly to `fandom.com` to block ad networks, trackers, and autoplay video players (JWPlayer, Connatix).
- **Wikipedia-style layout**: Centered article column, sticky left Table of Contents on desktop, top wiki search bar (`/` to focus), and clean styling for infoboxes, tables, and categories.
- **Light theme by default (+ Auto & Dark)**: Defaults to Light mode so custom Fandom inline text colors stay legible, with automatic WCAG contrast repair for hardcoded dark boxes and custom themes.
- **Reversible toggle**: Turn Boring Wiki on or off across all `*.fandom.com` pages from the toolbar popup (or the `Original` button in the header). Article editor and login pages (`?action=edit`, `?veaction=edit`, `/wiki/Special:UserLogin`) bypass automatically.
- **Minimal permissions & zero tracking**: Only requests `storage` and `declarativeNetRequest` (no `tabs`, `activeTab`, or `host_permissions`). No analytics or remote code.

## Build & Test

```bash
npm install
npm run build      # Builds dist/chrome/ and dist/firefox/
npm test           # Runs manifest, DNR, state, and DOM tests
npm run package    # Creates dist/boring-wiki-chrome.zip and dist/boring-wiki-firefox.xpi
```

## Load Locally

- **Chrome / Edge / Brave**: Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select `dist/chrome`.
- **Firefox**: Open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on**, and select `dist/firefox/manifest.json`.
