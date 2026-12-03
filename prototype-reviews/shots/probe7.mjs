import { chromium } from 'playwright';
const b = await chromium.launch();
for (const [w,h] of [[1024,768],[1440,900]]) {
  const p = await (await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' })).newPage();
  for (const q of ['&page=tool', '&page=errors', '&page=errors&zip=fail']) {
    await p.goto('http://localhost:5178/prototype-themes.html?variant=A' + q); await p.waitForTimeout(500);
    const r = await p.evaluate(() => ({ sh: document.documentElement.scrollHeight, ih: innerHeight, reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
      dur: getComputedStyle(document.querySelector('.f-switch')).transitionDuration }));
    console.log(w, q, JSON.stringify(r));
  }
}
await b.close();
