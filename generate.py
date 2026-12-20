"""Generate independent mock data. Requires only Python 3.10+ and the supplied reference HTML."""
import hashlib,json,csv,io,zipfile,base64,re
from pathlib import Path
sha=lambda b:hashlib.sha256(b).hexdigest()
encode=lambda x:json.dumps(x,sort_keys=True).encode()
def table(rows):
 s=io.StringIO();w=csv.DictWriter(s,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows);return s.getvalue().encode()
lines=lambda rows:b''.join(encode(r)+b'\n' for r in rows)
out=Path('fixtures');out.mkdir(exist_ok=True)
states=['converging','drifting','oscillating','collapsing']
html=Path('index.html').read_text()
for v in (1,2):
 ident=f'L3-VAL-0{v}'
 seeds=[0,1,14,22] if v==1 else [101,202,303,404]
 p=dict(id=ident,seeds=seeds,model='SYNTHETIC-NO-MODEL',synthetic=True)
 old=re.search("'"+ident+"':'([0-9a-f]{64})'",html)[1]
 html=html.replace(old,sha(encode(p)))
 calls=[];plan=[];results=[];obs=[];files={'protocol.json':encode(p)}
 for i in range(196):
  seed=seeds[i//49];tick=10*(1+i%49)
  order=['AB','BA'][(i//49+i%49)%2] if v==1 else ['ABD','BDA','DAB','ADB','DBA','BAD'][i%6]
  rho=round(.45+.05*(i%10),4);high=rho>=.82
  truth=states[i%4];binary=lambda label:'yes' if label=='collapsing' else 'no'
  r=dict(seed=seed,tick=tick,rho_t=rho,events=3 if i%4==3 else 0,gt_regime=truth,gt_collapse_next10=binary(truth),threshold='yes' if high else 'no',threshold_else_converging='collapsing' if high else 'converging',threshold_else_drifting='collapsing' if high else 'drifting')
  row=dict(r,order=order,future_count=10,future_end=tick+10)
  if v==2:
   frames=[dict(rho=round(rho-.01*j,4),drift=.1+.02*(i%7),gamma_mag=.42,entropy=.23,stable=not high,collapse_triggered=high) for j in range(4,-1,-1)]
   obs.append(dict(seed=seed,tick=tick,offsets=[-8,-6,-4,-2,0],frames=frames,future=[{} for _ in range(10)]))
   r['C']=row['C']=states[(i+(i%5==0))%4];row['C_binary']=r['C_binary']=binary(r['C'])
  for k in order:
   label=states[(i+int(i%{'A':2,'B':3,'D':4}[k]==0))%4]
   r[k]=label;r[k+'_binary']=binary(label)
   h=sha(f'MOCK-{v}-{i}-{k}'.encode());row['prompt_'+k+'_sha256']=h
   answer=dict(regime=label,collapse_next10=binary(label),confidence=round(.5+.05*(i%10),2))
   calls.append(dict(phase='scored',call=len(calls)+1,observer=k,seed=seed,tick=tick,order=order,prompt_sha256=h,model=p['model'],structured=True,schema_valid=True,finish_reason='stop',seconds=.25,final_answer=encode(answer).decode()))
  plan.append(row);results.append(r)
 files['frozen-plan.csv']=table(plan)
 if v==1:
  (out/'synthetic-ledger.csv').write_bytes(table(results))
  for s in seeds:
   files[f'results/braid_seed{s}.csv']=table([dict(seed=s,tick=i*10,drift_t=.12,reflex_conf_t=.68,stable_t=True,gamma_mag_t=.33,entropy_t=.17,collapse_triggered_t=False) for i in range(1,50)])
 else:files['observations.jsonl']=lines(obs)
 for kind in (['full'] if v==1 else ['full','partial','corrupt']):
  name=ident+'-SYNTHETIC-'+kind
  a=files.copy();partial=kind!='full';log=calls
  if partial:log=calls[:40]+[dict(calls[40],schema_valid=False,finish_reason='length',final_answer='')]
  else:a['all-pairs.csv' if v==1 else 'all-conditions.csv']=table(results)
  a['model-calls.jsonl']=lines(log)
  m=dict(run_id=name,synthetic=True,protocol_sha256=sha(files['protocol.json']),plan_sha256=sha(files['frozen-plan.csv']),scored_calls=len(log),status='INCOMPLETE' if partial else 'ENGINEERING_PASS',controls_passed=True)
  if v==2:
   m['observations_sha256']=sha(files['observations.jsonl'])
   if not partial:
    def gap(s):
     rr=[r for r in results if r['seed']==s and r['gt_regime']!='collapsing']
     return sum((r['B']==r['gt_regime'])-(r['A']==r['gt_regime']) for r in rr)/len(rr)
    m['primary_B_minus_A']=sum(map(gap,seeds))/4
  a['manifest.json']=encode(m)
  a['SHA256SUMS.txt']=''.join(sha(b)+'  '+k+'\n' for k,b in a.items()).encode()
  if kind=='corrupt':a['manifest.json']+=b' '
  with zipfile.ZipFile(out/(name+'.zip'),'w') as z:
   for k,b in a.items():z.writestr(zipfile.ZipInfo(name+'/'+k),b,zipfile.ZIP_DEFLATED)
script=re.findall('<script>(.*?)</script>',html,re.S)[1]
pin=base64.b64encode(hashlib.sha256(script.encode()).digest()).decode()
html=re.sub("script-src 'sha256-[^']+'","script-src 'sha256-"+pin+"'",html).replace('>Local Observatory<','>Observatory • SYNTHETIC ONLY<').replace('<title>','<title>TEST ONLY • ')
Path('Synthetic-Only.html').write_text(html)
