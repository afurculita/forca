import json,csv,re,os,collections
B='/Users/afurculita/Developer/dunton/'
d=json.load(open(B+'.work/competitors/catalog/ai.json'))['features']
cats="tabs-and-windows spaces-and-profiles navigation-and-search ai-chat ai-agent ai-memory automation privacy-and-blocking media-and-drm reading-and-capture sync-and-portability developer-and-extensions notes-and-library sharing-and-collaboration platform-and-distribution ui-and-accessibility integrations".split()
ids=[f['id'] for f in d]; assert len(ids)==len(set(ids))
m=collections.Counter()
for f in d:
    assert f['category'] in cats,f['id']; assert f['dunton']['status'] in('has','planned','wont','gap')
    if f['menuPattern']: re.compile(f['menuPattern'],re.I)
    r=f['dunton']['ref']
    if r:
        p=re.sub(r' \(\+.*|\s#\d+.*','',r)
        assert os.path.exists(B+p),(f['id'],p)
    assert f['members']
    for x in f['members']: m[(x['competitor'],x['name'])]+=1
rows=[]
for fn in "ai-chat ai-agent ai-memory automation integrations privacy-and-blocking developer-and-extensions".split():
    for r in csv.DictReader(open(B+'.work/competitors/by-category/'+fn+'.tsv'),delimiter='\t',quoting=csv.QUOTE_NONE): rows.append((r['competitor'],r['name']))
rc=collections.Counter(rows)
assert m==rc,(set(m)^set(rc),[k for k in m if m[k]!=rc[k]])
print('OK',len(d),'features',sum(m.values()),'rows')
print(collections.Counter(f['category'] for f in d)); print(collections.Counter(f['dunton']['status'] for f in d))
