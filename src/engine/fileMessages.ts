// What to tell the student about a file Margin can't open. Kept free of PDF code so the page can import it cheaply.
export const NOT_PDF_MESSAGE = 'This file isn’t a PDF. Margin only works with PDF files.';
export const DAMAGED_MESSAGE =
  'This PDF is damaged and can’t be opened. Try downloading it again, or open it and save a fresh copy.';
export const PASSWORD_MESSAGE =
  'This PDF is password-protected, so Margin can’t open it. Save an unprotected copy (for example, print it to a new PDF) and try again.';

// Why Margin can't open a file, so the page can offer the right next step.
export type InvalidReason = 'not-pdf' | 'damaged' | 'password';
