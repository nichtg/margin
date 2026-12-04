import { PDFDocument } from '@cantoo/pdf-lib';
import { readPdfText, type PdfTextPage } from '../pdf/readPdfText';
import { DAMAGED_MESSAGE, NOT_PDF_MESSAGE, PASSWORD_MESSAGE } from './fileMessages';

export { DAMAGED_MESSAGE, NOT_PDF_MESSAGE, PASSWORD_MESSAGE };

export type OpenedSource =
  | { ok: true; doc: PDFDocument; pages: PdfTextPage[] }
  | { ok: false; message: string };

// Opens a Source PDF for reading text (pdf.js) and copying pages (pdf-lib), or says why it can't.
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

// Open a Source PDF for copying its pages only (pdf-lib), decrypting it if it has only an owner password.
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

// PDF readers accept the "%PDF-" header anywhere in the first kilobyte.
function hasPdfHeader(bytes: Uint8Array): boolean {
  const head = new TextDecoder('latin1').decode(bytes.subarray(0, 1024));
  return head.includes('%PDF-');
}
