import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

export interface DroppedFile {
  name: string;
  bytes: Uint8Array;
}

// Drops files on the drop zone the way a browser does when a student drags them in from the desktop.
export async function dropFiles(page: Page, files: DroppedFile[]): Promise<void> {
  const payload = files.map((f) => ({ name: f.name, bytes: [...f.bytes] }));
  const dataTransfer = await page.evaluateHandle((items) => {
    const dt = new DataTransfer();
    for (const { name, bytes } of items) {
      dt.items.add(new File([new Uint8Array(bytes)], name, { type: 'application/pdf' }));
    }
    return dt;
  }, payload);
  await page.locator('.drop').dispatchEvent('drop', { dataTransfer });
}

// Fails the journey if axe finds any WCAG 2.2 AA (or earlier A/AA) violation on the page as it stands.
export async function expectNoAxeViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length} nodes)`)).toEqual([]);
}
