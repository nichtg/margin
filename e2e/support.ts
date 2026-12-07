import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

export interface DroppedFile {
  name: string;
  bytes: Uint8Array;
}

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

async function finishTransitions(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const finite = document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity);
    await Promise.all(finite.map((a) => a.finished.catch(() => undefined)));
  });
}

export async function expectNoAxeViolations(page: Page): Promise<void> {
  await finishTransitions(page);
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length} nodes)`)).toEqual([]);
}

export async function settleLanding(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Worksheet' }).click();
  for (const section of await page.locator('.reveal').all()) await section.scrollIntoViewIfNeeded();
  await expect(page.locator('.reveal:not(.in)')).toHaveCount(0);
}
