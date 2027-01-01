---
name: Margin
description: Past-year papers and Tutorials turned into Worksheets with room to think, under every Question.
colors:
  desk-cream: "#f3efe6"
  cover-cream: "#faf7f1"
  raised-sheet: "#fdfbf7"
  pressed-paper: "#ebe6da"
  page-white: "#fffdf9"
  notebook-ink: "#23201b"
  soft-ink: "#4a443a"
  pencil-grey: "#615b50"
  faded-pencil: "#776f62"
  faint-rule: "#e0d9ca"
  ruled-edge: "#c4bba8"
  graphite: "#8c8373"
  bound-black: "#2a2620"
  bound-black-deep: "#110f0c"
  bound-black-ink: "#faf7f1"
  ribbon-wash: "#f3e8b8"
  highlighter-yellow: "#f5d76e"
  ok-green: "#38714b"
  warn-ochre: "#9a6a08"
  warn-ochre-ink: "#7a5206"
  warn-wash: "#f6ead0"
  danger-rust: "#a3361f"
  danger-wash: "#f6e3dc"
typography:
  display:
    fontFamily: "'Iowan Old Style', 'Charter', 'Cambria', Georgia, serif"
    fontSize: "clamp(40px, 5vw, 60px)"
    fontWeight: 500
    lineHeight: 1.08
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "'Iowan Old Style', 'Charter', 'Cambria', Georgia, serif"
    fontSize: "22px"
    fontWeight: 500
    lineHeight: 1.3
  title:
    fontFamily: "'Iowan Old Style', 'Charter', 'Cambria', Georgia, serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  body:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  control:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1
  help:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.42
  label:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "11px"
    fontWeight: 600
    lineHeight: 1.45
    letterSpacing: "0.08em"
  mono:
    fontFamily: "ui-monospace, 'Cascadia Mono', Consolas, monospace"
    fontSize: "13px"
    fontWeight: 500
rounded:
  xs: "6px"
  sm: "10px"
  md: "14px"
  lg: "20px"
spacing:
  half: "4px"
  "1": "8px"
  "2": "16px"
  "3": "24px"
  "4": "32px"
  "5": "40px"
  "6": "48px"
  "8": "64px"
components:
  button-primary:
    backgroundColor: "{colors.bound-black}"
    textColor: "{colors.bound-black-ink}"
    typography: "{typography.control}"
    rounded: "{rounded.sm}"
    height: "44px"
    padding: "0 20px"
  button-primary-hover:
    backgroundColor: "{colors.bound-black-deep}"
    textColor: "{colors.bound-black-ink}"
  button-secondary:
    backgroundColor: "{colors.raised-sheet}"
    textColor: "{colors.notebook-ink}"
    typography: "{typography.control}"
    rounded: "{rounded.sm}"
    height: "36px"
    padding: "0 14px"
  button-secondary-hover:
    backgroundColor: "{colors.page-white}"
  button-secondary-active:
    backgroundColor: "{colors.pressed-paper}"
  button-danger:
    backgroundColor: "{colors.raised-sheet}"
    textColor: "{colors.danger-rust}"
    rounded: "{rounded.sm}"
    height: "36px"
    padding: "0 14px"
  button-danger-hover:
    backgroundColor: "{colors.danger-wash}"
    textColor: "{colors.danger-rust}"
  button-disabled:
    backgroundColor: "{colors.pressed-paper}"
    textColor: "{colors.pencil-grey}"
  input:
    backgroundColor: "{colors.page-white}"
    textColor: "{colors.notebook-ink}"
    rounded: "{rounded.sm}"
    height: "36px"
    padding: "0 12px"
  segmented-track:
    backgroundColor: "{colors.pressed-paper}"
    rounded: "{rounded.sm}"
    padding: "3px"
  segmented-option:
    textColor: "{colors.pencil-grey}"
    rounded: "7px"
    height: "34px"
  segmented-option-selected:
    backgroundColor: "{colors.raised-sheet}"
    textColor: "{colors.notebook-ink}"
  view-switch-option:
    textColor: "{colors.pencil-grey}"
    rounded: "7px"
    height: "30px"
    padding: "0 12px"
  choice-key-selected:
    backgroundColor: "color-mix(in srgb, #f3e8b8 55%, #fdfbf7)"
    textColor: "{colors.notebook-ink}"
    rounded: "{rounded.sm}"
  switch-on:
    backgroundColor: "{colors.bound-black}"
    width: "36px"
    height: "20px"
  dialog:
    backgroundColor: "{colors.cover-cream}"
    textColor: "{colors.notebook-ink}"
    rounded: "{rounded.lg}"
    padding: "28px 28px 24px"
  tooltip:
    backgroundColor: "{colors.notebook-ink}"
    textColor: "{colors.cover-cream}"
    rounded: "{rounded.xs}"
    padding: "6px 10px"
  status-label:
    textColor: "{colors.pencil-grey}"
    typography: "{typography.label}"
  rule-set-chip:
    backgroundColor: "{colors.raised-sheet}"
    textColor: "{colors.notebook-ink}"
    rounded: "999px"
    height: "36px"
    padding: "0 12px 0 14px"
  menu:
    backgroundColor: "{colors.raised-sheet}"
    textColor: "{colors.notebook-ink}"
    rounded: "{rounded.md}"
    padding: "6px"
    width: "288px"
  menu-item-highlighted:
    backgroundColor: "{colors.pressed-paper}"
    rounded: "{rounded.xs}"
    height: "36px"
  card:
    backgroundColor: "{colors.cover-cream}"
    textColor: "{colors.notebook-ink}"
    rounded: "{rounded.lg}"
  drop-zone:
    backgroundColor: "{colors.raised-sheet}"
    textColor: "{colors.notebook-ink}"
    rounded: "{rounded.md}"
    padding: "20px 24px"
  drop-zone-over:
    backgroundColor: "{colors.page-white}"
  toast:
    backgroundColor: "{colors.bound-black}"
    textColor: "{colors.bound-black-ink}"
    rounded: "{rounded.sm}"
    height: "48px"
  sheet:
    backgroundColor: "{colors.cover-cream}"
    textColor: "{colors.notebook-ink}"
    rounded: "{rounded.lg}"
