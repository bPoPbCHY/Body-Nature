// 渲染“男生的朝圣之路”图解：先在仓库根目录运行 python3 -m http.server 8123，再 node tools/make_growth_figs.js [id...]
const { chromium } = require('playwright');
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['roadmap', 'differentiation', 'pillars', 'emotions', 'attachment', 'horsemen', 'purpose'];
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.5 });
  require('fs').mkdirSync(__dirname + '/../assets/growth', { recursive: true });
  for (const id of ids) {
    await p.goto('http://localhost:8123/tools/growth-figs.html?f=' + id);
    await p.waitForFunction(() => document.title === 'ready');
    await p.screenshot({ path: __dirname + '/../assets/growth/' + id + '.jpg', type: 'jpeg', quality: 86 });
    console.log('ok', id);
  }
  await b.close();
})();
