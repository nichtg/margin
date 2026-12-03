import { PDFDocument, PDFHexString } from '@cantoo/pdf-lib';

// Makes a fixture need a password: adds an Encrypt entry whose hashes match no empty password.
// The content isn't really encrypted; readers stop at the password.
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

// A fixture Source PDF cut short part-way through, as a broken download would be.
export const truncate = (bytes: Uint8Array): Uint8Array => bytes.slice(0, 200);

// Encrypts a fixture with an owner password only, as many published papers are.
// It opens without a password, but copying without decrypting gives garbage.
export async function ownerPasswordOnly(bytes: Uint8Array): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes);
  doc.encrypt({ userPassword: '', ownerPassword: 'owner-only', permissions: { modifying: false, copying: false } });
  return doc.save();
}
