import json, re, glob
ok = True
for p in ['index.html', 'kontak.html', '404.html'] + glob.glob('case-studies/*.html'):
    h = open(p).read()
    for m in re.findall(r'<script type="application/ld\+json">(.*?)</script>', h, re.S):
        try:
            json.loads(m)
        except Exception as e:
            ok = False; print('BAD', p, e)
    if 'kontak' not in p and '404' not in p:
        assert 'rel="preload"' in h, p
print('all valid' if ok else 'errors')
