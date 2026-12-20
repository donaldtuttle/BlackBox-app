// One local file entry point for Lab sessions, including the original trace picker.
const sdId = id => document.getElementById('sd'+id)
const sdPanel = sdId(''), sdFile = sdId('file'), sdError = sdId('error')
const sdView = createSDView({
  fork: SDV2.fork,
  close: () => {
    sdView.clear()
    sdId('start').hidden = false
    sdError.hidden = true
    sdPanel.scrollTop = 0
    sdId('choose').focus()
  },
  load: () => sdFile.click()
})
let readTicket = 0
function showMode(name) {
  const traces = name === 'traces', obs = name === 'observatory', sd = name === 'state-dynamics'
  if (!traces && !root.hidden) pauseHost()
  if (!obs && !$('').hidden) disconnect()
  if (!sd && !sdPanel.hidden) sdView.pause()
  root.hidden = !traces
  $('').hidden = !obs
  sdPanel.hidden = !sd
  for (const [button,on] of [[$('orig'),traces],[$('mode'),obs],[sdId('mode'),sd]]) {
    button.setAttribute('aria-pressed',String(on))
  }
  if (window === window.top) {
    const target = traces ? '' : '#'+name
    if (location.hash !== target && (!traces || ['#observatory','#state-dynamics'].includes(location.hash))) {
      // Some browsers restrict history replacement on an offline file.
      try { history.replaceState(null,'',target || location.href.split('#')[0]) } catch {}
    }
  }
  if (obs) draw()
  if (sd) sdView.refresh()
}
function chooseMode(name) {
  ++readTicket
  showMode(name)
}
function fromHash() {
  chooseMode(location.hash === '#state-dynamics' ? 'state-dynamics' :
    location.hash === '#observatory' ? 'observatory' : 'traces')
}
$('orig').onclick = () => chooseMode('traces')
$('mode').onclick = () => chooseMode('observatory')
sdId('mode').onclick = () => chooseMode('state-dynamics')
window.addEventListener('hashchange',fromHash)
document.addEventListener('suite-hide',() => {
  ++readTicket
  sdView.pause()
  disconnect()
  pauseHost()
})
document.addEventListener('keydown',e => {
  if (!sdPanel.hidden) e.stopPropagation()
},true)

function labShape(data) {
  if (typeof data?.schemaVersion === 'string' && data.schemaVersion.startsWith('state-dynamics-session/')) return true
  if (!Array.isArray(data?.frames)) return false
  const f = data.frames[0]
  return (data.currentState && data.smoothedState && data.stimulusSchedule) ||
    (f && typeof f === 'object' && ('projectionTriggered' in f || ('coherenceScore' in f && 'updateMagnitude' in f)))
}

let handoffStep
document.addEventListener('sd-inspect-step',event => {
  if (Number.isSafeInteger(event.detail) && event.detail >= 0) handoffStep = event.detail
})
function acknowledge(ok,error) {
  document.dispatchEvent(new CustomEvent('sd-inspect-ready',{detail:{ok,error}}))
}

async function readLocal(file, forward, selected) {
  const ticket = ++readTicket
  if (!sdPanel.hidden) sdView.pause()
  try {
    const raw = await file.text()
    if (ticket !== readTicket) return
    let data
    try { data = JSON.parse(raw.replace(/^\uFEFF/,'')) }
    catch {
      if (forward && selected === undefined && !raw.includes('state-dynamics-session/')) return forward()
      throw Error('Could not read Lab JSON. Choose a complete v2 export.')
    }
    if (data?.schemaVersion === 'research-batch/v1') {
      throw Error('This is a batch manifest. Open Batch in State Dynamics Lab or Recall comparison. For a private run, select the matching original file first. Then choose Load manifest.')
    }
    if (forward && selected === undefined && !labShape(data)) return forward()
    const replay = SDV2.replay(data)
    showMode('state-dynamics')
    sdError.hidden = true
    sdId('start').hidden = true
    sdId('loaded').hidden = false
    sdView.open(replay,file,selected)
    acknowledge(true)
  } catch (error) {
    if (ticket !== readTicket) return
    showMode('state-dynamics')
    const message = error.message || 'Could not verify this session.'
    sdError.textContent = message + (sdId('loaded').hidden ? '' : ' The previous session is still open.')
    sdError.hidden = false
    sdPanel.scrollTop = 0
    acknowledge(false,message)
  }
}
sdId('choose').onclick = () => sdFile.click()
sdFile.onchange = () => {
  const file = sdFile.files[0]
  sdFile.value = ''
  if (file) readLocal(file)
}
sdId('demo').onclick = () => {
  const demo = new File([JSON.stringify(SDV2.demo(),null,2)],'Lab-demo.json',{type:'application/json'})
  readLocal(demo)
}
sdPanel.addEventListener('dragover',event => event.preventDefault())
sdPanel.addEventListener('drop',event => {
  event.preventDefault()
  const file = event.dataTransfer?.files[0]
  if (file) readLocal(file)
})

// Intercept before the generic importer can silently default v2 measurements.
// Non-Lab files go to the unchanged native handler with the same original File.
const forwarded = new WeakSet()
function intercept(event) {
  const target = event.target, drop = event.type === 'drop'
  if (forwarded.has(event) || !root.contains(target)) return
  if (!drop && !target.matches('input[type="file"]')) return
  const file = (drop ? event.dataTransfer : target)?.files?.[0]
  if (!file) return
  event.stopImmediatePropagation()
  if (drop) {
    event.preventDefault()
    target.dispatchEvent(new Event('dragleave',{bubbles:true}))
  }
  const step = handoffStep
  handoffStep = undefined
  readLocal(file,() => {
    const pass = new Event(event.type,{bubbles:true,cancelable:true})
    forwarded.add(pass)
    if (drop) Object.defineProperty(pass,'dataTransfer',{value:{files:[file]}})
    if (drop) root.firstElementChild?.dispatchEvent(pass)
    else if (target.files[0] === file) target.dispatchEvent(pass)
  },step).finally(() => {
    if (!drop && target.files[0] === file) target.value = ''
  })
}
document.addEventListener('change',intercept,true)
document.addEventListener('drop',intercept,true)
document.documentElement.dataset.acceptSD = '2'
fromHash()
