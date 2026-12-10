# dialogs

Shared modal pieces on Bits UI.

| File | Purpose |
| --- | --- |
| `ConfirmDialog.svelte` | Alert dialog with Cancel and a confirm action: Delete rule set, re-run that drops edits. |
| `Sheet.svelte` | Phone bottom sheet: drag handle, Done, focus back to its trigger. |

## Connects

- Used by `../App.svelte` and `../workspace/SettingsSheet.svelte`.
- Classes `.scrim .dialog .dialog-* .sheet .sheet-*` are global in `../app.css` (Bits portals content).

## Why and gotchas

- Cancel takes focus first, so Enter never discards work. With `danger` the confirm is a plain `button.danger` (Cancel's height, padding and weight), not `.btn`. Escape and Cancel both cancel; confirm closing the dialog must not count as cancel.
- Sheet: dragged past a third of its height and let go, it closes. Done, Escape and scrim close without dragging.
- Focus returns to the trigger: pass Bits trigger props through the `trigger` snippet.
