export const MAX_BATCH_FILES = 100;
export const MAX_BATCH_BYTES = 500 * 1024 * 1024;

/** Returns a message refusing the Batch, or null when it is within limits. */
export function checkBatchSize(files: readonly { size: number }[]): string | null {
  if (files.length > MAX_BATCH_FILES) {
    return `This Batch has ${files.length} files, but Margin can process at most ${MAX_BATCH_FILES} at once. Please split it into smaller Batches.`;
  }
  const total = files.reduce((sum, f) => sum + f.size, 0);
  if (total > MAX_BATCH_BYTES) {
    const mb = Math.ceil(total / (1024 * 1024));
    return `This Batch is ${mb} MB, but Margin can process at most 500 MB at once. Please split it into smaller Batches.`;
  }
  return null;
}
