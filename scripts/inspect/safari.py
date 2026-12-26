#!/usr/bin/env python3
"""THE SAME GAME IN SAFARI'S OWN ENGINE (WebKit). The owner's phone is not Chrome: a word plate was blank there and full here (26 Dec).
   python3 scripts/inspect/safari.py <p|l> <part>/<parts> [level] [games ...]      env: QUEST_URL, NOPIC=n (words without a picture), PHOTO=<prefix>, FAULT=1 (paints every answer longer than 5 letters white: the check must then shout)
Plays every game for a few seconds and looks at every answer plate: is there really a word or a picture on it? Also every error of the page. Must be 0.
Needs: apt-get install -y webkit2gtk-driver xvfb dbus-x11"""
import base64, json, os, subprocess, sys, time, urllib.error, urllib.request
BIN = "/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser"
class WebKit:
    def __init__(s, w, h, port):
        disp = f":{port % 1000 + 100}"; env = dict(os.environ, DISPLAY=disp, GDK_SCALE="2", WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS="1", NO_PROXY="127.0.0.1", no_proxy="127.0.0.1", LIBGL_ALWAYS_SOFTWARE="1")
        s.x = subprocess.Popen(["Xvfb", disp, "-screen", "0", "1800x1800x24"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
        s.d = subprocess.Popen(["dbus-run-session", "--", "WebKitWebDriver", f"--port={port}", "--host=127.0.0.1"], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.5); s.b = f"http://127.0.0.1:{port}"
        s.s = "/session/" + s.q("POST", "/session", {"capabilities": {"alwaysMatch": {"webkitgtk:browserOptions": {"binary": BIN, "args": ["--automation"]}}}})["sessionId"]
        s.q("POST", s.s + "/timeouts", {"script": 60000, "pageLoad": 90000}); s.q("POST", s.s + "/window/rect", {"width": w, "height": h})
    def q(s, m, p, b=None):
        r = urllib.request.Request(s.b + p, data=json.dumps(b or {}).encode() if m == "POST" else None, method=m, headers={"content-type": "application/json"})
        try: return json.load(urllib.request.build_opener(urllib.request.ProxyHandler({})).open(r, timeout=120))["value"]
        except urllib.error.HTTPError as e: raise RuntimeError(e.read().decode()[:400])
    def js(s, c, *a): return s.q("POST", s.s + "/execute/async", {"script": "const done=arguments[arguments.length-1];(async()=>{" + c + "})().then(v=>done(v===undefined?null:v),e=>done('ERR '+e))", "args": list(a)})
    def shot(s, f): open(f, "wb").write(base64.b64decode(s.q("GET", s.s + "/screenshot")))
    def end(s):
        try: s.q("DELETE", s.s)
        except Exception: pass
        s.d.terminate(); s.x.terminate()
LOOK = """
const [id,level,nopic]=arguments; const q=__quest; window.bad_=window.bad_||[]; if(!window.on_){window.on_=1;addEventListener('error',e=>bad_.push(String(e.message).slice(0,120)));addEventListener('unhandledrejection',e=>bad_.push(String(e.reason).slice(0,120)))}
bad_.length=0; q.closeAll(); q.play(id, nopic?q.words.filter(w=>!w.emoji).filter((_,i)=>i%29===nopic%29).slice(0,30):undefined, undefined, level);
const e_=q.engine; const wait=n=>new Promise(r=>setTimeout(r,n)); await wait(900); if(e_.gate) e_.gate=undefined; await wait(120); const seen={}; let boards=0;
const t0=performance.now(); let looks=0; while(looks<10&&performance.now()-t0<(q.plates().length?6000:11000)){await wait(150); if(q.plates().length)looks++; const cv=[...document.querySelectorAll('canvas')].sort((a,b)=>b.width*b.height-a.width*a.height)[0]; if(!cv||cv.width<200) continue; const k=cv.getContext('2d'), scale=1;
 for(const a of q.plates()){const w=Math.round(a.w),h=Math.round(a.h),X=Math.round(a.x-w/2),Y=Math.round(a.y-h/2); if(w<6||h<5||X<0||Y<0||X+w>cv.width||Y+h>cv.height) continue; boards++;
  const d=k.getImageData(X,Y,w,h).data; let lo=0,mid=0; for(let j=0;j<d.length;j+=4){const m=(d[j]*3+d[j+1]*6+d[j+2])/10; if(m<130)lo++; if(m<215||Math.max(d[j],d[j+1],d[j+2])-Math.min(d[j],d[j+1],d[j+2])>50)mid++}
  const ok=a.pic?mid/(w*h)>.06:lo/(w*h)>.035, v=seen[a.label]||(seen[a.label]=[0,0]); v[0]++; if(!ok)v[1]++; }}
return {plates:boards, blank:Object.entries(seen).filter(([,v])=>v[0]>2&&v[1]/v[0]>.4).map(([k,v])=>k+' '+v[1]+'/'+v[0]), err:[...new Set(bad_)].slice(0,3)}
"""
def main():
    o, part = sys.argv[1], sys.argv[2]; a, n = map(int, part.split("/")); level = int(sys.argv[3]) if len(sys.argv) > 3 else 1; only = sys.argv[4:]
    w, h = (393, 810) if o == "p" else (760, 383); b = WebKit(w, h, 4560 + a + (20 if o == "l" else 0)); faults = 0
    try:
        b.q("POST", b.s + "/url", {"url": os.environ.get("QUEST_URL", "http://127.0.0.1:8150/")})
        for _ in range(60):
            if b.js("return !!window.__quest"): break
            time.sleep(1)
        if os.environ.get("FAULT"): b.js("window.plate_=(g,p)=>{if(p.label.length>5){g.save();g.setTransform(1,0,0,1,0,0);g.fillStyle='#fff';g.fillRect(p.x-p.w/2,p.y-p.h/2,p.w,p.h);g.restore()}}")
        size = b.js("return [innerWidth,innerHeight]"); b.js("__quest.fresh(10);__quest.unlockAll&&__quest.unlockAll();await new Promise(r=>setTimeout(r,1500))")
        games = [g for g in (only or b.js("return __quest.games")) if g not in ("examen",)]
        for i, g in enumerate(games):
            if i % n != a: continue
            r = b.js(LOOK, g, level, int(os.environ.get("NOPIC", 0)))
            if isinstance(r, str): r = {"plates": 0, "blank": [], "err": [r]}
            if os.environ.get("PHOTO"): b.shot(f"{os.environ['PHOTO']}-{o}-{g}.png")
            bad = r["blank"] or r["err"]; faults += bool(bad); print(f"{g:12} plates {r['plates']:4} {'BLANK ' + ' | '.join(r['blank']) if r['blank'] else ''} {'ERROR ' + ' | '.join(r['err']) if r['err'] else ''}", flush=True)
        print(f"SAFARI {o} {part} level {level} glass {size}: {faults} games with a fault", flush=True)
    finally: b.end()
main()
