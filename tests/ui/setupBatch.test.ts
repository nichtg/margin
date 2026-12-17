import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import type { BuildResult, Plan } from '../../src/engine';
import DownloadBar from '../../src/ui/workspace/DownloadBar.svelte';
import SetupBatch from '../../src/ui/workspace/SetupBatch.svelte';
import { STATUS_WORDS, Workspace, type Row, type WorkspaceState } from '../../src/workspace';
import { defaultOptions, questionNRuleSet } from '../support/ruleSets';

const visibleText = (html: string) =>
  html.replace(/<!--.*?-->/gs, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

const plan = (status: Plan['status'], extra: Partial<Plan> = {}): Plan => ({
  status,
  pageCount: 1,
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

const outcomes: Record<string, BuildResult | 'hold'> = {
  'Midterm AY23-24 with a very long name that goes on.pdf': { plan: plan('ok'), worksheetPdf: new Uint8Array([1]) },
  'Final.pdf': { plan: plan('ok'), worksheetPdf: new Uint8Array([1]) },
  'Scan.pdf': { plan: plan('unreadable'), worksheetPdf: null },
  'Locked quiz.pdf': { plan: plan('invalid', { invalidReason: 'password' }), worksheetPdf: null },
  'Slow.pdf': 'hold',
};

async function batch(names: string[]): Promise<WorkspaceState> {
  const workspace = new Workspace({
    build: (bytes) => {
      const outcome = outcomes[new TextDecoder().decode(bytes)];
      return outcome === 'hold' ? new Promise(() => {}) : Promise.resolve(outcome);
    },
    save: () => {},
    ruleSet: questionNRuleSet,
    options: defaultOptions,
  });
  void workspace.add(names.map((name) => ({ name, size: 1, arrayBuffer: async () => new TextEncoder().encode(name).buffer as ArrayBuffer })));
  for (let i = 0; i < 30; i++) await Promise.resolve();
  return workspace.state;
}

const noop = () => {};

function list(state: WorkspaceState, message: string | null = null) {
  return render(SetupBatch, {
    props: { rows: state.rows as Row[], counts: state.counts, canAdd: true, message, onadd: noop, onopen: noop, onremove: noop, ondismiss: noop },
  }).body;
}

const all = ['Midterm AY23-24 with a very long name that goes on.pdf', 'Final.pdf', 'Scan.pdf', 'Locked quiz.pdf', 'Slow.pdf'];

describe('the set-up card’s Batch list', () => {
  it('heads the list with the paper count, a count per status and Add PDFs', async () => {
    const html = list(await batch(all));

    const counts = [...html.matchAll(/<span class="count[^"]*">([^<]*)<\/span>/g)].map((m) => m[1]);
    expect(counts).toEqual([
      STATUS_WORDS.ready.count(2),
      STATUS_WORDS.finding.count(1),
      STATUS_WORDS['needs-check'].count(1),
      STATUS_WORDS['cant-open'].count(1),
    ]);
    expect(visibleText(html)).toMatch(/^5 papers 2 ready 1 finding questions 1 needs a check 1 can’t open Add PDFs /);
  });

  it('gives Ready papers Open and papers that need a check Check, and Can’t open papers only their ×', async () => {
    const html = list(await batch(all));

    expect(html).toContain('aria-label="Open Final.pdf"');
    expect(html).toContain('aria-label="Check Scan.pdf"');
    expect(html).not.toContain('aria-label="Open Locked quiz.pdf"');
    expect(html).not.toContain('aria-label="Check Locked quiz.pdf"');
    expect(html).toContain('aria-label="Remove Locked quiz.pdf"');
    expect(visibleText(html)).toContain('Can’t open · Password-protected Add the unlocked copy');
    expect(visibleText(html)).toContain('Needs a check · No text Margin can read. Mark the questions by hand.');
  });

  it('names every × after its paper, and offers none while a paper still finds questions', async () => {
    const html = list(await batch(all));

    expect([...html.matchAll(/aria-label="(Remove [^"]*)"/g)].map((m) => m[1])).toEqual([
      'Remove Midterm AY23-24 with a very long name that goes on.pdf',
      'Remove Final.pdf',
      'Remove Scan.pdf',
      'Remove Locked quiz.pdf',
    ]);
  });

  it('keeps the full name of each paper in its title', async () => {
    const html = list(await batch(all));

    expect(html).toContain('title="Midterm AY23-24 with a very long name that goes on.pdf"');
  });

  it('shows the re-run message', async () => {
    const html = list(await batch(['Final.pdf']), 'Running 1 paper again with QN. Working space is now 2 pages.');

    expect(visibleText(html)).toContain('Running 1 paper again with QN. Working space is now 2 pages.');
  });
});

describe('the set-up card’s download bar', () => {
  const bar = (state: WorkspaceState) => render(DownloadBar, { props: { download: state.download, ondownload: noop } }).body;

  it('captions the count only, and makes Download the main button once a paper is Ready', async () => {
    const html = bar(await batch(['Final.pdf', 'Midterm AY23-24 with a very long name that goes on.pdf', 'Locked quiz.pdf']));

    expect(visibleText(html)).toContain('2 worksheets as a ZIP.');
    expect(html).toMatch(/<button[^>]*class="btn[^"]*"[^>]*>/);
    expect(html).not.toMatch(/<button[^>]*disabled/);
  });

  it('is quiet and disabled with nothing to download yet', async () => {
    const html = bar(await batch(['Slow.pdf']));

    expect(visibleText(html)).toContain('Nothing to download yet.');
    expect(html).toMatch(/<button[^>]*disabled/);
    expect(html).not.toMatch(/class="btn/);
  });
});
