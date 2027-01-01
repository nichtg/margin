# landing

The landing page at `/`: before/after of a synthetic paper, an editor demo, calls to action into the tool.

| File | Purpose |
| --- | --- |
| `Landing.svelte` | The page: composes the sections in order and owns the page width, the shared `h2` style and the line drawings' strokes. |
| `Nav.svelte` | Sticky nav: brand mark, section links, the "Make a worksheet" call to action (an outline while the hero's is on screen, solid after). |
| `Hero.svelte` | Headline with its highlighter, lede, call to action, the sample link and the annotated page; owns the before/after mode and when it flips. |
| `AnnotatedPage.svelte` | The hero's Worksheet page on its stack, the Source PDF / Worksheet toggle and the four margin notes (the "Features" target), with their marks, brace and leaders; at 52rem and below, the same notes as a plain list with drawings. |
| `WorkingSpaceLabel.svelte` | At 52rem and below: the arrow spanning the first Working Space on the hero's Worksheet, and the words beside it. |
| `FeatureGlyph.svelte` | SVG: the small line drawing beside a feature in the phone list (share, batch, private). |
| `marginNotes.ts` | The margin notes' copy, the form each takes at 52rem and below (a label in the picture, or a drawing in the list), and where their marks, brace, leaders and the first Working Space sit, in PDF points. |
| `highlighter.ts` | Svelte action: measures the headline highlighter's band from the loaded font. |
| `fontMeasure.ts` | Measures text ink in em with a canvas, and runs a step once the fonts have loaded, for `highlighter.ts` and `centreInk.ts`. |
| `EditorSection.svelte` | "Wrong split? Fix it.": three verb-led ruled rows (Drag, Merge or split, Discard), each with a drawn gesture glyph, beside `EditorDemo`. |
| `HowItWorks.svelte` | The three steps, Drop, Edit (optional) and Download, as rows ruled like a notepad, right after the hero. |
| `ReadyToWrite.svelte` | "Ready to write on": heading row, then the desk drawing between its two margin notes, each level with its page's first Working Space; at 52rem and below, the same objects stacked down the page instead. |
| `PrintedSheet.svelte` | SVG: the printed A4 Worksheet page, a little askew, with a pencil (placed by the caller). |
| `Tablet.svelte` | SVG: an 11-inch tablet showing the Worksheet page, with its stylus. |
| `DeskWorksheet.svelte` | SVG: one desk page in PDF points: the paper's text, its lined or grid Working Space and the handwriting. |
| `desk.ts` | The two desk pages laid out from `paper.json` (printed: a quarter page each, lined; tablet: half a page, grid), the objects' sizes in mm, and where a page point lands on the desk. |
| `Faq.svelte` | Common questions as ruled `<details>` disclosures. |
| `FinalCta.svelte` | Closing headline and call to action. |
| `Footer.svelte` | Name and GitHub link. |
| `links.ts` | Where the landing page links go: the tool (`TOOL`), the tool with the sample paper (`SAMPLE_PAPER`) and the source code (`SOURCE_CODE`); the hero call to action's id (`HERO_CTA_ID`) the nav watches. |
| `centreInk.ts` | Svelte action: moves a glyph so its ink, measured from the loaded font, sits on its tile's centre (the "M" mark). Only the ink comes from the canvas, measured at 1000px because canvas rounds ink bounds to whole pixels; the advance and the baseline are read from layout, which rounds font metrics differently per platform (Linux put the baseline 0.7px off the font's own metrics). |
| `PaperPage.svelte` | First page of the synthetic paper or its Worksheet, blocks sliding between the two. |
| `editorDemo.ts` | How much of `EditorDemo` must be on screen before it plays (`STARTING_FRACTION`); its browser test scrolls to just past it. |
| `EditorDemo.svelte` | Picture of the editor: drag a Question's end down, then merge Sub-parts; plays twice each time it comes into view, then rests on the edit. |
| `paper.ts` | Types for `paper.json`, and the page geometry the landing and link preview share (page size, foot margin, line baselines, block heights, Worksheet positions, shown height). |
| `reveal.ts` | Svelte action: fades an element in the first time it scrolls into view. |
| `unfold.ts` | Svelte action: animates a `<details>` open and shut with the Web Animations API, keeping native keys. |

`paper.json` (generated, not listed above): the synthetic paper and its Worksheet. Regenerate with `npm run landing:paper` (`../../../scripts/landingPaper.ts`).

