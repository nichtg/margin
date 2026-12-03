import { PDFDocument, PDFHexString } from '@cantoo/pdf-lib';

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

/**
 * Encrypts a fixture Source PDF with an owner password only: it opens without
 * a password but restricts editing, as many published papers do. The content
 * really is encrypted (AES-256), so copying it without decrypting gives garbage.
 */
export async function ownerPasswordOnly(bytes: Uint8Array): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes);
  doc.encrypt({ userPassword: '', ownerPassword: 'owner-only', permissions: { modifying: false, copying: false } });
  return doc.save();
}
