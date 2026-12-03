import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1024, height: 768 } });
await p.goto('http://localhost:5178/prototype-themes.html?variant=A&page=tool'); await p.waitForTimeout(600);
console.log(await p.evaluate(() => [document.documentElement.scrollHeight, document.querySelector('.shell').scrollHeight, document.querySelector('.shell').getBoundingClientRect().height]));
await p.locator('.canvas .q').nth(3).click();
await p.waitForTimeout(300);
console.log(await p.evaluate(() => [scrollY, document.documentElement.scrollTop, document.querySelector('.shell').scrollTop, document.querySelector('.work').scrollTop, document.querySelector('.canvas').scrollTop]));
await b.close();
