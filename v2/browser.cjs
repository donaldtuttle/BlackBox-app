// Synthetic browser regression. Run node v2/browser.cjs ../state-dynamics-engine/_site
// with Playwright and both browsers installed. Every request is fulfilled locally.
const { chromium, webkit } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const site = path.resolve(process.argv[2])
const lab = 'https://donaldtuttle.github.io/state-dynamics-engine/simulator/'
const box = 'https://donaldtuttle.github.io/BlackBox-app/'
const file = data => ({name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))})
async function download(page, button) {
  const [out] = await Promise.all([page.waitForEvent('download'),button.click()])
  return fs.readFileSync(await out.path())
}
async function check(type, width) {
  const engine = type.name()
  const executablePath = process.env[engine.toUpperCase()+'_PATH'] || type.executablePath()
  const b = await type.launch({executablePath,headless:true})
  const errors = []
  try {
    const ctx = await b.newContext({viewport:{width,height:width<500?844:900},serviceWorkers:'block'})
    const p = await ctx.newPage()
    p.setDefaultTimeout(5500)
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await ctx.route('**/*',r=>{
      const url = r.request().url()
      if (r.request().method()==='GET') {
        // Existing Lab typography. Substitute an empty stylesheet for this exact static URL.
        if (url==='https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600&display=swap') return r.fulfill({contentType:'text/css',body:''})
        if (url===box) return r.fulfill({path:path.resolve(__dirname,'../index.html')})
        if (url===lab) return r.fulfill({path:path.join(site,'simulator/index.html')})
        if (url.startsWith(lab+'assets/') && /^[\w.-]+\.(js|css)$/.test(url.slice((lab+'assets/').length))) {
          return r.fulfill({path:path.join(site,'simulator',url.slice(lab.length))})
        }
      }
      errors.push('Unexpected request '+url)
      return r.abort()
    })
    const at = (where,step) => where.locator('#sdseek').evaluate((el,step)=>{
      el.value=String(step)
      el.dispatchEvent(new Event('input',{bubbles:true}))
    },step)
    const shown = async where => {
      await where.locator('#sdloaded').waitFor()
      assert.match(await where.locator('#sdverdict').innerText(),/EXACT REPLAY/)
      assert.match(await where.locator('#sdcheckTitle').innerText(),/14 \/ 14/)
      assert.match(await where.locator('#sdmarkers').innerText(),/3 projections/)
      assert.equal(await where.locator('#sdseek').getAttribute('max'),'95')
      assert(await where.locator('#sd').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
    }
    const picker = p.locator('#root input[type="file"]').first()
    await p.goto(lab)
    if (!await p.isVisible('#export-button')) await p.click('#controls-toggle')
    await p.locator('#step-button').evaluate(el=>{for(let i=0;i<96;i++)el.click()})
    const before = await download(p,p.locator('#export-button'))
    const data = JSON.parse(before)
    assert.equal(data.frameCount,96)
    assert.deepEqual(data.frames.filter(f=>f.projectionTriggered).map(f=>f.step),[30,66,74])
    await p.click('#compare-memory')
    assert.match(await p.innerText('#first-difference'),/13/)
    await p.click('#jump-difference')
    assert.equal(await p.inputValue('#timeline-range'),'14')
    await p.click('#inspect-button')
    const frame = p.frameLocator('#blackboxPanel iframe')
    await shown(frame)
    assert.equal(await frame.locator('#sdseek').inputValue(),'13')
    assert((await frame.locator('#sdhash').innerText()).includes(data.hashes[14]))
    await frame.locator('#sdcompare').click()
    const analysis = JSON.parse(await download(p,frame.locator('#sdanalysis')))
    assert.deepEqual(analysis.selectedOriginal.frame,data.frames[13])
    assert.equal(analysis.comparison.firstDifference,13)
    assert.equal(analysis.comparison.firstProjectionDifference,30)
    assert.deepEqual(await download(p,frame.locator('#sdoriginal')),before)
    await p.getByRole('button',{name:'Back to Lab'}).click()
    assert.equal(await p.inputValue('#timeline-range'),'14')
    assert.deepEqual(await download(p,p.locator('#export-button')),before)

    await p.goto(box)
    await picker.setInputFiles({name:'lab.json',mimeType:'application/json',buffer:before})
    await shown(p)
    assert.match(await p.innerText('#sdvalues'),/0\.5677/)
    assert.match(await p.innerText('#sdvalues'),/0\.1816/)
    await p.selectOption('#sdchange','basin')
    await p.click('#sdfork')
    await p.click('#sdfirst')
    assert.equal(await p.inputValue('#sdseek'),'1')
    await p.click('#sdfirstEvent')
    assert.equal(await p.inputValue('#sdseek'),'16')
    await p.click('#sdclear')
    await p.click('#sdjump')
    assert.equal(await p.inputValue('#sdseek'),'30')
    await at(p,95)
    assert((await p.innerText('#sdhash')).includes(data.stateHash))
    await p.click('#sdplay')
    await p.click('#obmode')
    assert.equal(await p.textContent('#sdplay'),'Play')
    await p.click('#sdmode')
    await p.click('#sdclose')
    assert(await p.isVisible('#sdstart'))
    await p.click('#oborig')
    const bad = structuredClone(data)
    delete bad.frames[12].coherenceScore
    await picker.setInputFiles(file(bad))
    await p.locator('#sderror').waitFor()
    assert(!await p.isVisible('#sdloaded'))
    await p.click('#oborig')
    const drop = value => p.locator('#root > div').first().evaluate((target,value)=>{
      const files=new DataTransfer()
      files.items.add(new File([JSON.stringify(value)],'lab.json',{type:'application/json'}))
      const ev = new Event('drop',{bubbles:true,cancelable:true})
      Object.defineProperty(ev,'dataTransfer',{value:files})
      target.dispatchEvent(ev)
    },value)
    await drop({...data,schemaVersion:'state-dynamics-session/v3'})
    await p.locator('#sderror').waitFor()
    assert(!await p.isVisible('#sdloaded'))
    await p.click('#oborig')
    await drop(data)
    await shown(p)
    await p.click('#sdclose')
    await p.click('#sddemo')
    await shown(p)
    // A low-order difference can occur across browsers. Preserve its failed
    // replay check and block forks. Do not silently treat it as exact.
    const rounded = structuredClone(data)
    for (const group of ['frames','recentFrames']) rounded[group][7].coherenceScore += 2e-15
    await p.setInputFiles('#sdfile',file(rounded))
    await p.locator('#sdverdict',{hasText:'READ-ONLY'}).waitFor()
    assert.match(await p.innerText('#sdcheckTitle'),/13 \/ 14/)
    assert(!await p.isVisible('#sdtools'))
    await at(p,7)
    const report = JSON.parse(await download(p,p.locator('#sdanalysis')))
    assert.equal(report.classification,'READ-ONLY')
    assert.deepEqual(report.selectedOriginal.frame,rounded.frames[7])
    assert.equal(report.comparison,null)
    assert(report.maxAbsError>0 && report.maxAbsError<=1e-12)
    await p.setInputFiles('#sdfile',file(data))
    await p.locator('#sdverdict',{hasText:'EXACT REPLAY'}).waitFor()
    assert(await p.isVisible('#sdtools'))
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && !localStorage.length && !sessionStorage.length))
    assert.deepEqual(errors,[])
    console.log(engine,width,'PASS • v2 handoff, history, forks, downloads, local picker, drop, invalid inputs, demo, privacy')
  } catch(error) {
    const page=b.contexts()[0].pages()[0]
    console.error(engine,width,errors,await page.locator('#inspect-fallback,#sderror,#blackboxPanel [role=status]').allTextContents())
    throw error
  } finally {await b.close()}
}
;(async()=>{
  for(const type of [chromium,webkit]) for(const width of [1280,390]) await check(type,width)
})().catch(error=>{console.error(error);process.exitCode=1})
