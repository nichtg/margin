# Senior UI review of prototype round 3 (d39fb97): NOT YET

1. [blocker] Progress (all sizes): the bar is about 25% full at "2 of 4"; fill it to done/total. "Working…" needs a pulsing dot, off under reduced motion.
2. [blocker] Empty state, phone: "Drop PDFs here" is useless on a phone, and the only way in is a 14px underlined link. Give phones a full-width primary "Choose PDFs" button, 48px tall. Desktop and tablet: add a secondary "Choose files" button.
3. [major] Tool, desktop/tablet: the three column headers sit on different baselines (y80, y83, y85) and their dividers disagree (y140 vs y109). Use one 52px header band with one shared bottom rule.
4. [major] Three different "selected" looks: a white raised pill (segmented control), a graphite pill (landing toggle), and yellow accent-soft (active tool). Use graphite for selected controls; keep yellow only for the selected question on the canvas.
5. [major] The toolbar's icon-only tools have no labels. At tablet width "Add PDFs" and "Download worksheet" also go icon-only. Add tooltips that show after about 400ms, with the shortcut, plus an aria-label on each.
6. [major] "Download all 3" and "Download worksheet" compete, and "3" contradicts "4 PDFs". Use "Download 3 of 4" with a tooltip "1 needs questions marked". Make the toolbar download a ghost button, or move it to the inspector.
7. [major] Phone: the batch list takes about 300px, so the preview starts at y460. Collapse the list into a file picker (select or sheet). Remove the selection highlight in the read-only preview.
8. [major] Tablet batch list: truncation drops the part of the filename that tells files apart. Truncate in the middle, or wrap to two lines.
9. [major] Focus and disabled states in the tool are unverified: segmented control, tools, toggle, batch rows (WCAG 2.4.7/2.4.11), and "Download all" disabled while processing. Hover is nearly invisible (#2a2620 → #110f0c); add a 1px lift or e2, or a sunken fill for secondary buttons.
10. [minor] Status dots: the warning dot is grey-brown in one place and amber in another; use --warn everywhere. Working and Waiting share a colour; make Waiting hollow.
11. [minor] Inspector: "Discard: not a question" reads like a debug label. Use "Not a question" as a danger-ghost button, placed below Warnings.
12. [minor] Landing hero: in the Worksheet state the toggle pill covers clipped boxes. Fade the page out over its last 48px, or put the toggle 16px below the page.
13. [minor] Feature card body text wraps too narrow (about 150px in a 270px card). Remove the max-width, or set it to 32ch.
14. [minor] Widows: add `text-wrap: pretty` to body text and `balance` to headings.
15. [minor] The drop zone's dashed border is about 1.8:1. Use --control #8c8373 at rest, and a solid --accent border on drag-over.
16. [minor] Empty and progress, desktop: 220–320px of dead space below the card. Move the group up to the optical centre (about 38% of viewport height).

Keep: the palette and type pairing, the yellow highlighter signature, the landing story (the toggle and the Editor demo), the warm shadows, consistent radii, and the landing focus rings.
