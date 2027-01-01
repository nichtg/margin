"""Render recreated label-style mock-ups for Margin's hover help.

Each image imitates a layout seen in real papers, with original wording.
Question Labels get a yellow highlight; Sub-part markers get a blue one.
Usage: python make_label_examples.py <output_dir>
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)
F = "C:/Windows/Fonts/"
SCALE = 2
PAD = 20
FRAME_INSET = 8
W = 400 * SCALE
LABEL = (255, 221, 87, 255)
SUB = (140, 190, 255, 255)


def font(name, size):
    path, _, index = name.partition("#")
    return ImageFont.truetype(F + path, size * SCALE, index=int(index or 0))


SANS, SANS_B = "arial.ttf", "arialbd.ttf"
SERIF = "cambria.ttc#1"  # Cambria Math: has ∀ ∃ ¬
SERIF_B = "cambriab.ttf"
MONO = "cour.ttf"

# A line is a list of runs: (text, font_name, size, highlight or None).
# A float in place of a run means "move x to this position (in pt)".


def render(name, lines, line_gap=10, boxes=()):
    """boxes: (first_line, last_line) index pairs to frame as a pasted image."""
    img = Image.new("RGBA", (W, 2000 * SCALE), (0, 0, 0, 0))
    hl = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d, dh = ImageDraw.Draw(img), ImageDraw.Draw(hl)
    y = PAD * SCALE
    tops, bottoms = [], []
    for line in lines:
        tops.append(y)
        bottoms.append(y)
        if line == "":
            y += 12 * SCALE
            continue
        x = PAD * SCALE
        height = 0
        for run in line:
            if isinstance(run, (int, float)):
                x = (PAD + run) * SCALE
                continue
            text, fname, size, colour = run
            f = font(fname, size)
            l, t, r, b = d.textbbox((x, y), text, font=f)
            if colour:
                pad = 3 * SCALE
                dh.rounded_rectangle((l - pad, t - pad, r + pad, b + pad), 4 * SCALE, fill=colour)
            d.text((x, y), text, font=f, fill="black")
            x = r
            height = max(height, (size + line_gap) * SCALE)
        y += height
        bottoms[-1] = y
    for first, last in boxes:
        pad = 6 * SCALE
        d.rectangle(((PAD + FRAME_INSET) * SCALE, tops[first] - pad, W - (PAD + FRAME_INSET) * SCALE, bottoms[last] - pad),
                    outline=(160, 160, 160, 255), width=2 * SCALE)
    y += PAD * SCALE
    out = Image.alpha_composite(Image.new("RGBA", img.size, "white"), hl)
    out = Image.alpha_composite(out, img).crop((0, 0, W, y)).convert("RGB")
    out.save(OUT / f"{name}.png", optimize=True)


def body(text, fname=SANS, size=13, indent=None):
    line = [(text, fname, size, None)]
    return [indent, *line] if indent is not None else line


# Starter: "Question N"
render("question-n", [
    [("Question 1", SANS_B, 14, LABEL)],
    body("A shop records how many customers visit each hour."),
    body("Describe how you would find the busiest hour of the day."),
    "",
    [("Question 2", SANS_B, 14, LABEL)],
    body("What does the following program print?"),
    body("total = 0", MONO, 12, 40), body("for i in range(3):", MONO, 12, 40),
    body("    total = total + i", MONO, 12, 40), body("print(total)", MONO, 12, 40),
])

# Starter: "QN" with colon, hanging indent, numeric Sub-parts
render("qn", [
    [("Q1:", SERIF, 15, LABEL), 36, ("Let R(x, y) = \u201cx is older than y\u201d, where", SERIF, 15, None)],
    body("x and y range over the members of a club.", SERIF, 15, 36),
    body("Write each statement in symbols.", SERIF, 15, 36),
    [52, ("1.", SERIF, 15, SUB), 72, ("Somebody is older than everyone else.", SERIF, 15, None)],
    [52, ("2.", SERIF, 15, SUB), 72, ("Nobody is older than themselves.", SERIF, 15, None)],
    "",
    [("Q2:", SERIF, 15, LABEL), 36, ("Show that \u00ac\u2200x P(x) is equivalent to \u2203x \u00acP(x).", SERIF, 15, None)],
])

# Starter: "N." with letter-dot Sub-parts
render("n-dot", [
    [("1.", SANS, 13, LABEL), 40, ("Using the table of values below, find:", SANS, 13, None)],
    [56, ("a.", SANS, 13, SUB), 76, ("the expression as a sum of products.", SANS, 13, None)],
    [56, ("b.", SANS, 13, SUB), 76, ("the simplest equivalent expression.", SANS, 13, None)],
    [56, ("c.", SANS, 13, SUB), 76, ("a circuit using only NAND gates.", SANS, 13, None)],
    "",
    [("2.", SANS, 13, LABEL), 40, ("Repeat Question 1 using only NOR gates.", SANS, 13, None)],
])

# Custom label word: "Discussion N"
render("discussion-n", [
    [("Discussion 1", SANS_B, 14, LABEL)],
    body("A list holds the marks of every student in a class."),
    body("Explain the steps to count how many scored above 50."),
    "",
    [("Discussion 2", SANS_B, 14, LABEL)],
    body("Rewrite your answer to discussion #1 using a while loop."),
    body("Further discussion: can it be done without any loop?"),
])

# Sub-parts in brackets
render("subparts-bracketed", [
    [("3.", SANS, 13, LABEL), 40, ("Simplify each expression using a Karnaugh map:", SANS, 13, None)],
    [40, ("(a)", SANS, 13, SUB), 80, ("X = AB + A\u2032C + BC", SANS, 13, None)],
    [40, ("(b)", SANS, 13, SUB), 80, ("Y = (A + B)(A\u2032 + C)(B + C)", SANS, 13, None)],
])

# Sub-part on the same line as the Question Label
render("subpart-same-line", [
    [("Q4:", SERIF, 15, LABEL), 36, ("1.", SERIF, 15, SUB), 56, ("Rewrite \u00ac(\u2200x, Q(x)) using \u2203.", SERIF, 15, None)],
    [36, ("2.", SERIF, 15, SUB), 56, ("Rewrite \u00ac(\u2203x, Q(x)) using \u2200.", SERIF, 15, None)],
])

# MCQ-style Question: options under each Sub-part (options are never split points)
render("mcq-style", [
    [("Question 5", SANS_B, 14, LABEL)],
    [16, ("(a)", SANS, 13, SUB), 50, ("Which data structure is first-in, first-out?", SANS, 13, None)],
    body("A. Stack     B. Queue     C. Tree     D. Heap", SANS, 13, 50),
    [16, ("(b)", SANS, 13, SUB), 50, ("Which loop always runs at least once?", SANS, 13, None)],
    body("A. for     B. while     C. do-while     D. none", SANS, 13, 50),
])

# Tutor's own labels on top of pasted textbook exercises, with lettered numbering.
# The textbook's bold numbers sit inside a pasted image (grey frame) and are not Question Labels.
render("textbook-numbered", [
    [("Q7)", SANS, 12, LABEL), (" Textbook Ch4.2, p.180, Example 3", SANS, 12, None)],
    [20, ("12.", SERIF_B, 14, None), 52, ("Let A be a 2 × 2 matrix with A² = A.", SERIF, 14, None)],
    [52, ("Find every possible eigenvalue of A.", SERIF, 14, None)],
    "",
    [("Q7A)", SANS, 12, LABEL), (" Textbook Ch4.5, p.201", SANS, 12, None)],
    [20, ("3.", SERIF_B, 14, None), 52, ("Show that A and its transpose have", SERIF, 14, None)],
    [52, ("the same eigenvalues.", SERIF, 14, None)],
    "",
    [("Q8)", SANS, 12, LABEL), (" Textbook Ch4.3, p.188, Q9+11", SANS, 12, None)],
], boxes=[(1, 2), (5, 6)])
print("\n".join(sorted(p.name for p in OUT.glob("*.png"))))
