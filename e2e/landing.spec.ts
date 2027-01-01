import { expect, type Locator, type Page, test } from '@playwright/test';
import { expectButtonLabelsInOneRun, expectNoAxeViolations, finishTransitions, settleLanding } from './support';
import { SAMPLE_PAPER } from '../src/ui/landing/links';

const widths = [
  ['phone', 375, 740],
  ['tablet', 820, 1180],
  ['desktop', 1440, 900],
] as const;

for (const [name, width, height] of widths) {
  test(`the landing page reads well and passes axe on a ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Room to think, under every question.');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    await settleLanding(page);
    await expectNoAxeViolations(page);
    await expectButtonLabelsInOneRun(page);
  });
}

test('every call to action opens the tool', async ({ page, baseURL }) => {
  await page.goto('/');

  const ctas = page.getByRole('link', { name: 'Make a worksheet' });
  await expect(ctas).toHaveCount(3);
  for (const href of await ctas.evaluateAll((links) => links.map((a) => a.getAttribute('href')))) expect(href).toBe('/app');
  await expect(page.locator('input[type=file]')).toHaveCount(0);

  await ctas.first().click();
  await expect(page).toHaveURL(`${baseURL}/app`);
});

test('the before/after can be switched by hand', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  const source = page.getByRole('button', { name: 'Source PDF' });
  const worksheet = page.getByRole('button', { name: 'Worksheet' });

  await source.click();
  await expect(source).toHaveAttribute('aria-pressed', 'true');
  await page.clock.runFor(5000);
  await expect(source).toHaveAttribute('aria-pressed', 'true');
  await worksheet.click();
  await expect(worksheet).toHaveAttribute('aria-pressed', 'true');
});

test('the desk sets a note beside each page on a desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const desk = page.locator('#ready');
  await desk.scrollIntoViewIfNeeded();

  const drawing = desk.locator('svg').first();
  await expect(drawing).toHaveAttribute('aria-hidden', 'true');
  const scene = (await drawing.boundingBox())!;
  await expect(desk.locator('svg.stack-scene')).toBeHidden();
  const paperNote = (await desk.getByText('Printed on A4', { exact: true }).boundingBox())!;
  const tabletNote = (await desk.getByText('On a tablet', { exact: true }).boundingBox())!;

  expect(paperNote.x + paperNote.width).toBeLessThanOrEqual(scene.x);
  expect(tabletNote.x).toBeGreaterThanOrEqual(scene.x + scene.width);
  for (const note of [paperNote, tabletNote]) {
    expect(note.y).toBeGreaterThan(scene.y);
    expect(note.y).toBeLessThan(scene.y + scene.height / 2);
  }
});

for (const width of [320, 360, 390, 414, 600, 768]) {
  test(`at ${width} the desk is stacked down the page, its tablet note inside the section`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const desk = page.locator('#ready');
    await desk.scrollIntoViewIfNeeded();
    await finishTransitions(page);

    await expect(desk.locator('svg.stack-scene')).toBeVisible();
    await expect(desk.locator('svg.scene')).toBeHidden();
    const tabletNote = (await desk.getByText('Grid, half a page each.').boundingBox())!;
    const section = (await desk.boundingBox())!;
    expect(tabletNote.y + tabletNote.height).toBeLessThanOrEqual(section.y + section.height);
    const title = desk.getByText('On a tablet', { exact: true });
    const titleBox = (await title.boundingBox())!;
    const titleLine = await title.evaluate((el) => parseFloat(getComputedStyle(el).lineHeight));
    expect(titleBox.height).toBeLessThan(titleLine * 1.5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

test('on a phone the stacked sheet reads at phone scale and the section stays about a screen tall', async ({ page }) => {
  const heights: number[] = [];
  for (const width of [390, 414]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    heights.push((await page.locator('#ready').boundingBox())!.height);
  }
  expect(heights[0]).toBeGreaterThan(950);
  expect(heights[0]).toBeLessThan(1060);
  expect(heights[1]).toBeLessThan(1060);

  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/');
  const pxPerMm = await page.locator('#ready svg.stack-scene').evaluate((svg) => svg.getBoundingClientRect().width / 162);
  expect(pxPerMm).toBeGreaterThan(2.2);
  expect(pxPerMm).toBeLessThan(2.6);
});

for (const width of [1024, 1312, 1440]) {
  test(`at ${width} the headline sits on two lines and nothing scrolls sideways`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);

    const lines = await page
      .getByRole('heading', { level: 1 })
      .evaluate((h1) => Math.round(h1.getBoundingClientRect().height / parseFloat(getComputedStyle(h1).lineHeight)));
    expect(lines).toBe(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test('at 1440 the hero page is about 600px wide and reads at 11px or more', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);

  const sheet = await page.locator('.hero .page').boundingBox();
  expect(sheet!.width).toBeGreaterThanOrEqual(560);
  expect(sheet!.width).toBeLessThanOrEqual(620);
  const smallest = await page
    .locator('.hero .page .line')
    .evaluateAll((lines) => Math.min(...lines.map((line) => parseFloat(getComputedStyle(line).fontSize))));
  expect(smallest).toBeGreaterThanOrEqual(11);
  expect((await page.getByRole('group', { name: 'Show the paper as' }).boundingBox())!.height).toBeGreaterThanOrEqual(36);
});

test('at 1440 the margin notes sit beside the page, numbered top to bottom', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  const sheet = (await page.locator('.hero .page').boundingBox())!;
  const notes = page.getByRole('list', { name: 'Features' }).getByRole('listitem');
  await expect(notes).toHaveCount(4);
  let above = 0;
  for (const note of await notes.all()) {
    const box = (await note.boundingBox())!;
    expect(box.x).toBeGreaterThan(sheet.x + sheet.width);
    expect(box.y).toBeGreaterThan(above);
    above = box.y;
  }
  expect(above + 40).toBeLessThan(sheet.y + sheet.height + 80);
});

test('on a phone the notes follow the toggle as a list, the whole-worksheet ones grouped', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  const toggle = (await page.getByRole('group', { name: 'Show the paper as' }).boundingBox())!;
  expect(toggle.y + toggle.height).toBeLessThan(844 * 1.25);
  const notes = page.getByRole('list', { name: 'Features' }).getByRole('listitem');
  expect((await notes.first().boundingBox())!.y).toBeGreaterThan(toggle.y + toggle.height);
  await expect(page.getByText('About the whole worksheet')).toBeVisible();
  const about = (await page.getByText('About the whole worksheet').boundingBox())!;
  expect(about.y).toBeLessThan((await page.getByText('A whole batch, one ZIP.').boundingBox())!.y);
  expect(about.y).toBeGreaterThan((await page.getByText('Space under every sub-part.').boundingBox())!.y);
});

const heroMarker = (page: Page, number: number) => page.locator('.hero .pagebox > .pin').filter({ hasText: String(number) });

const markerAgainstText = (page: Page) =>
  heroMarker(page, 1).evaluate((marker) => {
    const middle = (box: DOMRect) => box.top + box.height / 2;
    const lines = [...document.querySelectorAll('.hero .page .line')].map((line) => ({ text: line.textContent!.trim(), box: line.getBoundingClientRect() }));
    const label = lines.find((line) => line.text === 'Question 1')!;
    const at = marker.getBoundingClientRect();
    return {
      offLabel: Math.abs(middle(at) - middle(label.box)),
      covered: lines
        .filter(({ box }) => at.left < box.right && box.left < at.right && at.top < box.bottom && box.top < at.bottom)
        .map((line) => line.text),
    };
  });

async function expectMarkerBesideQuestion1(page: Page) {
  await finishTransitions(page);
  const { offLabel, covered } = await markerAgainstText(page);
  expect(offLabel).toBeLessThanOrEqual(2);
  expect(covered).toEqual([]);
}

for (const width of [375, 390, 440, 832]) {
  test(`at ${width} the "1" marker stays beside Question 1 in both views, and "2" shows only on the Worksheet`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Source PDF' }).click();
    await expectMarkerBesideQuestion1(page);
    await expect(heroMarker(page, 2)).toHaveCSS('opacity', '0');

    for (const [view, opacity] of [
      ['Worksheet', '1'],
      ['Source PDF', '0'],
    ] as const) {
      await page.getByRole('button', { name: view }).click();
      await expectMarkerBesideQuestion1(page);
      await expect(heroMarker(page, 2)).toHaveCSS('opacity', opacity);
    }
  });
}

test('on a phone the "1" marker glides with Question 1, covering no text on the way', async ({ page }) => {
  await page.setViewportSize({ width: 440, height: 956 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Source PDF' }).click();
  await finishTransitions(page);

  for (const view of ['Worksheet', 'Source PDF']) {
    await page.getByRole('button', { name: view }).click();
    await page.evaluate(() => {
      for (const animation of document.getAnimations()) animation.pause();
    });
    for (const ms of [0, 100, 200, 300, 400, 500]) {
      await page.evaluate((time) => {
        for (const animation of document.getAnimations()) animation.currentTime = time;
      }, ms);
      const { offLabel, covered } = await markerAgainstText(page);
      expect(offLabel, `${view} at ${ms}ms`).toBeLessThanOrEqual(2);
      expect(covered, `${view} at ${ms}ms`).toEqual([]);
    }
    await page.evaluate(() => {
      for (const animation of document.getAnimations()) animation.finish();
    });
  }
});

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('shows the worksheet, still, and runs no animations', async ({ page }) => {
    await page.clock.install();
    await page.goto('/');

    await expect(page.getByRole('button', { name: 'Worksheet' })).toHaveAttribute('aria-pressed', 'true');
    await page.clock.runFor(5000);
    await expect(page.getByRole('button', { name: 'Worksheet' })).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#editor').scrollIntoViewIfNeeded();
    await finishTransitions(page);
    const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
    expect(running).toBe(0);
  });

  test('on a phone shows both markers in place', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    await expect(page.getByRole('button', { name: 'Worksheet' })).toHaveAttribute('aria-pressed', 'true');
    await expectMarkerBesideQuestion1(page);
    for (const number of [1, 2]) await expect(heroMarker(page, number)).toHaveCSS('opacity', '1');
  });
});

test('a link to a section of the landing page stays on it', async ({ page, baseURL }) => {
  await page.goto('/#how-it-works');

  await expect(page).toHaveURL(`${baseURL}/#how-it-works`);
  await expect(page.getByRole('navigation').getByRole('link', { name: 'Make a worksheet' })).toHaveAttribute('href', '/app');
});

