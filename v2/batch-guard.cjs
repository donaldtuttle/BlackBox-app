// node v2/batch-guard.cjs [chromium|firefox|webkit] [screenshot-directory]
// All fixtures are synthetic. Only the local BlackBox build is served.
'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const playwright = require('playwright')
const [name='chromium', shots] = process.argv.slice(2)
const app = 'http://127.0.0.1/index.html'
const json = (name, buffer) => ({name, buffer, mimeType:'application/json'})
const batch = json('synthetic-batch.json', Buffer.from(JSON.stringify({
  schemaVersion:'research-batch/v1', source:{type:'demo'}, plan:{primary:'coherence'}
})))

async function download(page, button) {
  const [file] = await Promise.all([page.waitForEvent('download'), button.click()])
  return fs.readFileSync(await file.path())
}

async function check(browser, width, height) {
  const page = await browser.newPage({
    viewport:{width,height}, acceptDownloads:true, serviceWorkers:'block', reducedMotion:'reduce'
  })
  const errors = []
  page.setDefaultTimeout(15000)
  page.on('pageerror', error => errors.push(error.message))
  await page.context().route(/^https?:/, route => {
    if (route.request().method()==='GET' && route.request().url()===app) {
      return route.fulfill({path:path.resolve(__dirname,'../index.html')})
    }
    errors.push('Unexpected request')
    return route.abort()
  })
  await page.goto(app)
  const traces = page.locator('#root')
  const picker = traces.locator('input[type=file]').first()
  const error = page.locator('#sderror')
  const loaded = page.locator('#sdloaded')
  const original = page.locator('#sdoriginal')
  const button = name => traces.getByRole('button',{name, exact:true})

  await picker.setInputFiles(batch)
  await error.waitFor()
  assert.match(await error.innerText(), /batch manifest.*Batch in State Dynamics Lab or Recall comparison.*matching original file.*Load manifest/i)
  assert(await loaded.isHidden())
  assert(await traces.isHidden())
  assert(await page.locator('#sd').evaluate(el => el.scrollWidth <= el.clientWidth))
  if (shots) {
    await page.screenshot({
      path:path.join(shots,'guard-'+name+'-'+width+'x'+height+'.png'), animations:'disabled'
    })
  }

  // A mistaken second import must preserve an existing Lab session.
  await page.locator('#sddemo').click()
  await loaded.waitFor()
  assert(await error.isHidden())
  assert.match(await page.locator('#sdverdict').innerText(), /EXACT REPLAY/)
  assert.match(await page.locator('#sdcheckTitle').innerText(), /14 \/ 14/)
  const lab = await download(page, original)
  await page.locator('#sdfile').setInputFiles(batch)
  await error.waitFor()
  assert.match(await error.innerText(), /batch manifest.*previous session is still open/i)
  assert(await loaded.isVisible())
  assert((await download(page, original)).equals(lab))

  // Import both unchanged demos via the original trace picker.
  await page.locator('#sdclose').click()
  await page.locator('#oborig').click()
  await picker.setInputFiles(json('lab.json', lab))
  await loaded.waitFor()
  assert(await error.isHidden())
  assert.match(await page.locator('#sdverdict').innerText(), /EXACT REPLAY/)
  assert((await download(page, original)).equals(lab))

  await page.locator('#oborig').click()
  await button('R¹² demo').click()
  const exact = traces.getByText('EXACT REPLAY',{exact:true})
  await exact.waitFor()
  const native = await download(page, button('Original'))
  await button('Native').click()
  await picker.setInputFiles(json('native.json', native))
  await exact.waitFor()
  assert((await download(page, button('Original'))).equals(native))
  assert(await page.evaluate(() => !localStorage.length && !sessionStorage.length))
  assert.deepEqual(errors, [])
  console.log(name, width, 'PASS both manifest guards, prior session preserved, v1 and v2 exact reimports')
  await page.close()
}

async function main() {
  assert(['chromium','firefox','webkit'].includes(name), 'Unknown browser')
  if (shots) fs.mkdirSync(shots,{recursive:true})
  const engine = playwright[name]
  const browser = await engine.launch({
    headless:true, executablePath:process.env[name.toUpperCase()+'_PATH'] || engine.executablePath()
  })
  try {
    await check(browser,390,844)
    await check(browser,1440,950)
  } finally {
    await browser.close()
  }
}

main().catch(error => {console.error(error); process.exitCode=1})
