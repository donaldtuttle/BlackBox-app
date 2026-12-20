import hashlib,base64,re
from pathlib import Path
def hashjs(s):return base64.b64encode(hashlib.sha256(s.encode()).digest()).decode()
s=Path('base.html').read_text()
js='(()=>{\n'+Path('obs/reader.js').read_text()+'\n'+Path('obs/ui.js').read_text()+'\n})();'
s=s.replace('<div id="root"></div>',Path('obs/panel').read_text()+'<div id="root"></div>').replace('</body>','<script>'+js+'</script></body>').replace("script-src ","script-src 'sha256-"+hashjs(js)+"' ")
s=s.replace(
 'Explore Dynamics and Agent traces, replay an R¹² recording and compare experimental forks locally.',
 'Explore Dynamics and Agent traces, replay an R¹² recording, compare experimental forks, and inspect a local Observatory run. Offline.'
)
scripts=re.findall(r'<script>(.*?)</script>',s,re.S)
assert len(scripts)==2 and all(hashjs(j) in s for j in scripts)
Path('index.html').write_text(s)
print(hashjs(js))
