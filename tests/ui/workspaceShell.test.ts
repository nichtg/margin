import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import type { Plan } from '../../src/engine';
import BatchList from '../../src/ui/workspace/BatchList.svelte';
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
  nearMisses: [],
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
  const card = (props: Record<string, unknown> = {}) =>
    render(SetupCard, {
      props: { ruleSet: questionNRuleSet, options: defaultOptions, onoptions: noop, onedit: noop, refusal: null, onfiles: noop, ...props },
    }).body;
  const html = card();
  const text = visibleText(html);

  it('shows the rule set, its labels caption and an "Edit rule set" link, then the settings, then the drop area', () => {
    expect(text).toMatch(/^Make worksheets Rule set Question N Edit rule set Labels like “Question 3”\./);
    expect(text.indexOf('Edit rule set')).toBeLessThan(text.indexOf('Working space'));
    expect(text.indexOf('Working space')).toBeLessThan(text.indexOf('Drop PDFs here'));
  });

  it('shows the rule set’s description under the picker when it has one', () => {
    const described = visibleText(card({ ruleSet: { ...questionNRuleSet, description: 'For CS2040 finals.' } }));

    expect(described).toContain('Question N Edit rule set For CS2040 finals.');
  });

  it('sums up the settings in three tiles that open the settings', () => {
    expect(text).toContain('Working space ½ page Style Blank Cover page Kept Change');
    expect(html).toMatch(/<button[^>]*aria-expanded="false"[^>]*>/);
    expect(text).not.toContain('Done');

    const other = visibleText(card({ options: { workingSpace: 'page', workingSpaceStyle: 'grid', keepFrontMatter: false } }));
    expect(other).toContain('Working space 1 page Style Grid Cover page Removed');
  });

  it('while the settings are open, hides the tiles and puts Done after the settings', () => {
    const open = visibleText(card({ settingsOpen: true }));

    expect(open).not.toContain('Cover page Kept');
    expect(open).toMatch(/Space under each question .* Style .* Keep the cover page .* Done Drop PDFs here/);
  });

  it('notes under each open setting changed for this batch, with Reset, and only there', () => {
    const changedCard = (changed: { workingSpace: boolean; keepFrontMatter: boolean }) => card({ settingsOpen: true, changed });

    expect(visibleText(changedCard({ workingSpace: false, keepFrontMatter: false }))).not.toContain('Changed for this batch');
    expect(visibleText(changedCard({ workingSpace: true, keepFrontMatter: false }))).toMatch(
      /Space under each question or sub-part ¼ page ½ page 1 page 2 pages Changed for this batch · Reset Style .* Cover and instructions stay at the start Changes apply/,
    );
    expect(visibleText(changedCard({ workingSpace: false, keepFrontMatter: true }))).toMatch(
      /2 pages Style .* Cover and instructions stay at the start Changed for this batch · Reset Changes apply/,
    );
    expect(changedCard({ workingSpace: true, keepFrontMatter: true })).toMatch(
      /<button[^>]*aria-label="Reset working space to the rule set’s value"[^>]*>Reset<\/button>[\s\S]*<button[^>]*aria-label="Reset cover page to the rule set’s value"[^>]*>Reset<\/button>/,
    );
  });

  it('adds “· changed” to a closed tile only for a setting changed for this batch, never to Style', () => {
    expect(visibleText(card({ changed: { workingSpace: true, keepFrontMatter: false } }))).toContain('Working space · changed ½ page Style Blank Cover page Kept Change');
    expect(visibleText(card({ changed: { workingSpace: false, keepFrontMatter: true } }))).toContain('Working space ½ page Style Blank Cover page · changed Kept Change');
    expect(text).not.toContain('changed');
  });

  it('keeps the “·” of a “· changed” tile out of the closed tiles’ spoken name', () => {
    const spoken = (html: string) => visibleText(html.replace(/<(\w+)[^>]*aria-hidden="true"[^>]*>.*?<\/\1>/gs, ''));
    expect(spoken(card({ changed: { workingSpace: true, keepFrontMatter: true } }))).toContain(
      'Working space changed ½ page Style Blank Cover page changed Kept Change',
    );
  });

  it('draws the drop area on the paper of the chosen style', () => {
    expect(html).toMatch(/class="[^"]*\bdrop\b[^"]*"[^>]*data-style="blank"/);
    expect(card({ options: { ...defaultOptions, workingSpaceStyle: 'lined' } })).toMatch(/data-style="lined"/);
  });

  it('makes Choose PDFs the main button, with Ctrl/⌘+U as its shortcut, taking PDFs only', () => {
    expect(text).toMatch(/Drop PDFs here .* Choose PDFs/);
    expect(html).toMatch(/<button[^>]*class="[^"]*\bbtn\b[^"]*"[^>]*aria-keyshortcuts="Control\+U Meta\+U"[^>]*>/);
    expect(html).toMatch(/<kbd[^>]*aria-hidden="true"[^>]*>Ctrl U<\/kbd>/);
    expect(html).toMatch(/<input[^>]*type="file"[^>]*accept="application\/pdf,\.pdf"/);
    expect(text).toContain('Your PDFs are never sent to us.');
  });

  it('shows a batch limit as a plain message', () => {
    expect(visibleText(card({ refusal: 'That’s 101 files.' }))).toContain('That’s 101 files.');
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
    expect(list).toMatch(/id="download-why"[^>]*>Download skips 1 paper that needs a check\./);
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
