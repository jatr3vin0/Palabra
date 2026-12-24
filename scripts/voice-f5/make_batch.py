#!/usr/bin/env python3
"""Lists every line the app can say that has no recording yet -> a small manifest for the Colab notebook (colab/palabra_voice.ipynb).
  python3 scripts/voice-f5/make_batch.py <out.json> [results.jsonl ...]     lines already verified in the results files are left out"""
import hashlib, json, os, subprocess, sys
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
man = json.load(open(os.path.join(root, "public/voice-clips/manifest.json")))["clips"]["narrator"]
say = "import {questLines} from './src/quest/corpus'; console.log(JSON.stringify(questLines()))"
lines = json.loads(subprocess.run(["bun", "-e", say], cwd=root, capture_output=True, text=True, check=True).stdout.strip().splitlines()[-1])
done = {r["text"] for f in sys.argv[2:] for r in map(json.loads, open(f)) if r.get("ok")}
todo = [t for t in dict.fromkeys(lines) if t not in man and t not in done]
json.dump({"clips": {"narrator": {t: "narrator/" + hashlib.sha1((t + "\0narrator").encode()).hexdigest() + ".mp3" for t in todo}}}, open(sys.argv[1], "w"), ensure_ascii=False, indent=0)
print(len(todo), "lines to record ·", len(done), "already done ·", sum(map(len, todo)), "characters")
