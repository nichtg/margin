# Fourth senior UI review of prototype round 7 (9ad5103): NOT YET (no blockers, 2 majors, both cheap)

1. [major] Phone tool: the preview is a fixed-height box that scrolls inside the scrolling page and cuts Question 6. Fix: let the preview flow at full height; put batch settings in a collapsible section or sheet below. No nested scroll.
2. [major] All breakpoints, three status vocabularies: the header says "N errors" (red), the list section says "Needs you", scans and no-questions papers get red dots although the student only needs to act, and amber "1 warning" papers sit under "Ready". Fix: one model, e.g. "28 ready · 6 need you"; neutral or amber for needs-action, red only for damaged or locked. **CONFLICTS with the user's Q35 wording "28 ready · 2 errors"; asked as Q39.**
3. [minor] Tablet: Question 4's "runs across a page break" warning, but the mock shows it wholly on page 2.
4. [minor] Tooltips on labelled buttons repeat the label and cover "Batch settings". Use tooltips on icon-only buttons only, and flip them to avoid collisions.
5. [minor] The ZIP failure bar says "download them one at a time" with no way to do so. Add "Download separately"; label the toolbar per-paper download icon.
6. [minor] Phone rule-set menu: "New" stays enabled although it leads to editing. Disable it with the same reason as Edit.
7. [minor] Failure cards: one layout for all four kinds; disable the Source PDF/Worksheet tabs when the file can't be opened.
8. [minor] Phone, needs marking: footer lines contradict each other. Show only "Open Margin on a tablet or computer to use the Editor".
9. [minor] Rebuild: the batch list still says "3 ready". Show rebuilding there too. The phone toast covers the "Question 5" label.
10. [minor] Progress screen: add a cancel, and let finished papers open before the whole batch completes.
11. [minor]
    - Tablet drawer truncates "no cover p…".
    - The landing hero has about 300px of space above the eyebrow.
    - The phone icon-only Add PDFs button has no label.
    - Option C is too much for a first visit: ship A or B.

Keep: the coherent material language (warm surfaces, serif, graphite, yellow kept to its two uses); thorough, consistent states (focus rings, disabled reasons, failure cards); the honest reduced phone tool.
