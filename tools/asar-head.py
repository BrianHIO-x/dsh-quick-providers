
import json, struct
p = r"D:\3_AI\0.Harness\1.DeepSeekHarness\resources\app.asar"
with open(p, "rb") as f:
    head = f.read(64)
print(head[:32].hex(" "))
vals = struct.unpack("<8I", head[:32])
print(vals)
