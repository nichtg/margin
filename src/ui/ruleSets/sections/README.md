# sections

One component per collapsible section of Rule Set Editor's settings.

| File | Purpose |
| --- | --- |
| `index.ts` | `editorSections`: key, title and component, top to bottom. |
| `types.ts` | `SectionProps`, `SampleRun` (preview's latest Plan and page heights), `errorFor`. |
| `NameSection.svelte` | Rule Set name. |
| `QuestionLabelSection.svelte` | Label words, number style, punctuation, line start, advanced pattern. |
| `SubPartsSection.svelte` | Sub-part styles (toggles) and Split Policy. |
| `IgnoreZonesSection.svelte` | Ignore Zones: auto, manual bands, none. |
| `EndMarkerSection.svelte` | End Marker: auto, manual text, none. |
| `DefaultsSection.svelte` | Worksheet defaults, the last section: the setup card's Working Space keys and cover-page switch (`../../WorkingSpaceKeys.svelte`, `../../CoverPageSwitch.svelte`), no Style (Style is Batch-only). |
| `FieldError.svelte` | A field's validation message. |

## Connects

- Rendered by `../RuleFields.svelte`; summaries in `../summaries.ts` (`sectionSummary`, `sectionFor`).
- Each edits Rule Set Editor's draft `ruleSet` in place; `../RulePreview.svelte` re-runs on change.

## Why and gotchas

- Typed text kept in local state: survives switching modes and a trailing comma survives until the next word.
- Keep any punctuation or Sub-part style a shared or older Rule Set uses, even if not offered by default, so the student can see and turn it off.
- Manual bands start where Auto put its zones on the preview.
- `svelte-ignore state_referenced_locally`: initial values read once on purpose; a section is created per edit.
