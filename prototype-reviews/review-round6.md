# Third senior UI review of prototype round 6 (0aac7ff): NOT YET (close, no blockers)

The visual language is signed off. Five interaction patterns still need settling.

1. [major] ZIP failure uses three different patterns (a desk toast over the divider, a tablet bar, a phone sheet that covers "Remove from batch"). Use ONE pattern: a full-width bar docked above the status bar (a sheet on phone), and pad the content so it hides nothing.
2. [major] Rebuild: "Rebuilding 3 worksheets…" replaces the panel intro and pushes the controls by about 17px, and Download stays enabled. Put the status in a fixed-height slot, and disable Download with a stated reason while rebuilding.
3. [major] Error row actions and card buttons disagree:
   - damaged: row "Download it again" vs card "Add a new copy"
   - locked: row "Remove its password" vs card "Add the unlocked copy"
   Use the card's verb in the row. Rows for no-questions and scans keep "Mark them in the Editor", per decision Q35.
4. [major] Selected-question panel: its only action is a red "Not a question". Add one line naming the move-boundary (M) and split (S) tools, and make "Not a question" a quieter tertiary button.
5. [major] Empty C: the "Defaults" section repeats the main area's working space controls, and the "Name" row repeats the chip. Remove both from C's left panel.
6. [minor] The status bar shows "Page 1 of 4" while Q4 on page 2 is selected. Track the scroll position or the selection.
7. [minor] Phone, empty B and C: "Drop in your papers" → "Add your papers". Empty C heading: add about 12px above the divider.
8. [minor] The Download tooltip covers the "Batch settings" heading and sits 8px from the viewport edge. Show "Skips 1 paper…" as visible text, not only in the tooltip.
9. [minor] Tablet: make the "Batch · 28 ready · 6 errors" header sticky.
10. [minor] The segmented control's focus ring bleeds into the neighbouring segment. Inset it.
11. [minor] The right panel's segmented "1 page / Own page" segments have almost no padding at 1024 (and are tight at 1440). Shrink the text or span the full width.
12. [minor] Error cards: pick ONE layout (beside or above the pages) for both no-questions and scan, and show pages for scans too. The no-questions sample page must not show "Question 1" labels.
13. [minor] Phone "needs a larger screen" page: uses the surface colour in B and the bg colour in A. Pick one.
14. [minor] Chip menu: "Copy" → "Duplicate". Use consistent punctuation in starter descriptions.
15. [minor] The toggle's off track (#8c8373) reads as on-but-disabled. Lighten it while keeping a ≥3:1 boundary (e.g. a lighter fill with a --control border).
16. [minor] Dashes should mean working space only. Make the "Select a question" hint a solid sunken box. The drop zone keeps its dashes (an established drop affordance).
17. [minor] Landing hero worksheet mock: the bottom dashed box is cut off. End on a whole box, or fade it out.

Keep: the visual system, the failure-state cards, rule-set mode A's live preview with its "Finds 5 questions · 7 sub-parts" readout, and the focus rings.
