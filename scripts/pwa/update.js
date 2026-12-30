/* THE PAGE "THERE IS A NEW VERSION" (owner, 30 Dec 2026: "a button that says download update and they can see the progress ... as soon as they open up the game").
 * It stands in the page itself, apart from the program and in an old way of writing: a version whose games do not run can still be exchanged with it.
 *   When: the game is opened, or comes back after ten minutes, and the web address has a newer version than the one that runs here. Never in the middle of a game, a road or a lesson.
 *   What: one big button. The program is fetched piece by piece (the bar shows real bytes), each file is compared with its fingerprint, then the page opens as "/?v=...". sw.js finds everything on the shelf "ahead".
 *   "Ahora no": he plays on; the phone fetches the new version by itself and shows it at the next start, as always.
 * scripts/pwa/add.sh puts it into the page, together with the recordings of its lines and the line <meta name="palabra-version" content="time file:bytes:fingerprint ...">.  Test: scripts/inspect/update-page.cjs */
(function () {
  "use strict";
  var SAY = "@@SAY", LONG = 600000, STILL = 20000, TRIED = "palabra-update";
  if (!("serviceWorker" in navigator) || !window.caches || !window.fetch || !window.AbortController) return;
  function read(text) {
    var m = /name="palabra-version" content="([^"]+)"/.exec(text); if (!m) return null;
    var p = m[1].split(" "), files = p.slice(1).map(function (f) { var x = f.split(":"); return { url: x[0], size: +x[1], sha: x[2] }; });
    return files.length && +p[0] ? { at: +p[0], key: p.slice(1).join(" "), files: files, page: text } : null;
  }
  var meta = document.querySelector('meta[name="palabra-version"]'), mine = meta && read('name="palabra-version" content="' + meta.content + '"'), box = null, asked = 0, left = 0; if (!mine) return;
  function busy() { var s = document.body && document.body.dataset.screen; return s === "play" || s === "result" || !!document.querySelector("[data-meet],[data-path]"); }
  function tried(key) { try { if (key) sessionStorage.setItem(TRIED, key); return sessionStorage.getItem(TRIED); } catch (e) { return null; } }
  /** He has already said yes to this version, and the one from before came once more (a phone without room keeps nothing): straight on, without asking again; once for each start (a page that came by this way and is still the old one stays) and never under his finger. */
  function taken(key, put) { try { if (put) localStorage.setItem(TRIED, key); return localStorage.getItem(TRIED) === key; } catch (e) { return false; } }
  function jump(next) { if (!touched && !came && !busy()) location.replace("/?v=" + next.at); }
  var came = /[?&]v=\d/.test(location.search), touched = false; addEventListener("pointerdown", function () { touched = true; }, { capture: true, passive: true });
  function look() {
    if (box || navigator.onLine === false) return; asked = Date.now();
    fetch("/", { cache: "no-store" }).then(function (r) { return r.ok ? r.text() : ""; }).then(function (text) {
      var next = read(text); /* an older one can come from a computer of the host that is late: never back */
      if (!next || next.key === mine.key || next.at < mine.at || !/<\/html>/i.test(text)) return;
      if (taken(next.key)) return jump(next); if (tried() === next.key) return;
      if (document.body) show(next); else addEventListener("DOMContentLoaded", function () { show(next); });
    }).catch(function () { /* no signal: another time */ });
  }
  var voice = null; function say(line) { if (voice) voice.pause(); voice = new Audio("/voice-clips/" + SAY[line]); var p = voice.play(); if (p) p.catch(function () { /* the phone wants a touch first */ }); }
  function two(es, en) { return es + "<small>" + en + "</small>"; }
  function show(next) {
    if (box || busy()) return; box = document.createElement("div"); box.id = "update"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Hay una versión nueva del juego."); box.dataset.update = "ask";
    box.innerHTML = '<style>#update{position:fixed;top:0;right:0;bottom:0;left:0;z-index:99990;display:flex;align-items:center;justify-content:center;gap:clamp(12px,4vmin,34px);flex-direction:column;box-sizing:border-box;padding:max(14px,env(safe-area-inset-top)) max(18px,env(safe-area-inset-right)) max(14px,env(safe-area-inset-bottom)) max(18px,env(safe-area-inset-left));text-align:center;color:#fff;font:800 clamp(23px,7vmin,34px)/1.16 "Baloo 2","Nunito","Trebuchet MS",system-ui,sans-serif;background:radial-gradient(circle at 50% 36%,#2450a8,#0d1450 60%,#070d2b)}#update small{display:block;margin-top:3px;font-size:.62em;font-weight:700;color:#a5f3fc}#update .pic{position:relative;flex:none;width:clamp(96px,36vmin,190px);height:clamp(96px,36vmin,190px);margin-bottom:clamp(14px,5vmin,30px)}#update .pic img{display:block;width:100%;height:100%;border-radius:24%;box-shadow:0 10px 26px #0008}#update .pic svg{overflow:visible;position:absolute;right:-14%;bottom:-12%;width:46%;filter:drop-shadow(0 4px 4px #0007);animation:upd 1.1s ease-in-out infinite}#update .rest{display:flex;flex-direction:column;align-items:center;gap:clamp(12px,3.6vmin,24px);width:100%;max-width:460px}#update .head{display:flex;align-items:center;justify-content:center;gap:14px}#update button{border:0;color:#fff;font:inherit;cursor:pointer;touch-action:manipulation}#update button:active{transform:translateY(3px)}#update .ear{flex:none;width:60px;height:60px;padding:0;border-radius:50%;background:#14b8a6;box-shadow:0 4px 0 #0f766e}#update .ear img{display:block;margin:0 auto;width:42px;height:42px;object-fit:contain}#update .go{width:100%;min-height:88px;padding:10px 24px;border-radius:30px;background:#10b981;box-shadow:0 7px 0 #047857,0 0 0 5px #fcd34d}#update .go small{color:#d1fae5}#update .no{min-height:52px;padding:6px 22px;border-radius:22px;background:#fff3;font-size:20px}#update .bar{position:relative;width:100%;height:46px;border-radius:23px;overflow:hidden;background:#fff3;box-shadow:inset 0 0 0 3px #fff6}#update .bar i{position:absolute;top:0;bottom:0;left:0;width:0;border-radius:23px;background:linear-gradient(#fde68a,#f59e0b);transition:width .25s linear}#update .bar b{position:absolute;top:0;right:0;bottom:0;left:0;line-height:46px;font-size:26px;text-shadow:0 2px 3px #000b,0 0 2px #000}#update[data-update=load] .no,#update[data-update=load] .go,#update[data-update=ask] .bar,#update[data-update=again] .bar{display:none}@keyframes upd{50%{transform:translateY(-10%)}}@media (orientation:landscape){#update{flex-direction:row}#update .pic{margin:0 clamp(12px,5vmin,30px) 0 0}#update .rest{gap:12px}#update .go{min-height:70px}}@media (max-height:345px){#update .no{min-height:44px;padding:3px 20px}#update .go{min-height:62px;padding:6px 20px}}@media (prefers-reduced-motion:reduce){#update .pic svg{animation:none}}</style>'
      + '<div class="pic"><img alt="" src="/icons/icon-192.png"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="#10b981" stroke="#fff" stroke-width="5"/><path d="M32 15v28M19 32l13 13 13-13" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg></div>'
      + '<div class="rest"><div class="head"><div class="text"></div><button class="ear" aria-label="Escucha"><img alt="" src="/hero/art/e-sound.webp"></button></div><div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i><b>0 %</b></div><button class="go"></button><button class="no">' + two("Ahora no", "Not now") + "</button></div>";
    var $ = function (q) { return box.querySelector(q); }, line = "", put = function (state, es, en, go, goEn) { box.dataset.update = state; line = es; $(".text").innerHTML = two(es, en); if (go) $(".go").innerHTML = two(go, goEn); };
    put("ask", "Hay una versión nueva del juego.", "There is a new version of the game.", "Descargar", "Download");
    $(".ear").onclick = function () { say(line); };
    $(".no").onclick = function () { say("Ahora no"); tried(next.key); box.remove(); box = null; };
    $(".go").onclick = function () {
      if (box.dataset.update === "load") return; put("load", "Descargando el juego nuevo.", "Downloading the new game."); say(line);
      load(next, function (part) { var n = Math.floor(part * 100); $(".bar i").style.width = n + "%"; $(".bar b").textContent = n + " %"; $(".bar").setAttribute("aria-valuenow", n); })
        .then(function () { tried(next.key); taken(next.key, true); say("Listo"); setTimeout(function () { location.replace("/?v=" + next.at); }, 900); })
        .catch(function () { put("again", "Se fue el internet. Inténtalo otra vez.", "The internet dropped. Try again.", "Otra vez", "Again"); say(line); });
    };
    document.body.appendChild(box);
  }
  /** Fetches what is not here yet onto the shelf "ahead", from which sw.js opens the new page. `tell` gets the part that has arrived, 0 to 1. */
  function load(next, tell) {
    var all = next.files.reduce(function (n, f) { return n + f.size; }, 0), done = 0, shelf = caches.open("ahead").catch(function () { return null; });
    var one = function (f, cache) {
      return caches.match(f.url).catch(function () { return null; }).then(function (had) {
        if (had && !cache) return had.arrayBuffer().then(function (b) { return good(f, b); }).then(function (ok) { if (!ok) return one(f, "reload"); done += f.size; tell(done / all); });
        var stop = new AbortController(), clock = 0, alive = function () { clearTimeout(clock); clock = setTimeout(function () { stop.abort(); }, STILL); }; alive();
        return fetch(f.url, { cache: cache || "default", signal: stop.signal }).then(function (r) {
          if (!r.ok || !r.body) throw new Error("not there"); var type = r.headers.get("content-type") || "", reader = r.body.getReader(), parts = [], got = 0;
          var step = function () { return reader.read().then(function (x) { if (x.done) return; alive(); parts.push(x.value); got += x.value.length; tell((done + Math.min(got, f.size)) / all); return step(); }); };
          return step().then(function () { clearTimeout(clock); return new Blob(parts, { type: type }); });
        }).then(function (blob) {
          return blob.arrayBuffer().then(function (b) { return good(f, b); }).then(function (ok) {
            if (!ok) { if (cache) throw new Error("not whole"); return one(f, "reload"); }
            return shelf.then(function (c) { return c && c.put(f.url, new Response(blob, { headers: { "content-type": blob.type, "content-length": String(blob.size) } })); }).catch(function () { /* no room: the new worker brings it */ }).then(function () { done += f.size; tell(done / all); });
          });
        }).catch(function (e) { clearTimeout(clock); throw e; });
      });
    };
    return next.files.reduce(function (p, f) { return p.then(function () { return one(f); }); }, Promise.resolve())
      .then(function () { return shelf; }).then(function (c) { return c && c.put("/", new Response(next.page, { headers: { "content-type": "text/html; charset=utf-8" } })); }).catch(function (e) { if (done < all) throw e; });
  }
  function good(f, bytes) { if (bytes.byteLength !== f.size) return Promise.resolve(false); return crypto.subtle.digest("SHA-256", bytes).then(function (d) { var s = ""; new Uint8Array(d).forEach(function (x) { s += String.fromCharCode(x); }); return btoa(s) === f.sha; }); }
  if (came) history.replaceState(null, "", "/"); /* he has just come from the button */
  look();
  document.addEventListener("visibilitychange", function () { if (document.hidden) left = Date.now(); else if (left && Date.now() - left > LONG && Date.now() - asked > LONG) look(); });
})();
