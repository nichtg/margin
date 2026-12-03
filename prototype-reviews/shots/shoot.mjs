// Usage: node shoot.mjs [outDir]   Screenshots the Margin theme prototype (Graphite) via the dev server on :5178.
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
const out = process.argv[2] || 'out';
mkdirSync(out, { recursive: true });
const BASE = 'http://localhost:5178/prototype-themes.html?variant=A';
const sizes = { desk: [1440, 900], tab: [1024, 768], phone: [390, 844] };
const browser = await chromium.launch();
const errors = [];
async function page(w, h, motion) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: motion });
  const p = await ctx.newPage();
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  p.on('pageerror', (e) => errors.push(String(e)));
  return [ctx, p];
}
const hideSwitcher = (p) => p.addStyleTag({ content: '.switcher{display:none!important}' });
async function hscroll(p, tag) {
  const sw = await p.evaluate(() => document.documentElement.scrollWidth);
  const cw = await p.evaluate(() => document.documentElement.clientWidth);
  if (sw > cw) console.log(`HSCROLL ${tag}: ${sw} > ${cw}`);
}
for (const motion of ['no-preference', 'reduce']) {
  const sfx = motion === 'reduce' ? '-rm' : '';
  const wait = motion === 'reduce' ? 300 : 2200;
  for (const [k, [w, h]] of Object.entries(sizes)) {
    // Landing: scroll through so reveal() fires, then full page.
    let [ctx, p] = await page(w, h, motion);
    await p.goto(BASE + '&page=landing'); await hideSwitcher(p);
    await p.waitForTimeout(wait);
    await p.screenshot({ path: `${out}/landing-${k}-fold${sfx}.png` });
    for (let y = 0; y < 6000; y += 300) { await p.mouse.wheel(0, 300); await p.waitForTimeout(60); }
    await p.waitForTimeout(1200);
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(300);
    await p.screenshot({ path: `${out}/landing-${k}${sfx}.png`, fullPage: true });
    await hscroll(p, `landing-${k}${sfx}`);
    if (!sfx) {
      const cta = p.locator('.hero .btn').first();
      await cta.hover(); await p.waitForTimeout(400);
      await p.screenshot({ path: `${out}/landing-${k}-hover.png` });
      await p.keyboard.press('Tab'); await p.keyboard.press('Tab');
      await p.waitForTimeout(200);
      await p.screenshot({ path: `${out}/landing-${k}-focus.png` });
      await p.locator('#editor').scrollIntoViewIfNeeded(); await p.waitForTimeout(4200);
      await p.locator('#editor').screenshot({ path: `${out}/editor-demo-${k}.png` });
      await p.locator('details summary').nth(1).click(); await p.waitForTimeout(300);
      await p.locator('#faq').screenshot({ path: `${out}/faq-${k}.png` });
    }
    await ctx.close();
    // Empty state.
    [ctx, p] = await page(w, h, motion);
    await p.goto(BASE + '&page=empty'); await hideSwitcher(p);
    await p.waitForTimeout(wait);
    await p.screenshot({ path: `${out}/empty-${k}${sfx}.png` });
    await hscroll(p, `empty-${k}${sfx}`);
    if (!sfx) {
      await p.locator('.drop').hover(); await p.waitForTimeout(500);
      await p.screenshot({ path: `${out}/empty-${k}-drophover.png` });
      await p.locator('.drop').click(); await p.waitForTimeout(900);
      await p.screenshot({ path: `${out}/progress-${k}.png` });
      await p.waitForTimeout(3500);
      await p.screenshot({ path: `${out}/after-batch-${k}.png` });
      await hscroll(p, `after-batch-${k}`);
    }
    await ctx.close();
    // Tool workspace.
    [ctx, p] = await page(w, h, motion);
    await p.goto(BASE + '&page=tool'); await hideSwitcher(p);
    await p.waitForTimeout(wait);
    await p.screenshot({ path: `${out}/tool-${k}${sfx}.png` });
    await hscroll(p, `tool-${k}${sfx}`);
    if (!sfx) {
      const b = p.locator('.btn:not(.ghost)').first();
      await b.hover(); await p.waitForTimeout(300);
      await p.screenshot({ path: `${out}/tool-${k}-hover.png` });
    }
    await ctx.close();
  }
}
// Tap-target audit on phone.
{
  const [ctx, p] = await page(390, 844, 'reduce');
  for (const pg of ['landing', 'empty', 'tool']) {
    await p.goto(BASE + '&page=' + pg); await hideSwitcher(p); await p.waitForTimeout(400);
    const small = await p.evaluate(() => [...document.querySelectorAll('button, a, [role=button]')]
      .filter((e) => !e.closest('.switcher') && e.offsetParent)
      .map((e) => { const r = e.getBoundingClientRect(); return { t: (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) }; })
      .filter((r) => r.w < 44 || r.h < 44));
    if (small.length) console.log('SMALL TARGETS', pg, JSON.stringify(small));
  }
  await ctx.close();
}
await browser.close();
if (errors.length) console.log('CONSOLE ERRORS', errors);
console.log('done ->', out);
