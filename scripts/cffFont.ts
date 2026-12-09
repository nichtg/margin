import { readFileSync } from 'node:fs';
import { bezier, type Contour, type Point } from './raster.ts';

export interface Glyph {
  contours: Contour[];
  advance: number;
}

export interface Font {
  glyph(char: string): Glyph;
  widthOf(text: string, size: number): number;
}

export const UNITS_PER_EM = 1000;

const CURVE_STEPS = 6;
const ESCAPED = 1200;
const FIRST_PRINTABLE = 32;
const LAST_PRINTABLE = 126;
const SID_OFFSET = 31;
const SPECIAL_SIDS: Record<string, number> = { "'": 104, '²': 164 };
const BYTE = { escape: 12, shortInt: 28, longInt: 29, real: 30, fixed: 255, lastDictOperator: 21, firstCharStringNumber: 32 } as const;
const CHAR_STRING = { callSubr: 10, return: 11, callGlobalSubr: 29, hintMask: 19, counterMask: 20 } as const;
const SMALL_NUMBER = { oneByteMax: 246, positiveMax: 250, oneByteBias: 139, twoByteBias: 108, firstPositive: 247, firstNegative: 251 } as const;
const SUBR_BIAS = [
  { below: 1240, bias: 107 },
  { below: 33900, bias: 1131 },
] as const;
const LARGEST_SUBR_BIAS = 32768;
const DICT = { charset: 15, charStrings: 17, priv: 18, subrs: 19, defaultWidth: 20, nominalWidth: 21 } as const;

type Range = [number, number];

export function readCffFont(path: string): Font {
  const cff = readFileSync(path);
  const names = readIndex(cff, cff[2]);
  const topDicts = readIndex(cff, names.end);
  const strings = readIndex(cff, topDicts.end);
  const globalSubrs = readIndex(cff, strings.end).items.map(([from, to]) => cff.subarray(from, to));
  const top = readDict(cff, topDicts.items[0]);
  const [privateSize, privateAt] = top[DICT.priv];
  const priv = readDict(cff, [privateAt, privateAt + privateSize]);
  const localSubrs = priv[DICT.subrs] ? readIndex(cff, privateAt + priv[DICT.subrs][0]).items.map(([from, to]) => cff.subarray(from, to)) : [];
  const charStrings = readIndex(cff, top[DICT.charStrings][0]).items;
  const sids = readCharset(cff, top[DICT.charset][0], charStrings.length);
  const program: Program = {
    globalSubrs,
    localSubrs,
    defaultWidth: priv[DICT.defaultWidth]?.[0] ?? 0,
    nominalWidth: priv[DICT.nominalWidth]?.[0] ?? 0,
  };
  const cache = new Map<string, Glyph>();
  const glyph = (char: string): Glyph => {
    const id = sids.indexOf(sidOf(char));
    if (id < 0) throw new Error(`The font has no glyph for "${char}"`);
    if (!cache.has(char)) cache.set(char, runCharString(cff.subarray(...charStrings[id]), program));
    return cache.get(char)!;
  };
  return {
    glyph,
    widthOf: (text, size) => ([...text].reduce((sum, char) => sum + glyph(char).advance, 0) * size) / UNITS_PER_EM,
  };
}

function sidOf(char: string): number {
  const code = char.charCodeAt(0);
  return SPECIAL_SIDS[char] ?? (code >= FIRST_PRINTABLE && code <= LAST_PRINTABLE ? code - SID_OFFSET : -1);
}

function readIndex(cff: Buffer, at: number): { items: Range[]; end: number } {
  const count = cff.readUInt16BE(at);
  if (count === 0) return { items: [], end: at + 2 };
  const offSize = cff[at + 2];
  const offset = (i: number) => cff.readUIntBE(at + 3 + i * offSize, offSize);
  const base = at + 3 + (count + 1) * offSize - 1;
  const items = Array.from({ length: count }, (_, i): Range => [base + offset(i), base + offset(i + 1)]);
  return { items, end: base + offset(count) };
}

function readDict(cff: Buffer, [from, to]: Range): Record<number, number[]> {
  const dict: Record<number, number[]> = {};
  let operands: number[] = [];
  for (let at = from; at < to; ) {
    const byte = cff[at];
    if (byte <= BYTE.lastDictOperator) {
      const op = byte === BYTE.escape ? ESCAPED + cff[at + 1] : byte;
      dict[op] = operands;
      operands = [];
      at += byte === BYTE.escape ? 2 : 1;
    } else {
      const [value, size] = readDictNumber(cff, at);
      operands.push(value);
      at += size;
    }
  }
  return dict;
}

function readDictNumber(cff: Buffer, at: number): [number, number] {
  const byte = cff[at];
  if (byte === BYTE.shortInt) return [cff.readInt16BE(at + 1), 3];
  if (byte === BYTE.longInt) return [cff.readInt32BE(at + 1), 5];
  if (byte === BYTE.real) return [0, realLength(cff, at)];
  return readSmallNumber(cff, at);
}

