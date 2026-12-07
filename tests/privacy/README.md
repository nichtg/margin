# privacy

Privacy tests: nothing leaves the device, and the privacy copy says only what Margin can back up.

| File | Checks |
| --- | --- |
| `noLeaks.test.ts` | No network APIs or third-party tags in `src` or entry pages; localStorage only in `browserLibrary.ts`, only two keys. |
| `privacyNote.test.ts` | The privacy line says PDFs are never sent; no claims Margin can't back up. |
