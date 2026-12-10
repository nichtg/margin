import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import type { BuildResult, Plan, WorksheetOptions } from '../../src/engine';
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
  warnings: [],
  ...extra,
});

const outcomes: Record<string, BuildResult> = {
  'Midterm.pdf': { plan: plan('ok'), worksheetPdf: new Uint8Array([1]) },
  'Final.pdf': { plan: plan('ok'), worksheetPdf: new Uint8Array([1]) },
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
      'Working space: Own page, grid · no cover page',
    );
    expect(visibleText(picker(state, { workingSpace: 'full', workingSpaceStyle: 'lined', keepFrontMatter: true }))).toContain(
      'Working space: Full, lined · cover page kept',
    );
  });

  it('folds a batch into one "Paper" select with the counts and what Download skips', async () => {
    const state = await batch(['Midterm.pdf', 'Final.pdf', 'Locked quiz.pdf']);
    const html = picker(state);
    const text = visibleText(html);

    expect(text).toMatch(/^Batch · 3 PDFs 2 ready 1 can’t open/);
    expect(html).toContain('aria-label="Paper"');
    expect(text).toContain('Locked quiz.pdf · Can’t open');
    expect(text).toContain(state.download.skipLine as string);
  });

  it('shows no select for a batch of one', async () => {
    const html = picker(await batch(['Midterm.pdf']));

    expect(html).not.toContain('aria-label="Paper"');
  });
});

describe('the phone preview', () => {
  it('says the editor needs a tablet or computer', async () => {
    const state = await batch(['Midterm.pdf']);
    const html = render(PageCanvas, {
      props: { row: state.rows[0] as Row, view: 'worksheet', ruleSetName: 'Question N', readyCount: 1, question: null, onview: noop, onselect: noop, ondownload: noop, onfailure: {} },
    }).body;

    expect(visibleText(html)).toContain('Open Margin on a tablet or computer to use the editor.');
  });
});

describe('the drop area on a phone', () => {
  it('offers a "Choose PDFs" button, since phones can’t drag files in', () => {
    const html = render(DropZone, { props: { style: 'blank', onfiles: noop } }).body;

    expect(visibleText(html)).toContain('Choose PDFs');
  });
});

describe('the set-up card on a phone', () => {
  it('says in one line that editing rule sets needs a larger screen', () => {
    const html = render(SetupCard, { props: { ruleSet: questionNRuleSet, options: defaultOptions, onoptions: noop, onedit: noop, refusal: null, onfiles: noop } }).body;

    expect(visibleText(html)).toContain('Editing rule sets needs a larger screen');
  });
});
