# landing

The landing page at `/`: before/after of a synthetic paper, an editor demo, calls to action into the tool.

| File | Purpose |
| --- | --- |
| `Landing.svelte` | The page: composes the sections in order and owns the shared `h2` style. |
| `Nav.svelte` | Sticky nav: skip link, brand mark, section links, call to action that turns solid once the hero's has scrolled away. |
| `centreInk.ts` | Svelte action: moves the mark's "M" so its ink, measured from the loaded font, sits on the tile's centre. |
| `Hero.svelte` | Headline, lede, call to action and the before/after paper with its toggle; owns the before/after mode. |
| `Features.svelte` | The four feature cards. |
| `EditorSection.svelte` | The editor pitch beside `EditorDemo`. |
| `HowItWorks.svelte` | The three steps (Drop, Edit (optional), Download) as a ruled list, numerals left of a margin rule; follows the hero. |
| `Faq.svelte` | Common questions as `<details>` disclosures. |
| `FinalCta.svelte` | Closing headline and call to action. |
| `Footer.svelte` | Name, GitHub link, privacy line. |
| `links.ts` | Where the landing page links go: the tool (`TOOL`), the source code, and the ids the nav targets (`MAIN_ID`, `HERO_CTA_ID`). |
| `PaperPage.svelte` | First page of the synthetic paper or its Worksheet, blocks sliding between the two. |
| `EditorDemo.svelte` | Looping picture of the editor: drag a Question's end down, then merge Sub-parts. |
| `paper.ts` | Types for `paper.json`. |
| `reveal.ts` | Svelte action: fades an element in the first time it scrolls into view. |

`paper.json` (generated, not listed above): the synthetic paper and its Worksheet. Regenerate with `npm run landing:paper` (`../../../scripts/landingPaper.ts`).

## Connects

- Mounted by `../../landing.ts`. Uses `../app.css` tokens and `.reveal` classes.
- `paper.json` comes from running the real engine on a synthetic paper; `tests/ui/landingPaper.test.ts` fails when it is stale.

## Why and gotchas

- The landing page never takes files; every call to action opens the tool and reads "Make a worksheet".
- The nav watches the hero's button by its id (`HERO_CTA_ID`), not by structure, so the hero can change freely as long as its button keeps the id.
- One component per section so each can change on its own. A section's state (such as the hero's before/after mode) lives in that section.
- The shared `h2` rule is `:global(.landing h2)`, not `.landing :global(h2)`: Svelte 5 scopes later selector parts with `:where()`, so the latter would tie with sections' own `.x h2` overrides and win by source order.
- `.reveal` hidden state is added by the action, so no-JS and SSR show everything.
- Positions in PDF points; `PaperPage` scales by a `--pt` custom property (`100cqw / page width`; page is a size container).
- Reduced motion: no loops, the edited state or Worksheet shown still.
- Flat Desk Rule: nothing casts a shadow at rest; separate with Faint Rules, Ruled Edge outlines (pages: 1px, 3px corners) or the stitch line. Corners come from the radius scale, plus the 3px page corner and the mark's 4px/9px. `tests/ui/visualSystem.test.ts` checks both; `e2e/landing.spec.ts` checks computed shadows.
- The mark's spine is a gradient, not a border, so the glyph centres on the whole 32px tile. The glyph's line-height equals the tile so its baseline lands on a whole pixel; `centreInk` then shifts it by the measured ink offset once fonts are ready.
- Yellow highlighter stroke is the one deliberate yellow outside a selected Question: brand signature.
- Copy claims only what Margin backs up (`tests/ui/landing.test.ts` bans phrases).
- Before/after flips every few seconds until the visitor picks a side. Editor demo plays only while on screen.
