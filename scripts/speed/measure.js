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
  // by the pictures as well as by the clock: where painting never rests, a timer can wait for ever
  function wait(ms) { return new Promise(function (ok) { var end = performance.now() + ms, t = setTimeout(ok, ms); (function go() { if (performance.now() >= end) { clearTimeout(t); ok(); } else requestAnimationFrame(go); })(); }); }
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
  var part = 0, of = 15;
  async function one(name, ms, each) { show("Part " + (++part) + " of " + of + " ..."); await wait(50); add(part + " " + name, await pace(ms || 2600, each)); }
  async function open(k) { __quest.closeAll(); await wait(300); __quest.learn(k); __quest.path(k, true); for (var i = 0; i < 160 && !(window.__path && window.__path.run); i++) await wait(150); await wait(1200); try { __path.run.steer(0); } catch (e) { /* it stands */ } await wait(1500); }
  async function road() {
    __quest.sharpness(0); await open(0); await one("road 1, new"); off = { shadow: 1 }; await one("no soft shadows"); off = {};
    __quest.sharpness(1); await one("road 1, light"); __quest.sharpness(2); await one("road 1, lightest"); off = { all: 1 }; await one("nothing painted", 1600); off = {};
    __quest.sharpness(0); await open(17); await one("road 18, new"); __quest.sharpness(2); await one("road 18, lightest"); __quest.sharpness(0);
  }
  function samples() {
    var c = document.createElement("canvas"), W = c.width = 750, H = c.height = 1294; c.style.cssText = "position:fixed;left:0;top:0;width:100%;height:100%;z-index:99998"; document.body.appendChild(c);
    var g = c.getContext("2d"), img = new Image(); img.src = "/hero/bg/ter-earth.webp";
    return Promise.race([new Promise(function (ok) { img.onload = img.onerror = ok; }), wait(2500)]).then(async function () {
      var n = img.naturalWidth || 640, tile = document.createElement("canvas"); tile.width = tile.height = n * 2; var q = tile.getContext("2d"); [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(function (s) { q.setTransform(s[0], 0, 0, s[1], s[0] < 0 ? n * 2 : 0, s[1] < 0 ? n * 2 : 0); if (img.naturalWidth) q.drawImage(img, 0, 0); });
      if (!img.naturalWidth) { q.setTransform(1, 0, 0, 1, 0, 0); for (var z = 0; z < 900; z++) { q.fillStyle = "hsl(" + (z * 37 % 60) + ",40%," + (30 + z * 13 % 40) + "%)"; q.fillRect((z % 30) * 43, Math.floor(z / 30) * 43, 41, 41); } }
      var pat = g.createPattern(tile, "repeat"), N = 110, HOR = 500, face = document.createElement("canvas"); face.width = face.height = 200; face.getContext("2d").drawImage(tile, 0, 0, 200, 200);
      var y = function (i, n) { return HOR + (H - HOR) * Math.pow(i / n, 1.6); };
      await one("old way: 440 patterns", 2200, function (t) { g.fillStyle = "#89a"; g.fillRect(0, 0, W, H); for (var i = 0; i < N; i++) { var y0 = y(i, N), h = y(i + 1, N) - y0 + 0.7, w = (y0 - HOR + 6) * 0.95, k = 2 * w / n; for (var j = 0; j < 4; j++) { pat.setTransform(new DOMMatrix([k, 0, 0, k * .5, 375 - w + j, y0 - ((60000 / (w + 6) + t * 500) % n) * k * .5])); g.beginPath(); g.rect(375 - w + j * w * .5, y0, w * .51, h); g.fillStyle = pat; g.fill(); } } });
      await one("new way: 440 rows", 2200, function (t) { g.fillStyle = "#89a"; g.fillRect(0, 0, W, H); for (var i = 0; i < 397; i++) { var yy = HOR + i * 2, w = (i * 2 + 6) * 0.95; g.drawImage(tile, 0, (60000 / (w + 6) + t * 500) % n, n, 2, 375 - w, yy, w * 2, 2); } });
      var photo = await Promise.race([new Promise(function (ok) { tile.toBlob(function (b) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = URL.createObjectURL(b); }, "image/jpeg", 0.9); }), wait(4000)]);
      await one("rows out of a photo", 2200, function (t) { if (!photo) throw Error("no photo"); g.fillStyle = "#89a"; g.fillRect(0, 0, W, H); for (var i = 0; i < 397; i++) { var yy = HOR + i * 2, w = (i * 2 + 6) * 0.95; g.drawImage(photo, 0, (60000 / (w + 6) + t * 500) % n, n, 2, 375 - w, yy, w * 2, 2); } });
      await one("100 rows, 8 high", 2200, function (t) { g.fillStyle = "#89a"; g.fillRect(0, 0, W, H); for (var i = 0; i < 100; i++) { var yy = HOR + i * 8, w = (i * 8 + 6) * 0.95; g.drawImage(tile, 0, (60000 / (w + 6) + t * 500) % n, n, 8, 375 - w, yy, w * 2, 8); } });
      await one("20 soft shadows", 2200, function (t) { g.fillStyle = "#89a"; g.fillRect(0, 0, W, H); for (var i = 0; i < 20; i++) { g.save(); g.shadowColor = "#ffe39d"; g.shadowBlur = 10; g.drawImage(face, 60 + (i % 5) * 130 + 20 * Math.sin(t * 3 + i), 100 + Math.floor(i / 5) * 160, 90, 120); g.restore(); } });
      await one("6 full pictures", 2200, function (t) { for (var i = 0; i < 6; i++) g.drawImage(tile, 20 * Math.sin(t + i), 0, W, H); });
      c.remove();
    });
  }
  async function all() {
    box = document.createElement("div"); box.style.cssText = "position:fixed;left:0;right:0;top:0;z-index:99999;background:#0b1747;color:#fff;font:800 22px/1.3 system-ui;padding:14px;text-align:center"; box.innerHTML = "<div>Getting ready ...</div>"; document.body.appendChild(box);
    try { for (var i = 0; i < 200 && !window.__quest; i++) await wait(150); await wait(1500); await road(); } catch (e) { rows.push("road: " + String(e && e.message).slice(0, 40) + "|0|0"); }
    off = {}; try { __quest.closeAll(); } catch (e) { /* nothing open */ } await wait(600);
    try { await samples(); } catch (e) { rows.push("samples: " + String(e && e.message).slice(0, 40) + "|0|0"); }
    try { __quest.sharpness(0); __quest.closeAll(); await wait(300); __quest.play("globos"); await wait(3500); await one("a game (Globos)"); __quest.closeAll(); await wait(1200); await one("the map"); } catch (e) { rows.push("game: " + String(e && e.message).slice(0, 40) + "|0|0"); }
    var ios = /OS (\d+[_\d]*)/.exec(navigator.userAgent), old = document.querySelector("#medir"); if (old) old.remove();
    box.id = "medir"; box.style.cssText += ";bottom:0;overflow:auto;text-align:left;font-size:17px"; box.innerHTML = '<div style="font-size:24px;color:#fcd34d;text-align:center">Done! Take a photo of this.</div><table style="width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums"><tr style="color:#a5f3fc"><td>pictures a second</td><td></td><td align=right>longest ms</td></tr>' + rows.map(function (r) { var c = r.split("|"); return '<tr style="border-top:1px solid #fff3"><td>' + c[0] + '</td><td align=right style="font-size:22px;color:' + (+c[1] < 15 ? "#fca5a5" : +c[1] < 28 ? "#fcd34d" : "#86efac") + '">' + c[1] + "</td><td align=right>" + c[2] + "</td></tr>"; }).join("") + '</table><div style="font-size:14px;margin-top:8px;color:#a5f3fc">' + (ios ? "iOS " + ios[1].replace(/_/g, ".") : "") + " - " + innerWidth + " x " + innerHeight + " @" + devicePixelRatio + "</div>";
    window.__done = rows;
  }
  if (document.readyState === "complete") all(); else addEventListener("load", all);
})();
