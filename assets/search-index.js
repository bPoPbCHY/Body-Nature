// 站内全文检索与索引缓存（BM25，供首页搜索与「问 AI」共用）
(function () {
  var root = location.href.split(/[?#]/)[0].replace(/[^\/]*$/, '');
  function abs(u) { return new URL(u, root).href; }

  var IDX = null, idxP = null;
  var STOP = {};
  '的 了 和 是 在 有 也 就 都 而 及 与 或 一 个 这 那 吗 呢 啊 吧 我 你 他 她 它 们 怎 么 什 么 如 何 为 什 要 会 能 可 以 该 不 没'.split(' ').forEach(function (w) { STOP[w] = 1; });

  function docs() {
    var out = [];
    (window.ORGANS || []).forEach(function (o) { out.push({ id: o.id, title: o.name, en: o.en, path: o.path, kind: 'organ', sys: o.sys, icon: o.icon }); });
    (window.HABITS || []).forEach(function (h) { out.push({ id: h.id, title: h.name, en: h.en, path: h.path, kind: h.kind || 'bad', icon: h.icon }); });
    return out;
  }

  function clean(md) {
    return md.replace(/<figure[\s\S]*?<\/figure>/g, ' ').replace(/<details>[\s\S]*?<\/details>/g, ' ').replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/<[^>]+>/g, ' ').replace(/^\*图[：:].*$/gm, '').replace(/^\*照片[：:].*$/gm, '')
      .replace(/\[\d+\]/g, '').replace(/[*_`>|]/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  }

  function toks(s) {
    s = String(s || '').toLowerCase();
    var t = [], m, re = /[a-z0-9]+|[\u4e00-\u9fff]+/g;
    while ((m = re.exec(s))) {
      var w = m[0];
      if (/^[a-z0-9]/.test(w)) { if (w.length > 1) t.push(w); continue; }
      for (var i = 0; i < w.length; i++) { t.push(w[i]); if (i + 1 < w.length) t.push(w.substr(i, 2)); }
    }
    return t;
  }

  function finishIndex(chunks) {
    var df = {}, N = chunks.length, total = 0;
    chunks.forEach(function (c) {
      var tf = {}, ts = toks(c.doc.title + ' ' + c.doc.title + ' ' + c.doc.en + ' ' + c.sec + ' ' + c.text);
      ts.forEach(function (t) { if (!STOP[t]) tf[t] = (tf[t] || 0) + 1; });
      c.tf = tf; c.len = ts.length; total += ts.length;
      Object.keys(tf).forEach(function (t) { df[t] = (df[t] || 0) + 1; });
    });
    IDX = { chunks: chunks, df: df, N: N, avg: total / Math.max(1, N) };
    return IDX;
  }

  function buildIndex(onProgress) {
    if (IDX) return Promise.resolve(IDX);
    if (idxP) return idxP;
    var list = docs();
    var cacheKey = 'bn-idx-v1:' + list.length;
    try {
      var raw = sessionStorage.getItem(cacheKey);
      if (raw) {
        var cached = JSON.parse(raw);
        if (Array.isArray(cached) && cached.length) {
          var chunks0 = [];
          cached.forEach(function (r) {
            var d = list[r.di];
            if (d) chunks0.push({ doc: d, sec: r.sec, text: r.text });
          });
          if (chunks0.length) {
            if (onProgress) onProgress(list.length, list.length);
            idxP = Promise.resolve(finishIndex(chunks0));
            return idxP;
          }
        }
      }
    } catch (e) {}

    var chunks = [], compact = [], done = 0;
    idxP = Promise.all(list.map(function (d, di) {
      return fetch(abs(d.path)).then(function (r) { return r.ok ? r.text() : ''; }).catch(function () { return ''; }).then(function (md) {
        done++; if (onProgress) onProgress(done, list.length);
        if (!md) return;
        var parts = md.split(/\n(?=## )/);
        parts.forEach(function (part, pi) {
          var m = part.match(/^## (.*)/);
          var sec = pi === 0 ? '概述' : (m ? m[1].replace(/\[\d+\]/g, '').trim() : '正文');
          if (/^(参考资料|更新记录)$/.test(sec)) return;
          var body = clean(pi === 0 ? part.replace(/^# .*$/m, '') : part.replace(/^## .*$/m, ''));
          if (body.length < 20) return;
          for (var i = 0; i < body.length; i += 450) {
            var text = body.slice(i, i + 520);
            chunks.push({ doc: d, sec: sec, text: text });
            compact.push({ di: di, sec: sec, text: text });
          }
        });
      });
    })).then(function () {
      try { sessionStorage.setItem(cacheKey, JSON.stringify(compact)); } catch (e) {}
      return finishIndex(chunks);
    });
    return idxP;
  }

  function expand(q) {
    var extra = [], A = window.ALIASES || {}, byId = {};
    docs().forEach(function (d) { byId[d.id] = d; });
    Object.keys(A).forEach(function (id) {
      A[id].split(/\s+/).forEach(function (w) {
        if (w.length >= 2 && /[\u4e00-\u9fff]/.test(w) && q.indexOf(w) >= 0 && byId[id]) extra.push(byId[id].title);
      });
    });
    docs().forEach(function (d) { if (q.indexOf(d.title) >= 0) extra.push(d.title); });
    return q + ' ' + extra.join(' ');
  }

  function scoreChunks(q, curPage, useCur) {
    var qt = toks(expand(q)).filter(function (t) { return !STOP[t]; }), I = IDX, k1 = 1.2, b = 0.75;
    if (!qt.length) return [];
    return I.chunks.map(function (c) {
      var s = 0;
      qt.forEach(function (t) {
        var f = c.tf[t]; if (!f) return;
        var idf = Math.log(1 + (I.N - I.df[t] + 0.5) / (I.df[t] + 0.5));
        s += idf * f * (k1 + 1) / (f + k1 * (1 - b + b * c.len / I.avg)) * (t.length > 1 ? 1.6 : 1);
      });
      if (useCur && curPage && c.doc.path === curPage) s *= 1.35;
      return { c: c, s: s };
    }).filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s; });
  }

  function retrieve(q, k, curPage, useCur) {
    var scored = scoreChunks(q, curPage, useCur);
    var per = {}, out = [];
    for (var i = 0; i < scored.length && out.length < k; i++) {
      var p = scored[i].c.doc.path;
      if ((per[p] = (per[p] || 0) + 1) > 2) continue;
      out.push(scored[i].c);
    }
    return out;
  }

  function makeSnippet(text, q) {
    var cleanQ = String(q || '').trim().toLowerCase();
    var idx = cleanQ ? text.toLowerCase().indexOf(cleanQ) : -1;
    if (idx < 0) {
      var terms = toks(cleanQ).filter(function (t) { return !STOP[t]; }).sort(function (a, b) { return b.length - a.length; });
      for (var i = 0; i < terms.length; i++) {
        idx = text.toLowerCase().indexOf(terms[i]);
        if (idx >= 0) break;
      }
    }
    var start = Math.max(0, (idx >= 0 ? idx : 0) - 22);
    var end = Math.min(text.length, start + 92);
    return (start > 0 ? '…' : '') + text.slice(start, end).replace(/\n+/g, ' ') + (end < text.length ? '…' : '');
  }

  function searchDocs(q, limit) {
    return buildIndex().then(function () {
      var scored = scoreChunks(q, null, false);
      var seen = {}, out = [], max = limit || 8;
      for (var i = 0; i < scored.length && out.length < max; i++) {
        var c = scored[i].c;
        if (seen[c.doc.path]) continue;
        seen[c.doc.path] = 1;
        out.push({ doc: c.doc, sec: c.sec, snippet: makeSnippet(c.text, q), score: scored[i].s });
      }
      return out;
    });
  }

  window.BNSearch = {
    docs: docs,
    clean: clean,
    toks: toks,
    expand: expand,
    buildIndex: buildIndex,
    retrieve: retrieve,
    searchDocs: searchDocs,
    getIndex: function () { return IDX; }
  };
})();
