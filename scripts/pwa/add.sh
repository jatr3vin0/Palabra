#!/usr/bin/env bash
# add.sh <folder of the built site>: manifest, service worker, and the lines in index.html that switch them on
set -euo pipefail; H="$(cd "$(dirname "$0")" && pwd)"; D="$1"; cp --remove-destination "$H/app.webmanifest" "$D/" 2>/dev/null || cp "$H/app.webmanifest" "$D/"
node - "$H" "$D" <<'N'
const fs=require("fs"),path=require("path"),[,,H,D]=process.argv,crypto=require("crypto");
const files=["/","/app.webmanifest","/icons/icon-192.png",...fs.readdirSync(path.join(D,"assets")).map(f=>"/assets/"+f)];
// Let the browser verify complete scripts and styles on installation and
// on explicit retries. A partial JS response can still be a nonempty 200.
const integrity=Object.fromEntries(files.filter(f=>/\.(?:js|css)$/.test(f)).map(f=>
  [f,"sha256-"+crypto.createHash("sha256").update(fs.readFileSync(path.join(D,f))).digest("base64")]));
// The time of the last commit: it tells the newer of two versions, on every computer the same.
let at=0;try{at=+require("child_process").execSync("git log -1 --format=%ct",{cwd:H,stdio:["ignore","pipe","ignore"]}).toString()}catch{}at=at||Math.floor(Date.now()/1000);
const build=crypto.createHash("sha1").update(files.join()+fs.readFileSync(path.join(D,"voice-clips/manifest.json"))+Date.now()).digest("hex").slice(0,10);
// (Taken away first: in a test copy it is a link, and writing would go through it into public/sw.js of the repository, 30 Dec 2026.)
fs.rmSync(path.join(D,"sw.js"),{force:true});
fs.writeFileSync(path.join(D,"sw.js"),fs.readFileSync(path.join(H,"sw.js"),"utf8").replace("@@BUILD",build).replace("@@AT",String(at)).replace("@@FILES",JSON.stringify(files)).replace("@@INTEGRITY",JSON.stringify(integrity)));
const p=path.join(D,"index.html");let h=fs.readFileSync(p,"utf8").replace(/<link rel="manifest"[^>]*>/,"").replace("/icons/icon-192.png\" />","/icons/apple-180.png\" />");
// Give retries the exact lazy module URL without preloading it or depending on resource timings.
// Keep the whole address "/assets/..." here: sw.js counts every /assets file named in the page as part of the program. So a new page is shown only when the road file has arrived too, and an upload that is
// only half there leaves the child the whole old game (with the bare name the new game opened and its roads did not: scripts/final/restore-road.mjs update, 29 Dec 2026).
const road=files.find(f=>/^\/assets\/road\.gen-[\w-]+\.js$/.test(f));
h=h.replace(/<meta name="palabra-road"[^>]*>/g,"");
if(road)h=h.replace("</head>",'<meta name="palabra-road" content="'+road+'" />\n  </head>');
// The previous worker sees this page before the new worker activates.
// Keep the digest next to its URL even when rebuilding an existing site.
h=h.replace(/(?:integrity="sha256-[^"]+" )?((?:src|href)="(\/assets\/[\w.-]+)")/g,
  (all,attr,url)=>integrity[url]?'integrity="'+integrity[url]+'" '+attr:all);
// Beside an update Chromium can lose the request for the page: the old worker takes it, is shut down for the new one in the same moment, and nobody ever answers. The old page goes on, and a child who touched his
// animal waits for ever (30 Dec 2026: 5 of 252 reloads beside an update, 0 of 252 without one; check: reload-lost). So a page that wanted to go and is still here asks again: at once when it gets the new worker,
// otherwise after 4 s, then with more patience for a slow line.
h=h.replace(/\s*<script>\/\* A reload the browser has lost[\s\S]*?<\/script>/g,"");
h=h.replace("</head>",'    <script>/* A reload the browser has lost is asked for again. */{let n=0,t=0;const go=()=>location.reload(),stay=()=>{clearTimeout(t);t=0};addEventListener("beforeunload",()=>{stay();t=setTimeout(go,[4,12,30,60][Math.min(n++,3)]*1e3)});addEventListener("pagehide",stay);navigator.serviceWorker?.addEventListener("controllerchange",()=>{if(t&&n<2)go()})}</script>\n  </head>');
// The page "there is a new version" with its button and bar: update.js. What it needs to know about this version stands in one line; what it says must have a recording.
const say=JSON.parse(fs.readFileSync(path.join(D,"voice-clips/manifest.json"),"utf8")).clips.narrator,upd=fs.readFileSync(path.join(H,"update.js"),"utf8").replace(/^\/\*[\s\S]*?\*\/\s*/,""),lines=[...upd.matchAll(/(?:say|put|two)\(("[^)]*")/g)].flatMap(m=>[...m[1].matchAll(/"([^"]+)"/g)].map(x=>x[1])).filter(x=>say[x]);
for(const x of ["Hay una versión nueva del juego.","Descargar","Ahora no","Descargando el juego nuevo.","Se fue el internet. Inténtalo otra vez.","Otra vez","Listo"])if(!lines.includes(x))throw Error("update.js: no recording or no longer said: "+x);
const program=files.filter(f=>integrity[f]).map(f=>f+":"+fs.statSync(path.join(D,f)).size+":"+integrity[f].slice(7));
h=h.replace(/\s*<meta name="palabra-version"[^>]*>\s*<script data-update-page>[\s\S]*?<\/script>/g,"");
h=h.replace("</head>",()=>'  <meta name="palabra-version" content="'+[at,...program].join(" ")+'" />\n    <script data-update-page>'+upd.replace('"@@SAY"',JSON.stringify(Object.fromEntries([...new Set(lines)].map(x=>[x,say[x]])))).trim()+"</script>\n  </head>");
h=h.replace("</head>",'  <link rel="manifest" href="/app.webmanifest" />\n    <script>/* The page keeps its own program at once: if the signal goes before the rest of an update has arrived, what he is playing now still opens. */if("serviceWorker" in navigator)addEventListener("load",()=>{const s=navigator.serviceWorker;s.register("/sw.js").catch(()=>{});if(s.controller)caches.open("shell-@@B").then(c=>document.querySelectorAll("script[src],link[rel=stylesheet]").forEach(t=>c.match(t.src||t.href).then(h=>h||c.add(new Request(t.src||t.href,{integrity:t.integrity}))).catch(()=>{}))).catch(()=>{})})</script>\n  </head>'.replace("@@B",build));fs.writeFileSync(p,h);
console.log("app: build",build,files.length,"files in the shell");
N
