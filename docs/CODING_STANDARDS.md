# Coding standards

The code reviewer checks these. ESLint (`npm run lint`) already enforces the mechanical comment rules: `//` only, at most two lines, no pointers to specs, ADRs or issues.

## Comments

A comment is one short line saying what a piece of code does, for someone reading it for the first time. For example: `// Checks whether the PDF is a two-column paper`.

- Comment the code a newcomer can't read at a glance: coordinate and matrix maths, PDF page and content-stream manipulation, regular expressions, and any step whose purpose isn't obvious from its names.
- Leave clear code uncommented. If a function needs a comment because its name is vague, rename it instead.
- Say what the code does, and why when that isn't obvious. Requirements and decisions live in the spec and ADRs; restate the fact the code relies on rather than pointing there.
