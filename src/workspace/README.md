# workspace

Tool state, between files dropped and Worksheets downloaded. Plain TypeScript stores: no DOM, no Svelte state. Components render `state` and call operations.

| File | Purpose |
| --- | --- |
| `index.ts` | Public exports. |
| `workspace.ts` | `Workspace`: Batch rows, statuses, groups, selection, settings rebuilds, editor edits, re-run, remove/Undo, Start over, download. |
| `ruleSetMenu.ts` | `RuleSetMenu`: the chip menu's library actions, import and delete dialogs, Rule Set mode entry and exit, last-used id. |
| `shareLinkArrival.ts` | Forwards Share Links from the landing page; decodes one on arrival and clears it from the address bar. |
| `sampleArrival.ts` | Sees the sample address (`/app#sample`) on arrival and clears it from the address bar; `App.svelte` then adds the sample paper to the Batch. |
| `words.ts` | Every status and failure word: the four statuses (Ready, Finding questions, Needs a check, Can’t open) with their counts and dots, how each row status shows, failure cards and their actions; Working Space amounts, the re-run message, the Start over question and the download caption. |

## Connects

- Uses `../batch/` to run builds; build and save functions injected by `../ui/App.svelte` (worker client, download).
- `ruleSetMenu.connect(workspace)` hands picked Rule Sets to `workspace.pickRuleSet`.
- Engine imports: types and PDF-free files only (`editorEdits`, `boundaries`, `handMarks`, `fileMessages`).

## Why and gotchas

- Store contract (`subscribe` + `state`): components use `$workspace`. State is an immutable snapshot, rebuilt on each change.
- `#batchSettings` is replaced, never mutated, on each change. `#builtWith` records the settings and edits object each row was built with; a row is stale when either differs (reference compare). Anything that builds a row must record it, or the stale loop builds it again.
- One sequential rebuild loop. Edits or settings changed mid-rebuild leave the row stale, so it builds once more with the newest.
- Screens: `setup` until a paper is opened (papers listed or not), then `workspace`. A finished Batch never opens a paper on its own; removing every paper goes back to `setup`.
- Re-run with another Rule Set gives every row a **new id**, so in-flight rebuilds can't land on re-run rows. Drops all edits; asks first only in the Editor with edits, never on the set-up card. Leaves a message saying how many papers run again, and the new Working Space when the Rule Set's default changes it.
- Download takes every Ready paper whatever the others' states, even while the Batch still finds questions.
- Start over is asked only in the Editor (`askStartOver`); it empties the Batch, selection, Undo and messages, and goes back to `setup`. The browser history it answers lives in `../ui/App.svelte`.
- `setOptions` before any drop only sets the first Batch's settings; after, every Worksheet rebuilds.
- Removals stack up: Undo restores one at a time, last first, each at its old place. One Undo timer (`UNDO_MS`) runs from the latest removal; when it runs out, every removed paper is forgotten. Re-run and a new first drop forget them too. The timer lives in the model; tests fake `setTimeout`, `clearTimeout`, `Date`.
- Failure reason from typed `InvalidReason`, never by comparing messages.
- A Worksheet made from hand-marks means Ready, even when detection found nothing.
- Menu tracks which library entry a Rule Set came from by object identity (`WeakMap`), so the current entry only moves once a re-run really applies.
- Share Link cleared from the address bar after reading, so a reload doesn't offer it again. Same for `#sample`, so a reload doesn't add the sample paper twice. `#sample` must never start with the Share Link key (`rule-set=`), or the landing page would forward it as one.
- Duplicate, or Edit on a starter, makes "<name> (copy)" and chooses it with `workspace.setRuleSet`: same rules, so no re-run and no re-run message. Edit then opens the copy; cancelling keeps it.
- Remembering the last-used Rule Set is a nicety: storage that refuses is ignored.
