# Publishing Guide — Boring Wiki (Chrome Web Store & Firefox AMO)

This guide lists every piece of account info, copy-paste store text, permission justification, and file you need to publish **Boring Wiki** to both the **Chrome Web Store** and **Firefox Add-ons (AMO)**.

---

## 1. Before You Submit (One-Time Setup)

### Push the repo first
Make sure `PRIVACY.md`, `LICENSE`, and your latest code are pushed to `main` on GitHub so the public URLs below return HTTP 200 when reviewers click them:

- **Privacy Policy URL:** `https://github.com/siddhantmadhur/boring-wiki/blob/main/PRIVACY.md`
- **Support URL:** `https://github.com/siddhantmadhur/boring-wiki/issues`
- **Homepage URL:** `https://smadhur.dev`
- **Source Code URL:** `https://github.com/siddhantmadhur/boring-wiki`

### Rebuild fresh packages
```bash
npm test && npm run package
```
This outputs:
- Chrome package: `dist/boring-wiki-chrome.zip`
- Firefox package: `dist/boring-wiki-firefox.xpi`

### Info you will need during account registration

| Field | Value to Enter | Notes |
| --- | --- | --- |
| **Developer / Publisher Name** | `Siddhant Madhur` | Shown publicly on both stores |
| **Public Developer / Support Email** | `support@reocelot.com` | Shown publicly; must pass email verification link |
| **Chrome Web Store Fee** | `$5 USD` (one-time) | Requires a Google account with **2-Step Verification** enabled |
| **Firefox AMO Fee** | Free | Uses a Mozilla account (`accounts.firefox.com`) |
| **EU DSA Trader Status** | **Non-trader** (free, non-commercial) | Since Boring Wiki is free with no monetization, you do **not** need to display a street address or phone number |
| **License** | `MIT License` | Matches `LICENSE` in repo |
| **Firefox Add-on ID** | `boring-wiki@smadhur.dev` | Already configured in `manifests/manifest.firefox.json` |

---

## 2. Shared Store Listing Copy (Copy & Paste)

### Name
```text
Boring Wiki
```

### Short Description / Summary (Chrome ≤ 132 chars, Firefox ≤ 250 chars)
```text
Read *.fandom.com wikis like Wikipedia — strips ads, popups, autoplay videos, and clutter into a clean, minimal reading view.
```
*(125 characters)*

### Detailed Description
```text
Boring Wiki turns cluttered *.fandom.com wiki pages into a calm, distraction-free, Wikipedia-style reading experience.

What it removes:
• Banner ads, right-rail widgets, and sticky promotional bars
• Autoplay video players (JWPlayer / Connatix) and fan-feed footers
• Sign-in modals, age/personalization overlays, and scroll-locking popups
• Network requests to ad exchanges, video players, and trackers (strictly scoped to fandom.com)

What it adds:
• Clean, centered Wikipedia-inspired typography and layout
• Sticky left Table of Contents sidebar with active-section scroll tracking
• Minimal top header with instant wiki search (press "/" to focus), Main page, and Random links
• Light mode by default (compatible with custom wiki colors), plus Auto and Dark themes in the popup
• Automatic WCAG contrast repair so hardcoded dark cards and custom wiki colors stay readable
• Preserves interactive wiki features like infoboxes, tables, collapsibles, tabbers, and image lightboxes
• One-click global toggle, per-wiki bypass, and automatic bypass on article edit and login pages

Privacy:
Boring Wiki collects zero data, uses no analytics or remote code, and stores your preferences strictly locally in your browser.

Open source (MIT): https://github.com/siddhantmadhur/boring-wiki

Disclaimer: Boring Wiki is an independent, unofficial extension and is not affiliated with or endorsed by Fandom, Inc. or the Wikimedia Foundation.
```

### Categories & Language
- **Chrome Web Store Category:** `Workflow & Planning` (or `Productivity` / `Accessibility`)
- **Firefox AMO Categories:** `Appearance` and `Privacy & Security` (or `Feeds, News & Blogging`)
- **Language:** `English`

### Visual Assets (in `store-assets/`)
- **Store Icon (`128×128`):** `src/icons/icon128.png`
- **Screenshots (`1280×800`, 24-bit opaque PNG):**
  1. `store-assets/screenshot-1-light.png` — Clean Wikipedia Light view
  2. `store-assets/screenshot-2-before-after.png` — Before vs. After comparison
  3. `store-assets/screenshot-3-dark-popup.png` — Dark mode + Toolbar popup controls
- **Small Promo Tile (`440×280`, Chrome Web Store):**
  - `store-assets/promo-small-440x280.png`

---

## 3. Chrome Web Store Submission Steps

Go to: https://chrome.google.com/webstore/devconsole

1. **Account Tab (first time only):**
   - Pay the one-time $5 registration fee.
   - Set **Publisher display name**: `Siddhant Madhur`
   - Set **Contact email**: `support@reocelot.com` and click the verification link sent to that inbox.
   - Under **Trader declaration**, select **Non-trader** (free personal/open-source project).
2. **Items → New Item:**
   - Upload `dist/boring-wiki-chrome.zip`.
