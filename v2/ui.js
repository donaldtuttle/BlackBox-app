// State Dynamics v2 inspection. The caller routes only verified Lab sessions here.
// Keep imported data in memory and render all file-derived text as text nodes.
const createSDView = ({fork, close, load}) => {
  const $ = key => document.getElementById('sd' + key)
  const gold = '#e8d59a', mint = '#94d8c9', muted = '#b1b4bb', line = '#35373f'
  const num = (x, digits=4) => Number.isFinite(x) ? x.toFixed(digits) : '—'
  const on = flag => flag ? 'on' : 'off'
  const pad = i => String(i).padStart(2, '0')
  const basin = step => step?.events[0] ? 'Basin ' + (step.events[0].basinId + 1) : 'None'
  const node = (tag, text, cls) => {
    const el = document.createElement(tag)
    if (text != null) el.textContent = String(text)
    if (cls) el.className = cls
    return el
  }
  const pair = (key, value) => {
    const item = node('div')
    item.append(node('dt', key), node('dd', value))
    return item
  }
  let run, original, branch, changes, index = 0, timer = null
  let retained = new Map(), projections = [], timeline
  const visible = () => !!run && !$('').hidden && !$('loaded').hidden
  const axis = Array.from({length:12}, (_, i) => pair(pad(i+1), ''))
  $('axes').replaceChildren(...axis)

  // Coherence and other measures are read from the original frames. Fork
  // measurements always come from the separate replay returned by the adapter.
  function surface(canvas) {
    const w=canvas.clientWidth, h=canvas.clientHeight
    if (!w || !h) return null
    const px = Math.min(3, window.devicePixelRatio || 1)
    canvas.width = Math.round(w * px)
    canvas.height = Math.round(h * px)
    const ctx = canvas.getContext('2d')
    ctx.scale(px,px)
    ctx.font = '11px ui-monospace, monospace'
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'
    return {ctx,w,h,px}
  }
  function segment(ctx, ax, ay, bx, by, color, width=1) {
    ctx.strokeStyle=color
    ctx.lineWidth=width
    ctx.beginPath()
    ctx.moveTo(ax,ay)
    ctx.lineTo(bx,by)
    ctx.stroke()
  }
  function dot(ctx,x,y,color,size=3) {
    ctx.fillStyle=color
    ctx.beginPath()
    ctx.arc(x,y,size,0,2*Math.PI)
    ctx.fill()
  }
  function drawHistory() {
    const canvas=$('plot'), surfaceInfo=surface(canvas)
    if (!surfaceInfo) return
    const {ctx,w,h,px}=surfaceInfo
    const key=$('metric').value, n=run.steps.length
    // The path is static while scrubbing. Only redraw the cursor and markers.
    if (!timeline || timeline.w!==w || timeline.px!==px || timeline.h!==h || timeline.key!==key) {
      const bg=document.createElement('canvas')
      bg.width=canvas.width
      bg.height=canvas.height
      const g=bg.getContext('2d')
      g.scale(px,px)
      g.font=ctx.font
      g.textBaseline='middle'
      g.lineJoin='round'
      let lo=0, hi=1
      const paths = branch ? [run.steps,branch.steps] : [run.steps]
      for (const steps of paths) for (const step of steps) {
        const v=step.frame[key]
        lo=Math.min(lo,v)
        hi=Math.max(hi,v)
      }
      const left=44, right=w-11, top=20, base=h-24
      const x=i=>n===1?(left+right)/2:left+(right-left)*i/(n-1)
      const y=v=>top+(base-top)*(hi-v)/(hi-lo)
      for (let j=0;j<=4;j++) {
        const v=lo+(hi-lo)*j/4
        segment(g,left,y(v),right,y(v),line)
        g.fillStyle=muted
        g.fillText(num(v,2),0,y(v),left-4)
      }
      const divisions=Math.min(n-1,w<440?3:6)
      for(let j=0;j<=divisions;j++) {
        const i=divisions?Math.round(j*(n-1)/divisions):0
        g.textAlign=n===1?'center':j===0?'left':j===divisions?'right':'center'
        g.fillText(String(i),x(i),h-8)
      }
      if (branch && branch.at>=0) {
        const pos=(x(branch.at)+x(branch.at+1))/2
        segment(g,pos,top,pos,base,mint)
      }
      paths.forEach((steps,k)=>{
        const color=k?mint:gold
        g.strokeStyle=color
        g.lineWidth=1.8
        g.setLineDash(k?[5,4]:[])
        g.beginPath()
        steps.forEach((s,i)=>g.lineTo(x(i),y(s.frame[key])))
        g.stroke()
        g.setLineDash([])
        for (const s of steps) if (s.frame.projectionTriggered) {
          const a=x(s.frame.step), b=k?14:5
          g.fillStyle=color
          g.beginPath()
          g.moveTo(a,b-4);g.lineTo(a+4,b);g.lineTo(a,b+4);g.lineTo(a-4,b)
          g.closePath()
          g.fill()
        }
      })
      timeline={bg,px,w,h,key,x,y,top,base,left,right}
    }
    const {bg,x,y,top,base}=timeline
    ctx.drawImage(bg,0,0,w,h)
    segment(ctx,x(index),top,x(index),base,'#e6e7e9aa')
    dot(ctx,x(index),y(run.steps[index].frame[key]),gold,4)
    if (branch) dot(ctx,x(index),y(branch.steps[index].frame[key]),mint)
    canvas.setAttribute('aria-label',$('metric').selectedOptions[0].textContent+' by step. Step '+index+' · '+num(run.steps[index].frame[key]))
  }
  function drawVector(values, alt) {
    const info=surface($('compass'))
    if (!info) return
    const {ctx,w,h}=info, cx=w/2, cy=h/2, radius=Math.min(w,h)/2-22
    if (radius<=0) return
    const point=(i,r)=>[cx+Math.sin(i*Math.PI/6)*r,cy-Math.cos(i*Math.PI/6)*r]
    const radial=v=>radius*(2+v)/4
    function polygon(a,color,width,fill) {
      ctx.strokeStyle=color
      ctx.lineWidth=width
      ctx.beginPath()
      for(let i=0;i<12;i++)ctx.lineTo(...point(i,radial(a[i])))
      ctx.closePath()
      if(fill){ctx.fillStyle=fill;ctx.fill()}
      ctx.stroke()
    }
    for(const v of [-1,0,1,2])polygon(Array(12).fill(v),v===0?'#656771':line,1)
    ctx.textAlign='center'
    ctx.fillStyle=muted
    for(let i=0;i<12;i++){
      segment(ctx,cx,cy,...point(i,radius),line)
      ctx.fillText(pad(i+1),...point(i,radius+14))
    }
    polygon(values,gold,1.8,'#e8d59a1f')
    values.forEach((v,i)=>dot(ctx,...point(i,radial(v)),gold,2.5))
    if(alt){
      ctx.setLineDash([4,3])
      polygon(alt,mint,1.7)
    }
  }
  function redraw(){
    if(!visible())return
    const state=run.steps[index]?.currentState ?? run.data.currentState
    const other=branch?.steps[index]
    if(run.steps.length)drawHistory()
    drawVector(state.latent,other?.currentState.latent)
  }
  function eventText(event,source) {
    if (!event) return ''
    const change = event.projectionDistance===undefined
      ? 'State change unavailable · Norm drop '+num(event.energyDrop)
      : 'State change '+num(event.projectionDistance)
    return source+' · Basin '+(event.basinId+1)+' · '+change+' · Norm change '+num(event.normChange)
  }
  function render(){
    if(!run)return
    const {data,steps}=run, step=steps[index], other=branch?.steps[index]
    const state=step?.currentState??data.currentState, end=steps.length-1
    $('seek').value=index
    $('prev').disabled=index===0
    $('next').disabled=index>=end
    $('play').disabled=end<1
    $('fork').disabled=$('change').disabled=index>=end
    $('pos').textContent=step?'Step '+index+' / '+end+' · Tick '+state.t:'Initial state · Tick 0'
    $('vectorTag').textContent='Tick '+state.t
    $('hash').textContent='State hash · '+(step?.stateHash??data.stateHash)
    $('forkHash').hidden=!other
    $('forkHash').textContent=other?'Fork hash · '+other.stateHash:''
    $('forkKey').hidden=$('forkInfo').hidden=!other
    const cells=[
      ['Coherence',s=>num(s?.frame.coherenceScore??data.currentState.coherence)],
      ['Update magnitude',s=>num(s?.frame.updateMagnitude)],
      ['Smoothing confidence',s=>num(s?.frame.smoothingConfidence)],
      ['Stability',s=>!s?'—':s.frame.stable?'Stable':'Unstable'],
      ['Input',s=>s?.stimulus??'—'],
      ['Projection',s=>s?basin(s):'—']
    ]
    $('values').replaceChildren(...cells.map(([k,display])=>{
      const cell=pair(k,display(step))
      if(other)cell.lastChild.append(node('small','Fork '+display(other),'sfork'))
      return cell
    }))
    axis.forEach((cell,i)=>{
      const value=state.latent[i], dd=cell.lastChild
      const v=node('span',num(value),'sgold')
      v.title=String(value)
      dd.replaceChildren(v)
      if(other){
        const x=other.currentState.latent[i], alt=node('span',num(x),'sfork')
        alt.title='Fork · '+x
        dd.append(alt)
      }
    })
    const raw=retained.get(index)
    $('event').textContent=eventText(raw??step?.events[0],raw?'Recorded':'Replayed')
    $('forkEvent').textContent=eventText(other?.events[0],'Fork')
    $('origin').textContent=(run.classification==='READ-ONLY'?'Local reconstruction':step?'Replayed original':'Initial state')+' in gold'+(other?', fork in teal':'')+'. Each axis runs from −2 at the center to +2 at the edge. The brighter ring marks zero.'
    redraw()
  }
  function pause(){
    clearInterval(timer)
    timer=null
    $('play').textContent='Play'
  }
  function seek(i){
    pause()
    if(!run?.steps.length || !Number.isFinite(i))return
    index=Math.min(run.steps.length-1,Math.max(0,Math.round(i)))
    render()
  }
  function play(){
    if(!visible()||run.steps.length<2)return
    pause()
    if(index===run.steps.length-1){index=0;render()}
    $('play').textContent='Pause'
    timer=setInterval(()=>{
      if(!visible())return pause()
      index++
      render()
      if(index>=run.steps.length-1)pause()
    },Number($('speed').value))
  }
  function doFork(all){
    pause()
    const at=all?-1:index, choice=all?'memory':$('change').value
    if(run?.classification!=='EXACT REPLAY' || !run.steps.length || at>=run.steps.length-1)return
    const requested=choice==='memory'?{memory:!run.data.config.mechanisms.memory}:{stimulus:choice}
    try{
      branch=fork(run,at,requested)
    }catch(e){
      $('notice').textContent='Could not compare paths. '+e.message
      return
    }
    changes=requested
    timeline=null
    $('notice').textContent=''
    const label=choice==='memory'?'Recall '+on(requested.memory):'Input '+choice
    const when=all?' from the start':' after step '+at
    const first=branch.firstDifference, event=branch.firstProjectionDifference
    const count=branch.steps.filter(s=>s.frame.projectionTriggered).length
    $('summary').textContent=label+when+' · '+count+' fork projections. '+(first===null?'No state difference.':'First state difference at step '+first+'.')+
      (event===null?' Projection timing and targets match.':' First projection difference at step '+event+'.')
    $('first').hidden=first===null
    $('firstEvent').hidden=event===null
    render()
  }
  function clearBranch(){
    pause()
    branch=changes=timeline=null
    $('notice').textContent=''
    render()
  }
  function save(blob,name){
    const a=node('a')
    a.href=URL.createObjectURL(blob)
    a.download=name
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  function analysis(){
    if(!run)return
    const {data,steps,checks,classification}=run
    const selected=steps[index]
    const report={
      format:'blackbox-state-dynamics-analysis/v1',
      sourceSchema:data.schemaVersion,provenance:data.provenance,
      classification,checks,maxAbsError:run.maxAbsError,seed:data.seedInput,config:data.config,frameCount:data.frameCount,
      selectedStep:selected?index:null,projectionCount:data.eventHistory.total,
      selectedOriginal:{frame:selected?.frame??null,recordedEvent:retained.get(index)??null,
        replayedState:selected?.currentState??data.currentState,stateHash:selected?.stateHash??data.stateHash},
      comparison:branch?{afterStep:branch.at,changes,firstDifference:branch.firstDifference,
        firstProjectionDifference:branch.firstProjectionDifference,
        projectionCount:branch.steps.filter(s=>s.frame.projectionTriggered).length,
        selectedFork:branch.steps[index]}:null
    }
    save(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),'BlackBox-State-Dynamics-analysis-'+(selected?'step-'+index:'initial')+'.json')
  }
  function metadata(){
    const {data:d,checks}=run, c=d.config, m=c.mechanisms
    $('identity').textContent=(original.name||'Lab export')+' · v2 · Seed '+d.seedInput+' · '+d.frameCount+' frames'
    $('verdict').textContent=run.classification
    $('checkTitle').textContent='Session details · '+checks.filter(c=>c.passed).length+' / '+checks.length+' replay checks passed'
    $('config').replaceChildren(...[
      ['Session',d.runId],['Seed (uint32)',d.seed],['Final input mode',d.persistentStimulus],
      ['Pulse count',d.pulseCount],['Pulse queued',d.pulsePending?'Yes':'No'],
      ['Recall',on(m.memory)],['History summaries',on(m.summaries)],['Adaptive noise',on(m.noise)],
      ['Basin projection',on(m.projection)],['Smoothing rate',c.smoothingRate],['Update scale',c.updateScale],
      ['Projection threshold',c.projectionThreshold],['Dwell',c.dwell],['Hold',c.hold],['Hysteresis',c.hysteresis],
      ['Summary interval',c.summaryInterval],['Memory capacity',c.memoryCapacity],['Noise amplitude',c.noiseAmplitude]
    ].map(([k,v])=>pair(k,v)))
    $('source').textContent=d.schemaVersion+' · '+d.provenance.hashVersion+' · Engine '+d.provenance.engineGitBlob
    $('checks').replaceChildren(...checks.map(c=>{
      const li=node('li')
      li.append(node('span',c.passed?'PASS ':'CHECK '),c.name)
      li.title=c.detail
      return li
    }))
    $('hint').textContent='Compare memory switches recall '+on(!m.memory)+' from the start. Fork here changes the steps after the cursor. Both keep the recorded pulses.'
    $('change').options[0].text='Turn recall '+on(!m.memory)
  }
  function open(replay,file,selectedStep=0){
    const readOnly=replay?.classification==='READ-ONLY'
    const failed=replay?.checks?.filter(c=>!c.passed)
    const valid=readOnly
      ? failed?.length===1 && failed[0].id==='replay-consistency' && replay.maxAbsError>0 && replay.maxAbsError<=1e-12
      : replay?.classification==='EXACT REPLAY' && !failed?.length
    if(!valid || replay.data?.schemaVersion!=='state-dynamics-session/v2' ||
       replay.checks?.length!==14 || replay.steps?.length!==replay.data.frameCount) {
      throw Error('State Dynamics v2 validation is required.')
    }
    pause()
    run=replay
    original=file
    branch=changes=timeline=null
    retained=new Map(run.data.eventHistory.events.map(e=>[e.step,e]))
    projections=run.data.frames.filter(f=>f.projectionTriggered).map(f=>f.step)
    $('markers').textContent=projections.length+' projection'+(projections.length===1?'':'s')
    $('jump').disabled=projections.length===0
    $('seek').max=Math.max(0,run.steps.length-1)
    $('seek').disabled=run.steps.length<2
    $('metric').value='coherenceScore'
    $('metric').disabled=$('history').hidden=!run.steps.length
    $('tools').hidden=readOnly || !run.steps.length
    $('change').value='memory'
    $('notice').textContent=readOnly
      ? 'Exact replay failed. Maximum numerical difference '+run.maxAbsError.toExponential(2)+'. Charts show recorded values. The vector is a local reconstruction. Open in the original browser to try forks.'
      : ''
    $('info').open=false
    index=Math.max(0,Math.min(run.steps.length-1,Number.isInteger(selectedStep)?selectedStep:0))
    metadata()
    render()
    $('').scrollTop=0
    requestAnimationFrame(redraw)
  }
  function clear(){
    pause()
    run=original=branch=changes=timeline=null
    projections=[]
    retained.clear()
    $('loaded').hidden=true
    for(const key of ['identity','notice','hash','forkHash','event','forkEvent','values','config','checks','source','summary','verdict','checkTitle','pos','vectorTag','origin','markers','hint'])$(key).replaceChildren()
    $('seek').value=$('seek').max=0
    $('change').options[0].text='Toggle recall'
    $('plot').setAttribute('aria-label','Timeline of recorded measurements')
    axis.forEach(el=>el.lastChild.replaceChildren())
    for(const key of ['plot','compass'])$(key).width=1
  }

  $('prev').onclick=()=>seek(index-1)
  $('next').onclick=()=>seek(index+1)
  $('play').onclick=()=>timer?pause():play()
  $('speed').onchange=()=>{if(timer)play()}
  $('jump').onclick=()=>seek(projections.find(i=>i>index)??projections[0])
  $('metric').onchange=redraw
  $('seek').oninput=e=>seek(+e.target.value)
  $('plot').onclick=e=>{
    if(!timeline)return
    const {left,right}=timeline
    seek((e.offsetX-left)/(right-left)*(run.steps.length-1))
  }
  $('compare').onclick=()=>doFork(true)
  $('fork').onclick=()=>doFork(false)
  $('clear').onclick=clearBranch
  $('first').onclick=()=>seek(branch?.firstDifference)
  $('firstEvent').onclick=()=>seek(branch?.firstProjectionDifference)
  $('original').onclick=()=>{if(original)save(original,'State-Dynamics-original.json')}
  $('analysis').onclick=analysis
  $('open').onclick=()=>{pause();load()}
  $('close').onclick=()=>{pause();close()}
  window.addEventListener('resize',redraw)
  window.addEventListener('keydown',e=>{
    if(!visible() || e.altKey || e.ctrlKey || e.metaKey)return
    const target=e.target
    if(!target?.matches || (target!==document.body && !$('loaded').contains(target)))return
    // The host players also listen for transport keys. Preserve native controls.
    if(!['Space','ArrowRight','ArrowLeft','Home','End'].includes(e.code))return
    e.stopPropagation()
    if(!run.steps.length || target.matches('input,select,textarea,[contenteditable]'))return
    if(e.code==='Space' && target.matches('button,a,summary'))return
    e.preventDefault()
    if(e.code==='Space')timer?pause():play()
    else if(e.code==='Home')seek(0)
    else if(e.code==='End')seek(run.steps.length-1)
    else seek(index+(e.code==='ArrowLeft'?-1:1))
  },true)
  return {open,pause,clear,refresh:redraw,redraw}
}