## Connects

- Mounted by `../../landing.ts`. Uses `../app.css` tokens and `.reveal` classes.
- `paper.json` comes from running the real engine on a synthetic paper; `tests/ui/landingPaper.test.ts` fails when it is stale.

## Why and gotchas

- At 52rem and below the hero has no numbers, because there are no lines to join them to the page. The picture labels its first Working Space itself (`WorkingSpaceLabel`), so that note (the one whose `narrowForm` is `pictureLabel`) leaves the visible list but stays in it for screen readers. The label and the drawings are `aria-hidden`: every width has one “Features” list, each feature read once.
- The Working Space label's box ends where the picture's right-hand fade starts (`--right-fade-from`), so a wider serif wraps the words instead of fading them.
- The list sets `role="list"` because Safari drops list semantics from a list with no markers, and `scroll-margin-top` at 52rem and below so the nav's “Features” link lands it clear of the sticky nav.
- The landing page never takes files; every call to action opens the tool.
- One component per section so each can change on its own. A section's state (such as the hero's before/after mode) lives in that section.
- The shared `h2` rule is `:global(.landing h2)`, not `.landing :global(h2)`: Svelte 5 scopes later selector parts with `:where()`, so the latter would tie with sections' own `.x h2` overrides and win by source order.
- Small line drawings (`FeatureGlyph`, `EditorSection`) share `.line-drawing` in `Landing.svelte`: Graphite by default, `.gesture` in Soft Ink, `.faint` for writing on a page. `EditorSection`'s keep 1.25px strokes at their size (`non-scaling-stroke`); `FeatureGlyph`'s scale with the drawing.
- `.reveal` hidden state is added by the action, so no-JS and SSR show everything.
- Positions in PDF points; `PaperPage` scales by a `--pt` custom property (`100cqw / page width`; page is a size container).
- Reduced motion: no loops, the edited state or Worksheet shown still; FAQ items toggle natively.
- `unfold` keeps `<details open>` through the closing run and marks it `.closing`, so style the open chevron with `[open]:not(.closing)`. Its `toggle` listener follows items the browser opens itself (find-in-page). Answers fade in after 15% of the 240ms run and fade out by 60% of it.
- Landing buttons are styled in `Landing.svelte` under `.landing`, not in `app.css`: solid Bound Black at rest, colour eased on hover, shadow only on hover and press, never lifting. The tool's buttons are unchanged.
- Flat Desk Rule: no landing rule casts a resting shadow; pages use a 1px Ruled Edge outline (`tests/ui/visualSystem.test.ts`).
- Yellow highlighter stroke is the one deliberate yellow outside a selected Question: brand signature.
- The desk is one SVG at 1 unit = 1 mm, so the A4 sheet (210×297) and the tablet (180×250) keep their true relative size. The objects draw themselves at the origin and rotate about their own centre; the section places them, so the narrow stack can lay the same objects out again. Strokes use `vector-effect: non-scaling-stroke` to stay hairline at any size. Frame colour comes from the section's `--desk-frame`.
- At 52rem and below the desk hides and the stack shows: a view 162mm wide (about 2.4px a mm on a phone), the sheet bleeding off the right edge and the tablet set down over its foot, faded out with a mask. The stack clips only sideways (`overflow-x: clip`) and keeps 24px below the drawing so the tablet note's third line at 320 is not cut. The desk and the stack share one container and the same two notes (read once; the notes move by CSS), each with its own SVG; a hidden element would never scroll into view to be revealed.
- Desk notes are positioned with container query units: the scene's width is `100cqw` minus the two note columns and gaps, times the Working Space's height as a fraction of the view's width.
- Copy claims only what Margin backs up (`tests/ui/landing.test.ts` bans phrases).
- Wider than 52rem the before/after flips from page load every few seconds. At 52rem and below it turns into the Worksheet once, a wait after half of the picture is first on screen (after page load if the browser has no `IntersectionObserver`), and stays. Picking a side stops both for good; crossing 52rem keeps the view and starts the other behaviour. Question Editor demo plays twice each time it scrolls into view (WCAG 2.2.2), starting once 30% of it shows and stopping only when none does: playing makes it taller, so stopping at 30% too made it restart without end at that edge. Its resting styles are the edited state, and each run eases back to the start, so every run ends on the edit and reduced motion needs no override. At 40rem and below the demo widens into the page padding so its text stays at least 11px.
