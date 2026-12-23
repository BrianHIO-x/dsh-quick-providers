
import json, struct, os, sys, tempfile
p = r"D:\3_AI\0.Harness\1.DeepSeekHarness\resources\app.asar"
out_root = os.path.join(tempfile.gettempdir(), "dsh-qp-ref")
with open(p, "rb") as f:
    data = f.read()
header_size = struct.unpack("<I", data[4:8])[0]
json_len = struct.unpack("<I", data[12:16])[0]
header = json.loads(data[16:16+json_len].decode("utf-8"))
data_start = 8 + header_size
prefixes = [
    "/dsh/node_modules/@deepseek-ai/dsh-client-ui-conversation/",
    "/dsh/node_modules/@deepseek-ai/dsh-client-ui-model-selection/",
    "/dsh/node_modules/@deepseek-ai/dsh-client-ui-slots/",
    "/dsh/node_modules/@deepseek-ai/dsh-client-ui-renderer/",
    "/dsh/node_modules/@deepseek-ai/dsh-client-ui-session/",
    "/dsh/node_modules/@deepseek-ai/dsh-client-ui-primitives/",
    "/dsh/node_modules/@deepseek-ai/dsh-api-remote-access/",
    "/dsh/node_modules/@deepseek-ai/dsh-client-modules/",
    "/dsh/node_modules/@deepseek-ai/dsh-client-store/",
    "/dsh/node_modules/@deepseek-ai/dsh/docs/user/develop/",
    "/dsh/node_modules/@deepseek-ai/dsh/docs/api/",
    "/dsh/node_modules/@deepseek-ai/dsh/docs/cordis-primer.md",
    "/dsh/node_modules/@deepseek-ai/dsh/package.json",
]
def walk(node, prefix, out):
    for name, child in node.get("files", {}).items():
        path = prefix + "/" + name
        if "files" in child:
            walk(child, path, out)
        else:
            out.append((path, child.get("offset"), child.get("size", 0)))
out = []
walk(header, "", out)
count = 0
for path, off, size in out:
    if not any(path.startswith(px) for px in prefixes):
        continue
    rel = path[len("/dsh/"):] if path.startswith("/dsh/") else path.lstrip("/")
    dest = os.path.join(out_root, rel)
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    with open(dest, "wb") as f:
        f.write(data[data_start+int(off):data_start+int(off)+size])
    count += 1
print("extracted", count, "to", out_root)
