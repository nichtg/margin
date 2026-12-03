/** Saves data to the student's device as a download named `fileName`. */
export function download(data: Uint8Array | string, type: string, fileName: string): void {
  const url = URL.createObjectURL(new Blob([data as Uint8Array<ArrayBuffer> | string], { type }));
  Object.assign(document.createElement('a'), { href: url, download: fileName }).click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/**
 * The files chosen in a file input's change event. The input is cleared, so
 * choosing the same file again fires another change.
 */
export function takeFiles(event: Event): File[] {
  const input = event.currentTarget as HTMLInputElement;
  const files = [...(input.files ?? [])];
  input.value = '';
  return files;
}
