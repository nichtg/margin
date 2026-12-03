import { OPS, getDocument } from '../../src/pdf/pdfjs';

/** Number of images painted on each page, as pdf.js sees them. */
export async function countImagesPerPage(bytes: Uint8Array): Promise<number[]> {
  const task = getDocument({ data: bytes.slice() });
  const doc = await task.promise;
  try {
    const counts: number[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const ops = await (await doc.getPage(n)).getOperatorList();
      counts.push(ops.fnArray.filter((fn) => fn === OPS.paintImageXObject).length);
    }
    return counts;
  } finally {
    await task.destroy();
  }
}
