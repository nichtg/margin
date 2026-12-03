# Second senior UI review of prototype round 5 (e19e7df): NOT YET (close)

Coordinator overrides are marked **[override]**: follow them in place of the reviewer's fix.

1. [major] Selected-question panel (desk and tablet): the "Question 2" panel shows Question 4's warning, and shows a "Split at sub-parts" toggle although Q2 has none. Fix: show only that question's warnings, and hide the split toggle when there are no sub-parts. **[override]** Do NOT add per-question working space: decision Q19 rules it out. Instead reword the empty panel's "…to adjust just that one" so it promises nothing it doesn't offer.
2. [major] Yellow appears outside the selected question:
   - Landing feature-icon tiles: use `--sunken` with graphite icons.
   - Rule-set preview question boxes: thin graphite outline, no fill.
   - **[override]** KEEP the hero highlighter under "every question." The first reviewer named it the brand signature. It is a deliberate brand moment; note that in a code comment.
3. [major] Primary `.btn:hover` (themes.css ~137-141) lightens towards grey and looks disabled. Go darker (`--accent-hover`) plus the 1px lift.
4. [major] Tooltips show on phone and cover the chip; one says "Ctrl+O". Suppress them on `(hover: none)`, and show the reason for a disabled action as inline text.
5. [major] The rebuild pill on phone is clipped under the sticky header. Anchor it below the header, or show the status in the file-picker row.
6. [major] Batch list at 1024 width: names wrap into rows 3–4 lines tall. Keep one line with middle truncation, or widen the column to 260px.
7. [minor] Error states:
   - Disable select/move/cut/zoom when no page is open.
   - "Mark them in the Editor" appears 4× and also labels the button inside the Editor. Shorten to "Mark questions".
   - Drop the status bar that repeats the card heading.
   - For "No questions found", show the readable source pages behind or beside the card.
8. [minor] Tooltip on "Download 3 of 4": reword to "Skips 1 paper that needs questions marked."
9. [minor] Rule-set editor:
   - "After the number" has both "nothing" and "." selected. Make "nothing" exclusive.
   - "nothing" is in monospace; use the UI font.
   - The rules-B preview is scaled down with a transform and looks blurry; render it at its real size.
10. [minor] Layout and copy:
    - C on phone says "on the left" but the panel sits above.
    - The batch-settings segmented control is 2×2 in the right panel; make it 1×4 with tighter labels.
    - The footer "Open source on GitHub" link sits low; fix the baseline.
    - A at 1440×900 runs past the fold; trim about 40px of vertical padding.
    - A at tablet loses the drop illustration.
    - Secondary hover is nearly invisible; use an `--ink-2` border.
    - "Edit" is duplicated (a button by the chip and in the chip menu); keep one per flow.
11. [minor] ZIP toast covers actions on phone and tablet. Offset it above the actions, or use a bottom bar on phone.

Reviewer on the variants: B strongest (one decision, one action), A clear but long, C backwards. This is for the user to decide; don't remove any variant.

Keep: the error-card system, the consistent focus rings, the type pairing and warm surfaces.
