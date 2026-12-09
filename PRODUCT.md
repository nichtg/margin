# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

University students revising from their courses' past-year papers and weekly tutorial sheets, usually in the weeks before exams. They make Worksheets on a laptop or desktop; the tool must still work on a phone, but that is not the main case. They then either annotate the Worksheet with a stylus in a tablet note-taking app or print it and work on paper.

## Product Purpose

Margin turns a Source PDF into a Worksheet: each Question in order, each followed by Working Space for rough working. It exists because past-year papers leave no room to write, and making room by hand (cropping, inserting blank pages, re-laying out) costs the student time they would rather spend revising. Success is a student going from a dropped PDF to a Worksheet they can write on in less time and effort than any manual route, and trusting it enough to do the same for a whole Batch.

## Positioning

Speed and low effort lead: drop the PDFs, get Worksheets, with little to set up or fix. A Rule Set teaches Margin one course's paper format once, and classmates can reuse it through a Share Link, so the setup cost is paid once per course, not once per student. Privacy (PDFs never leave the device) and being free with no account support that promise rather than lead it.

## Operating Context

- A typical session: open `/app`, drop one Source PDF or a Batch, pick or create a Rule Set, check the result in the Editor when Margin got a Question wrong, download the Worksheet or a ZIP of Worksheets.
- The Worksheet then goes into a tablet note-taking app or to a printer, so the Working Space has to suit both a stylus on a screen and a pen on paper.
- Rule Sets travel between classmates as Share Links (the Rule Set is in the URL fragment) or as Rule Set Files.
- The landing page is at `/`, the tool at `/app`. It is a static site on Cloudflare Pages; the code is open source.

## Capabilities and Constraints

- Terms are defined in [docs/GLOSSARY.md](docs/GLOSSARY.md), which is the authority on wording: domain terms are capitalised in docs and code and written in sentence case in the interface ("Download the worksheet"). `npm run lint` checks this.
- All PDF processing happens in the browser ([ADR 0001](docs/adr/0001-process-pdfs-in-the-browser.md)). Very large Batches are limited by device memory.
- Only cookie-free page views leave the device ([ADR 0002](docs/adr/0002-only-cookie-free-page-views-leave-the-device.md)). No file or Rule Set names in URLs or page titles; `localStorage` holds only Rule Sets and the last-used Rule Set id.
- Margin finds Questions from their Question Labels; an Unreadable PDF (a scan) gets no automatic detection, but its Questions can be marked by hand in the Editor.
- The Editor changes how a Source PDF is divided into Questions, never the content of the page itself.
- Stack: Svelte 5 + Vite, pdf.js, pdf-lib, bits-ui.

## Brand Commitments

- Name: Margin, with an "M" mark in the header.
- Voice: plain, short, second person, sentence case; reassures without fuss ("We never see your PDFs.").
- Not yet binding: the landing tagline "Room to think, under every question." is current copy, not a fixed commitment.

## Evidence on Hand

- A synthetic sample paper and landing paper (`scripts/samplePaper.ts`, `scripts/landingPaper.ts`, `src/ui/landing/paper.json`) and Question Label example images in `docs/label-examples/`.
- No real papers are committed and none may be (`*.pdf` is ignored).
- No usage numbers, testimonials, or named schools or courses exist. Do not invent them.

## Product Principles

1. Time to a usable Worksheet is the measure: every extra step, setting or decision has to earn its place.
2. Get it right by default, make it cheap to fix: detection should usually be correct, and the Editor should make the rest quick.
3. Set up once per course: Rule Sets are made to be reused and shared, so one student's setup saves the rest of the class's.
4. The paper stays the paper: Margin adds Working Space and never changes what the Source PDF says.
5. Private by architecture: nothing about a student's files leaves the device, and the interface never needs to ask for trust.

## Accessibility & Inclusion

Best effort, with no formal standard committed. Axe checks run in the end-to-end tests and should stay clean.
