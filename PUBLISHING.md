# Publishing Guide for Boring Wiki

Account details, store copy, permission justifications, and upload steps for the Chrome Web Store and Firefox Add-ons (AMO).

## 1. Before Submitting

Push `PRIVACY.md`, `LICENSE`, and your latest changes to `main` so these URLs are live:

- **Privacy Policy URL:** `https://github.com/siddhantmadhur/boring-wiki/blob/main/PRIVACY.md`
- **Support URL:** `https://github.com/siddhantmadhur/boring-wiki/issues`
- **Homepage URL:** `https://smadhur.dev`
- **Source Code:** `https://github.com/siddhantmadhur/boring-wiki`

Build fresh packages:

```bash
npm test && npm run package
```

Outputs:
- Chrome: `dist/boring-wiki-chrome.zip`
- Firefox: `dist/boring-wiki-firefox.xpi`

### Developer Account Details

| Field | Value | Notes |
| --- | --- | --- |
| **Developer Name** | `Siddhant Madhur` | Shown publicly on both stores |
| **Support Email** | `support@smadhur.dev` | Publicly listed; click the verification link sent to your inbox |
| **Chrome Web Store Fee** | `$5 USD` (one-time) | Requires a Google account with 2-Step Verification enabled |
| **Firefox AMO Fee** | Free | Uses a Mozilla account (`accounts.firefox.com`) |
| **EU DSA Trader Status** | Non-trader | Free, non-commercial extension (no street address or phone number required) |
| **License** | MIT | Matches `LICENSE` in the repo |
| **Firefox Add-on ID** | `boring-wiki@smadhur.dev` | Set in `manifests/manifest.firefox.json` |

---

## 2. Store Listing Copy

### Name
```text
Boring Wiki
```

### Short Description / Summary (106 chars; Chrome limit 132, Firefox limit 250)
```text
Makes *.fandom.com wikis look like Wikipedia. Strips ads, popups, autoplay videos, sidebars, and clutter.
```

### Detailed Description
```text
Fandom wikis have great information, buried under ads, autoplay videos, sidebars, and sign-in popups. Boring Wiki strips all of that out and restyles *.fandom.com pages to look and read like Wikipedia.

What gets removed:
- Top banners, right-hand sidebars, sticky headers, and footer feeds
- Autoplay video players (JWPlayer, Connatix)
- Sign-in prompts, age gates, and scroll-locking overlays
- Ad and tracker requests on fandom.com

What stays and gets cleaned up:
- Centered article layout with Wikipedia-style typography, infoboxes, tables, and categories
- Sticky left table of contents on desktop with active section highlighting
- Top search bar for the current wiki (press "/" to focus), plus Main page and Random links
- Light theme by default to match custom wiki text colors, with Auto and Dark options in the popup
- Automatic contrast fixes for hardcoded dark boxes and custom wiki styling
- Interactive wiki elements (tabbers, collapsibles, sortable tables, image lightboxes) keep working
- Global on/off switch and automatic bypass on article edit and login pages

Privacy:
Boring Wiki collects no data and loads no remote code. Preferences stay in local browser storage.

Source code (MIT): https://github.com/siddhantmadhur/boring-wiki

Note: Boring Wiki is an independent project and is not affiliated with Fandom, Inc. or the Wikimedia Foundation.
```

### Categories
- **Chrome Web Store:** `Functionality & UI`
- **Firefox AMO:** `Appearance`, `Games & Entertainment`, `Privacy & Security`
- **Language:** `English`

### Visual Assets
- **Icon (`128x128`):** `src/icons/icon128.png`
- **Screenshots (`1280x800`, 24-bit RGB PNG):**
  1. `store-assets/screenshot-1-light.png`
  2. `store-assets/screenshot-2-before-after.png`
  3. `store-assets/screenshot-3-dark-popup.png`
- **Promo Tiles (Chrome Web Store):**
  - Small (`440x280`): `store-assets/promo-small-440x280.png`
  - Marquee (`1400x560`): `store-assets/promo-marquee-1400x560.png`

---

## 3. Chrome Web Store Submission

Dashboard: https://chrome.google.com/webstore/devconsole

1. **Account tab (first time):**
   - Pay the $5 one-time registration fee.
   - Set **Publisher display name** to `Siddhant Madhur`.
   - Set **Contact email** to `support@smadhur.dev` and confirm via the verification email.
   - Under **Trader declaration**, choose **Non-trader**.
2. **Items -> New Item:** Upload `dist/boring-wiki-chrome.zip`.
3. **Store Listing tab:**
   - Paste the description above, set category and language (`English`).
   - Upload `src/icons/icon128.png`, the three `1280x800` screenshots, and `store-assets/promo-small-440x280.png`.
   - **Homepage URL:** `https://smadhur.dev`
   - **Support URL:** `https://github.com/siddhantmadhur/boring-wiki/issues`
