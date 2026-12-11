# Editor and setup card: decisions from the prototyping session

Decisions made on 9–10 Dec 2026 while reviewing the prototypes in this folder. They are the input to the spec for implementing the new Editor, setup card and Rule Set editor. Terms follow `docs/GLOSSARY.md`.

## How to view the prototypes

Serve this folder, for example from the main repo: `./node_modules/.bin/vite <this folder> --port 5199`. Prototypes switch views on the page: from iteration 4 on, a PROTOTYPE dock at the bottom (collapsible to a small pink pill) switches every state and option, and keeps the URL in step so a view can be shared. Earlier prototypes have a pink PROTOTYPE tab on the right edge and `?state=` URLs.

| Prototype | File | Status |
| --- | --- | --- |
| Desktop Editor (visual direction) | `visual-systems/good-notebook.html` | Chosen: Good Notebook, calm mood, flat depth |
| Narrow Editor | `narrow-editor/variant-a.html` | **Chosen** |
| Narrow Editor, alternative | `narrow-editor/variant-b.html` | Rejected |
| Setup card, numbered steps | `setup-card/variant-steps.html` | Rejected |
| Setup card, drop-led | `setup-card/variant-drop.html` | Chosen direction, iteration 1 |
| Setup card, drop-led | `setup-card/variant-drop-2.html` | Superseded by drop-6. Iteration 2 (`?summary=1\|2\|3`, `?bg=1\|2\|3`, `?style=`) |
| Setup card, drop-led | `setup-card/variant-drop-3.html` | Superseded by drop-6. Iteration 3: Q38–Q43 and Q50–Q57 adopted as defaults (`?summary=2\|3`, default 2; `?bg=1\|2\|3`, default 3; `?style=`); pending the user's review |
| Setup card, drop-led | `setup-card/variant-drop-4.html` | Superseded by drop-6. Iteration 4: on-page switcher for every view; tiles summary is the default (`?summary=1\|2\|3`); softer primary button (`?button=graphite\|highlighter\|paper`, default graphite); pick pending |
| Setup card, drop-led | `setup-card/variant-drop-5.html` | Superseded by drop-6. Iteration 5: tiles and Graphite decided (Q38, Q58; their switcher options removed); no re-run confirmation on the card and no Back-to-card (Q64, Q65); Editor stub with a browser-Back "Start over?" prompt (Q66, pending) and its solid destructive button (Q59); beforeunload for any Batch (Q67); Open and Check share one button (Q60); × only for Remove on every row (Q61); caption is just the count (Q62, reverses Q31 here); background options relabelled and made distinct, with a switcher caption saying where each differs (Q63). Switcher: State (incl. Editor, Leave), Has edits, Background, Style |
| Setup card, drop-led | `setup-card/variant-drop-6.html` | **Final: setup card confirmed for the spec.** Iteration 6: the "Start over?" body has one sentence per line (Q66, accepted); background decided as "Drop area, before papers are added" (Q39), so the Background switcher options and caption are gone. Switcher: State (incl. Editor, Leave), Has edits, Style |
| Rule Set editor for phones | `rule-set-editor/narrow.html` | `?variant=a\|b`; Q44–Q49 open |
| Question toolbar and edge labels | `question-toolbar/index.html` | Q68–Q69 open: toolbar A–D, edge label 1–3 (on-page switcher) |

The other two pages in `visual-systems/` were the alternatives to Good Notebook.

## Decided

### Editor

