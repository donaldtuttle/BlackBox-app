const fs=require('fs'),assert=require('node:assert/strict'),cryptoNode=require('node:crypto')
const read=n=>fs.readFileSync(n,'utf8')
function reader(name){
 const html=read(name+'.html')
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1])
 assert.equal(scripts.length,2)
 for(const s of scripts)assert(html.includes("'sha256-"+cryptoNode.createHash('sha256').update(s).digest('base64')+"'"))
 const code=scripts[1].split("const $=id=>")[0]
 return eval(code+'return OBS})()')
}
const demo=reader('Synthetic-Only'),prod=reader('index')
const zip=n=>new Blob([fs.readFileSync('fixtures/L3-VAL-0'+n+'.zip')])
;(async()=>{
 for(const [file,n,c] of [['1-SYNTHETIC-full',196,392],['2-SYNTHETIC-full',196,588],['2-SYNTHETIC-partial',13,41]]){
  const src=await demo.unzip(zip(file))
  await assert.rejects(prod.parse(src),/Unexpected protocol/)
  const d=await demo.parse(src)
  assert.equal(d.done.length,n);assert.equal(d.calls,c)
  assert.equal(d.validCalls,c-(n===13));assert.equal(d.rows.length,n===13?14:n)
  if(n===13){
   assert.match(d.errors[0],/call 41.*token limit/)
   assert.equal(demo.summary(d),'Primary result withheld')
   assert.equal(demo.score(d.rows,'A').n,13)
  }else assert.deepEqual(demo.score(d.rows,'A'),{hits:98,n:196,rate:0.5})
  console.log(file,n,c,demo.summary(d))
  if(file.startsWith('2')){
   const lines=src.get('model-calls.jsonl').trim().split('\n')
   for(const i of [0,1,2,3,39,40,c]){
    const dir={getFileHandle:async k=>({getFile:async()=>new Blob([k==='model-calls.jsonl'?lines.slice(0,i).join('\n')+'\n{"unfinished":':src.get(k)])})}
    const live=await demo.folder(dir)
    assert.equal(live.calls,i);assert.equal(live.done.length,Math.floor(i/3))
    assert.equal(demo.summary(live),'Primary result withheld')
   }
  }
 }
 assert.equal(prod.ledger(read('fixtures/synthetic-ledger.csv')).done.length,196)
 await assert.rejects(demo.unzip(zip('2-SYNTHETIC-corrupt')),/checksum/)
 await assert.rejects(demo.unzip(zip('1-SYNTHETIC-full').slice(0,-2)))
 console.log('PASS • CSP, CSV, archive checks, protocol separation, growing logs and incomplete writes')
})()
