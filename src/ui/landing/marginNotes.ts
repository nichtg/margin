import { blockHeight, PAGE_WIDTH, paper, type PaperBlock, type PaperMode, shownHeight, worksheetTop } from './paper';

export type FeatureDrawing = 'share' | 'batch' | 'private';

export type NarrowForm = { kind: 'pictureLabel' } | { kind: 'drawing'; drawing: FeatureDrawing };

export interface MarginNote {
  title: string;
  body: string;
  narrowForm: NarrowForm;
  wholePage: boolean;
  top: number;
}

export interface PageMark {
  number: number;
  x: number;
  y: (mode: PaperMode) => number;
  worksheetOnly: boolean;
}

export interface Leader {
  path: (mode: PaperMode) => string;
  worksheetOnly: boolean;
  wholePage: boolean;
}

const NOTES_FROM_PAGE = 64;
const ROOM_BELOW_PAGE = 72;
export const STACK_ROOM = 40;
export const NOTES_LEFT = PAGE_WIDTH + NOTES_FROM_PAGE;
export const SPREAD_HEIGHT = STACK_ROOM + shownHeight + ROOM_BELOW_PAGE;

const WORKING_SPACE_INSET = 4;
const WORKING_SPACE_GAP = 8;
const LABEL_MARK_X = 132;
const MARK_RADIUS = 12;
const BRACKET_FROM_EDGE = 32;
const BRACKET_WIDTH = 6;
const BRACE_X = PAGE_WIDTH + 32;
const BRACE_ABOVE_PAGE = 14;
const BRACE_CURL = 7;
const BEND_START = PAGE_WIDTH + 18;
const BEND_END = PAGE_WIDTH + 44;
const LEADER_STOP = NOTES_LEFT - 12;
const FIRST_NOTE_DROP = 6;
const THIRD_NOTE_RISE = 210;
const FOURTH_NOTE_RISE = 70;

const firstQuestion: PaperBlock = paper.blocks.find((block) => block.label)!;
const questionLabel = firstQuestion.lines[0];

const labelMiddle: Record<PaperMode, number> = {
  source: firstQuestion.source.top + questionLabel.top + questionLabel.size / 2,
  worksheet: worksheetTop(firstQuestion) + questionLabel.top + questionLabel.size / 2,
};

const workingSpaceTop = worksheetTop(firstQuestion) + blockHeight(firstQuestion) + WORKING_SPACE_INSET;

export const workingSpace = {
  top: workingSpaceTop,
  bottom: workingSpaceTop + firstQuestion.workingSpace - WORKING_SPACE_GAP,
};
const workingSpaceMiddle = (workingSpace.top + workingSpace.bottom) / 2;

export const bracket = {
  left: PAGE_WIDTH - BRACKET_FROM_EDGE,
  width: BRACKET_WIDTH,
};

const pageFoot = STACK_ROOM + shownHeight;

export const notes: MarginNote[] = [
  {
    title: 'Set up once per course, share it with your class.',
    body: 'A rule set teaches Margin how your school labels questions, and travels as a link.',
    narrowForm: { kind: 'drawing', drawing: 'share' },
    wholePage: false,
    top: STACK_ROOM + labelMiddle.worksheet + FIRST_NOTE_DROP,
  },
  {
    title: 'Space under every sub-part.',
    body: 'Ruled working space under each question and sub-part, ready to print or write on.',
    narrowForm: { kind: 'pictureLabel' },
    wholePage: false,
    top: STACK_ROOM + workingSpaceMiddle,
  },
  {
    title: 'A whole batch, one ZIP.',
    body: 'Up to 100 papers in one go, so a whole semester is one download.',
    narrowForm: { kind: 'drawing', drawing: 'batch' },
    wholePage: true,
    top: pageFoot - THIRD_NOTE_RISE,
  },
  {
    title: 'Never uploaded.',
    body: 'Margin works on your PDFs right in your browser, so they’re never sent to us.',
    narrowForm: { kind: 'drawing', drawing: 'private' },
    wholePage: true,
    top: pageFoot - FOURTH_NOTE_RISE,
  },
];

export const marks: PageMark[] = [
  {
    number: 1,
    x: LABEL_MARK_X,
    y: (mode) => labelMiddle[mode],
    worksheetOnly: false,
  },
  {
    number: 2,
    x: bracket.left + BRACKET_WIDTH / 2,
    y: () => workingSpaceMiddle,
    worksheetOnly: true,
  },
];

const braceTop = STACK_ROOM - BRACE_ABOVE_PAGE;

export const brace = [
  `M ${BRACE_X - BRACE_CURL} ${braceTop}`,
  `Q ${BRACE_X} ${braceTop} ${BRACE_X} ${braceTop + BRACE_CURL}`,
  `V ${pageFoot - BRACE_CURL}`,
  `Q ${BRACE_X} ${pageFoot} ${BRACE_X - BRACE_CURL} ${pageFoot}`,
].join(' ');

export const leaders: Leader[] = [
  {
    path: (mode) =>
      `M ${LABEL_MARK_X + MARK_RADIUS} ${STACK_ROOM + labelMiddle[mode]} H ${BEND_START} L ${BEND_END} ${notes[0].top} H ${LEADER_STOP}`,
    worksheetOnly: false,
    wholePage: false,
  },
  {
    path: () => `M ${bracket.left + BRACKET_WIDTH / 2 + MARK_RADIUS} ${notes[1].top} H ${LEADER_STOP}`,
    worksheetOnly: true,
    wholePage: false,
  },
  ...notes
    .filter((note) => note.wholePage)
    .map((note) => ({ path: () => `M ${BRACE_X} ${note.top} H ${LEADER_STOP}`, worksheetOnly: false, wholePage: true })),
];
