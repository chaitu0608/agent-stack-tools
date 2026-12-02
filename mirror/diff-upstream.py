"""Compare a copy with the upstream checkout it came from.

usage: python3 diff-upstream.py <upstream_dir> <copy_dir> [--json]
Prints removed, added and modified files (byte comparison, .git ignored).
"""
import json
import os
import sys


def files(root):
    out = {}
    for d, dirs, fs in os.walk(root):
        dirs[:] = [x for x in dirs if x != ".git"]
        for f in fs:
            p = os.path.join(d, f)
            if os.path.islink(p):
                continue
            out[os.path.relpath(p, root)] = p
    return out


def same(a, b):
    if os.path.getsize(a) != os.path.getsize(b):
        return False
    with open(a, "rb") as x, open(b, "rb") as y:
        return x.read() == y.read()


up, cp = sys.argv[1], sys.argv[2]
U, C = files(up), files(cp)
removed = sorted(set(U) - set(C))
added = sorted(set(C) - set(U))
modified = sorted(k for k in set(U) & set(C) if not same(U[k], C[k]))
result = {"removed": removed, "added": added, "modified": modified, "unchanged": len(set(U) & set(C)) - len(modified)}
if "--json" in sys.argv:
    print(json.dumps(result))
else:
    for k in ("removed", "added", "modified"):
        print(f"{k} ({len(result[k])}):")
        for f in result[k][:40]:
            print("  " + f)
    print("unchanged:", result["unchanged"])