4. **Privacy Practices tab:**

   - **Single Purpose Description:**
     ```text
     Restyles *.fandom.com wiki pages into a minimal Wikipedia-style reading layout by removing ads, popups, autoplay videos, and sidebars.
     ```

   - **`storage` Justification:**
     ```text
     Stores local user settings (global enabled state and Light/Auto/Dark theme preference) in chrome.storage.local.
     ```

   - **`declarativeNetRequest` Justification:**
     ```text
     Blocks ad exchanges, trackers, and autoplay video requests strictly on *.fandom.com initiator domains using bundled static rules.
     ```

   - **Remote code:** Select **No, I am not using remote code.**
   - **Data Usage:** Leave all data collection boxes unchecked, check the Limited Use certifications, and set **Privacy Policy URL** to:
     ```text
     https://github.com/siddhantmadhur/boring-wiki/blob/main/PRIVACY.md
     ```

5. **Distribution & Reviewer Notes:**
   - Public, Free, All regions.
   - **Reviewer instructions:**
     ```text
     Open any *.fandom.com wiki article (for example https://elderscrolls.fandom.com/wiki/Whiterun or https://starwars.fandom.com/wiki/Luke_Skywalker). Ads, sidebars, autoplay videos, and sign-in popups are hidden and the article renders in a Wikipedia-style layout. Click the Boring Wiki icon in the toolbar to test the global toggle and Light/Auto/Dark themes. Clicking Edit on an article bypasses the extension automatically. No login required.
     ```
6. Click **Submit for Review**.

---

## 4. Firefox Add-ons (AMO) Submission

Dashboard: https://addons.mozilla.org/developers/

1. Sign in with your Mozilla account and set your display name to `Siddhant Madhur`.
2. Click **Submit a New Add-on** -> **On this site** and upload `dist/boring-wiki-firefox.xpi`.
3. **Source code prompt:** Select **No** (all JS/CSS in the package is plain, unminified source code).
4. **Listing details:**
   - **Name:** `Boring Wiki`
   - **Summary & Description:** Paste from Section 2 above.
   - **Categories:** `Appearance`, `Games & Entertainment`, `Privacy & Security`
   - **Support Email:** `support@smadhur.dev`
   - **Support Site:** `https://github.com/siddhantmadhur/boring-wiki/issues`
   - **Homepage:** `https://smadhur.dev`
   - **License:** `MIT License`
   - **Privacy Policy:** Link `https://github.com/siddhantmadhur/boring-wiki/blob/main/PRIVACY.md`
   - **Screenshots:** Upload the three `1280x800` PNGs from `store-assets/`.
5. **Notes for Reviewers:**
   ```text
   Boring Wiki strips ads, autoplay videos, sidebars, and popups on *.fandom.com and applies a Wikipedia-style reading layout. All JS and CSS in the package is unminified vanilla source with no bundler or transpiler. Visit any *.fandom.com article (such as https://elderscrolls.fandom.com/wiki/Whiterun) and click the toolbar icon to test the global toggle and theme switching.
   ```
6. Click **Submit Version**.

---

## 5. Publishing Updates & Automation

### Release from a Git tag (no manual version edits needed)
1. Push a numeric `v*` tag:
   ```bash
   git tag v1.0.1
   git push origin v1.0.1
   ```
2. `.github/workflows/release.yml` strips the leading `v` (`1.0.1`), runs `npm test`, injects `1.0.1` into both Chrome and Firefox manifests via `npm run package -- --version=1.0.1`, creates a GitHub Release with `boring-wiki-chrome.zip` and `boring-wiki-firefox.xpi`, and optionally auto-publishes when store secrets are configured:
   - **Chrome Web Store** (optional): `CWS_PUBLISHER_ID`, `CWS_EXTENSION_ID`, `CWS_CLIENT_ID`, `CWS_CLIENT_SECRET`, `CWS_REFRESH_TOKEN`
   - **Firefox AMO** (optional): `AMO_JWT_ISSUER`, `AMO_JWT_SECRET` (from https://addons.mozilla.org/developers/addon/api/key/)

### Local build with a custom version
```bash
npm run package -- --version=1.0.1
```
*(When `HEAD` is checked out on a `v*` tag, `npm run package` also picks up that tag version automatically.)*

### Other GitHub Actions workflows
- **CI (`.github/workflows/ci.yml`)**: Runs tests and builds Chrome/Firefox packages on every push and PR.
- **Weekly Fandom Monitor (`.github/workflows/monitor-fandom.yml`)**: Runs every Monday against live Fandom wikis using headless Chromium with the unpacked extension and opens a `fandom-regression` GitHub issue if a DOM or anti-adblock regression appears.

