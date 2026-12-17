import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import { buildItem, checkBatchSize, runBatch, zipWorksheets, type BatchItem } from '../../src/batch';
import type { BuildResult } from '../../src/engine';

const MB = 1024 * 1024;
const files = (count: number, size = 1 * MB) => Array.from({ length: count }, (_, i) => ({ name: `f${i}.pdf`, size }));

describe('checkBatchSize', () => {
  it('accepts 100 files', () => {
    expect(checkBatchSize(files(100))).toBeNull();
  });

  it('refuses more than 100 files and asks for smaller batches', () => {
    expect(checkBatchSize(files(101))).toMatch(/101 files.*smaller batches/i);
  });

  it('accepts exactly 500 MB in total', () => {
    expect(checkBatchSize(files(5, 100 * MB))).toBeNull();
  });

  it('refuses more than 500 MB in total and asks for smaller batches', () => {
    expect(checkBatchSize([...files(5, 100 * MB), { name: 'x.pdf', size: 1 }])).toMatch(/501 MB.*500 MB.*smaller batches/i);
  });
});

describe('runBatch', () => {
  const source = (name: string, text = name) => {
    const bytes = new TextEncoder().encode(text);
    return { name, size: bytes.length, arrayBuffer: async () => bytes.slice().buffer };
  };
  const okResult = (pdf: Uint8Array): BuildResult => ({
    plan: {
      status: 'ok',
      pageCount: 1,
      ignoreZones: { mode: 'auto', zones: [] },
      frontMatter: null,
      endMarker: null,
      questions: [],
      detected: [],
      rejectedCandidates: [],
      nearMisses: [],
      warnings: [],
    },
    worksheetPdf: pdf,
  });

  it('builds each Source PDF one at a time, in order, reporting "N of M" progress', async () => {
    const events: string[] = [];
    let running = 0;
    const build = async (bytes: Uint8Array) => {
      running++;
      expect(running).toBe(1);
      const text = new TextDecoder().decode(bytes);
      events.push(`build ${text}`);
      await new Promise((r) => setTimeout(r, 1));
      running--;
      return okResult(bytes);
    };

    const items = await runBatch([source('a.pdf'), source('b.pdf'), source('c.pdf')], build, {
      onProgress: (p) => events.push(`progress ${p.current} of ${p.total}`),
    });

    expect(events).toEqual([
      'progress 1 of 3',
      'build a.pdf',
      'progress 2 of 3',
      'build b.pdf',
      'progress 3 of 3',
      'build c.pdf',
    ]);
    expect(items.map((i) => i.name)).toEqual(['a.pdf', 'b.pdf', 'c.pdf']);
    expect(items.map((i) => new TextDecoder().decode(i.worksheetPdf!))).toEqual(['a.pdf', 'b.pdf', 'c.pdf']);
  });

  it('stops before the next Source PDF once the Batch is cancelled, and reports nothing after that', async () => {
    const abort = new AbortController();
    const built: string[] = [];
    const reported: string[] = [];
    const build = async (bytes: Uint8Array) => {
      const name = new TextDecoder().decode(bytes);
      built.push(name);
      if (name === 'b.pdf') abort.abort();
      return okResult(bytes);
    };

    await runBatch([source('a.pdf'), source('b.pdf'), source('c.pdf')], build, {
      signal: abort.signal,
      onItem: (item) => reported.push(item.name),
    });

    expect(built).toEqual(['a.pdf', 'b.pdf']);
    expect(reported).toEqual(['a.pdf']);
  });

  it('carries on with the rest of the Batch when one file fails to build', async () => {
    const build = async (bytes: Uint8Array) => {
      if (new TextDecoder().decode(bytes) === 'bad.pdf') throw new Error('worker crashed');
      return okResult(bytes);
    };

    const items = await runBatch([source('a.pdf'), source('bad.pdf'), source('c.pdf')], build);

    expect(items.map((i) => [i.name, i.error ?? 'ok'])).toEqual([
      ['a.pdf', 'ok'],
      ['bad.pdf', 'worker crashed'],
      ['c.pdf', 'ok'],
    ]);
    expect(items[1].worksheetPdf).toBeNull();
  });
});

describe('buildItem (rebuilding one file after Review)', () => {
  const source = (name: string) => {
    const bytes = new TextEncoder().encode(name);
    return { name, size: bytes.length, arrayBuffer: async () => bytes.slice().buffer };
  };

  it('reads the Source PDF again, so a ZIP of the Batch holds the rebuilt Worksheet', async () => {
    const file = source('a.pdf');
    const rebuilt = await buildItem(file, async (bytes) => ({
      plan: null as never,
      worksheetPdf: new TextEncoder().encode(`after Review of ${new TextDecoder().decode(bytes)}`),
    }));

    expect(rebuilt.name).toBe('a.pdf');
    const zip = await JSZip.loadAsync((await zipWorksheets([rebuilt], new Date())).bytes);
    expect(await zip.file('a.pdf')!.async('string')).toBe('after Review of a.pdf');
  });

  it('reports a failed rebuild as an error on the item', async () => {
    const item = await buildItem(source('a.pdf'), async () => {
      throw new Error('worker crashed');
    });
    expect(item).toEqual({ name: 'a.pdf', plan: null, worksheetPdf: null, error: 'worker crashed' });
  });
});

describe('zipWorksheets', () => {
  const item = (name: string, text: string | null): BatchItem => ({
    name,
    plan: null,
    worksheetPdf: text === null ? null : new TextEncoder().encode(text),
  });

  it('names the ZIP margin-worksheets-<date>.zip, using the local date', async () => {
    const zip = await zipWorksheets([item('a.pdf', 'A')], new Date(2026, 0, 5, 23, 30));

    expect(zip.fileName).toBe('margin-worksheets-2026-01-05.zip');
  });

  it('holds each Worksheet under its Source PDF\'s exact file name, leaving out files with no Worksheet', async () => {
    const zip = await zipWorksheets(
      [item('Tutorial 3 (Week 5).pdf', 'first'), item('scan.pdf', null), item('EE2001 Exam 2024.PDF', 'second')],
      new Date(2026, 11, 3),
    );

    const read = await JSZip.loadAsync(zip.bytes);
    const names = Object.keys(read.files);
    expect(names).toEqual(['Tutorial 3 (Week 5).pdf', 'EE2001 Exam 2024.PDF']);
    expect(await read.file('Tutorial 3 (Week 5).pdf')!.async('string')).toBe('first');
    expect(await read.file('EE2001 Exam 2024.PDF')!.async('string')).toBe('second');
  });

  it('keeps both Worksheets when two Source PDFs share a file name', async () => {
    const zip = await zipWorksheets([item('paper.pdf', 'one'), item('paper.pdf', 'two')], new Date(2026, 11, 3));

    const read = await JSZip.loadAsync(zip.bytes);
    expect(Object.keys(read.files)).toEqual(['paper.pdf', 'paper (2).pdf']);
    expect(await read.file('paper (2).pdf')!.async('string')).toBe('two');
  });
});