test.describe('the frame', () => {
  const navCta = (page: Page) => page.getByRole('navigation').getByRole('link', { name: 'Make a worksheet' });
  const fill = (link: Locator) => link.evaluate((a) => getComputedStyle(a).backgroundColor);
  const transparent = 'rgba(0, 0, 0, 0)';

  test("the nav call to action is an outline beside the hero's button and turns solid once it scrolls away", async ({ page }) => {
    await page.goto('/');
    const cta = navCta(page);
    await expect.poll(() => fill(cta)).toBe(transparent);

    await page.locator('#how').scrollIntoViewIfNeeded();
    await expect(page.locator('#hero-cta')).not.toBeInViewport();
    await expect.poll(() => fill(cta)).toBe('rgb(42, 38, 32)');

    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(() => fill(cta)).toBe(transparent);
  });

  test('says "Make one" in the nav on the narrowest screens, still named "Make a worksheet"', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/');
    await expect(navCta(page)).toBeVisible();
    const shown = await navCta(page).evaluate((a) =>
      [...a.querySelector('.cta-words')!.childNodes]
        .filter((node) => !(node instanceof Element) || node.getBoundingClientRect().width > 1)
        .map((node) => node.textContent?.trim())
        .join(' '),
    );
    expect(shown).toBe('Make one');
    await expectButtonLabelsInOneRun(page);
  });

  test('hovering a primary button leaves it where it was', async ({ page }) => {
    await page.goto('/');
    const button = page.locator('#hero-cta');
    await settleLanding(page);
    await button.scrollIntoViewIfNeeded();
    const before = await button.boundingBox();
    await button.hover();
    await finishTransitions(page);
    expect(await button.boundingBox()).toEqual(before);
    expect(await button.evaluate((a) => getComputedStyle(a).backgroundColor)).toBe('rgb(17, 15, 12)');
  });

  test.describe('at 4x', () => {
    test.use({ deviceScaleFactor: 4 });

    test('centres the ink of the "M" on its tile', async ({ page }) => {
      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);
      const tile = page.locator('.brand [aria-hidden="true"]').first();
      await expect(tile).toHaveText('M');
      const box = (await tile.boundingBox())!;
      expect([box.width, box.height]).toEqual([32, 32]);
      const inset = 6;
      const png = await page.screenshot({
        clip: { x: box.x + inset, y: box.y + inset, width: box.width - 2 * inset, height: box.height - 2 * inset },
      });
      const ink = await page.evaluate(async (data) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const canvas = new OffscreenCanvas(image.width, image.height);
        const pen = canvas.getContext('2d')!;
        pen.drawImage(image, 0, 0);
        const { data: px, width, height } = pen.getImageData(0, 0, image.width, image.height);
        let [left, top, right, bottom] = [width, height, 0, 0];
        for (let y = 0; y < height; y++)
          for (let x = 0; x < width; x++)
            if (px[(y * width + x) * 4] > 128) {
              left = Math.min(left, x);
              right = Math.max(right, x + 1);
              top = Math.min(top, y);
              bottom = Math.max(bottom, y + 1);
            }
        return { x: (left + right) / 2 / 4, y: (top + bottom) / 2 / 4, size: width / 4 };
      }, png.toString('base64'));
      expect(Math.abs(ink.x - ink.size / 2)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(ink.y - ink.size / 2)).toBeLessThanOrEqual(0.5);
    });
  });
});