---

<!-- Tokens are extracted from src/ui/app.css and the Svelte components under src/ui, and are what ships today (refreshed 2026-12-09). Lines marked "In code" describe the tool screen as built; lines marked "Direction" were chosen on 2026-12-08 from the visual-system prototypes (The Good Notebook, Calm and tactile, Flat depth; Worksheet preview and narrow layout from The Annotated Margin) and are not in the code yet. Build toward them; re-run /impeccable document once they ship. -->

# Design System: Margin

## Overview

**Creative North Star: "The Good Notebook"**

Margin is a well-made stationery object: cream pages, ruled lines, near-black ink, one yellow highlighter. It is precise and a little tactile, never techy. The mood is **calm and tactile**: grain on the paper, stitched edges, controls that press down under the finger, generous leading, unhurried motion. Every notebook detail serves the tool. A student comes to make Worksheets fast, so the craft lives in the precise details (a stitched hem, a ruled writing line, a highlighter on the one thing that matters), not in decoration that slows the eye.

Depth is **flat at rest**. Surfaces are drawn on the desk with rules and stitching, not stacked with shadows; a shadow appears only as an answer to the hand (hover, press) or for a dialog that truly sits above the page.

The Worksheet preview is the subject of the tool screen. It sits at the centre like a page on the desk, and everything else (the Batch, the Editor note, the settings) lives in the margins around it, annotating it.

**Key Characteristics:**
- Warm cream paper with a fine grain, near-black ink, and a single highlighter yellow.
- Serif (Iowan Old Style) for headings and the page; system sans for controls.
- Flat surfaces separated by rules and stitched dashed edges; shadows only for state.
- Ruled lines are the signature: Working Space, writing-line inputs, dividers.
- The page in the centre, annotations in the margins.

## Colors

A warm, paper-and-ink palette: everything is cream, brown-grey ink, or the one yellow highlighter, with muted semantic colours that read as inks rather than signals.

### Primary
- **Bound Black** (`bound-black`): the notebook's cover colour. Primary buttons, the selected side of the landing page's Source PDF / Worksheet switch, the switch when on, the "M" mark, focus rings. It is the only strong fill on a screen.
- **Bound Black Deep** (`bound-black-deep`): hover and press for Bound Black.
- **Cover Cream on Black** (`bound-black-ink`): text and icons on Bound Black.

### Secondary
- **Highlighter Yellow** (`highlighter-yellow`): the highlighter pen. Marks the one thing that matters right now: the selected Question's heading on the page, the open paper's edge in the Batch, the focus underline on a writing-line input, the landing headline. Used as a wash (about 35–45% mixed with transparent) on text, never as a solid fill behind body copy. *Exception:* the landing headline's "every question." takes a chisel-tip band at about 60% wash (56–62%), full height from just above cap height to just under the baseline, behind the ink; it wipes in left to right (drawn still under reduced motion), and ink on it keeps 4.5:1.
- **Ribbon Wash** (`ribbon-wash`): a pale yellow for soft selected backgrounds. Selected choice keys take it at 55% in Raised Sheet (`--selected`, "pale ribbon").

