import hashlib,base64,re
from pathlib import Path

def hashjs(s):
    return base64.b64encode(hashlib.sha256(s.encode()).digest()).decode()

def read(name):
    return Path(name).read_text(encoding='utf-8')

s = read('base.html')
sources = ['obs/reader.js', 'obs/ui.js', 'v2/engine.js', 'v2/ui.js', 'v2/route.js']
js = '(()=>{\n' + '\n'.join(map(read, sources)) + '\n})();'
assert '</script' not in js.lower()
panel = read('v2/panel').replace('<main id="sdloaded"', read('v2/landing')+'<main id="sdloaded"')
s = s.replace('<div id="root"></div>', read('obs/panel')+panel+'<div id="root"></div>')
s = s.replace('</body>','<script>'+js+'</script></body>').replace("script-src ","script-src 'sha256-"+hashjs(js)+"' ")
s = s.replace(
    'Explore Dynamics and Agent traces, replay an R¹² recording and compare experimental forks locally.',
    'Replay R¹² or State Dynamics Lab sessions, compare forks and inspect trace or Observatory files locally.'
)
scripts = re.findall(r'<script>(.*?)</script>',s,re.S)
assert len(scripts)==2 and all(hashjs(j) in s for j in scripts)
assert scripts[0]==re.search(r'<script>(.*?)</script>',read('base.html'),re.S)[1]
Path('index.html').write_text(s,encoding='utf-8')
print(hashjs(js))
