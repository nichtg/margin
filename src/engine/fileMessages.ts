export const NOT_PDF_MESSAGE = 'This file isn’t a PDF. Margin only works with PDF files.';
export const DAMAGED_MESSAGE =
  'This PDF is damaged and can’t be opened. Try downloading it again, or open it and save a fresh copy.';
export const PASSWORD_MESSAGE =
  'This PDF is password-protected, so Margin can’t open it. Save an unprotected copy (for example, print it to a new PDF) and try again.';

export type InvalidReason = 'not-pdf' | 'damaged' | 'password';
