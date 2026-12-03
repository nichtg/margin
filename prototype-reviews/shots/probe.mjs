import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
await p.goto('http://localhost:5178/prototype-themes.html?variant=A&page=tool'); await p.waitForTimeout(800);
console.log(await p.evaluate(() => { const i = document.querySelector('.inspector'); return i ? [getComputedStyle(i).display, i.className, i.getBoundingClientRect().height] : 'none'; }));
await b.close();
