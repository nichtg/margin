---
name: Margin
description: Past-year papers turned into Worksheets with room to think, under every Question.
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

# Design System: Margin

<!-- impeccable:design-map -->
Name: Margin
Colors: primary: bound-black #2a2620; secondary: ribbon-wash #f3e8b8; neutral: desk-cream #f3efe6; semantic: ok-green #38714b; primary: bound-black-deep #110f0c; primary: bound-black-ink #faf7f1 (+16 more in the sidecar)
Fonts: Iowan Old Style (display, headline, title); system-ui (body, control, help, label); ui-monospace (mono)
Spacing: half 4px, 1 8px, 2 16px, 3 24px, 4 32px, 5 40px, 6 48px, 8 64px
Radius: xs 6px, sm 10px, md 14px, lg 20px
North Star: "The Good Notebook"
Rules:
- The One Highlighter Rule. Highlighter Yellow marks at most one or two things per screen: what the student is looking at now.
- The Ink, Not Signal Rule. Status colours are inks on paper: small dots, text and washes.
- The Serif Is Paper Rule. Serif belongs to things that are read: headings, the page, margin notes.
- The Sentence Case Rule. Interface copy is sentence case; domain terms are lowercase in the interface ("Download the worksheet").
- The Flat Desk Rule. No blurred shadow at rest. A raised control keeps its 2px solid resting edge; blurred elevation is only for hover, the on switch's knob, and menus, pop-ups and dialogs that sit above the page. Exception: a paper's pages in the Question Editor and the Rule Set Editor's preview rest on e2.
- The Pressed Paper Rule. A press goes into the paper, not out of it: pressed controls take Pressed Paper and an inset shadow, and move down (2px in the calm mood). A choice that stays selected keeps the 2px drop, but rests in pale ribbon with a Graphite outline and no shadow. A pressed tool in the Question toolbar stays level: Page White with the inset shadow and a Graphite outline.
Elevation:
- e1: 0 1px 1px rgb(60 45 20 / 0.05), 0 2px 6px rgb(60 45 20 / 0.06)
- e2: 0 1px 2px rgb(60 45 20 / 0.06), 0 8px 24px -6px rgb(60 45 20 / 0.14)
- e3: 0 2px 4px rgb(60 45 20 / 0.06), 0 24px 48px -12px rgb(60 45 20 / 0.25)
- inset: inset 0 1px 2px rgb(60 45 20 / 0.12)
Don't:
- Don't cast a blurred shadow at rest on a card, the top bar, a button or any page but a paper's pages in the two editors. A raised control's 2px solid resting edge is not a shadow in this sense.
- Don't use Highlighter Yellow as a solid block behind body text, or on more than one or two things per screen.
- Don't fill a destructive button with red; outline it.
- Don't use grey or black shadows, or neutral greys that lose the warm cast.
- Don't set controls or data in the serif, except writing-line inputs.
- Don't title-case interface copy or capitalise domain terms in the interface.
Do:
- Do keep the grain texture on the desk (`--grain` over Desk Cream) and on panels in the calm mood.
- Do use Bound Black as the only strong fill, and only on the primary action, a switch that is on and the landing page's Source PDF / Worksheet switch. Other selected states are pale: see Choice keys and Segmented control.
- Do separate surfaces with a Faint Rule, a Ruled Edge outline or the stitch line, not a shadow.
- (+5 more)
Map: tests/ui/visualSystem.test.ts
Map: e2e/landing.spec.ts
Full: .impeccable/design-full.md (read a section when you need its detail)
