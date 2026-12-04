// Usage: node shoot8.mjs <outDir> [filter] [sizes]   Round 8: every page and state, plus the Q31b "Your paper" preview. Phones emulate touch, so (hover: none) applies.
// Needs the dev server on :5178 (npx vite --port 5178 in the repo).
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
const out = process.argv[2] || 'round8/out';
const only = process.argv[3] || '';
const onlySize = process.argv[4] || ''; // e.g. phone, or desk,tab
mkdirSync(out, { recursive: true });
const BASE = 'http://localhost:5178/prototype-themes.html?variant=A';
const sizes = { desk: [1440, 900], tab: [1024, 768], phone: [390, 844] };
const browser = await chromium.launch();
const errors = [];
const hide = (p) => p.addStyleTag({ content: '.switcher{display:none!important}' });
const kbFocus = async (p, sel) => { await p.keyboard.press('Shift'); await p.locator(sel).first().focus(); };
const wide = (k) => k !== 'phone';
// Phones fold the batch settings under the preview; open them before touching a setting.
const openS = async (p, k) => { if (k === 'phone') { await p.locator('.settings-toggle').click(); await p.waitForTimeout(150); } };

// [name, query, action?, sizes?]
const shots = [
  // Round 3: landing, empty, progress, workspace.
  ['landing-fold', '&page=landing', null, null, { full: false, wait: 2400, motion: true }],
  ['landing-full', '&page=landing', async (p) => {
    for (let y = 0; y < 7000; y += 350) { await p.mouse.wheel(0, 350); await p.waitForTimeout(40); }
    await p.waitForTimeout(800); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(200);
  }, null, { full: true }],
  ['landing-hover-primary', '&page=landing', async (p) => { await p.locator('.hero .btn').hover(); await p.waitForTimeout(250); }],
  ['landing-focus', '&page=landing', async (p) => { await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); }],
  ['landing-toggle-source', '&page=landing', async (p) => { await p.locator('.pill button').first().click(); await p.waitForTimeout(300); }],
  ['empty-B', '&page=empty&flow=B'],
  ['empty-B-drophover', '&page=empty&flow=B', async (p) => { await p.locator('.drop').hover({ position: { x: 40, y: 40 } }); await p.waitForTimeout(300); }, wide],
  ['empty-B-dragover', '&page=empty&flow=B&over=1', null, wide],
  ['empty-B-hover-secondary', '&page=empty&flow=B', async (p) => { await p.locator('.drop .btn').hover(); await p.waitForTimeout(250); }, wide],
  ['progress', '&page=empty&flow=B&hold=1', async (p) => { await p.locator('.drop .btn, .choose').locator('visible=true').first().click(); await p.waitForTimeout(1600); }],
  ['progress-download-disabled', '&page=empty&flow=B&hold=1', async (p) => {
    await p.locator('.drop .btn, .choose').locator('visible=true').first().click(); await p.waitForTimeout(1600);
    await kbFocus(p, '.dl-all'); await p.waitForTimeout(700);
  }],
  ['tool', '&page=tool'],
  ['tool-hover-primary', '&page=tool', async (p) => { await p.locator('.dl-all').hover(); await p.waitForTimeout(250); }],
  ['tool-hover-secondary', '&page=tool', async (p) => { await p.locator('.add').hover(); await p.waitForTimeout(250); }],
  ['tool-tooltip', '&page=tool', async (p) => { await p.locator('.toolset .tool').nth(1).hover(); await p.waitForTimeout(700); }, wide],
  ['tool-hover-download-notip', '&page=tool', async (p) => { await p.locator('.dl-all').hover(); await p.waitForTimeout(700); }, wide],
  ['tool-focus-download', '&page=tool', async (p) => { await kbFocus(p, '.dl-all'); await p.waitForTimeout(700); }],
  ['tool-focus-seg', '&page=tool', async (p) => { await kbFocus(p, '.seg button:nth-child(2)'); await p.waitForTimeout(100); }],
  ['tool-focus-seg-on', '&page=tool', async (p) => { await kbFocus(p, '.seg button:nth-child(1)'); await p.waitForTimeout(100); }],
  ['tool-focus-amount', '&page=tool', async (p, k) => { await openS(p, k); const b = p.locator('.amounts [aria-checked=true]'); await b.scrollIntoViewIfNeeded(); await kbFocus(p, '.amounts [aria-checked=true]'); }],
  ['tool-focus-amount-off', '&page=tool', async (p, k) => { await openS(p, k); const b = p.locator('.amounts button').nth(2); await b.scrollIntoViewIfNeeded(); await kbFocus(p, '.amounts button:nth-child(3)'); }],
  ['tool-toggle-on', '&page=tool', async (p, k) => { await openS(p, k); const b = p.locator('.inspector [role=switch]'); await b.scrollIntoViewIfNeeded(); await b.click(); await p.waitForTimeout(400); }],
  ['tool-toggle-hover', '&page=tool', async (p) => { await p.locator('.inspector [role=switch]').hover(); await p.waitForTimeout(250); }, wide],
  ['tool-scroll-page2', '&page=tool', async (p, k) => {
    await p.evaluate((ph) => { if (ph) scrollTo(0, 1100); else document.querySelector('.canvas').scrollTo(0, 900); }, k === 'phone'); await p.waitForTimeout(300);
  }],
  ['errors-list-scrolled', '&page=errors', async (p) => { await p.locator('.files').evaluate((c) => c.scrollTo(0, 600)); await p.waitForTimeout(200); }, wide],
  ['tool-focus-tool', '&page=tool', async (p) => { await kbFocus(p, '.toolset .tool:nth-child(2)'); await p.waitForTimeout(700); }, wide],
  ['tool-focus-toggle', '&page=tool', async (p, k) => { await openS(p, k); await kbFocus(p, '.inspector [role=switch]'); await p.locator('.inspector [role=switch]').scrollIntoViewIfNeeded(); }],
  ['tool-focus-row', '&page=tool', async (p) => { await kbFocus(p, '.files li:nth-child(2) button'); }, wide],
  ['tool-focus-picker', '&page=tool', async (p) => { await kbFocus(p, '.pk select'); }, (k) => k === 'phone'],
  // Round 4: rule set flows, menus, rule set mode, batch panel, failures.
  ['empty-A', '&page=empty&flow=A'],
  ['empty-C', '&page=empty&flow=C'],
  ['menu-A', '&page=empty&flow=A&menu=1'],
  ['menu-tool', '&page=tool&menu=1'],
  ['rules-A', '&page=rules&flow=A'],
  ['rules-A-tooltip', '&page=rules&flow=A', async (p) => { await p.locator('.grip').first().hover(); await p.waitForTimeout(700); }, wide],
  ['rules-B', '&page=rules&flow=B'],
  ['tool-selected', '&page=tool', async (p) => { await p.locator('.canvas .q').nth(1).click(); }, wide],
  ['tool-selected-q4', '&page=tool', async (p) => { await p.locator('.canvas .q').nth(3).click(); }, wide],
  ['tool-hover-q', '&page=tool', async (p) => { await p.locator('.canvas .q').nth(2).hover(); await p.waitForTimeout(250); }, wide],
  ['tool-tooltip-phone-add', '&page=tool', async (p) => { await p.locator('.add').hover(); await p.waitForTimeout(700); }, (k) => k === 'phone'],
  ['rules-A-nothing', '&page=rules&flow=A', async (p) => { await p.locator('.f-toggles button.word').first().click(); await p.waitForTimeout(150); }, wide],
  ['errors-none-scrolled', '&page=errors', async (p, k) => { await pick(p, k, 2); await p.locator('.canvas').evaluate((c) => c.scrollTo(0, 400)); await p.waitForTimeout(200); }, wide],
  ['tool-rebuild', '&page=tool', async (p, k) => { await openS(p, k); await p.locator('.inspector .tile').nth(2).click(); await p.waitForTimeout(250); }],
  ['tool-rebuild-download', '&page=tool', async (p) => { await p.locator('.inspector .tile').nth(2).click(); await p.locator('.dl-all').hover(); await p.waitForTimeout(500); }, wide],
  ['errors-rebuild', '&page=errors', async (p, k) => { await openS(p, k); await pick(p, k, 8); await p.locator('.inspector .tile').nth(2).click(); await p.waitForTimeout(250); }],
  ['errors-scan', '&page=errors'],
  ['errors-none', '&page=errors', async (p, k) => { await pick(p, k, 2); }],
  ['errors-locked', '&page=errors', async (p, k) => { await pick(p, k, 4); }],
  ['errors-damaged', '&page=errors', async (p, k) => { await pick(p, k, 5); }],
  ['errors-ready', '&page=errors', async (p, k) => { await pick(p, k, 8); }],
  ['errors-zip', '&page=errors&zip=fail'],
  ['errors-zip-scrolled', '&page=errors&zip=fail', async (p, k) => {
    await p.evaluate((ph) => { if (ph) scrollTo(0, 99999); else document.querySelector('.canvas').scrollTo(0, 99999); }, k === 'phone'); await p.waitForTimeout(300);
  }],
  ['tool-zip', '&page=tool', async (p) => { await p.locator('.dl-all').click(); await p.waitForTimeout(1200); }],
  ['tool-selected-q2', '&page=tool', async (p) => { await p.locator('.canvas .q').nth(1).click(); await p.locator('.inspector .tertiary').hover(); await p.waitForTimeout(250); }, wide],
  ['empty-C-menu', '&page=empty&flow=C&menu=1'],
  // Round 8: one status model, phone flow, Q31b "Your paper", review 4 minors.
  ['tool-full', '&page=tool', null, (k) => k === 'phone', { full: true }],
  ['errors-full', '&page=errors', null, (k) => k === 'phone', { full: true }],
  ['tool-settings-open', '&page=tool', async (p) => { await p.locator('.settings-toggle').click(); await p.locator('.settings-toggle').scrollIntoViewIfNeeded(); await p.waitForTimeout(250); }, (k) => k === 'phone'],
  ['tool-settings-open-full', '&page=tool', async (p) => { await p.locator('.settings-toggle').click(); await p.waitForTimeout(250); }, (k) => k === 'phone', { full: true }],
  ['rules-A-own', '&page=rules&flow=A&src=own'],
  ['rules-A-picked', '&page=rules&flow=A&src=picked'],
  ['rules-A-picked-nosub', '&page=rules&flow=A&src=picked', async (p) => { await p.locator('.side').getByText('Sub-parts', { exact: true }).click(); await p.getByLabel('Structured questions').click(); await p.waitForTimeout(200); }, wide],
  ['rules-A-choose', '&page=rules&flow=A&src=own', async (p) => { await p.locator('.choose-card .btn').click(); await p.waitForTimeout(300); }, wide],
  ['rules-A-to-sample', '&page=rules&flow=A&src=picked', async (p) => { await p.locator('.stagebar .seg button').first().click(); await p.waitForTimeout(300); }, wide],
  ['tool-edit', '&page=tool&edit=1'],
  ['tool-edit-from-menu', '&page=tool', async (p) => { await p.locator('.files li button').nth(1).click(); await p.locator('.bar-chip .chip').click(); await p.locator('.menu .wide-edit').nth(1).click(); await p.waitForTimeout(400); }, wide],
  ['tool-edit-pick', '&page=tool&edit=1', async (p) => { await p.locator('.ppick select').selectOption({ index: 2 }); await p.waitForTimeout(300); }, wide],
  ['errors-edit', '&page=errors&edit=1'],
  ['errors-edit-ready', '&page=errors', async (p) => { await p.locator('.files li button').nth(8).click(); await p.locator('.bar-chip .chip').click(); await p.locator('.menu .wide-edit').nth(1).click(); await p.waitForTimeout(400); }, wide],
  ['progress-open-early', '&page=empty&flow=A&hold=1', async (p) => { await p.locator('.drop .btn, .choose').locator('visible=true').first().click(); await p.waitForTimeout(1600); await p.locator('.pnote.open').first().click(); await p.waitForTimeout(500); }],
  ['tool-dl-tooltip', '&page=tool', async (p) => { await p.locator('.tool.dl').hover(); await p.waitForTimeout(700); }, wide],
  ['tool-add-tooltip', '&page=tool', async (p) => { await p.locator('.add').hover(); await p.waitForTimeout(700); }, wide],
  ['menu-phone', '&page=tool&menu=1', null, (k) => k === 'phone'],
];
async function pick(p, k, i) {
  if (k === 'phone') await p.locator('.pk select').selectOption(String(i));
  else await p.locator('.files li button').nth(i).click();
  await p.waitForTimeout(300);
}