- **Q1** Layout: Good Notebook.
- **Q2** Calm mood, flat depth (depth only for state).
- **Q3** Re-running the Batch discards changes made in the Editor, as today.
- **Q4** No "Join with the question before" action.
- **Q5** No Rule Set control in the top bar; it lives in the settings panel, called "Batch settings".
- **Q10** Settings apply as they change; no "Re-run the batch" button. Changing the Rule Set asks first only when a paper has Editor changes, with today's wording ("Your edits in the editor will be discarded"). This holds for the Editor's Batch settings only; the setup card never asks (Q64).
- **Q11 / Q18** Question actions: Move (M), Split (S), Merge, Undo, and "Not a question" as a quieter tertiary action. Split and Merge act only on whether neighbouring Sub-parts of the selected Question share Working Space; they never create, remove or join Questions.
- **Q19** Undo: several steps per paper, Ctrl+Z, covers every Editor change (split, merge, Not a question, rename, Move), cleared on re-run, no Redo.
- **Q20** Move stays, shortcut M.
- **Q24** A "Looks right" action marks a paper in "Needs a check" as Ready. Changes alone never clear "Needs a check".
- **Q25** Move on touch: Earlier / Later buttons, **one block per tap**; the preview scrolls so the moved edge stays in view. Dragging is desktop-only. A Question's Working Space always follows its last content.
- **Q26** A Question marked "Not a question" stays in the preview as a struck-through strip; tapping it offers "Make it a question again". Undo also works.
- **Q28** The Sub-part list starts closed below 600px wide, open from 600px.
- Narrow screens (Q13): narrow Editor variant A. One column: collapsible Batch list, preview, Question toolbar docked at the bottom; Batch settings in a bottom sheet. Keyboard shortcut labels are hidden on touch devices (`(hover: none) and (pointer: coarse)`), not by width; `aria-keyshortcuts` stays.

### Statuses and download

- **Q6 / Q27** Download includes the Ready papers even while others need a check or are still finding questions.
- ~~**Q31**~~ The download caption names every paper left out, including papers that can't open ("Notes can't be opened."). **Reversed for the setup card in iteration 5 (Q62).**
- **Q62** The setup card's download caption is just the count: "2 worksheets as a ZIP." / "1 worksheet as a PDF." (with nothing Ready: "Nothing to download yet."). Reason: the statuses on each row already say which papers are left out. Reverses Q31 for the setup card.
- **Q32** One Ready paper downloads as a PDF ("1 worksheet as a PDF."), more than one as a ZIP.
- **Q7 / Q37 / Q22** Four statuses: "Ready", "Finding questions" (no page count; also used for papers waiting their turn, so no "Waiting"), "Needs a check", "Can't open". Screen-reader labels use the same words.
- **Q12** An Unreadable PDF shows "Needs a check" with "No text Margin can read. Mark the questions by hand."
- **Q22** "Can't open" has a one-line fix per cause (locked / damaged / not a PDF) and no Check. The file picker accepts PDFs only. (Iteration 5: its Remove is the same × as every other row; see Q61.)

### Batch settings and setup card