3. **Store Listing Tab:**
   - Paste the **Description** above, choose category & language (`English`).
   - Upload `src/icons/icon128.png`, the three `1280×800` screenshots from `store-assets/`, and `store-assets/promo-small-440x280.png`.
   - **Homepage URL:** `https://smadhur.dev`
   - **Support URL:** `https://github.com/siddhantmadhur/boring-wiki/issues`
4. **Privacy Practices Tab (copy & paste each box):**

   - **Single Purpose Description:**
     ```text
     Transforms *.fandom.com wiki pages into a minimal, Wikipedia-style reading view by removing ads, popups, autoplay videos, and layout clutter.
     ```

   - **`storage` Justification:**
     ```text
     Used solely to save the user's local preferences (global enabled state, theme preference, and list of bypassed *.fandom.com wiki hostnames) via chrome.storage.local.
     ```

   - **`declarativeNetRequest` Justification:**
     ```text
     Used to block ad exchanges, trackers, autoplay video scripts, and popup/gate scripts strictly on *.fandom.com initiator domains via local static rules, and to add dynamic allow rules when a user bypasses a specific wiki.
     ```

   - **`activeTab` Justification:**
     ```text
     Used only when the user clicks the extension toolbar icon to read the active tab's hostname so the popup can show a per-wiki enable/bypass toggle for the currently open *.fandom.com wiki.
     ```

   - **Host Permission (`*://*.fandom.com/*`) Justification:**
     ```text
     Required to inject the Wikipedia-style reader stylesheets and DOM cleanup scripts on *.fandom.com pages and to scope declarativeNetRequest rules strictly to Fandom wikis. The extension does not access any non-Fandom websites.
     ```

   - **Are you using remote code?**
     - Select: **No, I am not using remote code.**

   - **Data Usage Checkboxes:**
     - Leave **all** data collection checkboxes **unchecked** (Boring Wiki collects zero user data).
     - Check the **Limited Use certification** boxes confirming you do not sell or transfer user data.
   - **Privacy Policy URL:**
     ```text
     https://github.com/siddhantmadhur/boring-wiki/blob/main/PRIVACY.md
     ```

5. **Distribution & Test Instructions:**
   - Visibility: **Public**, Free, All regions.
   - **Notes / Test Instructions for Reviewers (optional but recommended):**
     ```text
     Visit any *.fandom.com wiki article (for example https://elderscrolls.fandom.com/wiki/Whiterun or https://starwars.fandom.com/wiki/Luke_Skywalker). The page will load in a clean Wikipedia-style layout with ads, side rails, autoplay videos, and sign-in popups removed. Click the Boring Wiki toolbar icon to test global enable/disable, per-wiki bypass, and Light/Auto/Dark themes. Clicking "Edit" on an article automatically bypasses the reader layout so editing works normally. No account or login is required.
     ```
6. Click **Submit for Review** (typically 1–3 business days).

---

## 4. Firefox Add-ons (AMO) Submission Steps

Go to: https://addons.mozilla.org/developers/

1. Sign in with your Mozilla account and set your public display name to **Siddhant Madhur**.
2. Click **Submit a New Add-on** → **On this site** (listed publicly on AMO).
3. Upload `dist/boring-wiki-firefox.xpi`.
   - AMO automatically validates `manifest.json` (including `boring-wiki@smadhur.dev`, `strict_min_version: "140.0"`, and `data_collection_permissions: { required: ["none"] }`).
4. **Do You Need to Submit Source Code?**
   - Select **No**. All JavaScript and CSS in `dist/boring-wiki-firefox.xpi` is plain, unminified, unbundled, human-readable source code.
5. **Describe Your Add-on:**
   - **Name:** `Boring Wiki`
   - **Summary & Description:** Paste from Section 2 above.
   - **Categories:** `Appearance`, `Privacy & Security`
   - **Support Email:** `support@reocelot.com`
   - **Support Site:** `https://github.com/siddhantmadhur/boring-wiki/issues`
   - **Homepage:** `https://smadhur.dev`
   - **License:** `MIT License`
   - **Privacy Policy:** Check "This add-on has a privacy policy" or link `https://github.com/siddhantmadhur/boring-wiki/blob/main/PRIVACY.md` in the listing.
   - **Screenshots:** Upload the three `1280×800` screenshots from `store-assets/`.
6. **Notes for Reviewers:**
   ```text
   Boring Wiki strips ads, autoplay videos, side rails, and login popups on *.fandom.com and applies a minimal Wikipedia-style reading layout. All shipped JS and CSS is unminified vanilla code (no bundler/transpiler). To test, visit any *.fandom.com wiki article (e.g., https://elderscrolls.fandom.com/wiki/Whiterun) and click the toolbar icon to toggle global state, per-wiki bypass, or Light/Auto/Dark theme.
   ```
7. Click **Submit Version** (automated review often approves within minutes to a few hours).

---

## 5. Releasing Future Updates

1. Bump `"version"` in both `manifests/manifest.base.json` and `package.json` (e.g., `"1.0.1"`).
2. Run:
   ```bash
   npm test && npm run package
   ```
3. Upload the new `dist/boring-wiki-chrome.zip` to Chrome Web Store (**Package → Upload new package**) and `dist/boring-wiki-firefox.xpi` to Firefox AMO (**Upload New Version**).
