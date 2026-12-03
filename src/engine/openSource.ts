import { PDFDocument } from '@cantoo/pdf-lib';
import { readPdfText, type PdfTextPage } from '../pdf/readPdfText';

export type OpenedSource =
  | { ok: true; doc: PDFDocument; pages: PdfTextPage[] }
  | { ok: false; message: string };

export const NOT_PDF_MESSAGE = 'This file isn’t a PDF. Margin only works with PDF files.';
export const DAMAGED_MESSAGE =
  'This PDF is damaged and can’t be opened. Try downloading it again, or open it and save a fresh copy.';
export const PASSWORD_MESSAGE =
  'This PDF is password-protected, so Margin can’t open it. Save an unprotected copy (for example, print it to a new PDF) and try again.';

/**
 * Open a Source PDF for both reading (pdf.js) and copying (@cantoo/pdf-lib, a
 * maintained pdf-lib fork that can decrypt), or say in the student's terms
 * why it can't be opened.
 */
export async function openSource(bytes: Uint8Array): Promise<OpenedSource> {
  const copying = await openForCopying(bytes);
  if (!copying.ok) return copying;
  const { doc } = copying;

  let pages: PdfTextPage[];
  try {
    pages = await readPdfText(bytes);
  } catch {
    return { ok: false, message: DAMAGED_MESSAGE };
  }
  if (pages.length === 0 || doc.getPageCount() !== pages.length) return { ok: false, message: DAMAGED_MESSAGE };
  return { ok: true, doc, pages };
}

/** Open a Source PDF for copying its pages only (pdf-lib), decrypting it if it has only an owner password. */
export async function openForCopying(bytes: Uint8Array): Promise<{ ok: true; doc: PDFDocument } | { ok: false; message: string }> {
  if (!hasPdfHeader(bytes)) return { ok: false, message: NOT_PDF_MESSAGE };
  let doc: PDFDocument;
  try {
    // Loaded first without decrypting, so encrypted files can be told apart from damaged ones.
    doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  } catch {
    return { ok: false, message: DAMAGED_MESSAGE };
  }
  if (!doc.isEncrypted) return { ok: true, doc };
  // An owner password only restricts editing: the file opens with the empty
  // user password, and is decrypted so its pages copy correctly.
  try {
    return { ok: true, doc: await PDFDocument.load(bytes, { password: '' }) };
  } catch {
    return { ok: false, message: PASSWORD_MESSAGE };
  }
}

/** PDF readers accept the "%PDF-" header anywhere in the first kilobyte. */
function hasPdfHeader(bytes: Uint8Array): boolean {
  const head = new TextDecoder('latin1').decode(bytes.subarray(0, 1024));
  return head.includes('%PDF-');
}