- **Q8** Batch settings only choose a Rule Set; no label field, no "Save rule set".
- **Q9 / Q16** No per-Sub-part toggle (that is the Rule Set's Split Policy). Batch settings and the setup card offer the same controls: Rule Set; Working Space ¼ / ½ / Full / Own page ("Full" replaces "1 page"); Style Blank / Lined / Grid; Keep the cover page.
- **Q15** Under the picker: the selected Rule Set's description; a Rule Set with no description shows its Question Labels instead (e.g. Labels like "Q1"). Descriptions are editable in the Rule Set editor.
- **Q17** Default Working Space ¼: change the starter Rule Sets to ¼ (`src/ruleSets/starters.ts`); a Rule Set's own default still applies when it is chosen.
- **Q14 / Q21 / Q29** The setup card stays the first screen and becomes the whole journey: the drop area turns into the Batch list in place, Download is on the card, "Check" opens the Editor, Ready papers can be opened too, ~~and the Editor's Back returns to the card~~ (reversed by Q65). Direction: drop-led (`variant-drop`).
- **Q64** **No re-run confirmation on the setup card.** Changing the Rule Set on the card just re-runs the Batch, with the existing toast. Reason: the Editor works on the whole Batch (its own Batch list, Download, Add PDFs and Batch settings), so a student never returns to the card after editing; the code returns to setup only when the Batch is empty (`src/workspace/workspace.ts:438`). The Editor's Batch settings keep their confirmation (Q10).
- **Q65** **No Back-to-card in the Editor** (reverses that part of Q14 / Q21 / Q29). The card is only for starting a Batch; once a paper is opened the Editor is home. Same reason as Q64: the Editor is batch-wide, setup shows only for an empty Batch (`src/workspace/workspace.ts:438`), and the Editor has Download and Add PDFs.
- **Q66** *(Accepted after reviewing iteration 5, with one sentence per line.)* The **browser's Back in the Editor asks first**. Opening the Editor pushes a history entry; on popstate the Editor pushes again to stay put and shows an in-page dialog styled like the old re-run dialog:
  - Title: "Start over?"
  - Body, one sentence per line, so the Download advice always starts on the second line: "This clears <N> papers and your edits." / "Download your worksheets first to keep them." Without edits, "and your edits" is left out. (Shortened so each sentence fits on one line.)
  - Buttons: "Keep working" (default focus; Esc does the same) and "Clear and go back" (the solid destructive style of Q59). "Clear and go back" empties the Batch and shows the empty setup card.
  - Prototype: `variant-drop-6.html`, switcher states Editor and Leave, toggle Has edits.
- **Q67** **beforeunload warns whenever the Batch has any paper**, not only when there are edits (today `warnBeforeLeaving` in `src/ui/App.svelte`, around line 126, returns early unless `hasEdits`). Browsers show their own generic text; a custom message is ignored.
- **Q23** The critique's top three changes are in scope (card as the whole journey; restyle to Good Notebook calm and flat; fix the Rule Set and Working Space sections).
- **Q30** Working Space, Style and cover page stay collapsed behind "Change"; the **Rule Set picker sits outside "Change"**, and its labels caption stays.
- **Q33** The pressed look for selected options is being prototyped. **Do not change DESIGN.md until the user says so.**
- **Q34** Rule Set actions (New, Import, Edit, Duplicate, Copy share link, Save to file, Delete) stay in the Rule Set picker's menu.
- **Q35** Rule Sets are editable on phones (prototype: `rule-set-editor/narrow.html`).
- **Q36** Ctrl/⌘+U opens the file picker (U for upload); hint hidden on touch devices.
- User request: every paper row has Remove, with Undo.
- **Q60** The row action is one button: "Open" (Ready) and "Check" (Needs a check) are the same secondary paper button with a 16px icon (Open: open-in icon; Check: magnifier), the same width (104px; 86px below 600px) and height, in the same column, so they line up. Check no longer has its own black border.
- **Q61** Remove is the × icon button alone, on every row (accessible name "Remove <file name>"), in its own column after the action column. A Can't open row has the × only, no wide "× Remove". Undo for removals stays.
- User request: the drop area's background follows the Style (Blank / Lined / Grid) without hurting readability.
- User request: the settings summary must be more visual and readable than a line of words.
- **Q38** Settings summary: **three small labelled tiles** (Working space, Style with a pattern swatch, Cover page Kept / Removed), on one row at 390px; clicking any tile opens Change. The thumbnail-plus-sentence was too long to read at a glance. **Settled after reviewing iteration 4**; the thumbnail and inline-pictures options are dropped.
- **Q58** Choose PDFs and Download (once Ready) use a **softer primary colour** than Bound Black, the same on both: **Graphite** (Soft Ink #4a443a fill, Cover Cream text, 9.0:1, a Notebook Ink edge). **Settled after reviewing iteration 4**; Highlighter and Paper are dropped.
- **Q59** The destructive button in a dialog (in iteration 5: "Clear and go back" in Q66's prompt; it began as the re-run dialog's "Switch and discard edits") has **Cancel's weight**: the same height, padding, font weight and pressed-paper edge, with a **solid Danger Wash fill (#f6e3dc) and Danger Rust text (#a3361f, 5.5:1)**, a rust-tinted border and edge. It is not see-through. The safe choice keeps the default focus. (Replaces Q57's outlined destructive button.)
- **Q39** **Background: drop area, before papers are added.** The drop area's paper follows the Style (Blank / Lined / Grid) until papers are added; once papers are listed the rows are plain paper. This is the only behaviour: the margin-column and whole-page options are dropped, and so is the switcher's rule that forced Blank to Lined. Settled after reviewing iteration 5; prototype `variant-drop-6.html`.
- **Q63** *(Settled by Q39: drop area, before papers are added.)* The drop area's background options are named by where they show, and each differs where it says (iteration 5; default still the margin column, Q39):
  - **Margin column, always** (`bg=3`): the Style's pattern runs as one unbroken strip down the margin column, in the empty state and with papers listed. Iteration 4 cut it per row (one faint rule per row), which made it look like no pattern.
  - **Whole page, always** (`bg=1`): the pattern across the empty drop area, then faintly behind every paper row.
  - **Drop area, before papers are added** (`bg=2`): the pattern across the empty drop area only; listed rows are plain paper.
  - Why the user saw no difference: the default Style is Blank, which has no pattern, so every option looked the same; and in the Batch the margin pattern was too faint. Picking a background option in the switcher while Style is Blank now switches Style to Lined, and a caption beside the options says where the chosen one differs (Whole page and Drop area match on the empty page; they differ once papers are listed).

## Adopted as defaults in iteration 3, pending the user's review

The user stopped answering questions, so iteration 3 (`setup-card/variant-drop-3.html`) adopts these recommendations as defaults. They are not decided until the user reviews the prototype.

### Setup card questions from iteration 2

- ~~**Q38**~~ (decided above: tiles) Settings display: **2**, a small worksheet thumbnail plus one plain sentence ("A quarter page of lined space under each question. The cover page stays at the start."), both updating live. Option 3 (sentence with inline pictures) stays as `?summary=3`; option 1 (tiles) is dropped. Clicking the summary opens Change.
- ~~**Q39**~~ (decided above: drop area, before papers are added) The drop area's background follows the Style in the **margin column only** (`?bg=3`); `?bg=1` (faint everywhere) and `?bg=2` (empty state only) stay for comparison. With a Batch listed, each row carries its own pattern: lined rules sit under the text lines and stop well above the row's divider, and dividers start at the margin rule.
- **Q40** An **"Edit rule set" link** sits beside the Rule Set picker, outside "Change". The picker's menu keeps all its actions.
- **Q41** Starter Rule Sets **hide Delete** in the menu.
- **Q42** The Undo toast (6 s, Ctrl/⌘+Z) sits **bottom-left on desktop** and at the bottom on phones, and is lifted clear of the card's foot whenever they would overlap.
- **Q43** Edit or Duplicate on a starter creates "<name> (copy)" and **selects it without re-running** the Batch and without a re-run toast.

### Fixes from the critique of iteration 2

- **Q50** With a Batch listed, the caption and Download are **pinned to the bottom of the viewport** in a flat bar with a faint top rule, no shadow. The Undo toast never covers it (bottom-left at 1440px; above the bar on phones).
- **Q51** **"Choose PDFs" is the primary button** until a paper is Ready. The foot is hidden while the card is empty; with papers but none Ready, Download is disabled and quiet; it becomes primary once something is Ready.
- **Q52** After × Remove, **focus moves to the next row's name** (or the list heading if no row follows), so a second Enter can't remove another paper. Undo restores removals one step at a time, last first; Ctrl/⌘+Z works repeatedly while the toast is up.
- **Q53** The Batch counts keep each count unbroken with no dangling "·", and "Add PDFs" never overflows its button.
- **Q54** Below 600px the card has **no dashed frame or padding** (the card is the page) and the summary is tighter, so the drop area starts higher.
- **Q55** While Change is open the **summary is hidden and Done sits at the bottom** of the panel, beside a live thumbnail.
- **Q56** Below 600px the **Rule Set menu is a bottom sheet** with every item reachable; starters still hide Delete.
- **Q57** Smaller fixes: the cover-page icon is redrawn (crest, title, name box) so it no longer reads as a menu icon; the re-run dialog is titled "Switch to <Rule Set>? Your edits will be discarded.", with Cancel as the default focus and an outlined destructive "Switch and discard edits" (the card's re-run dialog is dropped in iteration 5, Q64; its button style lives on in Q59); no white patch behind the drag-over heading; labels and row buttons line up at 1440px. Also: when choosing a Rule Set changes the default Working Space, the re-run toast and dialog say so in one short sentence. Paper rows stay on one line at 390px (name truncates, full name in its title). The starter Rule Sets keep their names; renaming them is for the user.

## Open questions (with recommendations)

### Rule Set editor for phones (`rule-set-editor/narrow.html`)

- **Q44** Layout: A (one section open at a time, with the part of the paper it affects) or B (Rules | Preview switch). Recommended: **A**.
- **Q45** Should Rule Sets store a default Style? The prototype adds it; today Rule Sets store only Working Space and cover page, and adding it changes the Rule Set File format. Recommended: **no**, Style stays a Batch setting; remove it from the editor's Defaults.
- **Q46** Save stays enabled with errors and takes the student to the field. Recommended: **yes**.
- **Q47** Discarding an untouched new copy of a starter deletes it. Recommended: **yes**.
- **Q48** Save to file and Copy share link use the last saved version while changes are unsaved, and say so. Recommended: **yes**.
- **Q49** Copy changes: "Manual" → "By hand", "1 page" → "Full", "regular expression" explained in one line. Recommended: **yes**.

Smaller points the phone-editor prototype decided for now and that still need a look: an error in the name doesn't pause the preview; Save closes the editor; checkboxes instead of switches in the editor; side by side from 720px; number style as chips.

## Next

Review iteration 3 (Q38–Q43, Q50–Q57), answer Q44–Q49, then write the spec (`/to-spec`).

## Open questions: Question toolbar and edge labels (`question-toolbar/index.html`, spec #73)

Not decided. The PROTOTYPE dock switches toolbar variant, state (Fresh, After Split, Moving, No sub-parts, Not a question), marked by hand, mouse or touch (touch hides the shortcut labels), edge label option, selected Question (Q4 or Q5) and which edge is being dragged.

- **Q68** Question toolbar layout in the desktop side panel (280px). Today's uneven rows, floating "Not a question" link and repeated-shortcut hint are the problem.
  - **A** Equal-width 2×2 grid (Move, Split / Merge, Undo), one-line hint, Not a question as a quiet full-width row at the panel foot.
  - **B** Segmented strip Move | Split | Merge (icon over label); Undo icon and a ⋯ menu holding Not a question in the header.
  - **C** Grouped: "Edges" (Move start or end) and "Working space" (Split | Merge, with a state line); Undo in the header; Not a question as a quiet foot row.
  - **D** Command list: full-width rows with icon, label, one-line description and shortcut (no hint paragraph); Undo in the header; Not a question last after a rule.
  - Sub-questions: should Undo live in the header (B, C, D) or with the tools (A)? Is hiding Not a question in a menu (B) too hidden?
- **Q69** Label on a Question edge while moving it (today always "Question starts here").
  - **1** Both sides on one chip: "Q4 ends · Q5 starts", the selected Question's side in full ink.
  - **2** Selected only: "Start of Q5" or "End of Q4", depending on the selected Question.
  - **3** Two tabs on the line: "▲ Q4 ends" above, "▼ Q5 starts" below; the selected side solid.
  - Sub-question: does the mark-a-question line ("Question starts here" / "Sub-part starts here") keep its wording?
