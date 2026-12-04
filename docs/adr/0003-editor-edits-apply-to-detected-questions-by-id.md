# Editor edits apply afresh to the detected Questions, by Question id

The student's changes in the Editor are an `EditorEdits` value, a plain object kept per paper in the workspace model and sent to the engine with every build. It is never stored across reloads. Edits refer to Questions by a `QuestionId`, not by Question number. The engine applies them to `Plan.detected`, the Questions as detection found them, on every build. A rebuild from an earlier Plan never applies edits on top of an already edited Plan.

- Detection gives its Questions the ids `d1`, `d2`, ... in the order it finds them. Detecting the same paper again with the same Rule Set gives the same ids. A rebuild from a Plan keeps them, because it reads `plan.detected` and does not detect again.
- An edit that creates a Question (a split, a promoted label, a hand-marked Question) carries the new Question's id. The caller chooses the id, with a prefix detection never uses (for example `e1`, `e2`, ...), so the engine stays a pure function of its inputs.
- `EditorEdits.questions` holds one `QuestionEdit` per id. Each field replaces what Margin found, and a field left out keeps it. `editQuestion` drops a field that matches detection again, so `hasEdits` is false once the student has undone every change.
- An edit whose id is not in the Plan is ignored.

## Considered Options

- **Key edits by Question number** (the old Review overrides): numbers are not unique once Questions can be split, promoted or marked by hand, and a renamed Question changes its number.
- **Apply each edit to the edited Plan and keep only that Plan**: removing an edit would need the Plan as it was before that edit, and an edit applied twice could, for example, split a Question twice. Keeping `detected` makes every build a pure function of (detected Questions, edits).
- **The workspace keeps the detected Plan beside the edited one**: this works too, but every caller of `buildWorksheet` would then have to pass the right Plan. A self-contained Plan keeps the seam as it is.

## Consequences

- A re-run with another Rule Set detects again and drops every edit, so ids never need to match across Rule Sets.
- The workspace model treats a paper as stale when the edits it was last built with are not the ones it holds now, as it already does for settings. Edits made during a rebuild wait for it to finish, and the paper is then built once more with the newest edits.
- Later edit kinds (moved boundaries, per-boundary Sub-part splits, promotions, hand-marked Questions) extend `QuestionEdit` or add lists of new Questions to `EditorEdits`. They must also be applied in `applyEditorEdits`, from `detected`.

## Moved boundaries and added Questions

- A Question's start and end are `PagePosition`s (`{ page, top }` in points). `QuestionEdit.start` and `QuestionEdit.end` replace what detection found, so a boundary can move onto another page.
- A Question the student adds is an `AddedQuestion` in `EditorEdits.added`: its own id, number, label text, start and end, and optionally `from`, the Question it was cut from, whose kind and Sub-parts it takes within its range. A split sets the old Question's end and adds the second half; promoted labels and hand-marked Questions can use the same list.
- Every build cuts each moved or added Question again from the Plan's layout (`PlanLayout.bands` holds each page's content band), keeps the Sub-parts whose markers fall inside, and orders all Questions by where they start. The Front Matter is whatever comes before the first Question as it now stands.
- The boundary between two neighbouring Questions is shared: moving one's end moves the next one's start with it. Content after the last Question's end is left out of the Worksheet, as after an End Marker.
- New ids are `e1`, `e2`, ... (`nextQuestionId`), counted over `EditorEdits.added`.
- A promoted label match is an `AddedQuestion` named after the match and starting at its line. Inside a Question it is a split of that Question (`from` set); before the first Question, or in a gap, it runs up to the next Question or the end of the paper, with no `from`. An added Question takes its Sub-parts from its parent as detected, not as the parent was cut by the same edits.

## Questions marked by hand

- Every Plan for a file Margin could open has a `layout`, including Unreadable PDFs (each page's band is the whole page) and papers with no Questions found. A rebuild from such a Plan takes the previous-plan path, so Questions marked by hand go straight to layout without text.
- A Question marked by hand is an `AddedQuestion` with `byHand` and no `from`. It runs from where the student marked it to the next Question's start, or to the end of the paper; a mark inside a Question cuts that Question there. Its Sub-parts are `parts`, the points where each Sub-part after the first starts.
- Questions marked by hand are numbered in page order on every build ("Question 1", "Question 2", ...), unless the student renamed one (`named`), which keeps its own label and number.
- The Plan's `status` still says what detection found (`unreadable` or `no-questions`). A Worksheet built from marked Questions makes the paper ready all the same.
