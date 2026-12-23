
import json, struct, sys
p = r"D:\3_AI\0.Harness\1.DeepSeekHarness\resources\app.asar"
with open(p, "rb") as f:
    data = f.read()
header_size = struct.unpack("<I", data[4:8])[0]
json_len = struct.unpack("<I", data[12:16])[0]
header = json.loads(data[16:16+json_len].decode("utf-8"))
def walk(node, prefix, out):
    for name, child in node.get("files", {}).items():
        path = prefix + "/" + name
        if "files" in child:
            walk(child, path, out)
        else:
            out.append((path, child.get("size", 0)))
out = []
walk(header, "", out)
print("TOTAL", len(out))
terms = sys.argv[1:] or ["client-modules", "slots"]
for path, size in out:
    low = path.lower()
    if any(t.lower() in low for t in terms):
        print(path, size)