### Neutral
- **Desk Cream** (`desk-cream`): the page background (the desk), always with the grain texture.
- **Cover Cream** (`cover-cream`): top bar, cards, dialogs.
- **Raised Sheet** (`raised-sheet`): secondary button faces.
- **Page White** (`page-white`): the Worksheet page, input wells, button hover.
- **Pressed Paper** (`pressed-paper`): pressed buttons, segmented track, disabled fills, Sub-part rows.
- **Notebook Ink** (`notebook-ink`): all body text and headings.
- **Soft Ink** (`soft-ink`): secondary text, margin notes, button hover borders.
- **Pencil Grey** (`pencil-grey`): help text, captions, labels. Lightest colour allowed for readable text.
- **Faded Pencil** (`faded-pencil`, `--placeholder`): placeholders only, always italic and starting "e.g.", so an empty field never looks filled. 4.88:1 on Page White; inputs sit on Page White, so don't use it on darker surfaces.
- **Faint Rule** (`faint-rule`): hairline dividers and card borders.
- **Ruled Edge** (`ruled-edge`): control borders, the page outline in flat depth, stronger rules.
- **Graphite** (`graphite`): unchecked switch track, link underlines, stitching (mixed to about 55%), the footnote marker outline. Not for text.

### Semantic inks
- **Ok Green** (`ok-green`): "Ready" status dot.
- **Warn Ochre** (`warn-ochre`), **Warn Ochre Ink** (`warn-ochre-ink`), **Warn Wash** (`warn-wash`): a paper needs a check. The ink variant is for text; the wash for backgrounds. Mixed to about 30–55%, ochre also draws the margin rules and the bracket on the page. One exception: the arrow labelling the Working Space in the narrow landing hero is full-strength Warn Ochre (see the annotated hero).
- **Danger Rust** (`danger-rust`), **Danger Wash** (`danger-wash`): destructive actions and failures. Danger buttons are outlined, never filled.

### Named Rules
**The One Highlighter Rule.** Highlighter Yellow marks at most one or two things per screen: what the student is looking at now. If everything is highlighted, nothing is.

**The Ink, Not Signal Rule.** Status colours are inks on paper: small dots, text and washes. No saturated banners, no red or green fills behind content.

## Typography

**Display Font:** Iowan Old Style (with Charter, Cambria, Georgia)
**Body Font:** system-ui (with -apple-system, Segoe UI)
**Mono Font:** ui-monospace (with Cascadia Mono, Consolas), for Question Label patterns and code-like input only.

**Character:** A bookish serif for the page and its headings, set beside a plain system sans for everything you click. The serif says "paper"; the sans says "tool".

### Hierarchy
- **Display** (500, clamp(40px, 5vw, 60px), 1.08): the landing page headline only.
- **Headline** (500, 22–26px, 1.2–1.3): dialog titles, landing section heads.
- **Title** (600, 17–20px, 1.2–1.3): card and panel headings, the "Margin" wordmark, Question headings in the Editor.
- **Body** (400, 15px, 1.5): interface text. Dialog bodies use 1.55.
- **Control** (500, 13–15px, 1): buttons, segmented options, field labels.
- **Help** (400, 12px, 17px): help lines under fields.
- **Label** (600, 11px, 0.08em, uppercase): small section labels such as "RULE SET". The floor: nothing functional goes below 11px.
- **Page** (serif, 15.5px, 1.6). *Direction:* the Worksheet preview's text, so the page reads like the paper it came from.
- **Margin note** (serif italic, 14–15px, 1.5, Soft Ink). *Direction:* asides in the margins (front matter note, captions like "page 3 of 14", Editor explanations).

### Named Rules
**The Serif Is Paper Rule.** Serif belongs to things that are read: headings, the page, margin notes. Anything you click, type into or scan as data is sans. Exception: writing-line inputs (see Components).

**The Sentence Case Rule.** Interface copy is sentence case; domain terms are lowercase in the interface ("Download the worksheet"). Uppercase is only for the 11px Label style. `npm run lint` checks this.

## Layout

An 8px rhythm (`spacing.half` 4px for tight pairs, then 8, 16, 24, 32, 40, 48, 64). Use `--space-*` tokens; one-off pixel gaps are for optical fixes only.

