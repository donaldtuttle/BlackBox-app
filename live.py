"""Stream only the included synthetic example into a NEW temporary folder."""
import json,tempfile,time,zipfile
from pathlib import Path
root=Path(tempfile.mkdtemp(prefix='BlackBox-SYNTHETIC-'))
with zipfile.ZipFile('fixtures/L3-VAL-02-SYNTHETIC-partial.zip') as z:
 def get(n):return z.read('L3-VAL-02-SYNTHETIC-partial/'+n)
 for n in ['protocol.json','observations.jsonl','frozen-plan.csv']:(root/n).write_bytes(get(n))
 m=json.loads(get('manifest.json'))
 rows=get('model-calls.jsonl').splitlines(True)
 (root/'manifest.json').write_text(json.dumps(dict(m,scored_calls=0,status='SIMULATED_LIVE')))
 print('In Synthetic-Only.html choose Watch folder and select',root)
 input('Press Enter to start 41 synthetic calls. ')
 with (root/'model-calls.jsonl').open('xb') as f:
  for i,r in enumerate(rows,1):
   f.write(r);f.flush();print(i,flush=True);time.sleep(1)
 (root/'manifest.json').write_bytes(get('manifest.json'))
 print('Simulation complete. Disconnect and remove this temporary folder when finished.',root)
