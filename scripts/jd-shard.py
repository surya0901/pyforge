"""Builds the Copy JD and LinkedIn files the Openings tab reads (public/jd/).

  python3 scripts/jd-shard.py TRACKER_DATA_DIR EXTRA_JD.json LINKEDIN.json OUT_DIR [--full]

TRACKER_DATA_DIR  swe-job-tracker/public/data (apply-feed.json, postings.json.gz)
EXTRA_JD.json     {job id: text} for roles the tracker has no text for (scout finds)
LINKEDIN.json     {role key: 1 or 0}, from the LinkedIn check
--full            also bundle the tracker's text for every role scoring 80+ (the claude.ai copy,
                  which can't fetch the tracker's postings file); without it only EXTRA_JD goes in.
"""
import gzip, json, os, re, sys
from datetime import datetime, timezone

SHARDS = 16

def shard_of(i: str) -> int:  # FNV-1a over UTF-16 code units, same as src/lib/jobText.ts
    h = 0x811C9DC5
    b = i.encode('utf-16-le')
    for k in range(0, len(b), 2):
        h ^= b[k] | (b[k + 1] << 8)
        h = (h * 0x01000193) & 0xFFFFFFFF
    return h % SHARDS

def role_key(company: str, title: str) -> str:  # same as roleKey in src/lib/feed.ts
    c = re.sub(r'[^a-z0-9]', '', re.sub(r'\(.*?\)', '', str(company).lower()))
    t = re.sub(r'[^a-z0-9]', '', re.sub(r'\b(19|20)\d\d\b', '', str(title).lower()))
    return f'{c}|{t}'

def main():
    data, extra, li, out = sys.argv[1:5]
    full = '--full' in sys.argv
    texts = {}
    if full:
        jobs = json.load(open(os.path.join(data, 'apply-feed.json')))['jobs']
        posts = json.load(gzip.open(os.path.join(data, 'postings.json.gz')))
        for j in jobs:
            if (j.get('fit') or {}).get('score', 0) >= 80 and posts.get(j['id']):
                texts[j['id']] = posts[j['id']]
    texts.update(json.load(open(extra)) if os.path.exists(extra) else {})
    os.makedirs(out, exist_ok=True)
    parts = [dict() for _ in range(SHARDS)]
    for i, t in texts.items():
        parts[shard_of(i)][i] = t
    for n, p in enumerate(parts):
        json.dump(p, open(os.path.join(out, f'{n}.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    lim = json.load(open(li)) if os.path.exists(li) else {}
    meta = {'generatedAt': datetime.now(timezone.utc).isoformat(timespec='seconds').replace('+00:00', 'Z'), 'li': lim}
    json.dump(meta, open(os.path.join(out, 'meta.json'), 'w'), separators=(',', ':'))
    print(f'{len(texts)} descriptions, {len(lim)} LinkedIn checks ({sum(lim.values())} on LinkedIn)')

if __name__ == '__main__':
    main()