function realLength(cff: Buffer, at: number): number {
  let size = 1;
  while ((cff[at + size] & 0x0f) !== 0x0f && (cff[at + size] & 0xf0) !== 0xf0) size++;
  return size + 1;
}

function readSmallNumber(code: Buffer, at: number): [number, number] {
  const byte = code[at];
  if (byte <= SMALL_NUMBER.oneByteMax) return [byte - SMALL_NUMBER.oneByteBias, 1];
  if (byte <= SMALL_NUMBER.positiveMax) return [(byte - SMALL_NUMBER.firstPositive) * 256 + code[at + 1] + SMALL_NUMBER.twoByteBias, 2];
  return [-(byte - SMALL_NUMBER.firstNegative) * 256 - code[at + 1] - SMALL_NUMBER.twoByteBias, 2];
}

function readCharset(cff: Buffer, at: number, glyphCount: number): number[] {
  const sids = [0];
  const format = cff[at];
  let pos = at + 1;
  while (sids.length < glyphCount) {
    if (format === 0) {
      sids.push(cff.readUInt16BE(pos));
      pos += 2;
      continue;
    }
    const first = cff.readUInt16BE(pos);
    const left = format === 1 ? cff[pos + 2] : cff.readUInt16BE(pos + 2);
    for (let i = 0; i <= left; i++) sids.push(first + i);
    pos += format === 1 ? 3 : 4;
  }
  return sids;
}

interface Program {
  globalSubrs: Buffer[];
  localSubrs: Buffer[];
  defaultWidth: number;
  nominalWidth: number;
}

class Outline {
  contours: Contour[] = [];
  at: Point = [0, 0];
  #current: Contour | null = null;

  moveBy(dx: number, dy: number): void {
    this.close();
    this.at = [this.at[0] + dx, this.at[1] + dy];
    this.#current = [this.at];
  }

  lineBy(dx: number, dy: number): void {
    this.at = [this.at[0] + dx, this.at[1] + dy];
    this.#current?.push(this.at);
  }

  curveBy([dxa, dya, dxb, dyb, dxc, dyc]: number[]): void {
    const start = this.at;
    const c1: Point = [start[0] + dxa, start[1] + dya];
    const c2: Point = [c1[0] + dxb, c1[1] + dyb];
    const end: Point = [c2[0] + dxc, c2[1] + dyc];
    for (let step = 1; step <= CURVE_STEPS; step++) this.#current?.push(bezier([start, c1, c2, end], step / CURVE_STEPS));
    this.at = end;
  }

