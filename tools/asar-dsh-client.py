
import json, struct, os
p = r"D:\3_AI\0.Harness\1.DeepSeekHarness\resources\app.asar"
with open(p, "rb") as f:
    data = f.read()
header_size = struct.unpack("<I", data[4:8])[0]
json_len = struct.unpack("<I", data[12:16])[0]
header = json.loads(data[16:16+json_len].decode("utf-8"))
data_start = 8 + header_size
def walk(node, prefix, out):
    for name, child in node.get("files", {}).items():
        path = prefix + "/" + name
        if "files" in child:
            walk(child, path, out)
        else:
            out.append((path, child.get("offset"), child.get("size", 0)))
out = []
walk(header, "", out)
for path, off, size in out:
    if not path.endswith("/package.json"):
        continue
    try:
        raw = data[data_start+int(off):data_start+int(off)+size]
        pkg = json.loads(raw.decode("utf-8"))
    except Exception:
        continue
    dsh = pkg.get("dsh") or {}
    client = dsh.get("client")
    if client:
        print(path, "|", pkg.get("name"), "|", json.dumps(client, ensure_ascii=False))
