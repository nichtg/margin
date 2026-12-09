# landing

The landing page at `/`: before/after of a synthetic paper, an editor demo, calls to action into the tool.

| File | Purpose |
| --- | --- |
| `Landing.svelte` | The page: composes the sections in order and owns the page width and the shared `h2` style. |
| `Nav.svelte` | Sticky nav: brand mark, section links, the "Open Margin" call to action. |
| `Hero.svelte` | Headline, lede, call to action and the before/after paper with its toggle; owns the before/after mode and when it flips. |
| `Features.svelte` | The four feature cards. |
| `EditorSection.svelte` | "Wrong split? Fix it.": three verb-led ruled rows (Drag, Merge or split, Discard), each with a drawn gesture glyph, beside `EditorDemo`. |
| `HowItWorks.svelte` | The three steps, Drop, Edit (optional) and Download, as rows ruled like a notepad, right after the hero. |
| `Faq.svelte` | Common questions as ruled `<details>` disclosures. |
| `FinalCta.svelte` | Closing headline and call to action. |
| `Footer.svelte` | Name, GitHub link and the privacy line. |
| `links.ts` | Where the landing page links go: the tool (`TOOL`) and the source code (`SOURCE_CODE`). |
| `PaperPage.svelte` | First page of the synthetic paper or its Worksheet, blocks sliding between the two. |
| `EditorDemo.svelte` | Picture of the editor: drag a Question's end down, then merge Sub-parts; plays twice each time it comes into view, then rests on the edit. |
| `paper.ts` | Types for `paper.json`. |
| `reveal.ts` | Svelte action: fades an element in the first time it scrolls into view. |
| `unfold.ts` | Svelte action: animates a `<details>` open and shut with the Web Animations API, keeping native keys. |

`paper.json` (generated, not listed above): the synthetic paper and its Worksheet. Regenerate with `npm run landing:paper` (`../../../scripts/landingPaper.ts`).

## Connects

- Mounted by `../../landing.ts`. Uses `../app.css` tokens and `.reveal` classes.
- `paper.json` comes from running the real engine on a synthetic paper; `tests/ui/landingPaper.test.ts` fails when it is stale.

## Why and gotchas

- The landing page never takes files; every call to action opens the tool.
- One component per section so each can change on its own. A section's state (such as the hero's before/after mode) lives in that section.
- The shared `h2` rule is `:global(.landing h2)`, not `.landing :global(h2)`: Svelte 5 scopes later selector parts with `:where()`, so the latter would tie with sections' own `.x h2` overrides and win by source order.
- `.reveal` hidden state is added by the action, so no-JS and SSR show everything.
- Positions in PDF points; `PaperPage` scales by a `--pt` custom property (`100cqw / page width`; page is a size container).
- Reduced motion: no loops, the edited state or Worksheet shown still; FAQ items toggle natively.
- `unfold` keeps `<details open>` through the closing run and marks it `.closing`, so style the open chevron with `[open]:not(.closing)`. Its `toggle` listener follows items the browser opens itself (find-in-page). Answers fade in after 15% of the 240ms run and fade out by 60% of it.
- Yellow highlighter stroke is the one deliberate yellow outside a selected Question: brand signature.
- Copy claims only what Margin backs up (`tests/ui/landing.test.ts` bans phrases).
- Before/after flips every few seconds until the visitor picks a side. Editor demo plays twice each time it scrolls into view (WCAG 2.2.2): its resting styles are the edited state, and each run eases back to the start, so every run ends on the edit and reduced motion needs no override. At 40rem and below the demo widens into the page padding so its text stays at least 11px.
