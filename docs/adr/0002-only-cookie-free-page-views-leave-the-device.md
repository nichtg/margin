# Only cookie-free page views leave the device

The privacy statement on the main page says that PDFs never leave the device, that nothing is kept after processing, and that nothing about a student's files or Rule Sets is recorded or sent. The only data Margin sends anywhere is Cloudflare Web Analytics page views, which use no cookies. Cloudflare Pages injects the analytics beacon at the edge, so the repo contains no analytics code or token.

`tests/privacy/noLeaks.test.ts` guards this: app code may not use network APIs (`fetch`, `XMLHttpRequest`, `sendBeacon`, WebSockets), load third-party scripts, or use any persistent store other than `localStorage`, which holds the student's Rule Sets and the id of the Rule Set they used last, and nothing else: no file names and no PDF data.

## Considered Options

- **No analytics at all**: simplest to explain, but we would not know whether anyone uses Margin.
- **Analytics with events (files processed, Questions found)**: more useful, but it would record facts about a student's files, which the privacy statement rules out.

## Consequences

- A Share Link must carry its Rule Set in the URL fragment (`#...`), never the path or query string. Browsers do not send the fragment to the server, so the page-view beacon cannot record a Rule Set.
- Source PDF file names and Rule Set names must not appear in the page URL or the page title.
- Changing what leaves the device means changing the privacy statement, this ADR, and the guard test together.
