// 生成每个器官的位置图 assets/organs/<id>.jpg
// 用法：在仓库根目录运行  python3 -m http.server 8123  然后  node tools/make_cards.js [id ...]
// 需要 Node 与 Playwright（npm i -D playwright && npx playwright install chromium）
const { chromium } = require('playwright');
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/../organs.js', 'utf8');
const ids = process.argv.slice(2).length ? process.argv.slice(2) : [...src.matchAll(/\{ id: "([^"]+)"/g)].map(m => m[1]);
const base = process.env.BASE || 'http://localhost:8123';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
  fs.mkdirSync(__dirname + '/../assets/organs', { recursive: true });
  for (const id of ids) {
    await p.goto(`${base}/tools/card.html?id=${id}`);
    await p.waitForFunction(() => document.title === 'ready');
    await p.waitForTimeout(150);
    await p.locator('#card').screenshot({ path: `${__dirname}/../assets/organs/${id}.jpg`, type: 'jpeg', quality: 86 });
    console.log('ok', id);
  }
  await b.close();
})();
