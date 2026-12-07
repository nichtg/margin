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

export async function openForCopying(bytes: Uint8Array): Promise<{ ok: true; doc: PDFDocument } | NotOpened> {
  if (!hasPdfHeader(bytes)) return notOpened('not-pdf');
  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  } catch {
    return notOpened('damaged');
  }
  if (!doc.isEncrypted) return { ok: true, doc };
  try {
    return { ok: true, doc: await PDFDocument.load(bytes, { password: '' }) };
  } catch {
    return notOpened('password');
  }
}

function hasPdfHeader(bytes: Uint8Array): boolean {
  const head = new TextDecoder('latin1').decode(bytes.subarray(0, 1024));
  return head.includes('%PDF-');
}