*Direction (from The Annotated Margin):* the tool screen is **margin | page | margin**.
- **Wide (above about 75rem):** three columns. Left margin (about 230–290px) holds the Batch; the centre (up to 640px) holds the Worksheet preview; the right margin (about 280–340px) holds the Editor note and settings. Columns are separated by a pale vertical margin rule (Warn Ochre about 30%), like a ruled pad. The gutter is clamp(28px, 4vw, 64px).
- **Medium (about 48–75rem):** the Batch spans the full width above, and its status counts sit in one line. The page and the right margin sit side by side below it. The leader line between the Editor note and the page stays.
- **Narrow (below about 48rem):** one column: Batch, page, then notes. Margin rules, the leader line and the footnote pin are dropped; the page padding shrinks to about 32px 22px. Top bar labels shorten to icons.
- At 40rem and below every control is at least 44px tall (already in code).

*In code (tool screen today):* three full-height columns, Batch 264px | page | Paper panel 280px (240px | page | 256px at 75rem and below), with no margin rules or gutter. At 52rem and below they stack in one scrolling column. At 40rem and below the page scrolls as a whole, the Batch and Paper panels are hidden, a paper picker sits in the page column, and the settings open in a bottom sheet.

The landing page is a centred column, at most 72rem wide, with 32px side padding.

**True-scale desk (landing).** "Ready to write on" shows the Worksheet on a desk seen from above, in one drawing where 1 unit = 1mm: a printed A4 sheet (210×297mm, −2.2°, lined Working Space a quarter page per Question, 20pt pitch) with a pencil, and an 11-inch tablet (about 180×250mm, 12mm corners, 9mm bezel, +1.8°, screen showing the page 162mm wide, grid Working Space half a page per Question, 16pt grid) with a stylus. Because both share the scale, the A4 sheet is visibly larger than the tablet. Both pages are laid out from the generated landing paper with the renderer's rule, and italic-serif handwriting sits on the rules in Question 1 (a)'s Working Space. Line frames only, hairline strokes at any size (`non-scaling-stroke`), no fills beyond paper, no shadows, no hover. Above 52rem the desk spans the content width as note | scene | note (11.5rem note columns, 24px gap); each margin note sits level with its page's first Working Space over a 48px dashed tick. At 52rem and below the same objects are laid out again down the desk, not shrunk, in a view 162mm wide (about 2.4px per mm at 390, so the sheet's question text is about 9px and its handwriting about 13px): the sheet comes first, nearly full width, bleeding off the right edge; the tablet is set down over the sheet's lower part, offset right and running off the right edge, and fades out just below its grid Working Space through a mask, not a shadow; the pencil sits on the sheet's visible bottom-left corner, tucked under the tablet's edge; and the notes zig-zag, "Printed on A4" top right above the sheet and "On a tablet" bottom left beside the tablet, each with a dashed tick into its Working Space. The stack clips only sideways, with 24px reserved below it, and at 40rem and below bleeds to the screen edges. It is capped at 23rem and nudged 3rem left from 40 to 52rem, and at 25rem at 40rem and below. The spec asked for 26rem; 25rem keeps the section under 1060px at 414 when the intro line falls back to a wider Linux sans and wraps to three lines. The drawing is decorative (hidden); the notes are real text, read once.

### Landing pattern: the annotated hero
The hero shows a Worksheet page and writes the features as margin notes beside it, instead of feature cards.
- **The page:** about 600px wide at 1440 (text at least 11px), a 1px Ruled Edge outline with 3px corners and no shadow, on a stack of two straight offset outlines. An italic serif caption ("tutorial-3.pdf, page 1") sits under it, beside the Source PDF / Worksheet segmented control (no shadow, no press movement). Above 52rem it flips at 2.8s, then every 5.2s, until the visitor picks a side. At 52rem and below it turns into the Worksheet once, 2.8s after half of the page is first on screen, and stays; picking a side first prevents that. With reduced motion it shows the Worksheet from the start.
- **The notes (above 52rem):** numbered italic serif notes (title 500 18px, body 15px) in the right margin. Spot notes carry a numbered circle on the page and a dashed Graphite leader to the note; the Working Space note adds a Warn Ochre bracket in Worksheet mode. Notes about the whole Worksheet hang off one solid brace down the page's right edge on short ticks, with no page marker.
- **Wide (above 82rem):** copy | page | notes; the hero may run to 86rem while the sections below stay at 72rem. **Medium (52–82rem):** the copy above the annotated page. **Narrow (52rem and below):** no numbers, bracket, leaders or brace, because nothing joins them to the page. The page is cropped to Question 1's Sub-parts (a) and (b), its right edge fading from 80% of the width and its bottom from 94% of the height, with the toggle under it. On the Worksheet, a 1.5px arrow with a head at each end spans the first Working Space, with "Space under every sub-part." (italic serif 17px) and "Ready to print or write on." (15px) beside it. The arrow is full-strength Warn Ochre, an exception to the 30–55% mix. The other three features follow as a plain list with no numbers, rules or heading, each beside a 28px line drawing in the fix list's style: stacked 24px apart at 40rem and below, in three equal columns from there to 52rem.
- Marks, brace, leaders, the Working Space label and the drawings are decorative (hidden from assistive technology). The note text is real text in reading order: one list of all four features at every width, the Working Space one visually hidden at 52rem and below.

