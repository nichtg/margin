import { PDFDocument, PDFHexString } from 'pdf-lib';

/**
 * Turns a fixture Source PDF into one that needs a password to open: it gains
 * a Standard security handler whose stored hashes match no empty password, so
 * PDF readers ask for a password. (The content itself is not really encrypted;
 * a reader never gets that far.)
 */
export async function passwordProtect(bytes: Uint8Array): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes);
  const ctx = doc.context;
  ctx.trailerInfo.Encrypt = ctx.register(
    ctx.obj({
      Filter: 'Standard',
      V: 1,
      R: 2,
      P: -4,
      O: PDFHexString.of('11'.repeat(32)),
      U: PDFHexString.of('22'.repeat(32)),
    }),
  );
  const id = PDFHexString.of('33'.repeat(16));
  ctx.trailerInfo.ID = ctx.obj([id, id]);
  return doc.save({ useObjectStreams: false });
}

/** A fixture Source PDF cut short part-way through, as a broken download would be. */
export const truncate = (bytes: Uint8Array): Uint8Array => bytes.slice(0, 200);
