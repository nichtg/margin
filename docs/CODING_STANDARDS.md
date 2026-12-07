# Coding standards

The code reviewer checks these. They are judgement calls only: anything a tool can check lives in a lint rule, a test or a CI check (`npm run lint`, `npm test`), and is not repeated here.

## Readable

- **Names carry the meaning.** Domain things use the glossary's terms (`docs/GLOSSARY.md`): `sourcePdf`, `worksheet`, `ruleSet`, `subPart`, not `file`, `output`, `config` or `part`. A name says what a value is or what a function does; `data`, `info`, `item`, `handle`, `process`, `temp`, and single letters outside a short callback, are vague. If a name needs a comment to explain it, rename it.
- **One level of abstraction per function.** A function either tells the steps of a task in domain words or does one low-level step, not both. When it mixes the steps with coordinate maths, regular expressions or DOM queries, move the detail into a named helper.
- **Named constants over unexplained numbers.** A number whose meaning isn't plain from its line (a tolerance, a fraction of the font size, a size in points) becomes a named constant that says its unit. Plain numbers (`0`, `1`, `/ 2` for a midpoint, `- 1` for a 1-based page) stay as they are.
- **Related values travel together.** Values that always go together become one named shape (`BuildRequest`, `BoundaryMove`) instead of a row of positional arguments a caller can swap by accident.

## Concise

- **Reuse before writing.** Before adding a helper, search the codebase for one that already does the job (`startOf`, `isBefore`, `insideBand`, `percent`…), and use it, moving it somewhere shared if needed, instead of writing a second copy.
- **No speculative generality.** Build for the cases the product has today: no options nobody passes, no extension points with one implementation, no parameters kept for later.
- **One source of truth per fact.** A type, constant, message or rule is defined once and imported where it is needed. When two places must agree (a worker message and its client, a tool and the key that picks it), derive one from the other.
- **Delete what nothing uses.** Exports, helpers, fixtures and docs that nothing reaches any more go in the same change that stopped using them.

## Performant

- **PDF work stays in the worker.** Opening, reading and building PDFs runs in the engine worker, reached through the worker client, so the page stays responsive and pdf-lib and pdf.js load only there.
- **Raw state for large reactive data.** Bytes, Plans, pdf.js documents and other large or opaque values use `$state.raw` and are replaced, not mutated, so Svelte doesn't wrap them in deep proxies.
- **Object URLs are revoked.** Every `URL.createObjectURL` has a matching `URL.revokeObjectURL` once the URL has been used.
- **No rebuild when nothing changed.** A Worksheet is rebuilt only when its Rule Set, options or edits differ from what it was last built with, and a rebuild reuses the earlier Plan instead of detecting Questions again.

## Comments

A comment is one short line saying what a piece of code does, for someone reading it for the first time. For example: `// Checks whether the PDF is a two-column paper`.

- Comment the code a newcomer can't read at a glance: coordinate and matrix maths, PDF page and content-stream manipulation, regular expressions, and any step whose purpose isn't obvious from its names.
- Leave clear code uncommented. If a function needs a comment because its name is vague, rename it instead.
- Say what the code does, and why when that isn't obvious. Requirements and decisions live in the spec and ADRs; restate the fact the code relies on rather than pointing there.
