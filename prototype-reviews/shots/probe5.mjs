import { chromium } from 'playwright';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://localhost:5178/prototype-themes.html?variant=A&page=tool'); await p.waitForTimeout(800);
await p.locator('.canvas .q').nth(1).click(); await p.waitForTimeout(400);
console.log(await p.evaluate(() => [...document.querySelectorAll('.canvas .q')].slice(0,3).map(q => q.className + ' | ' + getComputedStyle(q).backgroundColor + ' | ' + getComputedStyle(q).outlineColor)));
await b.close();
