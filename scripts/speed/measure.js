/* A page for one phone (medir.html): plays the first road and a few drawing samples for a few seconds each, with one thing switched off at a time, and shows how many pictures a second this phone manages.
 * Nothing is sent anywhere: the numbers stand on the screen, and whoever holds the phone takes a photo. Made by scripts/speed/add.sh; not part of the game. */
(function () {
  window.__palDirect = 1; // the game opens without asking for a name
  var P = CanvasRenderingContext2D.prototype, off = {}, was = {}, zero = function () { };
  ["fill", "drawImage", "stroke", "fillRect", "fillText", "strokeText"].forEach(function (k) { was[k] = P[k]; });
  function big(g) { return g.canvas.width > 300 && g.canvas.isConnected; }
  function calm(g) { if (off.shadow && g.shadowBlur) g.shadowBlur = 0; }
  P.fill = function () { if (big(this)) { if (off.all) return; calm(this); if (off.pattern && this.fillStyle instanceof CanvasPattern) this.fillStyle = "#8c6a4f"; } return was.fill.apply(this, arguments); };
  ["drawImage", "stroke", "fillRect", "fillText", "strokeText"].forEach(function (k) { P[k] = function () { if (big(this)) { if (off.all) return; calm(this); } return was[k].apply(this, arguments); }; });
  var box, rows = [];
  function show(text) { box.firstChild.textContent = text; }
  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  /** Pictures a second over `ms`, after a short start; `each` paints one. */
  function pace(ms, each) {
    return new Promise(function (ok) {
      var t0 = performance.now(), last = 0, n = 0, worst = 0, work = 0, from = 0;
      (function go() { requestAnimationFrame(function () { var t = performance.now(); if (each) { try { each((t - t0) / 1000); } catch (e) { rows.push("fault: " + String(e.message).slice(0, 34) + "|0|0"); return ok({ fps: 0, worst: 0, work: 0 }); } work += performance.now() - t; }
        if (t - t0 > 700) { if (!from) from = t; else { n++; worst = Math.max(worst, t - last); } last = t; }
        if (t - t0 < ms + 700 || n < 3 && t - t0 < 12000) go(); else ok({ fps: n / ((last - from) / 1000), worst: worst, work: work / Math.max(1, n) }); }); })();
    });
  }
  function add(name, r) { rows.push(name + "|" + r.fps.toFixed(1) + "|" + Math.round(r.worst)); }
  async function road() {
    __quest.closeAll(); __quest.learn(0); __quest.path(0, true);
    for (var i = 0; i < 200 && !(window.__path && window.__path.run); i++) await wait(150);
    await wait(2500); var parts = [["1 road as it is", {}], ["2 no soft shadows", { shadow: 1 }], ["3 no stone pattern", { pattern: 1 }], ["4 neither", { shadow: 1, pattern: 1 }], ["5 nothing painted", { all: 1 }]];
    for (var p of parts) { show("Part " + p[0].split(" ")[0] + " of 14 ..."); off = p[1]; add(p[0], await pace(3000)); }
    off = {}; var st = document.createElement("style"); st.textContent = "[data-path]>*:not(canvas){display:none!important}"; document.head.appendChild(st); show("Part 6 of 14 ..."); add("6 road, no buttons", await pace(3000)); st.remove();
  }
  function samples() {
    var c = document.createElement("canvas"), W = c.width = 750, H = c.height = 1294; c.style.cssText = "position:fixed;left:0;top:0;width:100%;height:100%;z-index:99998"; document.body.appendChild(c);
    var g = c.getContext("2d"), img = new Image(); img.src = "/hero/bg/ter-earth.webp";
    return new Promise(function (ok) { img.onload = img.onerror = ok; }).then(async function () {
      var n = img.naturalWidth || 640, tile = document.createElement("canvas"); tile.width = tile.height = n * 2; var q = tile.getContext("2d"); [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(function (s) { q.setTransform(s[0], 0, 0, s[1], s[0] < 0 ? n * 2 : 0, s[1] < 0 ? n * 2 : 0); if (img.naturalWidth) q.drawImage(img, 0, 0); });
      var small = document.createElement("canvas"); small.width = small.height = 256; small.getContext("2d").drawImage(tile, 0, 0, 256, 256);
      var pat = g.createPattern(tile, "repeat"), pat2 = g.createPattern(small, "repeat"), N = 110, HOR = 500;
      // one strip of a road that runs away: where it lies on the glass and which part of the picture it shows
      var strip = function (i, t) { var y0 = HOR + (H - HOR) * Math.pow(i / N, 1.6), y1 = HOR + (H - HOR) * Math.pow((i + 1) / N, 1.6), l = (y0 + y1) / 2 - HOR + 6, w = l * 0.95; return { y: y0, h: y1 - y0 + 0.7, w: w, v: ((60000 / l + t * 500) % n), dv: Math.max(1, 60000 / (y0 - HOR + 6) - 60000 / (y1 - HOR + 6)), k: 2 * w / n }; };
      var tests = {
        "7 500 pattern pieces": function (t) { for (var i = 0; i < N; i++) { var s = strip(i, t); for (var j = 0; j < 4.5; j++) { pat.setTransform(new DOMMatrix([s.k, 0, 0, s.k * .5, 375 - s.w, s.y - s.v * s.k * .5])); g.beginPath(); g.rect(375 - s.w + j * s.w * .44, s.y, s.w * .45, s.h); g.fillStyle = pat; g.fill(); } } },
        "8 110 pattern pieces": function (t) { for (var i = 0; i < N; i++) { var s = strip(i, t); pat.setTransform(new DOMMatrix([s.k, 0, 0, s.k * .5, 375 - s.w, s.y - s.v * s.k * .5])); g.beginPath(); g.rect(375 - s.w, s.y, s.w * 2, s.h); g.fillStyle = pat; g.fill(); } },
        "9 110 small pattern": function (t) { for (var i = 0; i < N; i++) { var s = strip(i, t); pat2.setTransform(new DOMMatrix([s.k * n / 128, 0, 0, s.k * n / 256, 375 - s.w, s.y - s.v * s.k * .5])); g.beginPath(); g.rect(375 - s.w, s.y, s.w * 2, s.h); g.fillStyle = pat2; g.fill(); } },
        "10 110 cuts of canvas": function (t) { for (var i = 0; i < N; i++) { var s = strip(i, t); g.drawImage(tile, 0, s.v, n, Math.min(n, s.dv), 375 - s.w, s.y, s.w * 2, s.h); } },
        "11 110 cuts of picture": function (t) { for (var i = 0; i < N; i++) { var s = strip(i, t); g.drawImage(img, 0, Math.min(n - 1, s.v), n, Math.min(n - s.v, s.dv), 375 - s.w, s.y, s.w * 2, s.h); } },
        "12 110 whole, clipped": function (t) { for (var i = 0; i < N; i++) { var s = strip(i, t); g.save(); g.beginPath(); g.rect(375 - s.w, s.y, s.w * 2, s.h); g.clip(); g.drawImage(tile, 375 - s.w, s.y - s.v * s.k * .5, s.w * 4, s.w * 2); g.restore(); } },
        "13 20 soft shadows": function (t) { for (var i = 0; i < 20; i++) { g.save(); g.shadowColor = "#ffe39d"; g.shadowBlur = 10; g.drawImage(small, 60 + (i % 5) * 130 + 20 * Math.sin(t * 3 + i), 100 + Math.floor(i / 5) * 160, 90, 120); g.restore(); } },
      }, k = 6;
      for (var name in tests) { show("Part " + (++k) + " of 14 ..."); (function (f) { tests[name] = function (t) { g.fillStyle = "#89a"; g.fillRect(0, 0, W, H); f(t); }; })(tests[name]); add(name, await pace(2200, tests[name])); }
      c.remove();
    });
  }
  async function all() {
    box = document.createElement("div"); box.style.cssText = "position:fixed;left:0;right:0;top:0;z-index:99999;background:#0b1747;color:#fff;font:800 22px/1.3 system-ui;padding:14px;text-align:center"; box.innerHTML = "<div>Getting ready ...</div>"; document.body.appendChild(box);
    try { for (var i = 0; i < 200 && !window.__quest; i++) await wait(150); await wait(1500); await road(); } catch (e) { rows.push("road: " + String(e && e.message).slice(0, 40) + "|0|0"); }
    off = {}; try { __quest.closeAll(); } catch (e) { /* nothing open */ } await wait(600);
    try { await samples(); } catch (e) { rows.push("samples: " + String(e && e.message).slice(0, 40) + "|0|0"); }
    try { __quest.play("globos"); await wait(3000); show("Part 14 of 14 ..."); add("14 a game (Globos)", await pace(3000)); __quest.closeAll(); } catch (e) { rows.push("game: " + String(e && e.message).slice(0, 40) + "|0|0"); }
    var ios = /OS (\d+[_\d]*)/.exec(navigator.userAgent), old = document.querySelector("#medir"); if (old) old.remove();
    box.id = "medir"; box.style.cssText += ";bottom:0;overflow:auto;text-align:left;font-size:17px"; box.innerHTML = '<div style="font-size:24px;color:#fcd34d;text-align:center">Done! Take a photo of this.</div><table style="width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums"><tr style="color:#a5f3fc"><td>pictures a second</td><td></td><td align=right>longest ms</td></tr>' + rows.map(function (r) { var c = r.split("|"); return '<tr style="border-top:1px solid #fff3"><td>' + c[0] + '</td><td align=right style="font-size:22px;color:' + (+c[1] < 15 ? "#fca5a5" : +c[1] < 28 ? "#fcd34d" : "#86efac") + '">' + c[1] + "</td><td align=right>" + c[2] + "</td></tr>"; }).join("") + '</table><div style="font-size:14px;margin-top:8px;color:#a5f3fc">' + (ios ? "iOS " + ios[1].replace(/_/g, ".") : "") + " - " + innerWidth + " x " + innerHeight + " @" + devicePixelRatio + "</div>";
    window.__done = rows;
  }
  if (document.readyState === "complete") all(); else addEventListener("load", all);
})();
