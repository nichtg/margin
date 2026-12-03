# Process PDFs entirely in the browser

Source PDFs must not be kept after processing. We do all parsing and Worksheet generation in the student's browser, so a Source PDF never leaves their device and "no copies kept" is guaranteed by the architecture rather than promised by a deletion policy. This also lets Margin be hosted as a static site.

## Considered Options

- **Server-side processing with immediate deletion**: stronger tooling and easier OCR, but students would have to trust the deletion, and we would have to run and pay for a server.

## Consequences

- Very large Batches are limited by the device's memory.
- Scanned (Unreadable) PDFs are out of scope until in-browser OCR is worth the cost.
- Any shared data, such as Rule Sets, must not require uploading a Source PDF.
