const $=id=>document.getElementById('ob'+id),root=document.getElementById('root')
let d,rows=[],index=0,playTimer,poll,epoch=0,following=false
const say=(s,error=false)=>{$('msg').textContent=s;$('msg').className=error?'warn':''}
function pause(){clearInterval(playTimer);playTimer=null;$('play').textContent='Play'}
function disconnect(){
 epoch++;clearTimeout(poll);pause();following=false;$('stop').hidden=$('follow').hidden=true
 if(d?.live)say('Disconnected · last snapshot retained')
}
function pauseHost(){
 // Native R¹² uses a text button. The trace player uses an accessible label.
 const btn=root.querySelector('button[aria-label="Pause"]') ||
    Array.from(root.querySelectorAll('.r12-desk button')).find(b=>b.textContent.trim()==='Pause')
 btn?.click()
}
function mode(on){
 if(root.hidden===on)return
 if(on)pauseHost()
 root.hidden=on;$('').hidden=!on
 $('orig').setAttribute('aria-pressed',String(!on));$('mode').setAttribute('aria-pressed',String(on))
 if(on){
  if(window===window.top&&location.hash!=='#observatory')history.replaceState(null,'','#observatory')
  draw()
 }else{
  disconnect()
  if(window===window.top&&location.hash==='#observatory')history.replaceState(null,'',location.href.split('#')[0])
 }
}
$('orig').onclick=()=>mode(false);$('mode').onclick=()=>mode(true)
window.addEventListener('hashchange',()=>mode(location.hash==='#observatory'))
document.addEventListener('keydown',e=>{
 if(!root.hidden)return
 const tag=e.target?.tagName||''
 const field=tag==='INPUT'||tag==='SELECT'||tag==='TEXTAREA'
 if(!field&&rows.length){
  if(e.code==='Space'&&tag!=='BUTTON'&&tag!=='SUMMARY'&&tag!=='A'){e.preventDefault();playTimer?pause():play()}
  else if(e.key==='ArrowLeft'){e.preventDefault();seek(index-1)}
  else if(e.key==='ArrowRight'){e.preventDefault();seek(index+1)}
  else if(e.key==='Home'){e.preventDefault();seek(0)}
  else if(e.key==='End'){e.preventDefault();seek(rows.length-1)}
 }
 e.stopPropagation()
},true)
const fmt=(v,n=3)=>v==null?'—':typeof v==='boolean'?(v?'yes':'no'):Number(v).toFixed(n)
function strip(id,values){
 const el=$(id);el.replaceChildren()
 for(const [k,v] of values){
   const box=document.createElement('div'),label=document.createElement('small'),value=document.createElement('strong')
   label.textContent=k;value.textContent=v;box.append(label,value);el.append(box)
 }
}
function token(name,fallback){
 const v=getComputedStyle(document.documentElement).getPropertyValue(name).trim()
 return v||fallback
}
function draw(){
 if(!rows.length||$('').hidden)return
 const c=$('plot'),w=c.clientWidth,h=176,px=window.devicePixelRatio||1
 if(!w)return
 c.width=w*px;c.height=h*px
 const g=c.getContext('2d');g.scale(px,px)
 const accent=token('--color-accent','#97d9b6'),info=token('--color-info','#8aa4b5'),warn=token('--color-warn','#c4a574')
 const muted=token('--color-muted','#abb8b0'),line=token('--color-line','#323b37'),faint=token('--color-faint','#8b9891'),fg=token('--color-fg','#e7ebe8')
 const vals=rows.flatMap(r=>[r.rho,r.drift].filter(v=>v!=null&&Number.isFinite(v)))
 const top=Math.max(1,...vals),bottom=Math.min(0,...vals)
 const x=i=>42+(w-58)*i/Math.max(1,rows.length-1),y=v=>12+132*(top-v)/(top-bottom||1)
 function stroke(a,b,c,e,color){g.strokeStyle=color;g.beginPath();g.moveTo(a,b);g.lineTo(c,e);g.stroke()}
 g.font='11px "IBM Plex Mono", ui-monospace, monospace'
 for(const a of [bottom,(top+bottom)/2,top,.82]){
   g.fillStyle=a===.82?warn:muted;g.fillText(fmt(a,2),1,y(a)+4)
   g.setLineDash(a===.82?[4,5]:[]);stroke(42,y(a),w-14,y(a),a===.82?warn:line)
 }
 g.setLineDash([])
 rows.forEach((r,i)=>{
   const prev=rows[i-1]
   if(prev?.seed!==r.seed){stroke(x(i),8,x(i),150,faint);g.fillStyle=muted;g.fillText(w<450?'S'+(d.seeds.indexOf(r.seed)+1):String(r.seed),Math.min(x(i)+2,w-70),167)}
   if(!r.complete){g.fillStyle=warn;g.fillRect(x(i)-3,4,6,6)}
   for(const [k,color] of [['rho',accent],['drift',info]]){
     if(r[k]==null)continue
     if(prev?.seed===r.seed&&prev[k]!=null)stroke(x(i-1),y(prev[k]),x(i),y(r[k]),color)
     if(i===index||!prev){g.fillStyle=color;g.beginPath();g.arc(x(i),y(r[k]),4,0,Math.PI*2);g.fill()}
   }
 })
 stroke(x(index),5,x(index),151,/^#[0-9a-fA-F]{6}$/.test(fg)?fg+'99':'#e7ebe899')
}
function render(){
 if(!d)return
 rows=d.rows.filter(r=>!$('seed').value||r.seed===+$('seed').value)
 $('details').hidden=$('forecast').hidden=!rows.length
 if(!rows.length)return
 index=following?rows.length-1:Math.max(0,Math.min(rows.length-1,index))
 $('pos').max=rows.length-1;$('pos').value=index
 $('follow').textContent=following?'Following latest':'Follow latest'
 const r=rows[index]
 draw()
 strip('values',[['Tick',r.t],['ρ',fmt(r.rho,4)],['Drift',fmt(r.drift,4)],['|Γ|',fmt(r.gamma)],['Entropy',fmt(r.entropy)],['P_Conf',fmt(r.reflex)],['Stable',fmt(r.stability)],['Triggered',fmt(r.trigger)]])
 $('tick').textContent='Seed '+r.seed+'  /  Tick '+r.t+(r.order?'  ·  '+r.order:'')
 $('truth').textContent=r.complete?'Next 10 ticks · '+r.target+' · '+fmt(r.events,0)+' collapse events':'Incomplete window · excluded from scores'
 const subset=$('subset').value,scored=rows.filter(a=>subset==='nc'?a.target!=='collapsing':subset==='fresh'?a.seed!==0:true)
 const names=d.v2?{A:'A · Current',B:'B · History',C:'C · Persistence',D:'D · History + rule'}:{A:'Observer A',B:'Observer B'}
 $('table').replaceChildren()
 for(const [k,name] of Object.entries({...names,conv:'Threshold → converging',drift:'Threshold → drifting'})){
   const p=d.live&&!r.complete&&!d.tags.includes(k)?null:r.preds[k],s=OBS.score(scored,k),tr=document.createElement('tr')
   const add=v=>{const td=document.createElement('td');td.textContent=v;tr.append(td);return td}
   add(name)
   const match=r.complete&&p?.label===r.target
   add(p?.error?'Invalid':(p?.label??'—')+(match?' ✓':'')).className=match?'yes':p?.error?'warn':''
   add(p?.binary??'—');add(fmt(p?.confidence,2));add(p?.q?.seconds!=null?fmt(p.q.seconds,2)+' s':'—')
   const cell=add(s.n?s.hits+'/'+s.n+'  ·  '+fmt(s.rate*100,1)+'%':'—')
   const bar=document.createElement('div'),fill=document.createElement('i')
   bar.className='meter';fill.style.width=(s.rate||0)*100+'%';bar.append(fill);cell.append(bar)
   $('table').append(tr)
 }
 $('foot').textContent='✓ Correct regime at selected tick. Accuracy pools complete windows across the selected seed range and subset, independent of playback position. '+(d.v2?'C is deterministic.':'Seed 0 is exploratory.')
}
function accept(data,first){
 const note=data.ledger?'No call log or integrity manifest':data.live?'Folder snapshot · provisional':OBS.summary(data)
 d=data
 if(first){
   index=0;following=!!d.live
   $('seed').replaceChildren(new Option('All seeds',''),...d.seeds.map(s=>new Option('Seed '+s,String(s))))
   $('subset').value=d.v2?'all':'fresh';$('subset').options[2].disabled=!!d.v2
 }
 $('intro').hidden=true;$('view').hidden=false
 $('id').textContent=d.id
 $('state').textContent=(d.live?'Folder': 'Replay')+'  /  '+d.status
 $('note').textContent=note
 strip('stats',[['Complete windows',d.done.length+' / 196'],['Scored calls',d.ledger?'—':d.calls+' / '+d.total],['Valid replies',d.validCalls??'—'],['Checksums',d.checks??'—']])
 $('error').textContent=d.errors.slice(-3).join(' • ')
 render()
}
async function openFile(file){
 if(!file)return
 disconnect();const ticket=epoch
 say('Reading '+file.name+'…')
 try{
   if(file.size>33554432)throw Error('File exceeds 32 MiB')
   const data=/\.csv$/i.test(file.name)?OBS.ledger(await file.text()):await OBS.parse(await OBS.unzip(file))
   if(epoch!==ticket)return
   accept(data,true);say(file.name+' · '+(d.model||'scoring ledger'))
 }catch(e){if(epoch===ticket)say('Could not open file · '+e.message+(d?' · previous view retained':''),true)}
}
$('open').onclick=()=>$('file').click()
$('file').onchange=e=>{openFile(e.target.files[0]);e.target.value=''}
$('').ondragover=e=>e.preventDefault()
$('').ondrop=e=>{e.preventDefault();openFile(e.dataTransfer.files[0])}
$('watch').onclick=async()=>{
 if(!window.showDirectoryPicker)return say('Folder access needs desktop Chrome or Edge. ZIP replay is available here.',true)
 let dir
 try{dir=await window.showDirectoryPicker({mode:'read'})}catch(e){if(e.name!=='AbortError')say(e.message,true);return}
 disconnect();const ticket=epoch
 let first=true
 $('stop').hidden=false
 async function read(){
   try{
     const data=await OBS.folder(dir)
     if(ticket!==epoch)return
     accept(data,first);first=false;$('follow').hidden=false
     say('Watching '+dir.name+' · refreshed '+new Date().toLocaleTimeString()+' · '+data.model)
   }catch(e){if(ticket===epoch)say('Waiting for readable run files in '+dir.name+' · '+e.message+' · retrying, previous view retained',true)}
   if(ticket===epoch)poll=setTimeout(read,2000)
 }
 read()
}
$('stop').onclick=disconnect
function seek(i){pause();following=false;index=i;render()}
$('follow').onclick=()=>{pause();following=true;$('seed').value='';render()}
$('seed').onchange=()=>seek(0);$('subset').onchange=render
$('back').onclick=()=>seek(index-1);$('next').onclick=()=>seek(index+1)
$('pos').oninput=e=>seek(+e.target.value)
$('plot').onclick=e=>seek(Math.round((e.offsetX-42)/Math.max(1,$('plot').clientWidth-58)*(rows.length-1)))
function play(){
 following=false
 if(index>=rows.length-1)index=0
 render();$('play').textContent='Pause'
 playTimer=setInterval(()=>{index++;render();if(index>=rows.length-1)pause()},+$('speed').value)
}
$('play').onclick=()=>playTimer?pause():play()
$('speed').onchange=()=>{if(playTimer){pause();play()}}
window.addEventListener('resize',draw)
mode(location.hash==='#observatory')