for (const [k, [w, h]] of Object.entries(sizes)) {
  if (onlySize && !onlySize.split(',').includes(k)) continue;
  for (const motion of ['reduce', 'no-preference']) {
    const touch = k === 'phone' ? { isMobile: true, hasTouch: true } : {};
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: motion, ...touch });
    const p = await ctx.newPage();
    p.setDefaultTimeout(5000);
    p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    p.on('pageerror', (e) => errors.push(String(e)));
    for (const [name, q, act, when, opt = {}] of shots) {
      if (only && !name.includes(only)) continue;
      if (when && !when(k)) continue;
      if (!!opt.motion !== (motion === 'no-preference')) continue;
      await p.goto(BASE + q); await hide(p); await p.waitForTimeout(opt.wait ?? 500);
      if (act) { try { await act(p, k); } catch (e) { console.log('ACT FAIL', name, k, String(e).slice(0, 160)); } await p.waitForTimeout(150); }
      await p.screenshot({ path: `${out}/${name}-${k}.png`, fullPage: !!opt.full });
      const sw = await p.evaluate(() => document.documentElement.scrollWidth);
      if (sw > w) console.log(`HSCROLL ${name}-${k}: ${sw}`);
      if (k === 'phone') {
        const small = await p.evaluate(() => [...document.querySelectorAll('button, a, [role=button], input, select, summary')]
          .filter((e) => !e.closest('.switcher') && e.offsetParent && !e.closest('.canvas .page') && !e.closest('.grip'))
          .map((e) => { const r = e.getBoundingClientRect(); return { t: (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) }; })
          .filter((r) => r.w < 44 || r.h < 44));
        if (small.length) console.log('SMALL', name, JSON.stringify(small));
      }
    }
    await ctx.close();
  }
}
await browser.close();
if (errors.length) console.log('CONSOLE ERRORS', [...new Set(errors)]);
console.log('done ->', out);
