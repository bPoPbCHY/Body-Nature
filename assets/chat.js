// 问 AI：基于本知识库的本地 RAG 对话。
// - 检索：在浏览器里把所有 md 切成小段，用 BM25（中文按字和二字词切分）+ 同义词扩展找最相关的几段；不需要额外的向量模型。
// - 生成：调用本机的 Ollama（默认 http://localhost:11434）或 OpenAI 兼容接口（如 LM Studio http://localhost:1234）。
// - 历史：保存在本浏览器 localStorage，不上传到任何地方。
(function () {
  var LS_SET = 'bn-ai-settings', LS_CHATS = 'bn-ai-chats', LS_CUR = 'bn-ai-current';
  var DEF = { api: 'ollama', base: 'http://localhost:11434', model: 'qwen3.8-27b-uncensored', topk: 6, think: false, temperature: 0.3 };
  var set = Object.assign({}, DEF, load(LS_SET, {}));
  var chats = load(LS_CHATS, []), curId = localStorage.getItem(LS_CUR), busy = null;
  var root = location.href.split(/[?#]/)[0].replace(/[^\/]*$/, '');
  var curPage = new URLSearchParams(location.search).get('p') || '';

  function load(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  function save() { localStorage.setItem(LS_CHATS, JSON.stringify(chats)); localStorage.setItem(LS_CUR, curId || ''); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function abs(u) { return new URL(u, root).href; }
  function viewUrl(p) { return abs('viewer.html?p=' + encodeURIComponent(p)); }
  function need(src, test) { return test() ? Promise.resolve() : new Promise(function (ok, no) { var s = document.createElement('script'); s.src = abs(src); s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }

  // ---------- 检索 ----------
  var IDX = null, idxP = null;
  function docs() {
    var out = [];
    (window.ORGANS || []).forEach(function (o) { out.push({ id: o.id, title: o.name, en: o.en, path: o.path }); });
    (window.HABITS || []).forEach(function (h) { out.push({ id: h.id, title: h.name, en: h.en, path: h.path }); });
    return out;
  }
  function clean(md) {
    return md.replace(/<figure[\s\S]*?<\/figure>/g, ' ').replace(/<details>[\s\S]*?<\/details>/g, ' ').replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/<[^>]+>/g, ' ').replace(/^\*图[：:].*$/gm, '').replace(/^\*照片[：:].*$/gm, '')
      .replace(/\[\d+\]/g, '').replace(/[*_`>|]/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  }
  function toks(s) {
    s = s.toLowerCase(); var t = [], m, re = /[a-z0-9]+|[一-鿿]+/g;
    while ((m = re.exec(s))) {
      var w = m[0];
      if (/^[a-z0-9]/.test(w)) { if (w.length > 1) t.push(w); continue; }
      for (var i = 0; i < w.length; i++) { t.push(w[i]); if (i + 1 < w.length) t.push(w.substr(i, 2)); }
    }
    return t;
  }
  var STOP = {}; '的 了 和 是 在 有 也 就 都 而 及 与 或 一 个 这 那 吗 呢 啊 吧 我 你 他 她 它 们 怎 么 什 么 如 何 为 什 要 会 能 可 以 该 不 没'.split(' ').forEach(function (w) { STOP[w] = 1; });
  function buildIndex(onProgress) {
    if (idxP) return idxP;
    var list = docs(), chunks = [], done = 0;
    idxP = Promise.all(list.map(function (d) {
      return fetch(abs(d.path)).then(function (r) { return r.ok ? r.text() : ''; }).catch(function () { return ''; }).then(function (md) {
        done++; if (onProgress) onProgress(done, list.length);
        if (!md) return;
        var parts = md.split(/\n(?=## )/);
        parts.forEach(function (part, pi) {
          var sec = pi === 0 ? '概述' : part.match(/^## (.*)/)[1].replace(/\[\d+\]/g, '').trim();
          if (/^(参考资料|更新记录)$/.test(sec)) return;
          var body = clean(pi === 0 ? part.replace(/^# .*$/m, '') : part.replace(/^## .*$/m, ''));
          if (body.length < 20) return;
          // 长段落再切小，每段约 500 字，带一点重叠
          for (var i = 0; i < body.length; i += 450) {
            var text = body.slice(i, i + 520);
            chunks.push({ doc: d, sec: sec, text: text });
          }
        });
      });
    })).then(function () {
      var df = {}, N = chunks.length, total = 0;
      chunks.forEach(function (c) {
        var tf = {}, ts = toks(c.doc.title + ' ' + c.doc.title + ' ' + c.doc.en + ' ' + c.sec + ' ' + c.text);
        ts.forEach(function (t) { if (!STOP[t]) tf[t] = (tf[t] || 0) + 1; });
        c.tf = tf; c.len = ts.length; total += ts.length;
        Object.keys(tf).forEach(function (t) { df[t] = (df[t] || 0) + 1; });
      });
      IDX = { chunks: chunks, df: df, N: N, avg: total / Math.max(1, N) };
      return IDX;
    });
    return idxP;
  }
  function expand(q) {
    // 用 search.js 里的俗称/同义词：命中某个词，就把那篇文章的正式名称加进查询
    var extra = [], A = window.ALIASES || {}, byId = {};
    docs().forEach(function (d) { byId[d.id] = d; });
    Object.keys(A).forEach(function (id) {
      A[id].split(/\s+/).forEach(function (w) { if (w.length >= 2 && /[一-鿿]/.test(w) && q.indexOf(w) >= 0 && byId[id]) extra.push(byId[id].title); });
    });
    docs().forEach(function (d) { if (q.indexOf(d.title) >= 0) extra.push(d.title); });
    return q + ' ' + extra.join(' ');
  }
  function retrieve(q, k) {
    var qt = toks(expand(q)).filter(function (t) { return !STOP[t]; }), I = IDX, k1 = 1.2, b = 0.75;
    var scored = I.chunks.map(function (c) {
      var s = 0;
      qt.forEach(function (t) {
        var f = c.tf[t]; if (!f) return;
        var idf = Math.log(1 + (I.N - I.df[t] + 0.5) / (I.df[t] + 0.5));
        s += idf * f * (k1 + 1) / (f + k1 * (1 - b + b * c.len / I.avg)) * (t.length > 1 ? 1.6 : 1);
      });
      if (useCur() && c.doc.path === curPage) s *= 1.35;
      return { c: c, s: s };
    }).filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s; });
    // 同一篇文章最多取 2 段，让来源更多样
    var per = {}, out = [];
    for (var i = 0; i < scored.length && out.length < k; i++) {
      var p = scored[i].c.doc.path; if ((per[p] = (per[p] || 0) + 1) > 2) continue; out.push(scored[i].c);
    }
    return out;
  }

  // ---------- 模型接口 ----------
  function sysPrompt() {
    return '你是「Body-Nature 人体器官知识库」的健康科普助手。\n' +
      '规则：\n1. 优先依据用户消息里【资料】中的内容回答，用到哪段就在句末标注对应编号，如 [1] 或 [2][3]。\n' +
      '2. 资料里没有的内容，要明确说“知识库里没有写到”，可以补充一般常识，但要标明这是常识、不确定的地方要说不确定，不要编造数据和文献。\n' +
      '3. 用简体中文，条理清楚，先给结论再给要点，篇幅适中。\n' +
      '4. 你提供的是科普信息，不能替代医生诊断和治疗；涉及症状、用药、疾病时提醒必要时就医。遇到胸痛、呼吸困难、口角歪斜/一侧无力、大出血、意识不清等急症表现，先建议立即拨打 120。';
  }
  function buildMessages(chat, q, ctx) {
    var msgs = [{ role: 'system', content: sysPrompt() }];
    chat.messages.slice(-8).forEach(function (m) { if (m.role === 'user' || (m.role === 'assistant' && m.content)) msgs.push({ role: m.role, content: m.content }); });
    var block = ctx.map(function (c, i) { return '[' + (i + 1) + ']《' + c.doc.title + '》· ' + c.sec + '\n' + c.text; }).join('\n\n');
    msgs.push({ role: 'user', content: (ctx.length ? '【资料】\n' + block + '\n\n' : '【资料】（没有检索到相关内容）\n\n') + '【问题】' + q });
    return msgs;
  }
  function url(p) { return set.base.replace(/\/+$/, '') + p; }
  function listModels() {
    var p = set.api === 'ollama' ? fetch(url('/api/tags')).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (j) { return (j.models || []).map(function (m) { return m.name; }); })
      : fetch(url('/v1/models')).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (j) { return (j.data || []).map(function (m) { return m.id; }); });
    return p;
  }
  var noThink = {};
  function stream(messages, onDelta, signal) {
    var isO = set.api === 'ollama';
    var body = isO ? { model: set.model, messages: messages, stream: true, options: { temperature: +set.temperature } }
      : { model: set.model, messages: messages, stream: true, temperature: +set.temperature };
    // Qwen3 等模型在 Ollama 里默认会先“思考”很久（不显示），所以关掉思考时要明确传 think:false
    if (isO) body.think = !!set.think;
    if (isO && noThink[set.model]) delete body.think;
    return fetch(url(isO ? '/api/chat' : '/v1/chat/completions'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: signal })
      .then(function (r) {
        if (!r.ok && isO && 'think' in body && r.status === 400) return r.text().then(function (t) {
          if (!/think/i.test(t)) { var e = new Error(t); e.status = 400; throw e; }
          noThink[set.model] = 1; return stream(messages, onDelta, signal);   // 模型不支持 think 参数，去掉重试
        });
        if (!r.ok) return r.text().then(function (t) { var e = new Error(t || ('HTTP ' + r.status)); e.status = r.status; throw e; });
        var rd = r.body.getReader(), dec = new TextDecoder(), buf = '';
        function pump() {
          return rd.read().then(function (x) {
            if (x.done) return;
            buf += dec.decode(x.value, { stream: true });
            var lines = buf.split('\n'); buf = lines.pop();
            lines.forEach(function (ln) {
              ln = ln.trim(); if (!ln) return;
              if (!isO) { if (ln.indexOf('data:') !== 0) return; ln = ln.slice(5).trim(); if (ln === '[DONE]') return; }
              try {
                var j = JSON.parse(ln);
                if (j.error) throw new Error(typeof j.error === 'string' ? j.error : (j.error.message || 'error'));
                if (isO) onDelta((j.message && j.message.content) || '', (j.message && j.message.thinking) || '', j.done ? j : null);
                else { var d = (j.choices && j.choices[0] && j.choices[0].delta) || {}; onDelta(d.content || '', d.reasoning_content || d.reasoning || ''); }
              } catch (e) { if (e.message && !/JSON/.test(e.message)) throw e; }
            });
            return pump();
          });
        }
        return pump();
      });
  }

  // ---------- 界面 ----------
  var I = {
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/></svg>',
    hist: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    stop: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>'
  };
  var el, $ = function (s) { return el.querySelector(s); };
  function mount() {
    var bar = document.querySelector('.topbar'); if (!bar) return;
    var btn = document.createElement('button'); btn.className = 'aibtn'; btn.id = 'aibtn'; btn.title = '问 AI（基于本知识库）';
    btn.innerHTML = I.spark + '<span>问 AI</span>';
    var theme = document.getElementById('theme'); bar.insertBefore(btn, theme);
    el = document.createElement('div'); el.setAttribute('role','dialog'); el.setAttribute('aria-label','问 AI'); el.id = 'ai';
    el.innerHTML =
      '<div class="ai-head"><div class="t"><b>问 AI · 人体知识库</b><small id="ai-stat"><span class="dot"></span>' + esc(set.model) + '</small></div>' +
      '<button class="ai-iconbtn" id="ai-new" title="新对话">' + I.plus + '</button>' +
      '<button class="ai-iconbtn" id="ai-hist" title="历史对话">' + I.hist + '</button>' +
      '<button class="ai-iconbtn" id="ai-gear" title="设置">' + I.gear + '</button>' +
      '<button class="ai-iconbtn" id="ai-close" title="关闭">' + I.close + '</button></div>' +
      '<div class="ai-body" id="ai-body">' +
      '<div class="ai-view on" id="ai-chat"></div>' +
      '<div class="ai-view ai-list" id="ai-list"></div>' +
      '<div class="ai-view ai-set" id="ai-set"></div></div>' +
      '<div class="ai-foot" id="ai-foot">' +
      (curPage ? '<div class="ai-ctx"><label><input type="checkbox" id="ai-cur" checked>优先参考当前这篇文章</label></div>' : '') +
      '<div class="ai-input"><textarea id="ai-q" rows="1" placeholder="问点什么，比如：久坐对腰有什么影响？"></textarea><button class="ai-send" id="ai-send" title="发送（Enter）">' + I.send + '</button></div>' +
      '<div class="ai-note">回答由你本机的模型生成，仅供科普参考，不能替代医生诊断</div></div>';
    document.body.appendChild(el);
    var shade = document.createElement('div'); shade.id = 'ai-shade'; document.body.appendChild(shade);
    btn.onclick = toggle; shade.onclick = toggle; $('#ai-close').onclick = toggle;
    $('#ai-new').onclick = function () { curId = null; save(); view('chat'); renderChat(); $('#ai-q').focus(); };
    $('#ai-hist').onclick = function () { view($('#ai-list').classList.contains('on') ? 'chat' : 'list'); };
    $('#ai-gear').onclick = function () { view($('#ai-set').classList.contains('on') ? 'chat' : 'set'); };
    var ta = $('#ai-q');
    ta.addEventListener('input', function () { ta.style.height = 'auto'; ta.style.height = Math.min(160, ta.scrollHeight) + 'px'; });
    ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } });
    $('#ai-send').onclick = function () { busy ? busy.abort() : send(); };
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && el.classList.contains('open')) toggle(); });
    if (location.hash === '#ai') toggle();
  }
  function useCur() { var c = el && el.querySelector('#ai-cur'); return !!(c && c.checked); }
  function toggle() {
    var open = el.classList.toggle('open');
    if (open) { var nb = document.getElementById('nb'); if (nb && nb.classList.contains('open')) document.getElementById('nbbtn').click(); renderChat(); ping(); buildIndex(); setTimeout(function () { $('#ai-q').focus(); }, 250); }
  }
  function view(v) {
    ['chat', 'list', 'set'].forEach(function (x) { $('#ai-' + x).classList.toggle('on', x === v); });
    $('#ai-hist').classList.toggle('on', v === 'list'); $('#ai-gear').classList.toggle('on', v === 'set');
    $('#ai-foot').style.display = v === 'chat' ? '' : 'none';
    if (v === 'list') renderList(); if (v === 'set') renderSet();
  }
  function status(ok, text) {
    $('#ai-stat').innerHTML = '<span class="dot ' + (ok === true ? 'ok' : ok === false ? 'bad' : '') + '"></span>' + esc(text);
  }
  function ping() {
    status(null, set.model + ' · 连接中…');
    return listModels().then(function (ms) {
      var has = ms.indexOf(set.model) >= 0 || ms.some(function (m) { return m.replace(/:latest$/, '') === set.model; });
      status(has, set.model + (has ? ' · 已连接' : ' · 已连接，但没找到这个模型'));
      return ms;
    }).catch(function () { status(false, set.model + ' · 未连接'); return null; });
  }
  function cur() { return chats.find(function (c) { return c.id === curId; }); }
  function fmtTime(t) { var d = new Date(t); return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }

  function renderBot(m) {
    var html = '';
    if (m.thinking) html += '<details class="ai-think"><summary>思考过程</summary><div>' + esc(m.thinking) + '</div></details>';
    var txt = m.content || '';
    var body = window.marked ? marked.parse(txt) : esc(txt).replace(/\n/g, '<br>');
    body = body.replace(/\[(\d{1,2})\]/g, function (all, n) {
      var s = (m.sources || [])[+n - 1]; if (!s) return all;
      return '<a class="cite" href="' + viewUrl(s.path) + '" title="《' + esc(s.title) + '》· ' + esc(s.sec) + '">' + n + '</a>';
    });
    if (body || !m.error) html += '<div class="bubble">' + (body || '<span class="ai-typing"><span></span><span></span><span></span></span><small class="ai-wait">' + esc(m._wait || '') + '</small>') + '</div>';
    if (m.stat && m.content) html += '<div class="ai-stat">' + esc(m.stat) + '</div>';
    if (m.error) html += '<div class="ai-err" ' + (body ? 'style="margin-top:8px"' : '') + '>' + m.error + '</div>';
    if (m.sources && m.sources.length && m.content) {
      var seen = {};
      html += '<div class="ai-src">' + m.sources.map(function (s, i) {
        return '<a href="' + viewUrl(s.path) + '" title="' + esc(s.sec) + '"><b>' + (i + 1) + '</b>' + esc(s.title) + ' · ' + esc(s.sec) + '</a>';
      }).join('') + '</div>';
    }
    return html;
  }
  function renderChat() {
    var c = cur(), box = $('#ai-chat');
    if (!c || !c.messages.length) {
      var sug = curPage ? ['用三句话总结这篇文章的重点', '这篇里哪些建议最值得先做？', '什么情况下需要去看医生？'] : ['久坐对身体有哪些伤害？怎么改？', '早餐吃鸡蛋和蓝莓真的有用吗？', '打呼噜严重要看什么科？', '圆肩驼背怎么自测和矫正？'];
      box.innerHTML = '<div class="ai-welcome"><h3>你好，我会根据这个知识库来回答</h3>从 ' + docs().length + ' 篇文章里找出最相关的段落，交给你本机的模型 <b>' + esc(set.model) + '</b> 回答，并标出出处。对话只保存在这个浏览器里。' +
        '<div class="ai-sugg">' + sug.map(function (s) { return '<button>' + esc(s) + '</button>'; }).join('') + '</div></div>';
      box.querySelectorAll('.ai-sugg button').forEach(function (b) { b.onclick = function () { $('#ai-q').value = b.textContent; send(); }; });
      return;
    }
    box.innerHTML = c.messages.map(function (m, i) {
      return m.role === 'user' ? '<div class="ai-msg user"><div class="bubble">' + esc(m.content) + '</div></div>' : '<div class="ai-msg bot" data-i="' + i + '">' + renderBot(m) + '</div>';
    }).join('');
    scrollEnd();
  }
  function scrollEnd() { var b = $('#ai-body'); b.scrollTop = b.scrollHeight; }
  function renderList() {
    var box = $('#ai-list');
    if (!chats.length) { box.innerHTML = '<p class="ai-welcome">还没有历史对话。</p>'; return; }
    box.innerHTML = '<p class="ai-welcome" style="margin:0 2px 10px">共 ' + chats.length + ' 个对话，保存在本浏览器里</p>' + chats.slice().sort(function (a, b) { return b.updated - a.updated; }).map(function (c) {
      return '<div class="item' + (c.id === curId ? ' cur' : '') + '" data-id="' + c.id + '"><div class="x"><b>' + esc(c.title) + '</b><small>' + fmtTime(c.updated) + ' · ' + c.messages.filter(function (m) { return m.role === 'user'; }).length + ' 个问题</small></div><button class="del" title="删除">' + I.trash + '</button></div>';
    }).join('');
    box.querySelectorAll('.item').forEach(function (it) {
      it.onclick = function (e) {
        var id = it.dataset.id;
        if (e.target.closest('.del')) { if (!confirmDel(it)) return; chats = chats.filter(function (c) { return c.id !== id; }); if (curId === id) curId = null; save(); renderList(); return; }
        curId = id; save(); view('chat'); renderChat();
      };
    });
  }
  function confirmDel(it) {
    // 不弹浏览器对话框：第一次点变成“确认删除”，再点一次才删
    var b = it.querySelector('.del');
    if (b.dataset.sure) return true;
    b.dataset.sure = 1; b.style.width = 'auto'; b.style.padding = '0 8px'; b.style.color = 'var(--bad)'; b.textContent = '确认删除';
    setTimeout(function () { if (b.isConnected) { delete b.dataset.sure; b.removeAttribute('style'); b.innerHTML = I.trash; } }, 3000);
    return false;
  }
  function renderSet() {
    var box = $('#ai-set');
    box.innerHTML =
      '<label>接口类型</label><select id="s-api"><option value="ollama">Ollama</option><option value="openai">OpenAI 兼容（LM Studio、llama.cpp server 等）</option></select>' +
      '<label>地址</label><input id="s-base" value="' + esc(set.base) + '"><div class="hint">Ollama 默认 http://localhost:11434；LM Studio 默认 http://localhost:1234</div>' +
      '<label>模型</label><div class="row"><input id="s-model" list="s-models" value="' + esc(set.model) + '"><datalist id="s-models"></datalist></div><div class="hint" id="s-mhint">点“测试连接”可以列出本机已有的模型</div>' +
      '<label>检索段落数</label><input id="s-topk" type="number" min="2" max="12" value="' + set.topk + '"><div class="hint">每次从知识库里取几段给模型参考，越多越全面但越慢</div>' +
      '<label>温度</label><input id="s-temp" type="number" min="0" max="1.5" step="0.1" value="' + set.temperature + '">' +
      '<label style="display:flex;align-items:center;gap:8px;font-weight:500"><input type="checkbox" id="s-think" style="width:auto"' + (set.think ? ' checked' : '') + '>让模型先“思考”再回答（明显更慢；关闭时会让 Qwen3 等模型跳过思考）</label>' +
      '<div class="btns"><button class="ai-btn primary" id="s-save">保存</button><button class="ai-btn" id="s-test">测试连接</button><button class="ai-btn" id="s-reset">恢复默认</button></div>' +
      '<div class="status" id="s-status"></div>' +
      '<div class="hint" style="margin-top:16px">知识库索引：<span id="s-idx">' + (IDX ? IDX.chunks.length + ' 段（来自 ' + docs().length + ' 篇文章）' : '尚未建立，首次提问时自动建立') + '</span></div>';
    $('#s-api').value = set.api;
    $('#s-api').onchange = function () { var v = this.value; $('#s-base').value = v === 'ollama' ? 'http://localhost:11434' : 'http://localhost:1234'; };
    function read() { set.api = $('#s-api').value; set.base = $('#s-base').value.trim(); set.model = $('#s-model').value.trim(); set.topk = Math.max(2, Math.min(12, +$('#s-topk').value || 6)); set.temperature = +$('#s-temp').value || 0; set.think = $('#s-think').checked; }
    $('#s-save').onclick = function () { read(); localStorage.setItem(LS_SET, JSON.stringify(set)); $('#s-status').textContent = '已保存'; ping(); };
    $('#s-reset').onclick = function () { set = Object.assign({}, DEF); localStorage.removeItem(LS_SET); renderSet(); ping(); };
    $('#s-test').onclick = function () {
      read(); $('#s-status').textContent = '连接中…';
      listModels().then(function (ms) {
        $('#s-models').innerHTML = ms.map(function (m) { return '<option value="' + esc(m) + '">'; }).join('');
        var has = ms.some(function (m) { return m === set.model || m.replace(/:latest$/, '') === set.model; });
        $('#s-status').innerHTML = '✅ 已连接，本机有 ' + ms.length + ' 个模型' + (has ? '，找到了 <b>' + esc(set.model) + '</b>' : '，<b style="color:var(--bad)">但没有 ' + esc(set.model) + '</b>。可在“模型”框里选一个：<br>' + ms.map(esc).join('<br>'));
      }).catch(function (e) { $('#s-status').innerHTML = connHelp(e); });
    };
  }
  function connHelp(e) {
    var isO = set.api === 'ollama';
    return '<div class="ai-err"><b>连不上 ' + esc(set.base) + '</b>（' + esc(e && e.message || e) + '）<br>' +
      (isO ? '1. 确认 Ollama 已经打开（终端运行 <code>ollama serve</code>，或打开 Ollama 应用）。<br>2. 用 <code>http://localhost:8000</code> 这类本地地址打开本网站（不要直接双击 html 文件）。<br>3. 如果网站不是从 localhost 打开的，需要允许跨域：<code>OLLAMA_ORIGINS="*" ollama serve</code>，Mac 应用版运行 <code>launchctl setenv OLLAMA_ORIGINS "*"</code> 后重启 Ollama。'
        : '1. 确认 LM Studio 已经启动本地服务器（Developer → Start Server）。<br>2. 在服务器设置里打开 “Enable CORS”。') + '</div>';
  }
  function newChat(q) {
    var c = { id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), title: q.slice(0, 24), created: Date.now(), updated: Date.now(), messages: [] };
    chats.push(c); curId = c.id; return c;
  }
  function send() {
    var ta = $('#ai-q'), q = ta.value.trim(); if (!q || busy) return;
    ta.value = ''; ta.style.height = 'auto';
    var c = cur() || newChat(q);
    var history = { messages: c.messages.slice() };
    c.messages.push({ role: 'user', content: q });
    var bot = { role: 'assistant', content: '', thinking: '', sources: [] }; c.messages.push(bot);
    c.updated = Date.now(); save(); renderChat();
    var node = function () { return $('#ai-chat .ai-msg.bot[data-i="' + (c.messages.length - 1) + '"]'); };
    busy = new AbortController(); $('#ai-send').innerHTML = I.stop; $('#ai-send').title = '停止';
    var raw = '', t0 = 0, tick = 0;
    need('assets/vendor/marked.umd.js', function () { return !!window.marked; }).catch(function () {})
      .then(function () { return buildIndex(); })
      .then(function () {
        var ctx = retrieve(q, set.topk);
        bot.sources = ctx.map(function (x) { return { title: x.doc.title, path: x.doc.path, sec: x.sec }; });
        var t1 = Date.now(), seenThink = false;
        tick = setInterval(function () {
          if (bot.content) return;
          var sec = Math.round((Date.now() - t1) / 1000);
          bot._wait = (seenThink && !set.think ? '模型思考中' : '模型正在阅读 ' + ctx.length + ' 段资料') + ' · ' + sec + ' 秒';
          var n = node(); if (n) { var w = n.querySelector('.ai-wait'); if (w) w.textContent = bot._wait; }
        }, 500);
        return stream(buildMessages(history, q, ctx), function (d, th, fin) {
          if (fin && fin.eval_count) {
            var pe = (fin.prompt_eval_duration || 0) / 1e9, ev = (fin.eval_duration || 0) / 1e9;
            bot.stat = '用时 ' + ((Date.now() - t1) / 1000).toFixed(1) + ' 秒 · 读资料 ' + (fin.prompt_eval_count || 0) + ' tokens / ' + pe.toFixed(1) + ' 秒 · 生成 ' + (ev ? (fin.eval_count / ev).toFixed(1) : '?') + ' tokens/秒';
          }
          if (th) seenThink = true;
          raw += d; if (th) bot.thinking += th;
          // 有的模型把思考过程放在 <think>…</think> 里
          var m = raw.match(/^\s*<think>([\s\S]*?)(<\/think>|$)/);
          if (m) { bot.thinking = m[1]; bot.content = m[2] ? raw.slice(m[0].length).trimStart() : ''; } else bot.content = raw;
          var now = Date.now(); if (now - t0 > 60) { t0 = now; var n = node(); if (n) { n.innerHTML = renderBot(bot); scrollEnd(); } }
        }, busy.signal);
      })
      .catch(function (e) {
        if (e.name === 'AbortError') { bot.content += bot.content ? '\n\n*（已停止）*' : '*（已停止）*'; return; }
        if (e.status === 404 || /not found/i.test(e.message)) bot.error = '<b>找不到模型 ' + esc(set.model) + '</b><br>在终端运行 <code>ollama list</code> 看看本机模型的准确名字，然后点右上角齿轮改一下；或者运行 <code>ollama pull 模型名</code> 下载。';
        else if (e instanceof TypeError) bot.error = connHelp(e).replace(/^<div class="ai-err">|<\/div>$/g, '');
        else bot.error = '<b>出错了</b>：' + esc(e.message || e);
      })
      .then(function () {
        clearInterval(tick); delete bot._wait;
        if (!set.think) delete bot.thinking;
        busy = null; $('#ai-send').innerHTML = I.send; $('#ai-send').title = '发送（Enter）';
        c.updated = Date.now(); save();
        var n = node(); if (n) n.innerHTML = renderBot(bot); scrollEnd();
        if (bot.error) status(false, set.model + ' · 未连接'); else if (bot.content) status(true, set.model + ' · 已连接');
      });
  }
  window.BNChat = { retrieve: function (q, k) { return buildIndex().then(function () { return retrieve(q, k || 6); }); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
