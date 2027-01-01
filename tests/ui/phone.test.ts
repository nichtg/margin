import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import type { BuildResult, Plan, PlannedQuestion, WorksheetOptions } from '../../src/engine';
import QuestionDock from '../../src/ui/editor/QuestionDock.svelte';
import DropZone from '../../src/ui/workspace/DropZone.svelte';
import PageCanvas from '../../src/ui/workspace/PageCanvas.svelte';
import PaperPicker from '../../src/ui/workspace/PaperPicker.svelte';
import SetupCard from '../../src/ui/workspace/SetupCard.svelte';
import { Workspace, type Row, type WorkspaceState } from '../../src/workspace';
import { defaultOptions, questionNRuleSet } from '../support/ruleSets';

const visibleText = (html: string) =>
  html.replace(/<!--.*?-->/gs, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

const plan = (status: Plan['status'], extra: Partial<Plan> = {}): Plan => ({
  status,
  pageCount: 2,
  ignoreZones: { mode: 'auto', zones: [] },
  frontMatter: null,
  endMarker: null,
  questions: [],
  detected: [],
  rejectedCandidates: [],
  nearMisses: [],
  warnings: [],
  ...extra,
});

const outcomes: Record<string, BuildResult> = {
  'Midterm.pdf': { plan: plan('ok'), worksheetPdf: new Uint8Array([1]) },
  'Final.pdf': { plan: plan('ok'), worksheetPdf: new Uint8Array([1]) },
  'Scan.pdf': { plan: plan('unreadable', { layout: { pageSize: [600, 800], printed: [[], []], bands: [{ top: 0, bottom: 800 }, { top: 0, bottom: 800 }] } }), worksheetPdf: null },
  'Locked quiz.pdf': { plan: plan('invalid', { invalidReason: 'password' }), worksheetPdf: null },
};

async function batch(names: string[]): Promise<WorkspaceState> {
  const workspace = new Workspace({
    build: (bytes) => Promise.resolve(outcomes[new TextDecoder().decode(bytes)]),
    save: () => {},
    ruleSet: questionNRuleSet,
    options: defaultOptions,
  });
  await workspace.add(names.map((name) => ({ name, size: 1, arrayBuffer: async () => new TextEncoder().encode(name).buffer as ArrayBuffer })));
  workspace.open(0);
  return workspace.state;
}

const noop = () => {};

function picker(state: WorkspaceState, options: WorksheetOptions = defaultOptions) {
  return render(PaperPicker, {
    props: { rows: state.rows as Row[], groups: state.groups, counts: state.counts, open: state.selection.paper, options, downloadNote: state.download.skipLine, onopen: noop },
  }).body;
}

describe('the phone paper picker', () => {
  it('sums up the batch settings in one line, so they show without opening the sheet', async () => {
    const state = await batch(['Midterm.pdf']);

    expect(visibleText(picker(state))).toContain('Working space: ½ page, blank · cover page kept');
    expect(visibleText(picker(state, { workingSpace: 'page', workingSpaceStyle: 'grid', keepFrontMatter: false }))).toContain(
      'Working space: 1 page, grid · no cover page',
    );
    expect(visibleText(picker(state, { workingSpace: 'full', workingSpaceStyle: 'lined', keepFrontMatter: true }))).toContain(
      'Working space: 2 pages, lined · cover page kept',
    );
  });

  it('folds a batch behind one button that names the open paper and the counts, with the list closed', async () => {
    const state = await batch(['Midterm.pdf', 'Final.pdf', 'Locked quiz.pdf']);
    const html = picker(state);
    const text = visibleText(html);

    expect(text).toMatch(/^Midterm\.pdf Batch · 3 PDFs · 2 ready · 1 can’t open 1 of 3/);
    expect(html).toMatch(/<button[^>]*aria-expanded="false"/);
    expect(text).not.toContain('Final.pdf');
    expect(text).toContain(state.download.skipLine as string);
  });

  it('shows no batch button for a batch of one', async () => {
    const html = picker(await batch(['Midterm.pdf']));

    expect(html).not.toContain('aria-expanded');
  });
});

describe('the phone preview', () => {
  const canvas = (state: WorkspaceState) =>
    visibleText(
      render(PageCanvas, {
        props: { row: state.rows[0], currentPlan: state.currentPlan, view: 'source', ruleSetName: 'Question N', readyCount: 1, question: null, onview: noop, onselect: noop, ondownload: noop, onfailure: {} },
      }).body,
    );

  it('no longer sends the student to a larger screen to edit', async () => {
    const state = await batch(['Midterm.pdf']);

    expect(canvas(state)).not.toContain('tablet or computer');
  });

  it('says marking Questions by hand needs a tablet or computer', async () => {
    const state = await batch(['Scan.pdf']);

    expect(canvas(state)).toContain('Open Margin on a tablet or computer to mark questions by hand.');
  });
});

describe('the drop area on a phone', () => {
  it('offers a "Choose PDFs" button, since phones can’t drag files in', () => {
    const html = render(DropZone, { props: { style: 'blank', onfiles: noop } }).body;

    expect(visibleText(html)).toContain('Choose PDFs');
  });
});

describe('the set-up card on a phone', () => {
  it('offers Edit rule set, with no word of a larger screen', () => {
    const html = render(SetupCard, { props: { ruleSet: questionNRuleSet, options: defaultOptions, onoptions: noop, onedit: noop, refusal: null, onfiles: noop } }).body;

    expect(visibleText(html)).toContain('Edit rule set');
    expect(visibleText(html)).not.toContain('larger screen');
  });
});

const question = (number: string, change: Partial<PlannedQuestion> = {}): PlannedQuestion => ({
  id: `d${number}`,
  number,
  labelText: `Question ${number}`,
  regions: [{ page: 1, top: 100 * Number(number), bottom: 100 * Number(number) + 90 }],
  kind: 'plain',
  subParts: [],
  discarded: false,
  ...change,
});

const threeParts = question('2', {
  kind: 'structured',
  subParts: ['(a)', '(b)', '(c)'].map((label, k) => ({ label, page: 1 + k, top: 100, regions: [{ page: 1 + k, top: 100, bottom: 130 }], split: k === 1 })),
});

describe('the Question toolbar docked on a phone', () => {
  const toolbar = { toolsHidden: false, behindRuleSetEditor: false, moving: false, onmove: noop, onstep: noop, canStep: () => true, onlooksright: noop };
  const props = { rebuilding: false, toolbar, onsubparts: noop, ondiscard: noop, onselect: noop };
  const dock = (selected: PlannedQuestion | null, change: Record<string, unknown> = {}) =>
    render(QuestionDock, { props: { ...props, plan: plan('ok', { questions: [question('1'), threeParts, question('3')] }), question: selected, ...change } }).body;
  const buttons = (html: string) =>
    [...html.matchAll(/<button([^>]*)>(.*?)<\/button>/gs)].map(([, attributes, content]) => ({
      name: /aria-label="([^"]+)"/.exec(attributes)?.[1] ?? visibleText(content.replace(/<kbd[^>]*aria-hidden="true"[^>]*>.*?<\/kbd>/gs, '')),
      menu: /aria-haspopup="menu"/.test(attributes),
      expanded: /aria-expanded="(\w+)"/.exec(attributes)?.[1] ?? null,
      disabled: /\sdisabled/.test(attributes),
    }));

  it('names the selected Question with its Sub-part count beside Undo and a menu holding “Not a question”, over a segmented Move, Split and Merge', () => {
    const html = dock(threeParts);

    expect(buttons(html).map(({ name }) => name)).toEqual(['Question 2 3 sub-parts', 'Undo', 'More question actions', 'Move', 'Split', 'Merge']);
    expect(buttons(html).find(({ name }) => name === 'More question actions')?.menu).toBe(true);
    expect(html).toMatch(/role="toolbar"[^>]*aria-label="Question tools"|aria-label="Question tools"[^>]*role="toolbar"/);
    expect(html).toMatch(/aria-label="Question toolbar"/);
  });

  it('keeps the Sub-part list closed until the screen is known to be 600px or wider', () => {
    const html = dock(threeParts);

    expect(buttons(html)[0].expanded).toBe('false');
    expect(html).not.toContain('aria-label="Sub-parts"');
  });

  it('while moving, offers Earlier and Later for where the Question starts and ends, one block per tap', () => {
    const html = dock(threeParts, { toolbar: { ...toolbar, moving: true, canStep: (edge: string, direction: string) => !(edge === 'start' && direction === 'earlier') } });
    const text = visibleText(html);
    const offered = buttons(html);

    expect(text).toContain('Move where Question 2 starts or ends Each tap moves the edge one block.');
    expect(offered.filter(({ name }) => /^(Earlier|Later|Done)$/.test(name)).map(({ name, disabled }) => [name, disabled])).toEqual([
      ['Earlier', true],
      ['Later', false],
      ['Earlier', false],
      ['Later', false],
      ['Done', false],
    ]);
  });

  it('offers “Make it a question again” for a Question marked not a question', () => {
    const text = visibleText(dock(question('3', { discarded: true })));

    expect(text).toContain('Question 3 · not a question');
    expect(text).toContain('Make it a question again');
  });

  it('keeps every Question tool on while the Worksheet rebuilds', () => {
    const rebuilding = { rebuilding: true, toolbar: { ...toolbar, onundo: noop } };
    const off = (html: string) => buttons(html).filter(({ disabled }) => disabled).map(({ name }) => name);

    expect(off(dock(threeParts, rebuilding))).toEqual([]);
    expect(off(dock(question('3', { discarded: true }), rebuilding))).toEqual([]);
  });

  it('offers Looks right on a paper that needs a check', () => {
    expect(buttons(dock(threeParts, { needsCheck: true })).map(({ name }) => name)).toContain('Looks right');
    expect(buttons(dock(threeParts)).map(({ name }) => name)).not.toContain('Looks right');
  });

  it('while the Worksheet hides its tools, shows nothing, or only the check on a paper that needs one', () => {
    const hidden = { toolbar: { ...toolbar, toolsHidden: true, moving: true } };

    expect(visibleText(dock(threeParts, hidden))).toBe('');
    expect(visibleText(dock(null, hidden))).toBe('');
    expect(visibleText(dock(threeParts, { ...hidden, needsCheck: true }))).toBe('Needs a check Looks right');
  });

  it('asks the student to tap a Question when none is selected', () => {
    expect(visibleText(dock(null))).toBe('Tap a question on the source PDF to change it.');
  });
});
