# The title of every built-in video, as YouTube gives it: python3 tools/video_titles.py [--all]
# Asks YouTube's public oEmbed for each video of exercise-videos.json that tests/video-titles.json has no title for (--all: every one again; only the video's id is sent)
# and writes the titles there. A video YouTube no longer has is named and goes into "gone": take it off its exercise in exercise-videos.json, then python3 tools/embed.py.
# Then `node tests/run.js` (tests/video-names.test.js lists every exercise whose video's title does not name it, or names a neighbour better). Watch those; the right ones go into "read" by hand.
import json, os, sys, datetime, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
videos = json.load(open(f"{ROOT}/exercise-videos.json", encoding="utf-8")); p = f"{ROOT}/tests/video-titles.json"; kept = json.load(open(p, encoding="utf-8"))
ids = sorted(set(videos.values())); ask = ids if "--all" in sys.argv else [i for i in ids if not kept["titles"].get(i)]
def title(i):
  try:
    with urllib.request.urlopen(f"https://www.youtube.com/oembed?format=json&url=https://youtu.be/{i}", timeout=15) as r: return json.load(r)["title"]
  except urllib.error.HTTPError as e: return e.code if e.code in (400, 401, 403, 404) else None   # 404: deleted; 401 or 403: private, or not to be shown inside another page; 429 or a fault of YouTube's own: no answer, asked again at the next run
  except Exception: return None                               # no answer: asked again at the next run
with ThreadPoolExecutor(8) as pool: got = dict(zip(ask, pool.map(title, ask)))
gone = set(kept["gone"])
for i, t in got.items():
  if isinstance(t, str): kept["titles"][i] = t; gone.discard(i)
  elif isinstance(t, int): gone.add(i); kept["titles"].pop(i, None); print("gone from YouTube (%d):" % t, ", ".join(n for n, v in videos.items() if v == i))
  else: print("no answer for", i)
kept["titles"] = {i: kept["titles"][i] for i in ids if i in kept["titles"]}; kept["gone"] = sorted(gone); kept["read"] = {n: i for n, i in kept["read"].items() if videos.get(n) == i}
if any(isinstance(t, str) for t in got.values()): kept["asked"] = datetime.date.today().isoformat()
line = lambda d: ",\n".join(json.dumps(k, ensure_ascii=False) + ": " + json.dumps(v, ensure_ascii=False) for k, v in d.items())
open(p, "w", encoding="utf-8").write('{\n"asked": ' + json.dumps(kept["asked"]) + ',\n"titles": {\n' + line(kept["titles"]) + '\n},\n"read": {\n' + line(kept["read"]) + '\n},\n"gone": ' + json.dumps(kept["gone"]) + "\n}\n")
print(f"asked {len(ask)} of {len(ids)} videos; {len(kept['titles'])} titles kept, {len(kept['gone'])} gone")
