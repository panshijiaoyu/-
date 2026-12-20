"""真实联网冒烟（只读）：POST /api/engine/topics direction=news，验证返回 direction 字段与 3 条带来源选题。
用法：python .qa/qa_directions_live_growth.py
"""
import json
import time
import urllib.request

URL = "http://127.0.0.1:5174/api/engine/topics"
body = json.dumps({"direction": "growth", "platform": "all", "count": 3}, ensure_ascii=False).encode("utf-8")
req = urllib.request.Request(URL, data=body, headers={"Content-Type": "application/json"}, method="POST")
t0 = time.time()
try:
    with urllib.request.urlopen(req, timeout=240) as r:
        raw = r.read().decode("utf-8")
        data = json.loads(raw)
except Exception as e:  # noqa: BLE001
    print("REQUEST_FAILED:", type(e).__name__, str(e)[:300])
    raise SystemExit(2)
took = time.time() - t0
out = {
    "http_ok": True,
    "wall_seconds": round(took, 1),
    "ok": data.get("ok"),
    "engine": data.get("engine"),
    "model": data.get("model"),
    "provider": data.get("provider"),
    "direction_returned": data.get("direction"),
    "tookMs": data.get("tookMs"),
    "queries": data.get("queries"),
    "failures": data.get("failures"),
    "topicCount": len(data.get("topics", [])),
    "topics": [
        {
            "title": t.get("title"),
            "category": t.get("category"),
            "direction": t.get("direction"),
            "score": t.get("score"),
            "engine": t.get("engine"),
            "sourceLabel": t.get("sourceLabel"),
            "sourceUrl": t.get("sourceUrl"),
            "reasons": len(t.get("reasons", [])),
        }
        for t in data.get("topics", [])
    ],
}
print(json.dumps(out, ensure_ascii=False, indent=2))
with open(".qa/directions_live_growth.json", "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, indent=2)
