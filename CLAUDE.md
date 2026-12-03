# Margin

Margin is a static web app that turns past-year papers and tutorial sheets into Worksheets with Working Space under each Question. All PDF processing happens in the browser (see `docs/adr/0001-process-pdfs-in-the-browser.md`). Domain terms are defined in `GLOSSARY.md`.

## Agent skills

### Issue tracker

Issues and specs live in GitHub Issues on `nichtg/margin`, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Coding standards

The code reviewer checks `CODING_STANDARDS.md`. `npm run lint` checks comment style.


