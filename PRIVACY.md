# Privacy Policy for Boring Wiki

**Effective Date:** December 19, 2026  
**Developer:** Siddhant Madhur  
**Contact:** support@smadhur.dev  
**Website:** https://smadhur.dev  
**Source Code:** https://github.com/siddhantmadhur/boring-wiki

## Summary

Boring Wiki does not collect, sell, or transmit personal data, browsing history, or analytics. Everything runs locally in your browser.

## Local Storage

Boring Wiki uses `storage.local` on your device to save two settings:

- `enabled`: whether the extension is turned on or paused
- `theme`: your chosen theme (`light`, `auto`, or `dark`)

It also caches your enabled state and theme in `sessionStorage` on visited `*.fandom.com` pages so pages do not flash unstyled while loading. None of this data leaves your browser.

## Permissions

- **`storage`**: Saves the two local preferences listed above.
- **`declarativeNetRequest`**: Blocks ad, tracker, and autoplay video requests on `*.fandom.com` using static rules bundled with the extension.
- **Content scripts (`*://*.fandom.com/*`)**: Applies the stylesheet and layout cleanup on `*.fandom.com` pages. Boring Wiki does not run on any other site and does not request `tabs`, `activeTab`, or `host_permissions`.

## Third-Party Services

Boring Wiki does not load remote scripts, trackers, or third-party analytics.

## Updates

Any future changes to this policy will be posted at this URL with an updated effective date.

## Contact

Questions or issues: email **support@smadhur.dev** or open an issue at https://github.com/siddhantmadhur/boring-wiki/issues.
