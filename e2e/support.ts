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

export async function finishTransitions(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    const unfinished = () =>
      document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations !== Infinity);
    do {
      await Promise.all(unfinished().map((a) => a.finished.catch(() => undefined)));
      await nextFrame();
      await nextFrame();
    } while (unfinished().length > 0);
  });
}

export async function expectNoAxeViolations(page: Page): Promise<void> {
  await finishTransitions(page);
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const failures = violations.flatMap((v) => v.nodes.map((node) => `${v.id}: ${node.target.join(' ')}
${node.failureSummary}`));
  expect(failures).toEqual([]);
}

export async function settleLanding(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Worksheet' }).click();
  for (const section of await page.locator('.reveal').all()) await section.scrollIntoViewIfNeeded();
  await expect(page.locator('.reveal:not(.in)')).toHaveCount(0);
  await page.evaluate(() => {
    for (const animation of document.getAnimations()) if (animation instanceof CSSAnimation) animation.finish();
  });
}
