# ruleSets

Rule Sets: the starters, the student's library, validation, and Share Link / Rule Set File encoding. Pure; no DOM.

| File | Purpose |
| --- | --- |
| `starters.ts` | The three built-in starter Rule Sets (deeply frozen); `blankRuleSet()`, what New starts from (no name or label words, default settings elsewhere); `optionsFrom(ruleSet)`. |
| `library.ts` | `RuleSetLibrary` over a key-value store: list, get, create (validates, then adds), save, copy, import, remove, unique names. |
| `validate.ts` | `validateRuleSet`: every check before save, each error tied to a field path. |
| `shape.ts` | Checks a decoded value has the fields and types of a Rule Set. |
| `workingSpaceWords.ts` | Working Space amounts as the student sees them, in their order; shared by validation and the tool. |
| `codec.ts` | Share Link (`#rule-set=1…`) and Rule Set File (`.margin.json`) encode/decode, with format migrations; `canonicalJson` and `sameRuleSet` compare Rule Sets whatever their key order. |

## Connects

- `../workspace/ruleSetMenu.ts` drives the library from the chip menu.
- `../ui/ruleSets/browserLibrary.ts` gives the library localStorage.
- Types (`RuleSet`) come from `../engine/types.ts`.

## Why and gotchas

- Share Link keeps the Rule Set in the URL **fragment**: browsers never send it to a server.
- Starters are read-only: copy (e.g. `structuredClone`) to adapt.
- Library hands out copies: change one, pass it to `save`.
- Share Links and Rule Set Files are untrusted: validate everything, even what the editor can't produce.
- Format change: bump `CURRENT_FORMAT_VERSION`, add a `migrations[n]` step. Frozen samples in `tests/ruleSets/codec.test.ts` must keep decoding.
- New editor section that can hold invalid input → add its check in `validate.ts`.
- Advanced pattern compiled with the engine's flags (`u`), less `g`; error text keeps the browser's reason without its prefix.
- Manual Ignore Zones must leave `MIN_CONTENT_FRACTION` of the page for Questions.
- File names: characters file systems refuse become `-`; trailing dots dropped.
- `WORKING_SPACE_WORDS` names every Working Space amount in a record, so adding one to the type fails to compile until it has words; validation and the choices both read it.
