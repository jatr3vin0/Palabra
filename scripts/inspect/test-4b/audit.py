"""Source inventory. Pattern hits are review candidates, never failures on their own."""
from pathlib import Path
import re,json
folder=Path('scripts/inspect')
rules={'solver':r'\.solve\b','clock':r'performance\.now\s*=|\.fastForward\(|\.runFor\(|requestAnimationFrame\s*=','media':r'prototype\.play\s*=','shortcut':r'\.(unlockAll|fresh|play|setRoute)\(','domClick':r'\.click\(','end':r'\.over\b','result':r'\.win\b|\.endWin|\bwon\b','skipError':r'catch\s*(?:\([^)]*\))?\s*\{\s*(?:/\*.*?\*/\s*)?\}','fallback':r'QUEST_URL\s*\|\|','reload':r'\.reload\(','persistent':r'launchPersistentContext','forced':r'\.finish\((true|false)\)'}
files={}
folder=Path('scripts')
for f in sorted([*(folder/'inspect').rglob('*'),*(folder/'qa').rglob('*')]):
 if f.suffix not in ('.cjs','.ts','.js','.mjs') or 'test-' in str(f): continue
 s=f.read_text()
 files[str(f.relative_to(folder))]=[k for k,v in rules.items() if re.search(v,s)]
print(len(files),{k:sum(k in row for row in files.values()) for k in rules})
src=Path('src/quest')
refs={}
for f in sorted(src.rglob('*')):
 if f.suffix not in ('.ts','.tsx'):continue
 hits={}
 for n,line in enumerate(f.read_text().splitlines(),1):
  for k,pattern in {'hint':'hintOn','storage':'commit\\(','chest':'openChest\\(|pendingChests|openGrantedChest','gear':'"gear"','coins':r'\.coins\s*[-+]=','record':r'\brecord\(','reward':'addMiles\\(','end':'manualEnd'}.items():
   if re.search(pattern,line):hits.setdefault(k,[]).append(n)
 if hits:refs[str(f.relative_to(src))]=hits
Path('docs/test-evidence-4b/audit.json').write_text(json.dumps(dict(inspectors=files,consumers=refs),separators=(',',':')))