## Elevation & Depth

*Direction:* **flat, depth for state.** Surfaces are drawn, not stacked: at rest no card, page, top bar or button casts a shadow. Panels are outlined regions on the desk (see Shapes). Shadow is reserved for three moments: a hover lift on buttons and cards, the inset of a press, and dialogs. *In code:* resting `e1` on buttons, the top bar, the "M" mark, the Rule Set chip and the selected Batch row; resting `e3` on the setup and progress cards. These resting shadows are what goes. Dialogs, the phone sheet, the Rule Set menu and toasts use `e3` while open.

### Shadow Vocabulary
All shadows are tinted warm brown (rgb 60 45 20), never grey or black.
- **e1** (`0 1px 1px rgb(60 45 20 / 0.05), 0 2px 6px rgb(60 45 20 / 0.06)`): hover on a card; the knob of an on switch.
- **e2** (`0 1px 2px rgb(60 45 20 / 0.06), 0 8px 24px -6px rgb(60 45 20 / 0.14)`): hover lift on buttons; tooltips in the current code.
- **e3** (`0 2px 4px rgb(60 45 20 / 0.06), 0 24px 48px -12px rgb(60 45 20 / 0.25)`): dialogs only.
- **inset** (`inset 0 1px 2px rgb(60 45 20 / 0.12)`): pressed buttons and input wells.

### Named Rules
**The Flat Desk Rule.** No blurred shadow at rest. A raised control (a button, a key) keeps its 2px solid resting edge (`--press-edge`), which is drawn, not cast. Blurred elevation is only for hover, the on switch's knob, and menus, pop-ups and dialogs that sit above the page. The one exception is a paper's pages in the Question Editor and the Rule Set Editor's preview, which rest on `e2` like sheets on the desk. If a surface needs separating, draw a rule or a stitched edge. A field, such as the preview's paper picker, is not raised: it has no edge.

**The Pressed Paper Rule.** A press goes into the paper, not out of it: pressed controls take Pressed Paper and an inset shadow, and move down (2px in the calm mood). A choice that stays selected keeps the 2px drop, but rests in pale ribbon with a Graphite outline and no shadow. A pressed tool in the Question toolbar stays level: Page White with the inset shadow and a Graphite outline.

## Shapes

Gently rounded, like the corners of a good notebook: 6px (`xs`) for small toggles, tooltips and menu items; 10px (`sm`) for buttons, inputs, segmented tracks, toasts and (in code) the "M" mark; 14px (`md`) for the progress card, the drop zone and menus; 20px (`lg`) for dialogs, the setup card and the top of the phone sheet. Status dots are circles; switches, the progress track and (in code) the Rule Set chip are pills.

*Direction (calm Good Notebook details):*
- **Stitching.** A 1.5px dashed line in Graphite at about 55%: the hem under the top bar, the outline of each panel in flat depth, dividers inside panels.
- **The "M" mark** is a tiny bound book: corners 4px on the spine side, 9px on the open side, a 3px darker spine on the left.
- **The Worksheet page** has nearly square corners (3px) and a 1px Ruled Edge outline instead of a shadow.
- **Ruled lines** use the existing `--ws-pattern`: 1px rules every 14px in Bound Black at 14%.

## Components

