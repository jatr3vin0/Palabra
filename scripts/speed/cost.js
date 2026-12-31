/* A page for one phone: what ONE of each kind of painting costs it (thousandths of a millisecond), and then a few real roads and games, whole and taken apart. The law it gives stands in docs/PALABRA-BIBLE.md; the numbers of
 * scripts/inspect/speed.cjs follow from it. Nothing is sent anywhere: whoever holds the phone takes a photo. Made the start page by scripts/speed/add.sh with PAGE=cost.js; not part of the game. */
(function () {
  window.__palDirect = 1; window.__palSpeed = 0;
  var P = CanvasRenderingContext2D.prototype, off = {}, raf = window.requestAnimationFrame.bind(window), hold = false, waiting = [], own = false, was = {};
  window.requestAnimationFrame = function (f) { return hold ? (waiting.push(f), 1e9) : raf(f); };
  function glass(g) { return g.canvas.isConnected && g.canvas.width > 300 && !own; }
  ["fill", "stroke", "fillRect", "fillText", "strokeText", "drawImage"].forEach(function (k) { was[k] = P[k]; P[k] = function () { if (glass(this)) { if (off.all || off[k]) return; if (k === "drawImage" && off[arguments[0] instanceof HTMLCanvasElement ? "sheets" : "photos"]) return; } return was[k].apply(this, arguments); }; });
  var box, left = [], right = [];
  function show(t) { box.firstChild.textContent = t; }
  function wait(ms) { return new Promise(function (ok) { var end = performance.now() + ms; (function go() { if (performance.now() >= end) ok(); else raf(go); })(); setTimeout(ok, ms + 400); }); }
  /** Milliseconds from picture to picture while `f` paints in each of them. */
  function pace(f, ms) { return new Promise(function (ok) { var t0 = performance.now(), from = 0, last = 0, n = 0; (function go() { raf(function () { var t = performance.now(); if (f) f(); if (t - t0 > 200) { if (!from) from = t; else n++; last = t; } if (t - t0 < 200 + ms || (n < 3 && t - t0 < 6000)) go(); else ok((last - from) / n); }); })(); }); }
  async function kinds() {
    var c = document.createElement("canvas"); c.width = 750; c.height = 1096; c.style.cssText = "position:fixed;left:0;top:0;width:375px;height:548px;z-index:99998"; document.body.appendChild(c); var g = c.getContext("2d", { alpha: false });
    var im = new Image(); im.src = "/hero/bg/ter-castle.webp"; await new Promise(function (ok) { im.onload = im.onerror = ok; }); var tree = new Image(); tree.src = "/hero/art/treetop.webp"; await new Promise(function (ok) { tree.onload = tree.onerror = ok; }); if (!tree.naturalWidth) tree = im;
    var S = document.createElement("canvas"); S.width = S.height = 1280; var q = S.getContext("2d"); [0, 640].forEach(function (x) { [0, 640].forEach(function (y) { q.drawImage(im, x, y, 640, 640); }); });
    var F = document.createElement("canvas"); F.width = F.height = 640; F.getContext("2d").drawImage(S, 0, 0, 640, 640); var O = document.createElement("canvas"); O.width = 750; O.height = 1096; var o = O.getContext("2d");
    function v(i) { return (i * 37) % 1200 + (i % 7) / 7; } function y(i) { return 200 + (i * 2) % 800; } function x(i) { return 60 + (i % 40) + 0.3; }
    var K = [
      ["row", function (i) { g.drawImage(S, 40.4, v(i), 610.3, 2.7, x(i), y(i), 420.6, 2); }],
      ["row .3 high", function (i) { g.drawImage(S, 40.4, v(i), 610.3, 2.7, x(i), y(i) + 0.3, 420.6, 2.4); }],
      ["row, save", function (i) { g.save(); g.drawImage(S, 40.4, v(i), 610.3, 2.7, x(i), y(i), 420.6, 2); g.restore(); }],
      ["row, moved", function (i) { g.save(); g.translate(0.4, 2 * (i % 9)); g.drawImage(S, 40.4, v(i), 610.3, 2.7, x(i), y(i), 420.6, 2); g.restore(); }],
      ["row, 1 scale", function (i) { g.drawImage(S, 40.4, v(i), 610.3, 2.7, x(i) / 2, y(i) / 2, 210.3, 1); }, [2, 0, 0, 2, 0, 0]],
      ["row, 1 slant", function (i) { g.drawImage(S, 40.4, v(i), 610.3, 2.7, x(i), y(i), 420.6, 2); }, [1, -0.4, 0, 1, 0, 100]],
      ["row, slanted", function (i) { g.save(); g.transform(1, -0.4, 0, 1, 0, 100); g.drawImage(S, 40.4, v(i), 610.3, 2.7, x(i), y(i), 420.6, 2); g.restore(); }],
      ["row, photo", function (i) { g.drawImage(im, 20.4, v(i) / 2, 600.3, 2.7, x(i), y(i), 420.6, 2); }],
      ["row, small sh.", function (i) { g.drawImage(F, 20.4, v(i) / 2, 600.3, 2.7, x(i), y(i), 420.6, 2); }],
      ["row 8 high", function (i) { g.drawImage(S, 40.4, v(i), 610.3, 11.7, x(i), y(i), 420.6, 8); }],
      ["8, skewed", function (i) { g.save(); g.transform(0.7, 0, 0.3, 0.7, x(i), y(i)); g.drawImage(S, 40.4, v(i), 210.3, 11.7, 0, 0, 210.3, 11.7); g.restore(); }],
      ["8, scaled", function (i) { g.save(); g.transform(0.7, 0, 0, 0.7, x(i), y(i)); g.drawImage(S, 40.4, v(i), 210.3, 11.7, 0, 0, 210.3, 11.7); g.restore(); }],
      ["8, slanted", function (i) { g.save(); g.transform(0.7, 0.4, 0, 0.7, x(i), y(i)); g.drawImage(S, 40.4, v(i), 210.3, 11.7, 0, 0, 210.3, 11.7); g.restore(); }],
      ["8, slanted, small", function (i) { g.save(); g.transform(0.7, 0.4, 0, 0.7, x(i), y(i)); g.drawImage(F, 40.4, v(i) / 2, 210.3, 11.7, 0, 0, 210.3, 11.7); g.restore(); }],
      ["8, slanted, photo", function (i) { g.save(); g.transform(0.7, 0.4, 0, 0.7, x(i), y(i)); g.drawImage(im, 40.4, v(i) / 2, 210.3, 11.7, 0, 0, 210.3, 11.7); g.restore(); }],
      ["column", function (i) { g.drawImage(S, v(i), 40.4, 2.7, 610.3, 20 + (i * 2) % 700, 200 + (i % 40) + 0.3, 2, 220.6); }],
      ["column .3", function (i) { g.drawImage(S, v(i), 40.4, 2.7, 610.3, 20.3 + (i * 2) % 700, 200 + (i % 40) + 0.3, 2.4, 220.6); }],
      ["tree", function (i) { g.save(); g.translate(x(i) * 3, y(i)); g.drawImage(tree, -40, -40, 80, 80); g.restore(); }],
      ["tree, turned", function (i) { g.save(); g.translate(x(i) * 3, y(i)); g.rotate(0.3); g.drawImage(tree, -40, -40, 80, 80); g.restore(); }],
      ["save, restore", function () { g.save(); g.translate(1, 1); g.restore(); }],
      ["line", function (i) { g.strokeStyle = "#fff"; g.lineWidth = 3; g.beginPath(); g.moveTo(x(i), y(i)); g.lineTo(x(i) + 9, y(i) + 40); g.stroke(); }],
      ["line, clear", function (i) { g.strokeStyle = "rgba(255,255,255,.3)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x(i), y(i)); g.lineTo(x(i) + 9, y(i) + 40); g.stroke(); }],
      ["shape", function (i) { g.fillStyle = "#a63"; g.beginPath(); g.moveTo(x(i), y(i)); g.lineTo(x(i) + 90, y(i)); g.lineTo(x(i) + 120, y(i) + 20); g.lineTo(x(i) - 9, y(i) + 20); g.fill(); }],
      ["box", function (i) { g.fillStyle = "#a63"; g.fillRect(x(i), y(i), 90, 20); }],
      ["row aside", function (i, n) { o.drawImage(S, 40.4, v(i), 610.3, 2.7, x(i), y(i), 420.6, 2); if (i === n - 1) g.drawImage(O, 0, 0); }],
      ["whole glass", function () { g.drawImage(O, 0, 0); }],
      ["whole, slant", function () { g.save(); g.transform(1, -0.4, 0, 1, 0, 150); g.drawImage(O, 0, 0); g.restore(); }]
    ];
    var idle = await pace(null, 500); left.push(["nothing", idle * 1000]);
    for (var k = 0; k < K.length; k++) { show("Part 1: " + (k + 1) + " of " + K.length); var r = 0, n = /whole/.test(K[k][0]) ? 4 : 150, ms = 0;
      for (;;) { own = true; ms = await pace(function () { if (K[k][2]) g.setTransform.apply(g, K[k][2]); else g.setTransform(1, 0, 0, 1, 0, 0); for (var i = 0; i < n; i++) K[k][1](i, n); g.setTransform(1, 0, 0, 1, 0, 0); }, 420); own = false; if (ms > 75 || n >= 9600) break; n *= ms < 40 ? 4 : 2; }
      left.push([K[k][0], ms > idle * 1.4 ? (ms * 1000) / n : -(idle * 1000) / n]); }
    c.remove(); c.width = c.height = 1;
  }
  async function leave() { off = {}; __quest.closeAll(); __quest.hub(); await wait(350); }
  async function one(name, ms) { right.push([name, await pace(null, ms || 1100)]); }
  async function road(k, z) { await leave(); window.__path = undefined; __quest.learn(k - 1); __quest.path(k - 1, true); for (var i = 0; i < 100 && !(window.__path && window.__path.run); i++) await wait(100); await wait(500); try { __path.run.steer(0); } catch (e) { /* it stands */ } await wait(900); if (z) { __path.run.steer(null); var s = __path.run.debug().s; s.z = z; s.n = Math.min(24, Math.floor(z / 28)); await wait(900); __path.run.steer(0); await wait(200); } }
  async function game(g) { await leave(); if (g === "aventura") __quest.pickLevel(0, 0); else __quest.play(g, __quest.words.filter(function (w) { return w.emoji; }).slice(0, 60), undefined, 10); for (var i = 0; i < 80 && !(__quest.ready() && __quest.session()); i++) await wait(100); try { var c = __quest.session(); if (c.scene.listening && c.scene.listening()) c.scene.resume(); } catch (e) { /* it plays */ } await wait(900); if (!__quest.session() || __quest.session().def.id !== g) throw Error(g + " ?"); }
  async function apart(name, list) { for (var i = 0; i < list.length; i++) { off = {}; off[list[i]] = 1; await one(name + " -" + list[i], 800); } off = {}; }
  async function all() {
    box = document.createElement("div"); box.style.cssText = "position:fixed;left:0;right:0;top:0;z-index:99999;background:#0b1747;color:#fff;font:800 22px/1.3 system-ui;padding:14px;text-align:center"; box.innerHTML = "<div>Getting ready ...</div>"; document.body.appendChild(box);
    for (var i = 0; i < 200 && !window.__quest; i++) await wait(150); await wait(1500); __quest.sharpness(0); hold = true; await wait(200);
    try { await kinds(); } catch (e) { left.push([String(e && e.message).slice(0, 16), 0]); } hold = false; waiting.splice(0).forEach(function (f) { raf(f); }); await wait(300);
    var parts = [["35", function () { return road(35); }, ["sheets", "photos", "stroke", "fill"]], ["30", function () { return road(30, 340); }], ["40", function () { return road(40); }], ["21", function () { return road(21, 340); }], ["18", function () { return road(18); }],
      ["carriles", function () { return game("carriles"); }, ["sheets", "photos", "stroke", "fill", "fillText"]], ["aventura", function () { return game("aventura"); }, ["sheets", "stroke"]], ["hamburg.", function () { return game("hamburguesa"); }], ["barriles", function () { return game("barriles"); }], ["calle", function () { return game("calle"); }], ["tuberias", function () { return game("tuberias"); }], ["ladrillos", function () { return game("ladrillos"); }]];
    for (i = 0; i < parts.length; i++) { show("Part 2: " + (i + 1) + " of " + parts.length); try { await parts[i][1](); await one(parts[i][0]); if (parts[i][2]) await apart(parts[i][0], parts[i][2]); } catch (e) { right.push([String(e && e.message).slice(0, 16), 0]); } }
    await leave(); var ios = /OS (\d+[_\d]*)/.exec(navigator.userAgent), h = Math.max(left.length, right.length), t = "";
    box.style.cssText += ";bottom:0;overflow:auto;padding:6px 4px"; var cell = function (r, d) { return r ? '<td style="padding:0 0 0 3px">' + r[0] + '</td><td align=right style="color:#fde68a;padding-right:4px">' + (r[1] < 0 ? "&lt;" : "") + Math.abs(r[1]).toFixed(d) + "</td>" : "<td></td><td></td>"; };
    for (i = 0; i < h; i++) t += '<tr style="border-top:1px solid #475569">' + cell(left[i], 0) + '<td style="border-left:2px solid #64748b"></td>' + cell(right[i], 0) + "</tr>";
    box.innerHTML = '<div style="font-size:19px;color:#fcd34d">Done! Take a photo of this.</div><table style="width:100%;border-collapse:collapse;font:700 12px/1.15 system-ui;text-align:left;font-variant-numeric:tabular-nums">' + t + '</table><div style="font-size:11px">1/1000 ms for one | ms for a picture - iOS ' + (ios ? ios[1].replace(/_/g, ".") : "?") + " - " + innerWidth + " x " + innerHeight + " @" + devicePixelRatio + "</div>";
    window.__done = [left, right];
  }
  if (document.readyState === "complete") all(); else addEventListener("load", all);
})();
