// 生成每个有害习惯的配图 assets/habits/<id>.jpg（人体图上高亮受影响的器官）
// 用法：仓库根目录运行 python3 -m http.server 8123，然后 node tools/make_habit_cards.js [id ...]
const { chromium } = require('playwright');
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/../habits.js', 'utf8');
const ids = process.argv.slice(2).length ? process.argv.slice(2) : [...src.matchAll(/\{ id: "([^"]+)"/g)].map(m => m[1]);
const base = process.env.BASE || 'http://localhost:8123';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
  fs.mkdirSync(__dirname + '/../assets/habits', { recursive: true });
  for (const id of ids) {
    await p.goto(`${base}/tools/habit-card.html?id=${id}`);
    await p.waitForFunction(() => document.title === 'ready');
    await p.waitForTimeout(150);
    await p.locator('#card').screenshot({ path: `${__dirname}/../assets/habits/${id}.jpg`, type: 'jpeg', quality: 86 });
    console.log('ok', id);
  }
  await b.close();
})();
