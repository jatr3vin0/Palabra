/* A page for one phone (the start page of a preview of its own): runs every road that runs away from us, some seen from the side, a few games and the map for a moment each, and shows how many pictures a second this phone manages and how long the program
 * itself works on one; then it takes the slowest road apart (without pictures, without shapes, lighter ..). At the end the first road once more: has the phone become slower meanwhile?
 * Nothing is sent anywhere: the numbers stand on the screen, and whoever holds the phone takes a photo. Made by scripts/speed/add.sh; not part of the game. */
(function () {
  window.__palDirect = 1; window.__palSpeed = 0; // no question for a name; the sharpness never changes by itself
  var P = CanvasRenderingContext2D.prototype, off = {}, was = {}, busy = 0, raf = window.requestAnimationFrame.bind(window), only = /[?&]only=([\w,]+)/.exec(location.search);
  window.requestAnimationFrame = function (f) { return raf(function (t) { var a = performance.now(); try { f(t); } finally { busy += performance.now() - a; } }); };
  function glass(g) { return g.canvas.isConnected && g.canvas.width > 300; }
  ["fill", "stroke", "fillRect", "fillText", "strokeText", "drawImage"].forEach(function (k) { was[k] = P[k]; P[k] = function () { if (glass(this)) { if (off.all || (k === "drawImage" ? off.pictures : off.shapes)) return; if (off.shadow && this.shadowBlur) this.shadowBlur = 0; } return was[k].apply(this, arguments); }; });
  ["save", "restore", "transform", "translate", "scale", "rotate", "clip"].forEach(function (k) { was[k] = P[k]; });
  var box, rows = [];
  function show(text) { box.firstChild.textContent = text; }
  // by the pictures as well as by the clock: where painting never rests, a timer can wait for ever
  function wait(ms) { return new Promise(function (ok) { var end = performance.now() + ms, t = setTimeout(ok, ms); (function go() { if (performance.now() >= end) { clearTimeout(t); ok(); } else raf(go); })(); }); }
  /** Pictures a second over `ms`, after a short start, and the milliseconds the program worked on each. */
  function pace(ms) {
    return new Promise(function (ok) { var t0 = performance.now(), from = 0, last = 0, n = 0, b = 0, gone = false, hide = function () { gone = true; }; document.addEventListener("visibilitychange", hide);
      (function go() { raf(function () { var t = performance.now(); if (t - t0 > 350) { if (!from) { from = t; b = busy; } else n++; last = t; } if (t - t0 < ms + 350 || (n < 3 && t - t0 < 9000)) go(); else { document.removeEventListener("visibilitychange", hide); if (gone) wait(1500).then(function () { return pace(ms); }).then(ok); /* the screen was locked meanwhile: once more */ else ok({ fps: n / ((last - from) / 1000), js: (busy - b) / Math.max(1, n) }); } }); })(); });
  }
  async function one(name, ms) { var r = await pace(ms || 1500); rows.push([name, r.fps, r.js]); return r.fps; }
  async function leave() { __quest.closeAll(); __quest.hub(); await wait(350); }
  async function open(k) { await leave(); window.__path = undefined; __quest.learn(k - 1); __quest.path(k - 1, true); for (var i = 0; i < 100 && !(window.__path && window.__path.run); i++) await wait(100); await wait(500); try { __path.run.steer(0); } catch (e) { /* it stands */ } await wait(900); }
  var RUN = [1, 2, 5, 12, 18, 20, 21, 24, 27, 28, 30, 35, 36, 38, 39], SIDE = [3, 16, 33, 40], GAMES = ["globos", "carriles", "aventura"];
  if (only) { RUN = only[1].split(",").map(Number); SIDE = [40]; GAMES = ["globos"]; }
  async function part(name, f) { show(name); try { await f(); } catch (e) { rows.push([String(e && e.message).slice(0, 12), 0, 0]); } }
  async function all() {
    box = document.createElement("div"); box.style.cssText = "position:fixed;left:0;right:0;top:0;z-index:99999;background:#0b1747;color:#fff;font:800 22px/1.3 system-ui;padding:14px;text-align:center"; box.innerHTML = "<div>Getting ready ...</div>"; document.body.appendChild(box);
    for (var i = 0; i < 200 && !window.__quest; i++) await wait(150);
    await wait(1200); __quest.sharpness(0); var slow = null, least = 1e9, of = RUN.length + SIDE.length + GAMES.length + 3, n = 0, step = function () { return "Part " + (++n) + " of " + of + " ..."; };
    for (const k of RUN) await part(step(), async function () { await open(k); var f = await one("road " + k); if (f < least) { least = f; slow = k; } });
    for (const k of SIDE) await part(step(), async function () { await open(k); await one("road " + k); });
    for (const g of GAMES) await part(step(), async function () { await leave(); __quest.play(g); for (var i = 0; i < 60 && !(__quest.ready() && __quest.session()); i++) await wait(100); await wait(900); await one(g); });
    await part(step(), async function () { await leave(); await wait(700); await one("map"); });
    await part(step(), async function () { await open(slow); __quest.sharpness(1); await one(slow + " light", 1200); __quest.sharpness(2); await one(slow + " lightest", 1200); __quest.sharpness(0); await wait(200);
      off = { shadow: 1 }; await one(slow + " no glow", 1200); off = { pictures: 1 }; await one(slow + " no pics", 1200); off = { shapes: 1 }; await one(slow + " no shapes", 1200); off = { all: 1 }; await one(slow + " nothing", 1200); off = {}; });
    await part(step(), async function () { await open(1); await one("1 again"); });
    var ios = /OS (\d+[_\d]*)/.exec(navigator.userAgent), h = Math.ceil(rows.length / 2);
    box.id = "medir"; box.style.cssText += ";bottom:0;overflow:auto;padding:8px 6px";
    var cell = function (r) { return r ? '<td style="padding:3px 0 3px 4px">' + r[0] + '</td><td align=right style="color:' + (r[1] > 40 ? "#86efac" : r[1] > 25 ? "#fde68a" : "#fca5a5") + ';font-size:17px">' + r[1].toFixed(0) + '</td><td align=right style="padding-right:4px;color:#cbd5e1">' + r[2].toFixed(0) + "</td>" : "<td></td><td></td><td></td>"; }, t = "";
    for (i = 0; i < h; i++) t += '<tr style="border-top:1px solid #64748b">' + cell(rows[i]) + '<td style="border-left:2px solid #64748b"></td>' + cell(rows[h + i]) + "</tr>";
    box.innerHTML = '<div style="font-size:21px;color:#fcd34d">Done! Take a photo of this.</div><table style="width:100%;border-collapse:collapse;font:700 14px/1.15 system-ui;text-align:left;font-variant-numeric:tabular-nums">' + t + '</table><div style="font-size:12px">pictures a second, ms of work - iOS ' + (ios ? ios[1].replace(/_/g, ".") : "?") + " - " + innerWidth + " x " + innerHeight + " @" + devicePixelRatio + "</div>";
    window.__done = rows;
  }
  if (document.readyState === "complete") all(); else addEventListener("load", all);
})();
