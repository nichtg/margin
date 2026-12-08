# landing

The landing page at `/`: before/after of a synthetic paper, an editor demo, calls to action into the tool.

| File | Purpose |
| --- | --- |
| `Landing.svelte` | The page: composes the sections in order and owns the shared `h2` style. |
| `Nav.svelte` | Sticky nav: skip link, brand mark, section links, call to action that is solid only while neither the hero's nor the closing one is in view. |
| `fontInk.ts` | `measureInk` (a text's ink box in ems, from the loaded font) and `onceFontsReady` (runs once fonts load, unless the action was destroyed first), for `centreInk` and `highlighter`. |
| `centreInk.ts` | Svelte action: moves the mark's "M" so its ink, measured from the loaded font, sits on the tile's centre. |
| `Hero.svelte` | Headline, lede, call to action, sample-paper link and eligibility note beside the annotated page; owns the before/after mode and when it flips. |
| `AnnotatedPage.svelte` | The before/after paper on its stack, with its toggle and the four margin notes (the Features target): circles, leaders and brace on wide screens, a ruled list on phones. |
| `marginNotes.ts` | The margin notes' copy and where their circles, leaders and brace go, in PDF points. |
| `highlighter.ts` | Svelte action: sizes the headline's highlighter stroke from cap height to under the baseline of the loaded font. |
| `EditorSection.svelte` | The editor as a safety net: heading, ruled list of edits and a margin-note aside, beside `EditorDemo`. |
| `HowItWorks.svelte` | The three steps (Drop, Edit (optional), Download) as a ruled list, numerals left of a margin rule; follows the hero. |
| `Faq.svelte` | Common questions as `<details>` disclosures on ruled lines. |
| `unfold.ts` | Svelte action: animates a `<details>` open and shut with the Web Animations API, reversing mid-way; native toggle under reduced motion. |
| `WorksheetInUse.svelte` | One Worksheet page from `paper.json` in use: in a flat tablet frame with a stylus, and as a printed A4 sheet, with a note that the student chooses the working space. Follows the FAQ. |
| `FinalCta.svelte` | Closing headline and call to action (`FINAL_CTA_ID`). |
| `Footer.svelte` | Name and GitHub link. |
| `links.ts` | Where the landing page links go: the tool (`TOOL`), the tool with the sample paper (`SAMPLE_PAPER`, `/app#sample`), the source code, and the ids the nav targets and watches (`MAIN_ID`, `HERO_CTA_ID`, `FINAL_CTA_ID`). |
| `PaperPage.svelte` | First page of the synthetic paper or its Worksheet, blocks sliding between the two. |
| `EditorDemo.svelte` | Picture of the editor in a stitched outline: drag a Question's end down over its left-out lines, then merge Sub-parts. |
| `paper.ts` | Types for `paper.json` and `PaperMode` (source or worksheet), plus where blocks go: `blockHeight`, `worksheetTop` and `shownHeight` (how much of the page the hero shows). |
| `PaperLines.svelte` | A block's lines of paper text, placed in PDF points by the `--pt` it inherits. Used by `PaperPage` and `WorksheetInUse`. |
| `motion.ts` | `prefersReducedMotion()`, for scripts that animate. |
| `reveal.ts` | Svelte action: fades an element in the first time it scrolls into view. |

`paper.json` (generated, not listed above): the synthetic paper and its Worksheet. Regenerate with `npm run landing:paper` (`../../../scripts/landingPaper.ts`).

## Connects

- Mounted by `../../landing.ts`. Uses `../app.css` tokens and `.reveal` classes.
- `paper.json` comes from running the real engine on a synthetic paper; `tests/ui/landingPaper.test.ts` fails when it is stale.

## Why and gotchas

- The landing page never takes files; every call to action opens the tool and reads "Make a worksheet". The sample-paper link is a quiet text link, not a `.btn`, so it never counts as a call to action.
- `--nav-height` on `.landing` (`Landing.svelte`) is the nav's height: the nav, its observer's top margin and the sections' `scroll-margin-top` all follow it.
- The nav watches the hero's and the closing buttons by id (`HERO_CTA_ID`, `FINAL_CTA_ID`), not by structure, so those sections can change freely as long as their buttons keep the ids. Only one solid black button is ever in view.
- One component per section so each can change on its own. A section's state (such as the hero's before/after mode) lives in that section.
- The shared `h2` rule is `:global(.landing h2)`, not `.landing :global(h2)`: Svelte 5 scopes later selector parts with `:where()`, so the latter would tie with sections' own `.x h2` overrides and win by source order.
- `.reveal` hidden state is added by the action, so no-JS and SSR show everything.
- Positions in PDF points; `PaperPage` scales by a `--pt` custom property (`100cqw / page width`; page is a size container).
- Reduced motion: no loops, the edited state or Worksheet shown still.
- Flat Desk Rule: nothing casts a shadow at rest; separate with Faint Rules, Ruled Edge outlines (pages: 1px, 3px corners) or the stitch line. Corners come from the radius scale, plus the 3px page corner and the mark's 4px/9px. `tests/ui/visualSystem.test.ts` checks both; `e2e/landing.spec.ts` checks computed shadows.
- The mark's spine is a gradient, not a border, so the glyph centres on the whole 32px tile. The glyph's line-height equals the tile so its baseline lands on a whole pixel; `centreInk` then shifts it by the measured ink offset once fonts are ready.
- Yellow highlighter stroke is the one deliberate yellow outside a selected Question: brand signature. It is a full-height ~58% wash, so `tests/ui/visualSystem.test.ts` checks ink on it reaches 4.5:1.
- Copy claims only what Margin backs up (`tests/ui/landing.test.ts` bans phrases).
- Before/after first flips 2.8s after the hero enters view, then every 5.2s, until the visitor picks a side.
- The hero may run to 86rem (`.landing`'s width); `Landing.svelte` holds every other section of `main` to 72rem. Below 90rem the copy sits above the page: beside it the column is too narrow for a two-line headline.
- Paper text is 11pt or more, so `--pt` never drops below `--min-pt` (1px, `../app.css`) and paper text never below 11px: where a frame is narrower than the page, the page crops (hero on phones, Worksheet-in-use frames) instead of shrinking.
- Editor demo: its resting styles are the edited state; the animation rewinds to the unedited state and plays it out a few times (finite, WCAG 2.2.2) each time it comes into view, so it ends, and reduced motion stays, on the edit. Its `--pt` has the `--min-pt` floor; the page clips instead, and the grip label hides on phones where it would cover the left-out lines.
