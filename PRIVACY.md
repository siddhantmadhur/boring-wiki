# Privacy Policy for Boring Wiki

**Effective Date:** December 19, 2026  
**Developer:** Siddhant Madhur  
**Contact:** support@smadhur.dev  
**Website:** https://smadhur.dev  
**Source Code:** https://github.com/siddhantmadhur/boring-wiki

## Summary

Boring Wiki does not collect, sell, or transmit personal data, browsing history, or analytics. Everything runs locally in your browser.

## Local Storage

Boring Wiki uses `storage.local` on your device to save three settings:

- `enabled`: whether the extension is turned on or paused
- `theme`: your chosen theme (`light`, `auto`, or `dark`)
- `disabledWikis`: any `*.fandom.com` subdomains where you turned the extension off

It also caches your enabled state and theme in `sessionStorage` on visited `*.fandom.com` pages so pages do not flash unstyled while loading. None of this data leaves your browser.

## Permissions

- **`storage`**: Saves the three local preferences listed above.
- **`declarativeNetRequest`**: Blocks ad, tracker, and autoplay video requests on `*.fandom.com` using static rules bundled with the extension, plus local allow rules when you bypass a specific wiki.
- **`activeTab`**: Reads the current tab's hostname when you click the toolbar icon so the popup can show a toggle for that wiki.
- **Host access (`*://*.fandom.com/*`)**: Applies the stylesheet and layout cleanup on `*.fandom.com` pages. Boring Wiki does not run on any other site.

## Third-Party Services

Boring Wiki does not load remote scripts, trackers, or third-party analytics.

## Updates

Any future changes to this policy will be posted at this URL with an updated effective date.

## Contact

Questions or issues: email **support@smadhur.dev** or open an issue at https://github.com/siddhantmadhur/boring-wiki/issues.
