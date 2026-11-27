import sys, re, glob, pymupdf
book = pymupdf.open(sys.argv[1]); lec = pymupdf.open(sys.argv[2]); dist = sys.argv[3]
def words(t): return re.findall(r"[a-z0-9]+", t.lower())
N = 6
def shingles(ws): return {' '.join(ws[i:i+N]) for i in range(len(ws)-N+1)}
src = {}
btext = ' '.join(book[p+16-1].get_text() for p in range(108, 123))
ltext = ' '.join(p.get_text() for p in lec)
src['book'] = shingles(words(btext)); src['lecture'] = shingles(words(ltext))
files = [f for f in glob.glob(dist + '/**/*', recursive=True) if re.search(r'\.(js|html|css|webmanifest|json)$', f)]
print('files scanned', len(files), 'book shingles', len(src['book']))
for f in files:
    t = open(f, encoding='utf-8', errors='ignore').read()
    ws = words(t)
    for name, sh in src.items():
        hits = sorted(shingles(ws) & sh)
        # merge to longest runs
        if hits:
            # find runs of consecutive matching shingles
            run, best, cur = 0, [], []
            for i in range(len(ws)-N+1):
                s = ' '.join(ws[i:i+N])
                if s in sh: cur.append(i)
                else:
                    if cur: best.append((len(cur)+N-1, ' '.join(ws[cur[0]:cur[-1]+N]))); cur=[]
            if cur: best.append((len(cur)+N-1, ' '.join(ws[cur[0]:cur[-1]+N])))
            for L, s in sorted(set(best), reverse=True)[:12]:
                print(f.split('dist')[-1], name, L, '|', s[:160])
