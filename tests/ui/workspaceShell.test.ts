import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import type { Plan } from '../../src/engine';
import BatchList from '../../src/ui/workspace/BatchList.svelte';
import ProgressCard from '../../src/ui/workspace/ProgressCard.svelte';
import SetupCard from '../../src/ui/workspace/SetupCard.svelte';
import TopBar from '../../src/ui/workspace/TopBar.svelte';
import { Workspace, type Row } from '../../src/workspace';
import { defaultOptions, questionNRuleSet } from '../support/ruleSets';

const visibleText = (html: string) =>
  html.replace(/<!--.*?-->/gs, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

const plan = (status: Plan['status']): Plan => ({
  status,
  pageCount: 1,
  ignoreZones: { mode: 'auto', zones: [] },
  frontMatter: null,
  endMarker: null,
  questions: [],
  detected: [],
  rejectedCandidates: [],
  warnings: [],
});

const paper = (name: string) => ({ name, size: 1, arrayBuffer: async () => new TextEncoder().encode(name).buffer as ArrayBuffer });

async function workspaceWith(outcomes: Record<string, 'ok' | 'none' | 'hold'>) {
  const workspace = new Workspace({
    build: (bytes) => {
      const outcome = outcomes[new TextDecoder().decode(bytes)];
      if (outcome === 'hold') return new Promise(() => {});
      return Promise.resolve(
        outcome === 'ok' ? { plan: plan('ok'), worksheetPdf: new Uint8Array([1]) } : { plan: plan('no-questions'), worksheetPdf: null },
      );
    },
    save: () => {},
    ruleSet: questionNRuleSet,
    options: defaultOptions,
  });
  void workspace.add(Object.keys(outcomes).map(paper));
  for (let i = 0; i < 20; i++) await Promise.resolve();
  return workspace.state;
}

const noop = () => {};

describe('the set-up card', () => {
  const html = render(SetupCard, {
    props: { ruleSet: questionNRuleSet, options: defaultOptions, onoptions: noop, refusal: null, onfiles: noop },
  }).body;
  const text = visibleText(html);

  it('asks for the rule set, the working space and the papers, in that order', () => {
    expect(text.indexOf('Rule set')).toBeLessThan(text.indexOf('Working space'));
    expect(text.indexOf('Working space')).toBeLessThan(text.indexOf('Drop PDFs'));
    expect(text).toContain('Question N');
  });

  it('offers a Choose files button beside the drop area, with the privacy line under it', () => {
    expect(text).toMatch(/Drop PDFs here .* Choose files/);
    expect(text).toContain('Your PDFs are never sent to us.');
  });

  it('shows a batch limit as a plain message', () => {
    const refused = render(SetupCard, {
      props: { ruleSet: questionNRuleSet, options: defaultOptions, onoptions: noop, refusal: 'That’s 101 files.', onfiles: noop },
    }).body;
    expect(visibleText(refused)).toContain('That’s 101 files.');
  });
});

describe('the progress card', () => {
  it('reads "Finding questions… N of M" with a bar filled to the papers done, and lets a finished paper open', async () => {
    const state = await workspaceWith({ 'a.pdf': 'ok', 'b.pdf': 'hold', 'c.pdf': 'hold' });
    const html = render(ProgressCard, {
      props: { rows: state.rows as Row[], progress: state.progress!, downloadReason: state.download.disabledReason, onopen: noop, oncancel: noop },
    }).body;
    const text = visibleText(html);

    expect(text).toContain('Finding questions… 1 of 3');
    expect(html).toMatch(/role="progressbar"[^>]*aria-valuenow="1"/);
    expect(html).toContain('scaleX(0.3333333333333333)');
    expect(text).toMatch(/a\.pdf .* Open/);
    expect(text).toContain('Download turns on when all 3 papers are done.');
    expect(text).toContain('Cancel');
  });
});

describe('the top bar and batch list', () => {
  it('reads "Download N of M", with a visible line saying what Download skips', async () => {
    const state = await workspaceWith({ 'a.pdf': 'ok', 'b.pdf': 'ok', 'c.pdf': 'none' });
    const bar = render(TopBar, {
      props: { batchStarted: true, download: state.download, canAdd: true, onadd: noop, ondownload: noop },
    }).body;
    const list = render(BatchList, {
      props: {
        rows: state.rows as Row[],
        groups: state.groups,
        counts: state.counts,
        progress: null,
        open: 0,
        downloadNote: state.download.skipLine,
        onopen: noop,
        oncancel: noop,
      },
    }).body;

    expect(visibleText(bar)).toContain('Download 2 of 3');
    expect(bar).toContain('aria-describedby="download-why"');
    expect(visibleText(list)).toContain('2 ready 1 needs a check');
    expect(list).toMatch(/id="download-why"[^>]*>Download skips 1 paper until its questions are marked\./);
  });

  it("says what each paper's status dot means to screen readers, in the four status words only", async () => {
    const state = await workspaceWith({ 'a.pdf': 'ok', 'b.pdf': 'none', 'c.pdf': 'hold', 'd.pdf': 'hold' });
    const list = render(BatchList, {
      props: { rows: state.rows as Row[], groups: state.groups, counts: state.counts, progress: null, open: 0, downloadNote: null, onopen: noop, oncancel: noop },
    }).body;

    const dots = [...list.matchAll(/class="dot ([^"]*)" role="img" aria-label="([^"]*)"/g)].map((m) => [m[1].replace(/svelte-\w+/, '').trim(), m[2]]);
    expect(dots).toEqual([
      ['warn', 'Needs a check'],
      ['', 'Ready'],
      ['busy', 'Finding questions'],
      ['busy', 'Finding questions'],
    ]);
    for (const retired of ['Waiting', 'Working', 'To check', 'to check', 'with a warning']) expect(list).not.toContain(retired);
  });
});
