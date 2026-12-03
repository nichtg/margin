// Usage: node shoot4.mjs [outDir] [filter]   Round 4 shots: rule set flows, batch settings panel, failure states.
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
const out = process.argv[2] || 'round4';
const only = process.argv[3] || '';
mkdirSync(out, { recursive: true });
const BASE = 'http://localhost:5178/prototype-themes.html?variant=A';
const sizes = { desk: [1440, 900], tab: [1024, 768], phone: [390, 844] };
const browser = await chromium.launch();
const errors = [];
const hide = (p) => p.addStyleTag({ content: '.switcher{display:none!important}' });
const shots = [
  ['empty-A', '&page=empty&flow=A'],
  ['empty-B', '&page=empty&flow=B'],
  ['empty-C', '&page=empty&flow=C'],
  ['menu-A', '&page=empty&flow=A&menu=1'],
  ['menu-tool', '&page=tool&menu=1'],
  ['rules-A', '&page=rules&flow=A'],
  ['rules-B', '&page=rules&flow=B'],
  ['tool-batch', '&page=tool'],
  ['tool-selected', '&page=tool', async (p) => { await p.locator('.canvas .q').nth(1).click(); }],
  ['tool-rebuild', '&page=tool', async (p) => { await p.locator('.inspector .tile').nth(2).click(); await p.waitForTimeout(250); }],
  ['errors-scan', '&page=errors'],
  ['errors-none', '&page=errors', async (p) => { await p.locator('.files li button').nth(2).click(); }],
  ['errors-locked', '&page=errors', async (p) => { await p.locator('.files li button').nth(4).click(); }],
  ['errors-damaged', '&page=errors', async (p) => { await p.locator('.files li button').nth(5).click(); }],
  ['errors-zip', '&page=errors&zip=fail'],
];
for (const [k, [w, h]] of Object.entries(sizes)) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  p.on('pageerror', (e) => errors.push(String(e)));
  for (const [name, q, act] of shots) {
    if (only && !name.includes(only)) continue;
    await p.goto(BASE + q); await hide(p); await p.waitForTimeout(500);
    if (act) { try { await act(p); } catch (e) { console.log('ACT FAIL', name, k, String(e).slice(0, 120)); } }
    await p.waitForTimeout(act && name.includes('rebuild') ? 0 : 300);
    await p.screenshot({ path: `${out}/${name}-${k}.png` });
    const sw = await p.evaluate(() => document.documentElement.scrollWidth);
    if (sw > w) console.log(`HSCROLL ${name}-${k}: ${sw}`);
    if (k === 'phone') {
      const small = await p.evaluate(() => [...document.querySelectorAll('button, a, [role=button], input, select, summary')]
        .filter((e) => !e.closest('.switcher') && e.offsetParent && !e.closest('.canvas .page'))
        .map((e) => { const r = e.getBoundingClientRect(); return { t: (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) }; })
        .filter((r) => r.w < 44 || r.h < 44));
      if (small.length) console.log('SMALL', name, JSON.stringify(small));
    }
  }
  await ctx.close();
}
await browser.close();
if (errors.length) console.log('CONSOLE ERRORS', errors);
console.log('done ->', out);
