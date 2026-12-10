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
| Setup card, drop-led | `setup-card/variant-drop-2.html` | Iteration 2 (`?summary=1\|2\|3`, `?bg=1\|2\|3`, `?style=`) |
| Setup card, drop-led | `setup-card/variant-drop-3.html` | Iteration 3: Q38–Q43 and Q50–Q57 adopted as defaults (`?summary=2\|3`, default 2; `?bg=1\|2\|3`, default 3; `?style=`); pending the user's review |
| Setup card, drop-led | `setup-card/variant-drop-4.html` | Iteration 4: on-page switcher for every view; tiles summary is the default (`?summary=1\|2\|3`); softer primary button (`?button=graphite\|highlighter\|paper`, default graphite); pick pending |
| Rule Set editor for phones | `rule-set-editor/narrow.html` | `?variant=a\|b`; Q44–Q49 open |

The other two pages in `visual-systems/` were the alternatives to Good Notebook.

## Decided

### Editor

- **Q1** Layout: Good Notebook.
- **Q2** Calm mood, flat depth (depth only for state).
- **Q3** Re-running the Batch discards changes made in the Editor, as today.
- **Q4** No "Join with the question before" action.
- **Q5** No Rule Set control in the top bar; it lives in the settings panel, called "Batch settings".
- **Q10** Settings apply as they change; no "Re-run the batch" button. Changing the Rule Set asks first only when a paper has Editor changes, with today's wording ("Your edits in the editor will be discarded").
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
- **Q31** The download caption names every paper left out, including papers that can't open ("Notes can't be opened.").
- **Q32** One Ready paper downloads as a PDF ("1 worksheet as a PDF."), more than one as a ZIP.
- **Q7 / Q37 / Q22** Four statuses: "Ready", "Finding questions" (no page count; also used for papers waiting their turn, so no "Waiting"), "Needs a check", "Can't open". Screen-reader labels use the same words.
- **Q12** An Unreadable PDF shows "Needs a check" with "No text Margin can read. Mark the questions by hand."
- **Q22** "Can't open" has a one-line fix per cause (locked / damaged / not a PDF) and a Remove button instead of Check. The file picker accepts PDFs only.

### Batch settings and setup card

- **Q8** Batch settings only choose a Rule Set; no label field, no "Save rule set".
- **Q9 / Q16** No per-Sub-part toggle (that is the Rule Set's Split Policy). Batch settings and the setup card offer the same controls: Rule Set; Working Space ¼ / ½ / Full / Own page ("Full" replaces "1 page"); Style Blank / Lined / Grid; Keep the cover page.
- **Q15** Under the picker: the selected Rule Set's description; a Rule Set with no description shows its Question Labels instead (e.g. Labels like "Q1"). Descriptions are editable in the Rule Set editor.
- **Q17** Default Working Space ¼: change the starter Rule Sets to ¼ (`src/ruleSets/starters.ts`); a Rule Set's own default still applies when it is chosen.
- **Q14 / Q21 / Q29** The setup card stays the first screen and becomes the whole journey: the drop area turns into the Batch list in place, Download is on the card, "Check" opens the Editor, Ready papers can be opened too, and the Editor's Back returns to the card. Direction: drop-led (`variant-drop`).
- **Q23** The critique's top three changes are in scope (card as the whole journey; restyle to Good Notebook calm and flat; fix the Rule Set and Working Space sections).
- **Q30** Working Space, Style and cover page stay collapsed behind "Change"; the **Rule Set picker sits outside "Change"**, and its labels caption stays.
- **Q33** The pressed look for selected options is being prototyped. **Do not change DESIGN.md until the user says so.**
- **Q34** Rule Set actions (New, Import, Edit, Duplicate, Copy share link, Save to file, Delete) stay in the Rule Set picker's menu.
- **Q35** Rule Sets are editable on phones (prototype: `rule-set-editor/narrow.html`).
- **Q36** Ctrl/⌘+U opens the file picker (U for upload); hint hidden on touch devices.
- User request: every paper row has Remove, with Undo.
- User request: the drop area's background follows the Style (Blank / Lined / Grid) without hurting readability.
- User request: the settings summary must be more visual and readable than a line of words.
- **Q38** Settings summary: **three small labelled tiles** (Working space, Style with a pattern swatch, Cover page Kept / Removed), on one row at 390px; clicking any tile opens Change. The thumbnail-plus-sentence was too long to read at a glance. (Iteration 4; options 2 and 3 stay in the switcher for comparison.)
- **Q58** Choose PDFs and Download (once Ready) use a **softer primary colour** than Bound Black, the same on both. Options in iteration 4: Graphite (Soft Ink fill, 9.0:1), Highlighter (Ribbon Wash fill with a Soft Ink edge, 13.2:1), Paper (Page White with an inked outline, 16.0:1). Option pending the user's pick.

## Adopted as defaults in iteration 3, pending the user's review

The user stopped answering questions, so iteration 3 (`setup-card/variant-drop-3.html`) adopts these recommendations as defaults. They are not decided until the user reviews the prototype.

### Setup card questions from iteration 2

- ~~**Q38**~~ (decided above: tiles) Settings display: **2**, a small worksheet thumbnail plus one plain sentence ("A quarter page of lined space under each question. The cover page stays at the start."), both updating live. Option 3 (sentence with inline pictures) stays as `?summary=3`; option 1 (tiles) is dropped. Clicking the summary opens Change.
- **Q39** The drop area's background follows the Style in the **margin column only** (`?bg=3`); `?bg=1` (faint everywhere) and `?bg=2` (empty state only) stay for comparison. With a Batch listed, each row carries its own pattern: lined rules sit under the text lines and stop well above the row's divider, and dividers start at the margin rule.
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
- **Q57** Smaller fixes: the cover-page icon is redrawn (crest, title, name box) so it no longer reads as a menu icon; the re-run dialog is titled "Switch to <Rule Set>? Your edits will be discarded.", with Cancel as the default focus and an outlined destructive "Switch and discard edits"; no white patch behind the drag-over heading; labels and row buttons line up at 1440px. Also: when choosing a Rule Set changes the default Working Space, the re-run toast and dialog say so in one short sentence. Paper rows stay on one line at 390px (name truncates, full name in its title). The starter Rule Sets keep their names; renaming them is for the user.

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