### Buttons
Pressable objects: a lip on hover, a press into the paper.
- **Shape:** gently curved (10px).
- **Primary:** Bound Black, in code a slight top-to-bottom gradient (Bound Black mixed 90% with white down to Bound Black) with a faint top highlight; Cover Cream text; 44px tall, 20px side padding, 15px. One per view, for the main action ("Download worksheets").
- **Secondary:** Raised Sheet face, 1px Ruled Edge border, Notebook Ink text; 36px tall, 14px side padding, 14px.
- **Danger:** Secondary shape with Danger Rust text and a rust-tinted border; hover fills with Danger Wash.
- **Hover (pointer devices only):** lifts 1px with `e2`; secondary goes to Page White with a Soft Ink border. *Direction:* add a 2px Ruled Edge "lip" under the hovered button.
- **Press:** Pressed Paper with the inset shadow. *Direction:* move down 2px.
- **Disabled:** Pressed Paper, Pencil Grey text, no shadow, not-allowed cursor.
- **Focus:** 2px Bound Black outline, offset 2px.
- **Landing buttons** (scoped to the landing page; the tool's buttons above are unchanged): primary rests on solid Bound Black with the faint top highlight and no outer shadow, never a gradient, so its colour can ease. Hover fades to Bound Black Deep over `--base` (240ms) on `--ease-out` and back over about 320ms on a gentler curve, adding `e2`; nothing lifts. Press goes to Bound Black Deep with an inset shadow. Reduced motion keeps the colour fade only (no `e2`). Tested in `tests/ui/visualSystem.test.ts` and `e2e/landing.spec.ts`.

### Segmented control
- **Style:** Pressed Paper track with 3px padding; options 34px tall (44px on narrow screens), 2px apart, equal widths, 7px corners, transparent with Pencil Grey text.
- **Selected:** Raised Sheet with Notebook Ink text and a 1px Ruled Edge ring. Hover on others: Faint Rule wash.
- **View switch:** the same control in both editors' toolbars ("Questions found / Worksheet", "Worksheet / Source PDF"), with options 30px tall (44px on narrow screens). Each option fits its own label, 12px either side, never equal widths. The landing page's Source PDF / Worksheet switch is its own and stays Bound Black.

### Choice keys
- **Style:** the Working Space amounts and Blank / Lined / Grid: Raised Sheet keys with a 1px Ruled Edge border, 10px corners, 14px/500 Soft Ink text and the 2px resting edge; 44px tall.
- **Selected, at rest and on hover:** pale ribbon (`--selected`: 55% Ribbon Wash in Raised Sheet), a 1px Graphite outline and Notebook Ink text at the same weight, 2px lower with no edge or shadow. No tick.
- **Pressed tools** in the Question toolbar, such as "Move": Page White with the inset shadow and a 1px Graphite outline (`--pressed-tool`).

### Checkbox list
- **Use:** "Labels look like" and "Sub-part styles" in the Rule Set Editor, where several choices can be on at once.
- **Style:** one Page White list with a 1px Ruled Edge and 10px corners, a full-width row per choice split by 1px Faint Rules; 34px rows, 44px on phones. Checkbox, then the example in 14px. The whole row toggles; hover is a light Pressed Paper wash. Keyboard focus outlines the row, not the checkbox.
- **Row buttons:** × on custom rows and "+ Other" as the last row are flat, in Pencil Grey, and take Pressed Paper with the inset shadow while pressed.
- **Locked:** the only ending left has a disabled checkbox, with "Keep at least one." under the list. **Disabled:** the whole list on Pressed Paper in Pencil Grey.

### Switch
- **Style:** 36 × 20px pill. Off: Raised Sheet with a 1.5px Graphite ring and Graphite knob. On: Bound Black track, Page White knob, slides 16px with `--ease-out`.

### Inputs / Fields
- **Style (in code):** Page White well, 1px Ruled Edge, 10px corners, 36px tall, a faint inset; 14px text. Selects have a Pencil Grey chevron.
- **Hover:** border goes to Graphite. **Disabled:** Pressed Paper, Pencil Grey text.
- **Direction (writing line):** single-line text inputs become a ruled writing line: no box, a 1.5px Ruled Edge underline, serif 16px text. Focus turns the underline Bound Black with a 2px Highlighter Yellow line beneath. Selects and textareas keep the box.
- **Paper picker** (Rule Set Editor toolbar): a flat field, 36px tall (44px on narrow screens), Raised Sheet with a 1px Ruled Edge outline that goes Graphite on hover. Beside it, "Choose a PDF…" is a Secondary button, like "Mark questions" in the Question Editor.
- **Field anatomy:** 13px/500 label, 6px gap, control, 12px help line in Pencil Grey.

### Rule Set chip
*In code:* a pill (36px; 44px in the setup card and on narrow screens), Raised Sheet, 1px Ruled Edge border, sans 14px, a Pencil Grey chevron, and `e1` at rest; hover and open take a Graphite border and `e2`, and the chevron turns over.

*Direction:* a 1.5px dashed Ruled Edge outline, transparent fill, an 11px "RULE SET" label in Pencil Grey, then the Rule Set name. It reads as a label stuck on, not a button lifted up.

### Menu
The Rule Set menu: 288px wide, Raised Sheet, 1px Faint Rule border, 14px corners, `e3`, 6px padding. Items are 36px (44px on narrow screens), 6px corners, sans 14px with a Pencil Grey icon; the highlighted item takes Pressed Paper, the checked one goes 600 with an ink icon, danger items are Danger Rust. Groups are split by a Faint Rule and headed by the Label style.

### Panels (margin notes)
*In code:* the Batch and the Paper panel are full-height Cover Cream columns, divided from the page by a 1px Faint Rule. The Batch head is a 52px band with a 500 18px serif title.

*Direction:* the Batch, the Editor note and the settings are outlined regions on the desk: Cover Cream at about 45% over the grain, outlined by the stitch line, 12–14px corners, 24px padding. On hover (pointer only) a panel may take `e1`. Panel headings use Title; captions beside them use the margin-note style.

### Batch rows
- Status dot (8px; Ok Green ready, Warn Ochre needs a check, Danger Rust failed, hollow Graphite ring waiting, pulsing Bound Black busy), file name (500), Question count right-aligned, and a margin-note line below ("Ready to download", "Check Question 5" in Warn Ochre Ink).
- *In code:* rows are transparent, Pressed Paper on hover. The open paper is a Raised Sheet card with `e1` and a Faint Rule ring, and a 3px Bound Black edge on its left.
- *Direction:* the open paper gets a 3px Highlighter Yellow edge on its left side (the ribbon), not a fill.

### Worksheet preview
*Direction (from The Annotated Margin).* This styles the preview in the app, not the PDF Margin downloads.
- **The page:** Page White with grain, 3px corners, 1px Ruled Edge outline, padding about 56px 64px 72px 76px (32px 22px on narrow screens), serif Page text.
- **Running head:** Label-style text, "PAPER 1" left and "WORKSHEET · 3" right, over a Faint Rule.
- **Front Matter:** one italic margin-note line ("Front matter: cover page and instructions, kept as page 1.").
- **Question heading:** Title serif; the selected Question's heading carries a Highlighter Yellow wash (about 45%).
- **Footnote:** the selected Question has a numbered marker in the page's left margin (20px circle, 1px Graphite ring, italic serif numeral) and a thin bracket (1.5px, Warn Ochre about 55%, 6px wide) down its full length. A dashed Graphite leader line joins it to the Editor note in the right margin, which carries the same number.
- **Sub-parts:** a 30px column for "(a)", marks right-aligned in Pencil Grey ("[4]").
- **Working Space:** the ruled pattern, indented to the Sub-part text, its height following the Working Space setting.
- **Next Question:** begins and fades out at the bottom of the preview.

### Pages in both editors
*In code:* the Question Editor and the Rule Set Editor's preview show papers the same way, from the same classes in `src/ui/app.css`.
- **Column:** one centred column, 736px (46rem) wide at 100% or the width there is, pages 24px apart, on Pressed Paper with 32px around it (24px below 75rem, 16px below 40rem). Each page is plain white (`--pdf-white`), like the PDF image on it, so Worksheet slices show no bands; 6px corners, `e2`.
- **Zoom:** minus, percentage, plus at the right of the toolbar, 50% to 200% in steps of 10%, also with "+" and "-". Hidden at 56.25rem and below.
- **Question mark:** the page's full width, a 1.5px Graphite outline over Bound Black at 8%, with a Bound Black tag at the top left. A **Sub-part** is a 1px Ok Green line with a green tag at the right, dashed when it shares the Working Space before it.
- **Working Space count (preview only):** "2 working spaces" in a Raised Sheet pill with a Graphite outline, 11px/500, centred on the Question's bottom edge, 32px from the right.
- **Status bar:** 32px Cover Cream strip under the pages, 12px Pencil Grey.

### Cards
- **Setup card:** Cover Cream, 1px Faint Rule border, 20px corners, `e3` (in code), up to 42rem wide; numbered steps (28px Pressed Paper circles) divided by Faint Rules, 20px 28px padding. Its heading is serif 500 36px (28px on narrow screens).
- **Progress card:** the same face at 14px corners, up to 32rem, 24px padding, a serif 500 18px title with tabular numbers, and a 6px Pressed Paper pill track filled with Bound Black.

### Drop zone
- **Style:** a 2px dashed Graphite outline, 14px corners, Raised Sheet, 20px 24px padding, a small stack of Page White sheets as its picture, a serif 500 19px prompt.
- **Hover / drag over:** the dash turns solid (Notebook Ink on hover, Bound Black on drag over), the face goes Page White and takes `e2`.

### Dialog
- **Style:** Cover Cream card, 1px Faint Rule border, 20px corners, `e3`, 28px padding, over a 36% ink scrim. Headline-serif title, Pencil Grey body, actions right-aligned (stacked full width, 48px tall, on narrow screens).
- *Direction:* an index card: Page White, a faint red header rule (Danger Rust at about 38%) under the title, and the body set on ruled lines (28px rhythm).

### Phone sheet
- On narrow screens settings open in a bottom sheet: Cover Cream, 20px top corners, `e3`, at most 88dvh, over the scrim. A 40×5px Ruled Edge grab handle, a serif 500 22px title over a Faint Rule, and a 44px "Done" button.

### Toast
- **Style:** a Bound Black slip with Cover Cream text, 10px corners, `e3`, at least 48px tall (56px on narrow screens, full width), bottom centre. Its "Undo" and close buttons are flat ink-on-black and darken to Bound Black Deep on hover.

### Tooltip
- **In code:** Notebook Ink slip, Cover Cream text, 12px/500, 6px corners, `e2`, up to 240px wide, with a keyboard shortcut chip. Hidden on touch.
- *Direction:* a paper slip: Page White, Notebook Ink text, 1px Ruled Edge border, no shadow.

### Navigation (top bar)
- The "M" mark and the serif "Margin" wordmark on the left, the Rule Set chip, actions on the right (secondary "Add PDFs", primary "Download worksheets"). Landing nav is sticky, 72px, Desk Cream at 88% with a 10px blur and a Faint Rule underline.
- *Landing nav:* links to Features, How it works and FAQ, then "Make a worksheet" (shortened visually to "Make one" at 360px and below; the accessible name stays). While the hero's own "Make a worksheet" is on screen it is an ink outline: transparent face, a 1px border of Bound Black at 75% on Desk Cream (at least 3:1) plus a 0.5px inset ring, Bound Black text, a 6% Bound Black wash on hover. Once the hero's button scrolls under the nav (an observer with a top margin of the nav's 72px) it fades to the solid landing primary over `--base`, so only one solid black button is in view near the top. Without JavaScript it stays the outline. The "M" is centred by its ink, measured from the loaded font, not its advance box.
- *In code (tool):* 56px, Cover Cream, a Faint Rule underline and `e1`. The "M" mark is a 28px Bound Black square with 10px corners and `e1`; the wordmark is serif 600 19px. At 40rem and below the bar is sticky, the wordmark and the "Add PDFs" label are visually hidden, and the bar wraps to two rows of 44px controls once a Batch has started.
- *Direction (tool):* grain on Cover Cream, no shadow, and a stitched hem 5px above the bottom border.

## Do's and Don'ts

### Do:
- **Do** keep the grain texture on the desk (`--grain` over Desk Cream) and on panels in the calm mood.
- **Do** use Bound Black as the only strong fill, and only on the primary action, a switch that is on and the landing page's Source PDF / Worksheet switch. Other selected states are pale: see Choice keys and Segmented control.
- **Do** separate surfaces with a Faint Rule, a Ruled Edge outline or the stitch line, not a shadow.
- **Do** tint every shadow warm brown (rgb 60 45 20).
- **Do** keep motion quiet: `--fast` 140ms for colour, `--base` 240ms for state, `--slow` 640ms only for landing reveals, easing `--ease-out`. Honour `prefers-reduced-motion` (already global in app.css).
- **Do** let a landing demo play a few times each time it scrolls into view, then rest on its finished state (the Editor demo plays twice; WCAG 2.2.2). Reduced motion shows that finished state still.
- **Do** lead landing fix lists with the verb (serif 600 18px) and its object under it (15px muted sans), with a small hand-drawn line glyph in the gutter: about 26px, 1.25px round strokes, structure in Graphite and the gesture in Soft Ink, hidden from assistive technology.
- **Do** keep controls at least 36px tall (44px on narrow screens) and functional text at least 11px.

### Don't:
- **Don't** cast a blurred shadow at rest on a card, the page, the top bar or a button. A raised control's 2px solid resting edge is fine.
- **Don't** use Highlighter Yellow as a solid block behind body text, or on more than one or two things per screen.
- **Don't** fill a destructive button with red; outline it.
- **Don't** use grey or black shadows, or neutral greys that lose the warm cast.
- **Don't** set controls or data in the serif, except writing-line inputs.
- **Don't** title-case interface copy or capitalise domain terms in the interface.
