"""Validate Agent Skills: frontmatter, name matches folder, a real body; plus JSON manifests."""
import glob, json, os, re, sys

pattern, manifests = sys.argv[1], sys.argv[2:]
for m in manifests:
    json.load(open(m))
    print("manifest ok:", m)
files = sorted(glob.glob(pattern))
bad = []
for f in files:
    s = open(f).read()
    fm = re.match(r"^---\n(.*?)\n---\n", s, re.S)
    name = re.search(r"^name:\s*(.+)$", fm.group(1), re.M) if fm else None
    desc = re.search(r"^description:\s*(.+)$", fm.group(1), re.M) if fm else None
    folder = os.path.basename(os.path.dirname(f))
    body = s.split("---", 2)[2].strip() if fm else ""
    ok = bool(fm and name and desc and name.group(1).strip().strip('"') == folder and len(body) > 50)
    print(("ok  " if ok else "BAD ") + folder + (f"  (name={name.group(1).strip()})" if name else "  (no name)"))
    if not ok:
        bad.append(f)
print(f"{len(files)} skills, {len(bad)} problems")
sys.exit(1 if bad or not files else 0)