  close(): void {
    if (this.#current && this.#current.length > 2) this.contours.push(this.#current);
    this.#current = null;
  }
}

interface Machine {
  stack: number[];
  stems: number;
  width: number | null;
  done: boolean;
  outline: Outline;
  program: Program;
}

const subrBias = (subrs: Buffer[]) => SUBR_BIAS.find(({ below }) => subrs.length < below)?.bias ?? LARGEST_SUBR_BIAS;

function runCharString(charString: Buffer, program: Program): Glyph {
  const machine: Machine = { stack: [], stems: 0, width: null, done: false, outline: new Outline(), program };
  execute(charString, machine);
  machine.outline.close();
  return { contours: machine.outline.contours, advance: machine.width ?? program.defaultWidth };
}

function execute(code: Buffer, machine: Machine): void {
  for (let at = 0; at < code.length && !machine.done; ) {
    const byte = code[at];
    if (byte === BYTE.shortInt || byte >= BYTE.firstCharStringNumber) {
      const [value, size] = readCharStringNumber(code, at);
      machine.stack.push(value);
      at += size;
      continue;
    }
    if (byte === CHAR_STRING.return) return;
    const op = byte === BYTE.escape ? ESCAPED + code[at + 1] : byte;
    at += byte === BYTE.escape ? 2 : 1;
    if (op === CHAR_STRING.callSubr || op === CHAR_STRING.callGlobalSubr) callSubr(op, machine);
    else if (op === CHAR_STRING.hintMask || op === CHAR_STRING.counterMask) at += hintMask(machine);
    else runOperator(op, machine);
  }
}

function readCharStringNumber(code: Buffer, at: number): [number, number] {
  const byte = code[at];
  if (byte === BYTE.shortInt) return [code.readInt16BE(at + 1), 3];
  if (byte === BYTE.fixed) return [code.readInt32BE(at + 1) / 65536, 5];
  return readSmallNumber(code, at);
}

function callSubr(op: number, machine: Machine): void {
  const subrs = op === CHAR_STRING.callSubr ? machine.program.localSubrs : machine.program.globalSubrs;
  execute(subrs[machine.stack.pop()! + subrBias(subrs)], machine);
}

function hintMask(machine: Machine): number {
  takeWidth(machine, machine.stack.length % 2 === 1);
  machine.stems += Math.floor(machine.stack.length / 2);
  machine.stack.length = 0;
  return Math.ceil(machine.stems / 8);
}

function takeWidth(machine: Machine, present: boolean): void {
  if (machine.width !== null) return;
  machine.width = present ? machine.stack.shift()! + machine.program.nominalWidth : machine.program.defaultWidth;
}

type Operator = (args: number[], outline: Outline) => void;

const pairs = (args: number[]) => Array.from({ length: Math.floor(args.length / 2) }, (_, i) => args.slice(i * 2, i * 2 + 2));
const groups = (args: number[], size: number) => Array.from({ length: Math.floor(args.length / size) }, (_, i) => args.slice(i * size, i * size + size));

function alternatingLines(args: number[], outline: Outline, horizontalFirst: boolean): void {
  args.forEach((d, i) => ((i % 2 === 0) === horizontalFirst ? outline.lineBy(d, 0) : outline.lineBy(0, d)));
}

function alternatingCurves(args: number[], outline: Outline, horizontalFirst: boolean): void {
  groups(args, 4).forEach(([a, b, c, d], i) => {
    const last = (i + 1) * 4 === args.length - 1 ? args[args.length - 1] : 0;
    const horizontal = (i % 2 === 0) === horizontalFirst;
    outline.curveBy(horizontal ? [a, 0, b, c, last, d] : [0, a, b, c, d, last]);
  });
}

function alignedCurves(args: number[], outline: Outline, horizontal: boolean): void {
  const lead = args.length % 4 === 1 ? args[0] : 0;
  groups(args.slice(args.length % 4), 4).forEach(([a, b, c, d], i) => {
    const skew = i === 0 ? lead : 0;
    outline.curveBy(horizontal ? [a, skew, b, c, d, 0] : [skew, a, b, c, 0, d]);
  });
}

const OPERATORS: Record<number, Operator> = {
  5: (args, outline) => pairs(args).forEach(([dx, dy]) => outline.lineBy(dx, dy)),
  6: (args, outline) => alternatingLines(args, outline, true),
  7: (args, outline) => alternatingLines(args, outline, false),
  8: (args, outline) => groups(args, 6).forEach((curve) => outline.curveBy(curve)),
  24: (args, outline) => {
    groups(args.slice(0, -2), 6).forEach((curve) => outline.curveBy(curve));
    outline.lineBy(args[args.length - 2], args[args.length - 1]);
  },
  25: (args, outline) => {
    pairs(args.slice(0, -6)).forEach(([dx, dy]) => outline.lineBy(dx, dy));
    outline.curveBy(args.slice(-6));
  },
  26: (args, outline) => alignedCurves(args, outline, false),
  27: (args, outline) => alignedCurves(args, outline, true),
  30: (args, outline) => alternatingCurves(args, outline, false),
  31: (args, outline) => alternatingCurves(args, outline, true),
  [ESCAPED + 35]: (args, outline) => {
    outline.curveBy(args.slice(0, 6));
    outline.curveBy(args.slice(6, 12));
  },
  [ESCAPED + 34]: ([dx1, dx2, dy2, dx3, dx4, dx5, dx6], outline) => {
    outline.curveBy([dx1, 0, dx2, dy2, dx3, 0]);
    outline.curveBy([dx4, 0, dx5, -dy2, dx6, 0]);
  },
  [ESCAPED + 36]: ([dx1, dy1, dx2, dy2, dx3, dx4, dx5, dy5, dx6], outline) => {
    outline.curveBy([dx1, dy1, dx2, dy2, dx3, 0]);
    outline.curveBy([dx4, 0, dx5, dy5, dx6, -(dy1 + dy2 + dy5)]);
  },
  [ESCAPED + 37]: (args, outline) => flex1(args, outline),
};

function flex1(args: number[], outline: Outline): void {
  const dx = args[0] + args[2] + args[4] + args[6] + args[8];
  const dy = args[1] + args[3] + args[5] + args[7] + args[9];
  const last = Math.abs(dx) > Math.abs(dy) ? [args[10], -dy] : [-dx, args[10]];
  outline.curveBy(args.slice(0, 6));
  outline.curveBy([...args.slice(6, 10), ...last]);
}

const MOVES: Record<number, { args: number; move: (args: number[]) => Point }> = {
  21: { args: 2, move: ([dx, dy]) => [dx, dy] },
  22: { args: 1, move: ([dx]) => [dx, 0] },
  4: { args: 1, move: ([dy]) => [0, dy] },
};

const STEMS = [1, 3, 18, 23];
const END_CHAR = 14;

function runOperator(op: number, machine: Machine): void {
  const { stack, outline } = machine;
  if (STEMS.includes(op)) {
    takeWidth(machine, stack.length % 2 === 1);
    machine.stems += Math.floor(stack.length / 2);
  } else if (MOVES[op]) {
    takeWidth(machine, stack.length > MOVES[op].args);
    outline.moveBy(...MOVES[op].move(stack));
  } else if (op === END_CHAR) {
    takeWidth(machine, stack.length % 2 === 1);
    machine.done = true;
  } else OPERATORS[op]?.(stack, outline);
  stack.length = 0;
}
