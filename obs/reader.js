// Local Observatory reader. No filesystem extraction, network, or execution of archive content.
const OBS=(()=>{
 const dec=new TextDecoder('utf-8',{fatal:true}), states=['collapsing','converging','drifting','oscillating']
 const fail=msg=>{throw Error(msg)}, ok=(v,m='Inconsistent Observatory data')=>v||fail(m)
 const limit=32*1024*1024
 const digest=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),b=>b.toString(16).padStart(2,'0')).join('')
 async function unzip(file){
   ok(file.size<=limit,'Select an original results ZIP under 32 MiB.')
   const a=new Uint8Array(await file.arrayBuffer()),v=new DataView(a.buffer),u=i=>v.getUint16(i,true),w=i=>v.getUint32(i,true)
   let e=a.length-22
   for(;e>=Math.max(0,a.length-65557);e--)if(w(e)===0x06054b50&&e+22+u(e+20)===a.length)break
   ok(e>=0&&w(e)===0x06054b50&&!w(e+4)&&u(e+8)===u(e+10)&&u(e+10)<=128,'Expected a complete Observatory ZIP.')
   let p=w(e+16),total=0,prefix=null
   const files=new Map()
   for(let i=0;i<u(e+10);i++){
     ok(p+46<=e&&w(p)===0x02014b50,'Broken directory')
     const len=u(p+28),name=dec.decode(a.slice(p+46,p+46+len)),method=u(p+10),size=w(p+24),packed=w(p+20),q=w(p+42)
     ok(!(u(p+8)&1)&&[0,8].includes(method)&&q+30<=e&&w(q)===0x04034b50,'Unsupported ZIP entry')
     const start=q+30+u(q+26)+u(q+28)
     ok(start+packed<=w(e+16)&&name===dec.decode(a.slice(q+30,q+30+u(q+26)))&&!name.includes('..')&&!/[\\:\x00]/.test(name)&&!name.startsWith('/'),'Invalid ZIP path')
     p+=46+len+u(p+30)+u(p+32)
     if(name.endsWith('/'))continue
     const parts=name.split('/')
     if(prefix===null)prefix=parts[0]
     ok(parts[0]===prefix&&parts.length>1,'Choose the original run ZIP, not a folder of runs.')
     const key=parts.slice(1).join('/')
     ok(!files.has(key)&&size<=12*1024*1024&&(total+=size)<=limit,'Duplicate entry or archive too large')
     let b=a.slice(start,start+packed)
     if(method===8){
       const stream=new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
       b=new Uint8Array(size)
       let off=0
       for(;;){
         const {done,value}=await stream.read()
         if(done)break
         if(off+value.length>size){await stream.cancel();fail('Oversized entry')}
         b.set(value,off);off+=value.length
       }
       ok(off===size)
     }
     ok(b.length===size)
     files.set(key,b)
   }
   ok(files.has('SHA256SUMS.txt')&&files.has('manifest.json'),'Open a launcher results ZIP for L3-VAL-01 or L3-VAL-02.')
   const verified=new Set()
   for(const line of dec.decode(files.get('SHA256SUMS.txt')).trim().split(/\r?\n/)){
     const m=/^([a-f0-9]{64})  (.+)$/.exec(line)
     ok(m&&files.has(m[2])&&!verified.has(m[2])&&await digest(files.get(m[2]))===m[1],'File checksum mismatch')
     verified.add(m[2])
   }
   ok(verified.size===files.size-1&&!verified.has('SHA256SUMS.txt'),'Incomplete checksum list')
   return {get:n=>files.has(n)?dec.decode(files.get(n)):null,count:verified.size,hashes:files}
 }
 function csv(s){
   if(!s)return []
   const rows=[]
   let buf='',row=[],quoted=false
   for(let i=0;i<=s.length;i++){
     const ch=i===s.length?'\n':s[i]
     if(ch==='"'){
       if(quoted&&s[i+1]==='"'){buf+='"';i++}else quoted=!quoted
     }else if(!quoted&&(ch===','||ch==='\n')){
       ok(row.length<512,'Too many CSV columns');row.push(buf);buf=''
       if(ch==='\n'){
         if(row.length>1){ok(rows.length<4097,'Too many CSV rows');rows.push(row)}
         row=[]
       }
     }else if(quoted||ch!=='\r')buf+=ch
   }
   ok(!quoted&&rows.length>1,'No complete CSV rows')
   const keys=rows.shift()
   ok(new Set(keys).size===keys.length)
   return rows.map(r=>{ok(r.length===keys.length,'Uneven CSV row');return Object.fromEntries(keys.map((k,i)=>[k,r[i]]))})
 }
 function records(s,live){
   if(!s)return []
   if(live&&!s.endsWith('\n'))s=s.slice(0,s.lastIndexOf('\n')+1)
   return s.split(/\r?\n/).filter(Boolean).map(l=>JSON.parse(l))
 }
 const versions={'L3-VAL-01':'6b7d488f19f77a0c96b6d051a3da1b1965fd8b87c7dab6f537cb24e3cb32b72c','L3-VAL-02':'c2366afae15c679d0ce50c96e7c55ca296b8f9b81a7a317c46ced246f99b6c58'}
 function num(x){
   if(typeof x!=='number'&&(typeof x!=='string'||x.trim()===''))return null
   return Number.isFinite(+x)?+x:null
 }
 const flag=x=>x==='True'?true:x==='False'?false:null
 const key=r=>r.seed+'/'+r.tick
 function valid(a){
   return a&&states.includes(a.regime)&&['yes','no'].includes(a.collapse_next10)&&typeof a.confidence==='number'&&a.confidence>=0&&a.confidence<=1
 }
 async function parse(src,live=false){
   const get=src.get, m=JSON.parse(get('manifest.json')),p=JSON.parse(get('protocol.json'))
   ok(p&&m&&Object.hasOwn(versions,p.id)&&typeof m.run_id==='string'&&m.run_id.startsWith(p.id+'-'),'Select one L3-VAL-01 or L3-VAL-02 results folder.')
   const hash=async n=>digest(src.hashes?.get(n)??new TextEncoder().encode(get(n)))
   ok(await hash('protocol.json')===versions[p.id]&&m.protocol_sha256===versions[p.id],'Unexpected protocol version')
   const v2=p.id==='L3-VAL-02', tags=v2?['A','B','D']:['A','B'], width=tags.length
   const plan=csv(get('frozen-plan.csv')),calls=records(get('model-calls.jsonl'),live)
   if(!live||m.plan_sha256)ok(await hash('frozen-plan.csv')===m.plan_sha256,'Frozen plan hash mismatch')
   ok(plan.length===196&&calls.length<=196*width,'Incorrect schedule size')
   const frames=new Map()
   if(v2){
     if(!live||m.observations_sha256)ok(await hash('observations.jsonl')===m.observations_sha256,'Observation hash mismatch')
     for(const o of records(get('observations.jsonl'),live)){
       ok(o.frames.length===5&&o.future.length===10&&o.offsets.join()==='-8,-6,-4,-2,0')
       frames.set(key(o),o.frames.at(-1))
     }
     ok(frames.size===196,'Waiting for complete observations')
   }else for(const s of p.seeds)for(const o of csv(get('results/braid_seed'+s+'.csv'))){
     frames.set(key(o),{drift:o.drift_t,reflex:o.reflex_conf_t,stable:flag(o.stable_t),gamma_mag:o.gamma_mag_t,entropy:o.entropy_t,collapse_triggered:flag(o.collapse_triggered_t)})
   }
   let validCalls=0
   const windows=plan.map((r,i)=>{
     const t=+r.tick,seed=+r.seed,order=v2?['ABD','BDA','DAB','ADB','DBA','BAD'][i%6]:(Math.floor(i/49)+i%49)%2?'BA':'AB'
     ok(num(r.seed)!==null&&seed===p.seeds[Math.floor(i/49)]&&t===i%49*10+10&&r.order===order&&+r.future_count===10&&+r.future_end===t+10&&states.includes(r.gt_regime)&&num(r.rho_t)!==null,'Window or order mismatch')
     const f=frames.get(key(r))
     if(v2)ok(f&&num(f.rho)!==null&&Math.abs(f.rho-r.rho_t)<.000051,'Observation mismatch')
     const high=+r.rho_t>=.82
     ok(r.threshold_else_converging===(high?'collapsing':'converging')&&r.threshold_else_drifting===(high?'collapsing':'drifting'))
     const preds={},errors=[]
     for(let n=0;n<width;n++){
       const j=i*width+n, q=calls[j],s=order[n]
       if(!q)continue
       ok(q.phase==='scored'&&q.call===j+1&&q.tick===t&&q.seed===seed&&q.observer===s&&q.order===order&&/^[a-f0-9]{64}$/.test(q.prompt_sha256)&&q.prompt_sha256===r['prompt_'+s+'_sha256'],'Call order or prompt mismatch')
       if(q.error||q.schema_valid!==true||q.finish_reason!=='stop'){
         errors.push('Seed '+seed+' · tick '+t+' · call '+q.call+' · '+s+' · '+(q.finish_reason==='length'?'token limit':q.error||'invalid output'))
         preds[s]={error:true,q};continue
       }
       const a=JSON.parse(q.final_answer)
       ok(q.model===p.model&&valid(a)&&q.structured===true,'Invalid model record')
       preds[s]={label:a.regime,confidence:a.confidence,binary:a.collapse_next10,q}
       validCalls++
     }
     if(v2){ok(states.includes(r.C));preds.C={label:r.C,binary:r.C_binary}}
     for(const [k,v] of [['conv',r.threshold_else_converging],['drift',r.threshold_else_drifting]])preds[k]={label:v,binary:r.threshold}
     return {seed,t,rho:+r.rho_t,drift:num(f?.drift),reflex:num(f?.reflex),stability:f?.stable,trigger:f?.collapse_triggered,gamma:num(f?.gamma_mag),entropy:num(f?.entropy),target:r.gt_regime,events:num(r.events),preds,errors,complete:tags.every(s=>!!preds[s]?.label),order}
   })
   const rows=windows.slice(0,Math.ceil(calls.length/width)),done=rows.filter(r=>r.complete)
   if(!live){
     ok(m.scored_calls===calls.length,'Call count mismatch')
     if(m.status==='ENGINEERING_PASS')ok(done.length===196&&m.controls_passed===true&&validCalls===calls.length,'Contradictory pass status')
     const final=get(v2?'all-conditions.csv':'all-pairs.csv')
     if(m.status==='ENGINEERING_PASS')ok(final,'Missing final CSV')
     const compare=csv(final)
     if(final)ok(compare.length===196)
     for(const [i,r] of compare.entries()){
       const w=rows[i]
       ok(w&&key(r)===w.seed+'/'+w.t&&r.gt_regime===w.target&&tags.every(k=>r[k]===(w.preds[k]?.label||''))&&(!v2||r.C===w.preds.C.label),'Result CSV disagrees with log')
     }
   }
   return {id:m.run_id,version:p.id,v2,seeds:p.seeds,model:p.model,status:m.status,live,rows,done,tags,total:196*width,calls:calls.length,validCalls,checks:src.count,errors:rows.flatMap(r=>r.errors),primary:m.primary_B_minus_A}
 }
 async function folder(dir){
   let bytes=0
   const data=new Map()
   async function read(n,h=dir,optional=false){
     try{
       const file=await (await h.getFileHandle(n.split('/').at(-1))).getFile()
       ok((bytes+=file.size)<=32*1024*1024,'Run too large')
       data.set(n,await file.text())
     }catch(e){if(!(optional&&e.name==='NotFoundError'))throw e}
   }
   for(const n of ['manifest.json','protocol.json','frozen-plan.csv'])await read(n)
   const p=JSON.parse(data.get('protocol.json'))
   if(p.id==='L3-VAL-02')await read('observations.jsonl')
   else if(p.id==='L3-VAL-01'){
     let sub
     try{sub=await dir.getDirectoryHandle('results')}catch(e){if(e.name!=='NotFoundError')throw e}
     if(sub)for(const s of [0,1,14,22])await read('results/braid_seed'+s+'.csv',sub,true)
   }
   await read('model-calls.jsonl',dir,true)
   return parse({get:n=>data.get(n)??null},true)
 }
 function score(rows,k){
   let hits=0,n=0
   for(const r of rows)if(r.complete){n++;hits+=r.preds[k].label===r.target}
   return {hits,n,rate:n?hits/n:null}
 }
 function summary(d){
   if(d.live||d.status!=='ENGINEERING_PASS'||d.done.length!==196)return 'Primary result withheld'
   if(!d.v2)return 'Validation · seeds 1, 14, 22'
   const gaps=d.seeds.map(s=>{
     const rows=d.done.filter(r=>r.seed===s&&r.target!=='collapsing')
     return rows.length?score(rows,'B').rate-score(rows,'A').rate:null
   })
   if(gaps.includes(null))return 'Primary result withheld'
   const diff=gaps.reduce((a,b)=>a+b,0)/4
   ok(Number.isFinite(d.primary)&&Math.abs(diff-d.primary)<1e-9,'Primary estimate mismatch')
   return 'Noncollapsing B − A · '+(diff>=0?'+':'')+(diff*100).toFixed(2)+' pp'
 }
 function ledger(s){
   const seeds=[0,1,14,22],rows=csv(s).map((r,i)=>{
     const rho=num(r.rho_t),t=+r.tick,seed=+r.seed
     ok(rho!==null&&num(r.seed)!==null&&seed===seeds[Math.floor(i/49)]&&t===10*(i%49+1)&&states.includes(r.gt_regime)&&['yes','no'].includes(r.A_binary)&&['yes','no'].includes(r.B_binary),'Expected a VAL-01 scoring ledger')
     const preds={A:{label:r.A,binary:r.A_binary},B:{label:r.B,binary:r.B_binary},conv:{label:r.threshold_else_converging,binary:r.threshold},drift:{label:r.threshold_else_drifting,binary:r.threshold}}
     ok(Object.values(preds).every(p=>states.includes(p.label)&&['yes','no'].includes(p.binary)))
     return {seed,t,rho,preds,errors:[],complete:true,target:r.gt_regime,events:num(r.events)}
   })
   ok(rows.length===196,'Expected 196 VAL-01 ledger rows')
   return {id:'L3-VAL-01 / CSV ledger',ledger:true,status:'Ledger only · unverified source',rows,done:rows,seeds,tags:['A','B'],errors:[]}
 }
 return {parse,unzip,folder,csv,score,summary,digest,ledger}
})()
