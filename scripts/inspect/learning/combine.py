"""Replace only rerun cells. Assert the complete paired sample survives."""
import json
import sys
from pathlib import Path
root=Path(sys.argv[1])
key=lambda r:(r["id"],r["level"],r["skill"],r["knows"],r["seed"])
def rows(path):
    data=json.loads((root/path).read_text())
    indexed={key(r):r for r in data}
    assert len(data)==len(indexed)
    return indexed
base=rows(sys.argv[2])
for patch in sys.argv[3:-1]:
    new=rows(patch)
    assert new.keys()<=base.keys()
    base.update(new)
(root/sys.argv[-1]).write_text(json.dumps(list(base.values()),separators=(",",":"))+"\n")
