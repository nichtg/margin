import { chromium } from 'playwright';
const b = await chromium.launch();
for (const [w,h] of [[1440,900],[1024,768]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  for (const q of ['page=tool','page=errors','page=empty&flow=A','page=empty&flow=B','page=empty&flow=C','page=rules&flow=A','page=rules&flow=B','page=errors&zip=fail']) {
    await p.goto('http://localhost:5178/prototype-themes.html?variant=A&'+q); await p.waitForTimeout(500);
    console.log(w, q, await p.evaluate(() => document.documentElement.scrollHeight));
  }
}
await b.close();
