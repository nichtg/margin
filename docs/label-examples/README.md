# Label examples

Recreated mock-ups of common Question Label and Sub-part styles, for the Rule Set editor's hover help. Question Labels are highlighted yellow and Sub-part markers blue.

They imitate layouts seen in real past papers and tutorial sheets, but all wording is original. Real papers are copyrighted and are not committed to this repo.

| File | Shows |
| --- | --- |
| `question-n.png` | "Question N" starter |
| `qn.png` | "QN" starter with `Q1:`, hanging indent, numeric Sub-parts |
| `n-dot.png` | "N." starter with `a.` Sub-parts |
| `discussion-n.png` | A custom label word, plus body text that must not match ("discussion #1", "Further discussion:") |
| `subparts-bracketed.png` | `(a)` Sub-parts |
| `subpart-same-line.png` | A Sub-part on the same line as the Question Label |
| `textbook-numbered.png` | Tutor labels (`Q7)`, `Q7A)`) above pasted textbook exercises whose own numbers are not Question Labels |
| `mcq-style.png` | An MCQ-style Question: options under each Sub-part, never split points |

Each is drawn 400px wide with 20px padding and saved at double resolution (800px).

Regenerate with `python scripts/make_label_examples.py docs/label-examples` (Windows fonts; needs Pillow).
