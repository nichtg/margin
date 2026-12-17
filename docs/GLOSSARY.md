# Margin

Margin turns past-year papers and tutorial sheets into **Worksheets** for students, adding blank space under each **Question** for rough working.

## Language

Domain terms are capitalised in code and docs (**Worksheet**, **Rule Set**) and written in sentence case in user-facing copy ("Download the worksheet", "Pick a rule set"). Literal **Question Label** text such as "Question 3" keeps its capital. `npm run lint` checks this.

### Inputs and outputs

**Source PDF**:
A past-year paper or tutorial sheet that a student gives to Margin to process.
_Avoid_: Upload, input file, document

**Worksheet**:
The PDF that Margin makes from one **Source PDF**: each **Question** in order, each followed by **Working Space**.
_Avoid_: Output, result, processed file

**Working Space**:
The blank area placed under a **Question** in a **Worksheet** for rough working.
_Avoid_: Margin, gap, padding

**Batch**:
A group of **Source PDFs** that are processed together with one **Rule Set**, giving one **Worksheet** for each.
_Avoid_: Bulk job, multi-upload

**Question Editor**:
Where a student changes how a **Source PDF** is divided into **Questions** before downloading its **Worksheet**: moving where a **Question** starts or ends, splitting or merging **Sub-parts** (whether they share Working Space), marking a false **Question** "Not a question", turning a skipped label match into one, or marking **Questions** and **Sub-parts** by hand when Margin found none. Checking a **Batch** means opening its **Worksheets** in the Question Editor. The Question Editor never changes the content of the **Source PDF** itself.
_Avoid_: Editor, review, check step, correction

**Unreadable PDF**:
A **Source PDF** that has no text Margin can read, usually a scanned paper, so Margin cannot find its **Questions**; the student can still mark them by hand in the **Question Editor**.
_Avoid_: Scanned file, image PDF

### Finding questions

**Question**:
A top-level numbered item in a **Source PDF**. It starts at its **Question Label** and runs to the next **Question Label**, the **End Marker**, or the end of the document.
_Avoid_: Problem, item, exercise

**Question Label**:
The text that marks where a **Question** starts, such as "Question 3", "Discussion 1" or "Q7A)". Its number may carry a letter suffix for an inserted **Question**.
_Avoid_: Heading, title, prefix

**Sub-part**:
A lettered or numbered division inside a **Question**, such as (a) or (ii). Lists of options in a multiple-choice question are not **Sub-parts**.
_Avoid_: Part, sub-question

**Rule Set**:
A named, shareable set of rules that tells Margin how to find and split **Questions** in a kind of **Source PDF**: its **Question Labels**, **Ignore Zones**, **End Marker**, and **Split Policy**. It also holds the defaults each **Worksheet** made with it starts from: how much **Working Space** each **Question** gets, and whether the **Front Matter** is kept.
_Avoid_: Parameters, profile, preset, config, template

**Starter**:
A **Rule Set** that comes with Margin. A student cannot change a Starter; editing one makes their own copy of it.
_Avoid_: Built-in, default rule set, preset

**Rule Set Editor**:
Where a student makes or changes a **Rule Set** and checks what it finds on a **Source PDF**. Changes take effect only when the student saves them.
_Avoid_: Editor, rule set mode, settings

**Split Policy**:
The part of a **Rule Set** that says, for each kind of **Question** (multiple-choice or structured), whether its **Sub-parts** each get their own **Working Space**.
_Avoid_: Split settings, split choices

**Front Matter**:
Everything in a **Source PDF** before the first **Question Label**, such as a cover page, instructions, or a formula sheet.
_Avoid_: Preamble, cover, intro pages

**Share Link**:
A link that carries a whole **Rule Set**, so opening it gives the reader a copy of that **Rule Set**. Later changes by the author do not reach copies already made.
_Avoid_: Share code, invite

**Rule Set File**:
A file holding a whole **Rule Set**, which a student saves to their device as a backup and can import again.
_Avoid_: Export, config file

**Ignore Zone**:
Part of every page, such as a header or footer band, whose content never belongs to a **Question**.
_Avoid_: Mask, excluded region

**End Marker**:
Text that marks where the last **Question** ends, such as "END OF PAPER".
_Avoid_: Terminator, footer
