# workspace

Tool state, between files dropped and Worksheets downloaded. Plain TypeScript stores: no DOM, no Svelte state. Components render `state` and call operations.

| File | Purpose |
| --- | --- |
| `index.ts` | Public exports. |
| `workspace.ts` | `Workspace`: Batch rows, statuses, groups, selection, settings rebuilds, settings changed for this Batch against the Rule Set's defaults and their Reset, editor edits and their Undo, Looks right, re-run, remove/Undo, Start over, download. |
| `ruleSetMenu.ts` | `RuleSetMenu`: the chip menu's library actions, import and delete dialogs, the Rule Set Editor's editing session (draft, whether it has changes, Discard changes or Keep editing, the previewed paper and preview-only PDF, Done's checks and its no-questions warning), last-used id. |
| `previewPapers.ts` | Pure: which Batch papers the Rule Set Editor previews and Done checks (scans left out), the preview-only PDF added after them, each paper's picker key, the one the preview starts on, picker groups by course code; the preview's build request (`previewRequest`), a Plan's found Questions (`foundQuestions`) and the Batch check (`papersFindingNothing`) that Done and the preview's count after a fix both use. |
| `shareLinkArrival.ts` | Forwards Share Links from the landing page; decodes one on arrival and clears it from the address bar. |
| `sampleArrival.ts` | Sees the sample address (`/app#sample`) on arrival and clears it from the address bar; `App.svelte` then adds the sample paper to the Batch. |
| `words.ts` | Every status and failure word: the four statuses (Ready, Finding questions, Needs a check, Can’t open) with their counts and dots, how each row status shows, failure cards and their actions; why the Worksheet tab is unavailable; the chip on a Question edge (`EDGE_WORDS`) and the words for Questions a drag removed (`JOIN_WORDS`); Working Space amounts, the re-run message, the Start over question and the download caption; `messageOf`, an error's message. |

## Connects

- Uses `../batch/` to run builds; build and save functions injected by `../ui/App.svelte` (worker client, download).
- `ruleSetMenu.connect(workspace)` hands picked Rule Sets to `workspace.pickRuleSet`.
- Engine imports: types and PDF-free files only (`editorEdits`, `boundaries`, `handMarks`, `fileMessages`).

## Why and gotchas

- Store contract (`subscribe` + `state`): components use `$workspace`. State is an immutable snapshot, rebuilt on each change.
- `#batchSettings` is replaced, never mutated, on each change. `#builtWith` records the settings and edits object each row was built with; a row is stale when either differs (reference compare). A settings change rebuilds every paper that has a Worksheet, Ready or not, so Questions marked by hand under Needs a check follow the Batch settings too; a paper with no Worksheet waits for its next edit. Anything that builds a row must record it, or the stale loop builds it again.
- One sequential rebuild loop. Edits or settings changed mid-rebuild leave the row stale, so it builds once more with the newest.
- Only a rebuild for new settings (or a replaced paper) counts in `rebuilding` and holds Download back. A Question Editor edit's rebuild marks just its row, so the top bar and Batch settings stay still while the preview dims; a Download pressed meanwhile waits for the loop, then saves the rebuilt Worksheet.
- Screens: `setup` until a paper is opened (papers listed or not), then `workspace`. A finished Batch never opens a paper on its own; removing every paper goes back to `setup`.
- Re-run with another Rule Set gives every row a **new id**, so in-flight rebuilds can't land on re-run rows. Drops all edits; asks first only in the Question Editor with edits, never on the set-up card. Leaves a message saying how many papers run again, and nothing about the settings.
- Download takes every Ready paper whatever the others' states, even while the Batch still finds questions. A paper in Needs a check never downloads until Looks right.
- Start over is asked only in the Question Editor (`askStartOver`); it empties the Batch, selection, removal Undo, Question Editor Undo histories, Looks right marks and messages, and goes back to `setup`. The browser history it answers lives in `../ui/App.svelte`.
- `setOptions` before any drop only sets the first Batch's settings; after, every Worksheet rebuilds.
- Removals stack up: Undo restores one at a time, last first, each at its old place. One Undo timer (`UNDO_MS`) runs from the latest removal; when it runs out, every removed paper is forgotten. Re-run and a new first drop forget them too. The timer lives in the model; tests fake `setTimeout`, `clearTimeout`, `Date`.
- A Batch's Working Space and keep-cover-page each follow the Rule Set's default or hold a value changed for this Batch. There is no stored flag: a setting is changed (`changed` in the state) exactly while it differs from `ruleSet.defaults`, so choosing the default clears it and `reset` just sets the default. When the defaults change (a re-run with another Rule Set, or the same one saved with new defaults), a setting equal to the old default takes the new one and a changed one keeps its value (forgotten if it now equals the new default). A new Batch (Start over, cancelling the first run) takes the defaults again. Style is never compared or reset.
- The re-run message ("Running 2 papers again with …") clears itself after `MESSAGE_MS` (10 s), or on Dismiss, Start over or a new first drop.
- Failure reason from typed `InvalidReason`, never by comparing messages.
- A paper with a Worksheet that needs a check (a warning, or Questions marked by hand) has row status `worksheet-needs-check`, shown as Needs a check like `needs-check` (a paper with no Worksheet yet). Only `looksRight` makes it Ready; rebuilds after edits or settings never clear Needs a check, and a Ready paper stays Ready once looked at. The mark lasts until the paper re-runs (Rule Set change, replace).
- Question Editor Undo: each paper keeps its own history of edits (by row id, so removal and its Undo keep it). `applyEdits` pushes the edits it replaces; `undoEdit` pops one and applies it through the same rebuild path. Re-run and replace clear it; there is no Redo. Looks right is not a step.
- Menu tracks which library entry a Rule Set came from by object identity (`WeakMap`), so the current entry only moves once a re-run really applies.
- Share Link cleared from the address bar after reading, so a reload doesn't offer it again. Same for `#sample`, so a reload doesn't add the sample paper twice. `#sample` must never start with the Share Link key (`rule-set=`), or the landing page would forward it as one.
- Duplicate makes "<name> (copy)" and chooses it with `workspace.setRuleSet`: same rules, so no re-run and no re-run message.
- Edit on a starter and New open a draft with no library entry (`id` null; `kind` is `copy` or `new`): a starter's copy named "<name> (copy)" past taken names, or `blankRuleSet()`. Only Done adds it (`library.create`, which validates, so a taken or empty name keeps the editor open) and switches the Batch to it; Cancel leaves nothing to clean up.
- The editing session keeps the saved Rule Set beside the draft. `dirty` compares them with sorted keys and undefined left out, because the sections delete optional keys (`description`, `advancedPattern`) when emptied. Cancel closes at once with no changes, else sets `discarding` for the dialog. The browser leave-page warning in `../ui/App.svelte` also reads `dirty`. Nothing is kept across a closed tab.
- Remembering the last-used Rule Set is a nicety: storage that refuses is ignored.
- Done validates first: an error refuses and sets `triedDone` (the editor then shows every field error) and `fix`, the first field to fix. `validateRuleSet` lists errors in the editor's field order, so the first error is the first field. A wordless label is fine when the number style or punctuation is enough (the "N." starter). Then Done builds the draft on every paper `previewPapers` lists, plus the preview-only PDF, with the injected `build` (`papersFindingNothing`); papers that find no Questions go in `noQuestions` for the warning. Save anyway saves; Keep editing previews the first of them. Done never refuses for this. A draft change while checking drops the result, and a second Done while `checking` does nothing.
