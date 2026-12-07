// 共享的人体图绘制函数：首页和配图生成脚本都使用它。
// 依赖 window.ORGANS / SYSTEMS / MUSCLES / ICONS。
(function () {
  var NS = "http://www.w3.org/2000/svg";
  var MM2PX = 96 / 25.4;
  var W = 1365, H = 2048;

  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function color(o) { return (window.SYSTEMS[o.sys] || {}).color || "#888"; }

  // 返回某器官在某一视图下的肌肉蒙版
  function musclesFor(o, view) {
    if (!o.muscles) return [];
    return window.MUSCLES.filter(function (m) { return m.view === view && o.muscles.indexOf(m.group) >= 0; });
  }

  // 绘制人体。opts: {view, base (图片目录前缀), only (只画某个器官 id), onOrgan(o, node)}
  function draw(svg, opts) {
    var view = opts.view || "front";
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var defs = el("defs", {}, svg);
    var f = el("filter", { id: "glow", x: "-50%", y: "-50%", width: "200%", height: "200%" }, defs);
    el("feGaussianBlur", { stdDeviation: "10", result: "b" }, f);
    var mg = el("feMerge", {}, f);
    el("feMergeNode", { in: "b" }, mg); el("feMergeNode", { in: "SourceGraphic" }, mg);

    var img = el("image", { href: (opts.base || "") + "assets/body/" + view + ".webp", x: 0, y: 0, width: W, height: H, "class": "bn-body" }, svg);
    var muscleLayer = el("g", { "class": "bn-muscles", transform: "scale(" + MM2PX + ")" }, svg);
    var spotLayer = el("g", { "class": "bn-spots" }, svg);
    var nodes = {};

    window.ORGANS.forEach(function (o) {
      if (opts.only && [].concat(opts.only).indexOf(o.id) < 0) return;
      var c = color(o);
      var g = el("g", { "class": "bn-organ bn-" + o.layer, "data-id": o.id }, null);
      var any = false;
      var mg2 = el("g", { "class": "bn-organ bn-" + o.layer, "data-id": o.id }, muscleLayer);
      musclesFor(o, view).forEach(function (m) {
        var p = el("path", { d: m.d, fill: c, "class": "bn-muscle" }, mg2);
        if (m.o[0] || m.o[1]) p.setAttribute("transform", "translate(" + m.o[0] / MM2PX + " " + m.o[1] / MM2PX + ")");
        any = true;
      });
      if (o.view === view || opts.only) {
        (o.spots || []).forEach(function (s) {
          if (o.layer === "internal") {
            el("circle", { cx: s[0], cy: s[1], r: s[2], fill: c, "fill-opacity": 0.22, stroke: c, "stroke-width": 3, "class": "bn-spot" }, g);
            var size = Math.max(s[2] * 1.3, 30);
            var ic = el("svg", { x: s[0] - size / 2, y: s[1] - size / 2, width: size, height: size, viewBox: "0 0 48 48", color: c, "class": "bn-icon" }, g);
            ic.innerHTML = (window.ICONS || {})[o.icon] || "";
          } else {
            el("circle", { cx: s[0], cy: s[1], r: s[2], fill: c, "fill-opacity": 0.28, stroke: c, "stroke-width": 3, "stroke-dasharray": "8 5", "class": "bn-spot" }, g);
          }
          any = true;
        });
      }
      if (g.childNodes.length) spotLayer.appendChild(g);
      if (any) {
        nodes[o.id] = [mg2, g];
        if (opts.onOrgan) { opts.onOrgan(o, mg2); opts.onOrgan(o, g); }
      }
    });
    return { nodes: nodes, image: img };
  }

  window.BodyMap = { draw: draw, musclesFor: musclesFor, color: color, W: W, H: H, MM2PX: MM2PX };
})();
