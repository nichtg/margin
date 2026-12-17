# workspace

Workspace model tests: the Batch, statuses, edits and rebuilds, the Rule Set menu, Share Link and sample-paper arrival.

| File | Checks |
| --- | --- |
| `workspace.test.ts` | The Workspace model: progress, cancel, selection, statuses, groups, remove/Undo, settings rebuilds, settings changed against the Rule Set's defaults (follow or keep, Reset, new Batch), edits during rebuilds, re-run, hand-marks, Question Editor Undo per paper, Looks right, download. |
| `ruleSetMenu.test.ts` | Rule set menu: choosing, import dialog, edit (Done saves a one-tap near-miss fix), a starter's copy and New held in the session until Done, duplicate (a starter copy chosen without a re-run), delete, share, last-used. |
| `shareLinkArrival.test.ts` | Opening with a Share Link; forwarding from the landing page. |
| `sampleArrival.test.ts` | Opening the tool at the sample address asks for the sample paper once and clears it; never taken for a Share Link. |
