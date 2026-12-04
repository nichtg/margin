import { PDFDocument } from '@cantoo/pdf-lib';
import { readPdfText, type PdfTextPage } from '../pdf/readPdfText';
import { DAMAGED_MESSAGE, NOT_PDF_MESSAGE, PASSWORD_MESSAGE, type InvalidReason } from './fileMessages';

export { DAMAGED_MESSAGE, NOT_PDF_MESSAGE, PASSWORD_MESSAGE };

export interface NotOpened {
  ok: false;
  reason: InvalidReason;
  message: string;
}

export type OpenedSource = { ok: true; doc: PDFDocument; pages: PdfTextPage[] } | NotOpened;

const notOpened = (reason: InvalidReason): NotOpened => ({
  ok: false,
  reason,
  message: { 'not-pdf': NOT_PDF_MESSAGE, damaged: DAMAGED_MESSAGE, password: PASSWORD_MESSAGE }[reason],
});

// Opens a Source PDF for reading text (pdf.js) and copying pages (pdf-lib), or says why it can't.
export async function openSource(bytes: Uint8Array): Promise<OpenedSource> {
  const copying = await openForCopying(bytes);
  if (!copying.ok) return copying;
  const { doc } = copying;

  let pages: PdfTextPage[];
  try {
    pages = await readPdfText(bytes);
  } catch {
    return notOpened('damaged');
  }
  if (pages.length === 0 || doc.getPageCount() !== pages.length) return notOpened('damaged');
  return { ok: true, doc, pages };
}

// Open a Source PDF for copying its pages only (pdf-lib), decrypting it if it has only an owner password.
export async function openForCopying(bytes: Uint8Array): Promise<{ ok: true; doc: PDFDocument } | NotOpened> {
  if (!hasPdfHeader(bytes)) return notOpened('not-pdf');
  let doc: PDFDocument;
  try {
    // Loaded first without decrypting, so encrypted files can be told apart from damaged ones.
    doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  } catch {
    return notOpened('damaged');
  }
  if (!doc.isEncrypted) return { ok: true, doc };
  // An owner password only restricts editing: the file opens with the empty
  // user password, and is decrypted so its pages copy correctly.
  try {
    return { ok: true, doc: await PDFDocument.load(bytes, { password: '' }) };
  } catch {
    return notOpened('password');
  }
}

// PDF readers accept the "%PDF-" header anywhere in the first kilobyte.
function hasPdfHeader(bytes: Uint8Array): boolean {
  const head = new TextDecoder('latin1').decode(bytes.subarray(0, 1024));
  return head.includes('%PDF-');
}