for (const [width, gap] of [
  [1440, 112],
  [832, 72],
  [390, 72],
] as const) {
  test(`at ${width} the sections are ${gap}px apart`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const gaps = await page.locator('main > section').evaluateAll((sections) =>
      sections.slice(1, -1).map((section) => {
        const above = section.previousElementSibling as HTMLElement;
        return { id: section.id, gap: (section as HTMLElement).offsetTop - (above.offsetTop + above.offsetHeight) };
      }),
    );
    for (const section of gaps) expect(Math.abs(section.gap - gap), section.id).toBeLessThanOrEqual(1);
  });
}

test.describe('the editor section', () => {
  const editorDemo = (page: Page) => page.locator('#editor [aria-hidden="true"]').filter({ hasText: '(a) and (b) merged' });
  const runningInDemo = (page: Page) =>
    editorDemo(page).evaluate((demo) =>
      document
        .getAnimations()
        .filter((a) => a.effect instanceof KeyframeEffect && a.effect.target && demo.contains(a.effect.target))
        .map((a) => ({ playState: a.playState, iterations: a.effect!.getComputedTiming().iterations })),
    );

  async function playsThenRestsOnTheEdit(page: Page): Promise<void> {
    await editorDemo(page).scrollIntoViewIfNeeded();
    await expect.poll(async () => (await runningInDemo(page)).filter((a) => a.playState === 'running').length).toBeGreaterThan(0);
    for (const { iterations } of await runningInDemo(page)) expect(iterations).toBeGreaterThanOrEqual(2);
    for (const { iterations } of await runningInDemo(page)) expect(iterations).toBeLessThanOrEqual(3);
    await expect
      .poll(async () => (await runningInDemo(page)).filter((a) => a.playState === 'running').length, { timeout: 40_000 })
      .toBe(0);
    await expect(page.getByText('(a) and (b) merged')).toHaveCSS('opacity', '1');
  }

  for (const width of [320, 1440]) {
    test(`fits its heading on one line at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const heading = page.getByRole('region', { name: 'Wrong split? Fix it.' }).getByRole('heading', { level: 2 });

      const { height, lineHeight } = await heading.evaluate((h) => ({
        height: h.getBoundingClientRect().height,
        lineHeight: parseFloat(getComputedStyle(h).lineHeight),
      }));
      expect(height).toBeLessThan(lineHeight * 1.5);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
  }

  test('plays its demo a few times each time it comes into view, then rests on the edit', async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await playsThenRestsOnTheEdit(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await playsThenRestsOnTheEdit(page);
  });

  test('starts each play with the stray lines muted, as before the edit', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await editorDemo(page).scrollIntoViewIfNeeded();
    await expect.poll(async () => (await runningInDemo(page)).filter((a) => a.playState === 'running').length).toBeGreaterThan(0);

    const { muted, lineColours } = await editorDemo(page).evaluate((demo) => {
      for (const animation of document.getAnimations()) {
        const target = (animation.effect as KeyframeEffect).target;
        if (target && demo.contains(target)) {
          animation.pause();
          animation.currentTime = 0;
        }
      }
      const probe = document.createElement('span');
      probe.style.color = 'var(--muted)';
      demo.append(probe);
      const muted = getComputedStyle(probe).color;
      probe.remove();
      const lineColours = [...demo.querySelectorAll('span')]
        .filter((el) => el.childElementCount === 0 && el.textContent!.trim())
        .map((el) => getComputedStyle(el).color);
      return { muted, lineColours };
    });
    expect(lineColours).toContain(muted);
  });

  for (const width of [375, 820, 1440]) {
    test(`shows no demo text below 11px at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');

      const sizes = await editorDemo(page).evaluate((demo) =>
        [...demo.querySelectorAll('*')]
          .filter((el) => [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim()))
          .map((el) => ({ text: el.textContent!.trim(), px: parseFloat(getComputedStyle(el).fontSize) })),
      );
      expect(sizes.length).toBeGreaterThan(0);
      expect(sizes.filter((s) => s.px < 10.99)).toEqual([]);
    });
  }

  test.describe('with reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });

    test('shows the edit, still', async ({ page }) => {
      await page.goto('/');
      await editorDemo(page).scrollIntoViewIfNeeded();
      await finishTransitions(page);

      expect((await runningInDemo(page)).filter((a) => a.playState === 'running')).toEqual([]);
      await expect(page.getByText('(a) and (b) merged')).toHaveCSS('opacity', '1');
    });
  });
});

