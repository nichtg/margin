# sections

One component per collapsible section of Rule Set Editor's settings.

| File | Purpose |
| --- | --- |
| `index.ts` | `editorSections`: key, title and component, top to bottom. |
| `types.ts` | `SectionProps`, `SampleRun` (preview's latest Plan and page heights), `errorFor`. |
| `QuestionLabelSection.svelte` | Label words, number style, "Labels look like" toggles (symbols after the number, letter suffix, "+ Other" custom symbols), line start, advanced pattern. |
| `SubPartsSection.svelte` | Sub-part styles (toggles: (a), a., (i), 1.) and Split Policy. |
| `IgnoreZonesSection.svelte` | Ignore Zones: auto, manual bands, none. |
| `EndMarkerSection.svelte` | End Marker: auto, manual text, none. |
| `DefaultsSection.svelte` | Worksheet defaults, the last section: the setup card's Working Space keys and cover-page switch (`../../WorkingSpaceKeys.svelte`, `../../FrontMatterSwitch.svelte`), no Style (Style is Batch-only). |
| `FieldError.svelte` | A field's validation message. |

## Connects

- Rendered by `../RuleFields.svelte`; summaries in `../summaries.ts` (`sectionSummary`, `sectionFor`).
- Each edits Rule Set Editor's draft `ruleSet` in place; `../RulePreview.svelte` re-runs on change.

## Why and gotchas

- Typed text kept in local state: survives switching modes and a trailing comma survives until the next word. Label words typed text follows the draft when its words change elsewhere (a one-tap near-miss fix or its Undo).
- Keep any punctuation or Sub-part style a shared or older Rule Set uses, even if not offered by default, so the student can see and turn it off. A symbol after the number that isn't a preset shows as a pressed toggle that removes it.
- "Labels look like" examples come from `exampleLabel` in `../summaries.ts`, so they follow the first label word and number style. An empty `trailingPunctuation` means nothing after the number (the engine reads it as `['']`), so "Question 3" shows pressed.
- The Advanced pattern stays closed when opened, even when set; while set it turns off label words, number style and the looks, but not "Only at the start of a line", which the engine still applies.
- Manual bands start where Auto put its zones on the preview.
- `svelte-ignore state_referenced_locally`: initial values read once on purpose; a section is created per edit.
