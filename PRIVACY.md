# Privacy Policy — Boring Wiki

**Effective Date:** December 19, 2026  
**Developer:** Siddhant Madhur  
**Contact:** support@reocelot.com  
**Website:** https://smadhur.dev  
**Source Code:** https://github.com/siddhantmadhur/boring-wiki

## Overview

**Boring Wiki** is a browser extension for Chrome and Firefox that removes ads, popups, autoplay video players, and layout clutter from `*.fandom.com` wiki pages and restyles them into a minimal, encyclopedic reading view.

**Boring Wiki does not collect, store externally, sell, or transmit any personal data, browsing history, or telemetry.**

## What Data Is Stored (Locally Only)

Boring Wiki uses your browser's built-in `storage.local` API strictly on your own device to remember your preferences:

- Whether Boring Wiki is globally enabled or paused (`enabled`)
- Your selected appearance theme (`light`, `auto`, or `dark`)
- Any specific `*.fandom.com` subdomains you chose to bypass (`disabledWikis`)

A temporary per-tab `sessionStorage` cache of your enabled/theme state is also stored locally on visited `*.fandom.com` origins solely to prevent visual flicker when loading pages.

This data **never leaves your browser** and is never transmitted to the developer or any third party.

## Permissions Used

- **`storage`**: Saves your local preferences (`enabled`, `theme`, `disabledWikis`) on your device.
- **`declarativeNetRequest`**: Blocks known ad, tracker, autoplay video, and popup network requests strictly on `*.fandom.com` pages using local static and dynamic rules inside your browser. No URLs or request metadata are sent externally.
- **`activeTab`**: Checks the hostname of the currently active tab *only when you open the toolbar popup* so you can toggle per-wiki bypass for the Fandom wiki you are viewing.
- **Host access (`*://*.fandom.com/*`)**: Applies the clean layout, removes clutter and popups, and repairs text contrast on `*.fandom.com` wiki pages. Boring Wiki does not run on any other websites.

## Third-Party Services & Analytics

Boring Wiki does not include analytics, crash reporters, tracking pixels, external scripts, or remote code of any kind.

## Changes to This Policy

If this privacy policy changes in a future version, the updated policy will be published at this URL with a revised effective date.

## Contact

If you have questions or privacy concerns, please email **support@reocelot.com** or open an issue at https://github.com/siddhantmadhur/boring-wiki/issues.