test.describe('the FAQ', () => {
  const item = (page: Page) => page.locator('#faq details').filter({ hasText: 'Is it free?' });
  const answer = (page: Page) => page.getByText('Yes. Margin is free and open source');

  test('an item opens and closes with Enter and Space', async ({ page }) => {
    await page.goto('/');
    const summary = item(page).locator('summary');

    for (const key of ['Enter', ' ']) {
      await summary.press(key);
      await finishTransitions(page);
      await expect(item(page)).toHaveAttribute('open');
      await expect(answer(page)).toBeVisible();

      await summary.press(key);
      await finishTransitions(page);
      await expect(item(page)).not.toHaveAttribute('open');
      await expect(answer(page)).toBeHidden();
    }
  });

  test('an item grows through the heights between closed and open', async ({ page }) => {
    await page.goto('/');
    const details = item(page);
    await details.scrollIntoViewIfNeeded();
    const closed = await details.evaluate((el) => el.getBoundingClientRect().height);

    const partway = await details.evaluate(async (el) => {
      el.querySelector('summary')!.click();
      await new Promise((resolve) => setTimeout(resolve, 80));
      return el.getBoundingClientRect().height;
    });
    await finishTransitions(page);
    const open = await details.evaluate((el) => el.getBoundingClientRect().height);

    expect(partway).toBeGreaterThan(closed);
    expect(partway).toBeLessThan(open);
  });

  test.describe('with reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });

    test('an item opens at once', async ({ page }) => {
      await page.goto('/');

      const opened = await item(page).evaluate((el) => {
        el.querySelector('summary')!.click();
        const animations = el.getAnimations().length + el.querySelector('p')!.getAnimations().length;
        return { open: (el as HTMLDetailsElement).open, animations };
      });

      expect(opened).toEqual({ open: true, animations: 0 });
      await expect(answer(page)).toBeVisible();
    });
  });
});

