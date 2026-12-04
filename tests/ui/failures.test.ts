import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import type { BuildResult, Plan } from '../../src/engine';
import BatchList from '../../src/ui/workspace/BatchList.svelte';
import FailureCard from '../../src/ui/workspace/FailureCard.svelte';
import UndoToast from '../../src/ui/workspace/UndoToast.svelte';
import ZipFailure from '../../src/ui/workspace/ZipFailure.svelte';
import { Workspace, type Row, type WorkspaceState } from '../../src/workspace';
import { defaultOptions, questionNRuleSet } from '../support/ruleSets';

const visibleText = (html: string) =>
  html.replace(/<!--.*?-->/gs, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

const plan = (status: Plan['status'], extra: Partial<Plan> = {}): Plan => ({
  status,
  pageCount: 4,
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
  'CS2040 AY23-24 Sem 1.pdf': { plan: plan('ok'), worksheetPdf: new Uint8Array([1]) },
  'CS2040 AY22-23 Sem 2.pdf': { plan: plan('ok'), worksheetPdf: new Uint8Array([1]) },
  'Scanned midterm.pdf': { plan: plan('unreadable'), worksheetPdf: null },
  'Practice set.pdf': { plan: plan('no-questions'), worksheetPdf: null },
  'Locked final.pdf': { plan: plan('invalid', { invalidReason: 'password' }), worksheetPdf: null },
  'Torn tutorial.pdf': { plan: plan('invalid', { invalidReason: 'damaged' }), worksheetPdf: null },
};

async function mixedBatch(): Promise<WorkspaceState> {
  const workspace = new Workspace({
    build: (bytes) => Promise.resolve(outcomes[new TextDecoder().decode(bytes)]),
    save: () => {},
    ruleSet: questionNRuleSet,
    options: defaultOptions,
  });
  const papers = Object.keys(outcomes).map((name) => ({ name, size: 1, arrayBuffer: async () => new TextEncoder().encode(name).buffer as ArrayBuffer }));
  await workspace.add(papers);
  return workspace.state;
}

const noop = () => {};
const allActions = { mark: noop, replace: noop, 'other-rule-set': noop, remove: noop };

function card(state: WorkspaceState, name: string) {
  const row = state.rows.find((r) => r.name === name) as Row;
  const html = render(FailureCard, { props: { row, ruleSetName: 'Question N', readyCount: state.counts.ready, on: allActions } }).body;
  return { html, text: visibleText(html) };
}

describe('the batch list', () => {
  it('reads "2 ready · 2 to check · 2 can’t open" and groups papers to check, files that can’t open, then ready ones', async () => {
    const state = await mixedBatch();
    const html = render(BatchList, {
      props: { rows: state.rows as Row[], groups: state.groups, counts: state.counts, progress: null, open: 0, downloadNote: null, onopen: noop, oncancel: noop },
    }).body;
    const text = visibleText(html);

    expect(text).toContain('2 ready 2 to check 2 can’t open');
    expect(text.indexOf('To check')).toBeLessThan(text.indexOf('Can’t open Locked'));
    expect(text.indexOf('Can’t open Locked')).toBeLessThan(text.indexOf('Ready CS2040'));
    expect(text).toContain('Scanned midterm.pdf Scanned, so no text to read Mark them in the editor');
    expect(text).toContain('Practice set.pdf No questions found Mark them in the editor');
    expect(text).toContain('Locked final.pdf Password-protected Add the unlocked copy');
    expect(text).toContain('Torn tutorial.pdf File is damaged Add a new copy');
  });

  it('keeps the end of a long file name whole, so similar papers stay apart', async () => {
    const state = await mixedBatch();
    const html = render(BatchList, {
      props: { rows: state.rows as Row[], groups: state.groups, counts: state.counts, progress: null, open: 0, downloadNote: null, onopen: noop, oncancel: noop },
    }).body;

    expect(html).toMatch(/title="CS2040 AY23-24 Sem 1.pdf"><span[^>]*>CS2040 AY23‑24<\/span><span[^>]*> Sem 1.pdf<\/span>/);
  });
});

describe('the failure cards', () => {
  it('says a password-protected PDF has a password and offers the unlocked copy', async () => {
    const { text } = card(await mixedBatch(), 'Locked final.pdf');

    expect(text).toContain('This PDF has a password');
    expect(text).toMatch(/Add the unlocked copy Remove from batch/);
    expect(text).toContain('No preview: Margin can’t open this file.');
    expect(text).toContain('The other 2 papers are ready to download.');
  });

  it('says a damaged PDF is damaged and offers a new copy', async () => {
    const { text } = card(await mixedBatch(), 'Torn tutorial.pdf');

    expect(text).toContain('This PDF is damaged');
    expect(text).toMatch(/Add a new copy Remove from batch/);
  });

  it('offers to mark a scan’s questions, with its pages beside the card', async () => {
    const { html, text } = card(await mixedBatch(), 'Scanned midterm.pdf');

    expect(text).toContain('This paper is a scan');
    expect(text).toMatch(/Mark questions Remove from batch/);
    expect(text).toContain('4 pages · the other 2 papers are ready to download.');
    expect(html).toContain('aria-label="Pages of Scanned midterm.pdf"');
  });

  it('names the rule set when no questions are found, and offers another rule set', async () => {
    const { html, text } = card(await mixedBatch(), 'Practice set.pdf');

    expect(text).toContain('Margin couldn’t find questions');
    expect(text).toContain('None of the text matched the labels in Question N.');
    expect(text).toMatch(/Mark questions Try another rule set Remove from batch/);
    expect(html).toContain('aria-label="Pages of Practice set.pdf"');
  });

  it('leaves out a next step the page can’t take yet', async () => {
    const state = await mixedBatch();
    const row = state.rows.find((r) => r.name === 'Practice set.pdf') as Row;
    const text = visibleText(render(FailureCard, { props: { row, ruleSetName: 'Question N', readyCount: 2, on: { mark: noop, remove: noop } } }).body);

    expect(text).not.toContain('Try another rule set');
  });
});

describe('Remove and the ZIP message', () => {
  it('says which paper was removed and offers Undo', () => {
    const text = visibleText(render(UndoToast, { props: { name: 'Practice set.pdf', onundo: noop, ondismiss: noop, onpause: noop, onresume: noop } }).body);

    // Tags read as spaces here, so a space may come before the full stop.
    expect(text).toMatch(/^Removed Practice set\.pdf ?\. Undo/);
  });

  it('says plainly the ZIP failed, and offers Try again and Download separately', () => {
    const text = visibleText(render(ZipFailure, { props: { worksheets: 28, onretry: noop, onseparately: noop, ondismiss: noop } }).body);

    expect(text).toBe('Couldn’t make the ZIP file Your 28 worksheets are fine. Try again, or download them as separate files. Try again Download separately');
  });
});
