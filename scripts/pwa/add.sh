#!/usr/bin/env bash
# add.sh <folder of the built site>: manifest, service worker, and the lines in index.html that switch them on
set -euo pipefail; H="$(cd "$(dirname "$0")" && pwd)"; D="$1"; cp "$H/app.webmanifest" "$D/"
node - "$H" "$D" <<'N'
const fs=require("fs"),path=require("path"),[,,H,D]=process.argv,crypto=require("crypto");
const files=["/","/app.webmanifest","/icons/icon-192.png",...fs.readdirSync(path.join(D,"assets")).map(f=>"/assets/"+f)];
const build=crypto.createHash("sha1").update(files.join()+fs.readFileSync(path.join(D,"voice-clips/manifest.json"))+Date.now()).digest("hex").slice(0,10);
fs.writeFileSync(path.join(D,"sw.js"),fs.readFileSync(path.join(H,"sw.js"),"utf8").replace("@@BUILD",build).replace("@@FILES",JSON.stringify(files)));
const p=path.join(D,"index.html");let h=fs.readFileSync(p,"utf8").replace(/<link rel="manifest"[^>]*>/,"").replace("/icons/icon-192.png\" />","/icons/apple-180.png\" />");
h=h.replace("</head>",'  <link rel="manifest" href="/app.webmanifest" />\n    <script>/* The page keeps its own program at once: if the signal goes before the rest of an update has arrived, what he is playing now still opens. */if("serviceWorker" in navigator)addEventListener("load",()=>{const s=navigator.serviceWorker;s.register("/sw.js").catch(()=>{});if(s.controller)caches.open("shell-@@B").then(c=>document.querySelectorAll("script[src],link[rel=stylesheet]").forEach(t=>c.match(t.src||t.href).then(h=>h||c.add(t.src||t.href)).catch(()=>{}))).catch(()=>{})})</script>\n  </head>'.replace("@@B",build));fs.writeFileSync(p,h);
console.log("app: build",build,files.length,"files in the shell");
N
