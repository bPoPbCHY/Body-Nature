// 笔记：离线时随手记下想加/想改的内容，存在本浏览器 localStorage，可导出为 md 交给 Claude 处理。
// 依赖 chat.css 里的 .ai-head / .ai-iconbtn / .ai-btn 样式，自身样式在 notes.css。
(function () {
  var LS = 'bn-notes';
  var TYPES = [
    ['add', '新增内容', '#2f7d4f'], ['fix', '补充修改', '#1f7a8c'], ['img', '图片', '#b7791f'],
    ['ui', '界面', '#4f5bd5'], ['bug', 'Bug', '#b4232a'], ['other', '其他', '#6b7280']
  ];
  var TMAP = {}; TYPES.forEach(function (t) { TMAP[t[0]] = t; });
  var pendingSel = '', notes = load(), filter = 'open', editing = null, typ = 'add', el, btn;
  var root = location.href.split(/[?#]/)[0].replace(/[^\/]*$/, '');
  var curPage = new URLSearchParams(location.search).get('p') || '';

  function load() { try { return JSON.parse(localStorage.getItem(LS)) || []; } catch (e) { return []; } }
  function save() { localStorage.setItem(LS, JSON.stringify(notes)); badge(); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function titleOf(p) {
    var all = (window.ORGANS || []).concat(window.HABITS || []);
    for (var i = 0; i < all.length; i++) if (all[i].path === p) return all[i].name;
    return p.replace(/^.*\//, '').replace(/\.md$/, '');
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmt(t) { var d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  var $ = function (s) { return el.querySelector(s); };

  var IC = {
    note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
    imp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7 8l5-5 5 5M5 21h14"/></svg>',
    dl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>'
  };

  function badge() {
    var n = notes.filter(function (x) { return !x.done; }).length;
    var b = btn && btn.querySelector('i'); if (b) { b.textContent = n; b.style.display = n ? '' : 'none'; }
  }

  function mount() {
    var bar = document.querySelector('.topbar'); if (!bar) return;
    btn = document.createElement('button'); btn.className = 'iconbtn nbbtn'; btn.id = 'nbbtn'; btn.title = '笔记：记下想加/想改的内容（离线可用）';
    btn.innerHTML = IC.note + '<i></i>';
    var before = document.getElementById('aibtn') || document.getElementById('theme'); bar.insertBefore(btn, before);
    el = document.createElement('div'); el.id = 'nb'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '笔记');
    el.innerHTML =
      '<div class="ai-head"><div class="t"><b>我的笔记</b><small>想加、想改的都记在这里，离线也能用</small></div>' +
      '<input type="file" id="nb-file" accept=".md,.txt,text/markdown" style="display:none">' +
      '<button class="ai-iconbtn" id="nb-imp" title="导入 .md 笔记">' + IC.imp + '</button>' +
      '<button class="ai-iconbtn" id="nb-copy" title="复制全部（Markdown）">' + IC.copy + '</button>' +
      '<button class="ai-iconbtn" id="nb-dl" title="导出为 .md 文件">' + IC.dl + '</button>' +
      '<button class="ai-iconbtn" id="nb-close" title="关闭">' + IC.close + '</button></div>' +
      '<div class="nb-new">' +
      '<div class="nb-types" id="nb-types">' + TYPES.map(function (t) { return '<button data-t="' + t[0] + '" style="--tc:' + t[2] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<textarea id="nb-text" rows="3" placeholder="比如：加一篇“甲状腺”；肝脏那篇补充脂肪肝的分级；首页按钮再大一点…"></textarea>' +
      (curPage ? '<label class="nb-link"><input type="checkbox" id="nb-cur" checked>关联当前文章《' + esc(titleOf(curPage)) + '》</label>' : '') +
      '<div class="nb-row"><span class="nb-tip" id="nb-tip">Ctrl / ⌘ + Enter 保存</span><button class="ai-btn" id="nb-cancel" style="display:none">取消编辑</button><button class="ai-btn primary" id="nb-save">记下来</button></div>' +
      '</div>' +
      '<div class="nb-filter" id="nb-filter"><button data-f="open">未处理</button><button data-f="done">已处理</button><button data-f="all">全部</button></div>' +
      '<div class="nb-list" id="nb-list"></div>' +
      '<div class="nb-foot">只保存在这个浏览器里。支持点上方 ⤒ 导入 .md，或点 ⤓ 导出后运行 <code>python3 tools/sync_notes.py 导出的文件.md</code> 合并进 INBOX.md。</div>';
    document.body.appendChild(el);

    // 点按钮时浏览器会先清掉选区，所以在 mousedown 时就记下选中的文字
    btn.addEventListener('mousedown', function () { pendingSel = String(window.getSelection ? getSelection() : '').trim(); });
    btn.onclick = toggle; $('#nb-close').onclick = toggle;
    $('#nb-types').onclick = function (e) { var b = e.target.closest('button'); if (b) { typ = b.dataset.t; types(); } };
    $('#nb-filter').onclick = function (e) { var b = e.target.closest('button'); if (b) { filter = b.dataset.f; render(); } };
    $('#nb-save').onclick = submit;
    $('#nb-cancel').onclick = function () { editing = null; resetForm(); };
    $('#nb-text').addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); submit(); } });
    $('#nb-dl').onclick = download;
    $('#nb-imp').onclick = function () { $('#nb-file').click(); };
    $('#nb-file').onchange = function () {
      var f = this.files && this.files[0]; this.value = '';
      if (!f) return;
      var r = new FileReader();
      r.onload = function () { importMd(String(r.result || '')); };
      r.readAsText(f);
    };
    $('#nb-copy').onclick = function () {
      var md = toMd(), b = $('#nb-copy');
      var done = function () { tip('已复制 ' + notes.length + ' 条笔记'); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(md).then(done, function () { fallbackCopy(md); done(); });
      else { fallbackCopy(md); done(); }
    };
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && el.classList.contains('open')) toggle(); });
    types(); render(); badge();
    if (location.hash === '#notes') toggle();
  }
  function fallbackCopy(s) { var t = document.createElement('textarea'); t.value = s; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) {} t.remove(); }
  function tip(s) { var t = $('#nb-tip'); t.textContent = s; t.classList.add('ok'); clearTimeout(tip.t); tip.t = setTimeout(function () { t.textContent = 'Ctrl / ⌘ + Enter 保存'; t.classList.remove('ok'); }, 2200); }
  function types() { el.querySelectorAll('#nb-types button').forEach(function (b) { b.classList.toggle('on', b.dataset.t === typ); }); }

  function toggle() {
    var open = !el.classList.contains('open');
    if (open) {
      var ai = document.getElementById('ai'); if (ai && ai.classList.contains('open')) ai.classList.remove('open');
      // 在文章里选中了文字再打开笔记，会自动引用那段文字
      var sel = pendingSel || String(window.getSelection ? getSelection() : '').trim(); pendingSel = '';
      if (sel && !editing && !$('#nb-text').value) { $('#nb-text').value = '> ' + sel.slice(0, 300).replace(/\n+/g, ' ') + '\n'; typ = 'fix'; types(); }
    }
    el.classList.toggle('open', open); btn.classList.toggle('on', open);
    if (open) setTimeout(function () { var t = $('#nb-text'); t.focus(); t.setSelectionRange(t.value.length, t.value.length); }, 250);
  }

  function submit() {
    var text = $('#nb-text').value.trim(); if (!text) { $('#nb-text').focus(); return; }
    var c = el.querySelector('#nb-cur'), page = c && c.checked ? curPage : '';
    if (editing) {
      var n = notes.find(function (x) { return x.id === editing; });
      if (n) { n.text = text; n.type = typ; if (c) n.page = page; n.updated = Date.now(); }
      editing = null; tip('已更新');
    } else {
      notes.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), type: typ, text: text, page: page, created: Date.now(), done: false });
      tip('已记下');
      if (filter === 'done') filter = 'open';
    }
    save(); resetForm(); render();
  }
  function resetForm() { $('#nb-text').value = ''; $('#nb-save').textContent = '记下来'; $('#nb-cancel').style.display = 'none'; var c = el.querySelector('#nb-cur'); if (c) c.checked = true; }

  function render() {
    el.querySelectorAll('#nb-filter button').forEach(function (b) {
      var f = b.dataset.f, n = notes.filter(function (x) { return f === 'all' || (f === 'done' ? x.done : !x.done); }).length;
      b.classList.toggle('on', f === filter); b.innerHTML = b.textContent.replace(/\s*\d+$/, '') + ' <small>' + n + '</small>';
    });
    var list = notes.filter(function (x) { return filter === 'all' || (filter === 'done' ? x.done : !x.done); });
    var box = $('#nb-list');
    if (!list.length) { box.innerHTML = '<div class="nb-empty">' + (filter === 'done' ? '还没有处理过的笔记' : '这里还空着。想到要加什么、改什么，就记一笔。') + '</div>'; return; }
    box.innerHTML = list.map(function (n) {
      var t = TMAP[n.type] || TMAP.other;
      return '<div class="nb-item' + (n.done ? ' done' : '') + (n.id === editing ? ' editing' : '') + '" data-id="' + n.id + '">' +
        '<div class="nb-meta"><span class="nb-tag" style="--tc:' + t[2] + '">' + t[1] + '</span>' +
        (n.page ? '<a href="' + root + 'viewer.html?p=' + encodeURIComponent(n.page) + '">《' + esc(titleOf(n.page)) + '》</a>' : '') +
        '<time>' + fmt(n.updated || n.created) + '</time></div>' +
        '<div class="nb-text">' + esc(n.text).replace(/\n/g, '<br>') + '</div>' +
        '<div class="nb-acts"><button data-a="done">' + (n.done ? '标为未处理' : '✓ 已处理') + '</button><button data-a="edit">编辑</button><button data-a="del">删除</button></div></div>';
    }).join('');
    box.querySelectorAll('.nb-item').forEach(function (it) {
      it.querySelector('.nb-acts').onclick = function (e) {
        var b = e.target.closest('button'); if (!b) return;
        var id = it.dataset.id, n = notes.find(function (x) { return x.id === id; }); if (!n) return;
        if (b.dataset.a === 'done') { n.done = !n.done; save(); render(); }
        else if (b.dataset.a === 'edit') {
          editing = id; typ = n.type; types(); $('#nb-text').value = n.text; $('#nb-save').textContent = '保存修改'; $('#nb-cancel').style.display = '';
          var c = el.querySelector('#nb-cur'); if (c) c.checked = n.page === curPage && !!curPage;
          $('#nb-text').focus(); render();
        } else if (b.dataset.a === 'del') {
          if (b.classList.contains('sure')) { notes = notes.filter(function (x) { return x.id !== id; }); if (editing === id) { editing = null; resetForm(); } save(); render(); }
          else { b.classList.add('sure'); b.textContent = '确认删除'; setTimeout(function () { if (b.isConnected) { b.classList.remove('sure'); b.textContent = '删除'; } }, 3000); }
        }
      };
    });
  }

  function toMd() {
    var line = function (n) {
      var t = (TMAP[n.type] || TMAP.other)[1];
      var head = '- [' + (n.done ? 'x' : ' ') + '] **' + t + '**' + (n.page ? ' · 《' + titleOf(n.page) + '》(`' + n.page + '`)' : '') + ' · ' + fmt(n.created);
      return head + '\n' + n.text.split('\n').map(function (l) { return '  ' + l; }).join('\n');
    };
    var open = notes.filter(function (n) { return !n.done; }), done = notes.filter(function (n) { return n.done; });
    return '# Body-Nature 笔记导出（' + fmt(Date.now()) + '）\n\n' +
      '> 共 ' + notes.length + ' 条，未处理 ' + open.length + ' 条。把这个文件交给 Claude，它会逐条处理。\n\n' +
      '## 未处理\n\n' + (open.map(line).join('\n\n') || '（无）') + '\n\n' +
      '## 已处理\n\n' + (done.map(line).join('\n\n') || '（无）') + '\n';
  }
  function download() {
    var d = new Date(), name = 'body-nature-notes-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '.md';
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([toMd()], { type: 'text/markdown;charset=utf-8' })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    tip('已导出 ' + name);
  }

  function importMd(md) {
    var NAME_TO_TYPE = {}; TYPES.forEach(function (t) { NAME_TO_TYPE[t[1]] = t[0]; });
    var lines = md.replace(/\r\n?/g, '\n').split('\n'), items = [], curItem = null;
    lines.forEach(function (ln) {
      var m = ln.match(/^- \[( |x|X)\]\s*(.*)$/);
      if (m) {
        if (curItem) items.push(curItem);
        curItem = { done: m[1].toLowerCase() === 'x', head: m[2].trim(), body: [] };
      } else if (/^#{1,6}\s/.test(ln)) {
        if (curItem) { items.push(curItem); curItem = null; }
      } else if (curItem) {
        if (/^\s*→/.test(ln)) return;
        curItem.body.push(ln.replace(/^  /, ''));
      }
    });
    if (curItem) items.push(curItem);
    var existing = {};
    notes.forEach(function (n) { existing[(n.page || '') + '\0' + n.text.trim()] = 1; });
    var added = 0, skipped = 0, newNotes = [];
    items.forEach(function (it) {
      var h = it.head, type = 'other', page = '', created = Date.now();
      var tm = h.match(/\*\*([^*]+)\*\*/);
      if (tm && NAME_TO_TYPE[tm[1].trim()]) { type = NAME_TO_TYPE[tm[1].trim()]; h = h.replace(tm[0], ''); }
      var pm = h.match(/`((?:organs|habits)\/[^`]+\.md)`/);
      if (pm) { page = pm[1]; h = h.replace(/《[^》]*》\s*\(`[^`]+`\)/, ''); }
      var dm = h.match(/(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2})/);
      if (dm) { var ts = Date.parse(dm[1].replace(' ', 'T')); if (!isNaN(ts)) created = ts; h = h.replace(dm[0], ''); }
      h = h.replace(/^[·\s]+|[·\s]+$/g, '').replace(/\s*·\s*/g, ' ').trim();
      var body = it.body.join('\n').trim();
      var text = [h, body].filter(Boolean).join('\n').trim();
      if (!text) return;
      var key = page + '\0' + text;
      if (existing[key]) { skipped++; return; }
      existing[key] = 1;
      newNotes.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), type: type, text: text, page: page, created: created, done: it.done });
      added++;
    });
    if (added) {
      notes = newNotes.concat(notes);
      save(); render();
    }
    tip(added ? ('已导入 ' + added + ' 条笔记' + (skipped ? '（跳过 ' + skipped + ' 条重复）' : '')) : (skipped ? '没有新笔记（' + skipped + ' 条已存在）' : '未识别到可导入的笔记条目'));
  }

  window.BNNotes = { toMd: toMd, importMd: importMd };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
