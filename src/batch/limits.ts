export const MAX_BATCH_FILES = 100;
export const MAX_BATCH_BYTES = 500 * 1024 * 1024;

// Returns a message refusing the Batch, or null when it is within limits.
export function checkBatchSize(files: readonly { size: number }[]): string | null {
  if (files.length > MAX_BATCH_FILES) {
    return `That’s ${files.length} files. Margin takes up to ${MAX_BATCH_FILES} at once, so add them in smaller batches.`;
  }
  const total = files.reduce((sum, f) => sum + f.size, 0);
  if (total > MAX_BATCH_BYTES) {
    const mb = Math.ceil(total / (1024 * 1024));
    return `That’s ${mb} MB of PDFs. Margin takes up to ${MAX_BATCH_BYTES / (1024 * 1024)} MB at once, so add them in smaller batches.`;
  }
  return null;
}