test('How it works puts its heading beside the steps on a desktop and above them on a phone', async ({ page }) => {
  const how = page.locator('#how');
  const heading = how.getByRole('heading', { name: 'How it works' });
  const steps = how.getByRole('listitem');

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await settleLanding(page);
  await expect(steps).toHaveCount(3);
  const [h, first, last] = [await heading.boundingBox(), await steps.first().boundingBox(), await steps.last().boundingBox()];
  expect(h!.x + h!.width).toBeLessThan(first!.x);
  expect(last!.y).toBeGreaterThan(first!.y + first!.height - 1);

  await page.setViewportSize({ width: 375, height: 740 });
  await settleLanding(page);
  const [hp, firstP] = [await heading.boundingBox(), await steps.first().boundingBox()];
  expect(hp!.y + hp!.height).toBeLessThanOrEqual(firstP!.y);
  expect(firstP!.x + firstP!.width).toBeLessThanOrEqual(375);
});

test('the sample link under the hero button opens the tool with the sample paper in the Batch', async ({ page, baseURL }) => {
  await page.goto('/');
  const cta = page.locator('#top').getByRole('link', { name: 'Make a worksheet' });
  const sample = page.locator('#top').getByRole('link', { name: 'Try it with a sample paper' });
  await expect(sample).toHaveAttribute('href', SAMPLE_PAPER);
  const [ctaBox, sampleBox] = [(await cta.boundingBox())!, (await sample.boundingBox())!];
  expect(sampleBox.y).toBeGreaterThanOrEqual(ctaBox.y + ctaBox.height);

  await sample.click();

  await expect(page).toHaveURL(`${baseURL}/app`);
  await expect(page.getByRole('button', { name: 'Open sample-paper.pdf' })).toBeVisible();
});

for (const [width, height, grows] of [
  [1440, 900, 0],
  [390, 844, 16 + 24],
] as const) {
  test(`at ${width} the sample link adds ${grows}px to the hero, with a 44px tap target`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const hero = page.locator('#top');
    const sample = hero.getByRole('link', { name: 'Try it with a sample paper' });
    await finishTransitions(page);

    expect((await sample.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    const withLink = (await hero.boundingBox())!.height;
    await sample.evaluate((link) => link.parentElement!.remove());
    const withoutLink = (await hero.boundingBox())!.height;
    expect(withLink - withoutLink).toBeCloseTo(grows, 0);
  });
}
