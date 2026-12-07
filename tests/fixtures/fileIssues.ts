import { PDFDocument, PDFHexString } from '@cantoo/pdf-lib';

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

export const truncate = (bytes: Uint8Array): Uint8Array => bytes.slice(0, 200);

export async function ownerPasswordOnly(bytes: Uint8Array): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes);
  doc.encrypt({ userPassword: '', ownerPassword: 'owner-only', permissions: { modifying: false, copying: false } });
  return doc.save();
}
