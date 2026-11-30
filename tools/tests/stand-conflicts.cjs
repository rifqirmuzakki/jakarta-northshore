/* Parked aircraft: two aircraft should rarely share a stand at the same moment (planning margins for late pushbacks and overnight arrivals). */
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'../..');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{
 const p=await b.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 for(const clock of ['2026-11-30T22:21','2026-12-03T09:00']){
  await p.goto('file://'+root+'/index.html?clock='+clock);
  await p.waitForFunction(()=>window.SIMCORE&&SIMCORE.ENTS&&SIMCORE.FLEET,null,{timeout:90000});
  const r=await p.evaluate(()=>{const E=SIMCORE.ENTS,by=new Map();
   for(const e of E){if(!e.stand||e.towStand)continue;const s=Number.isFinite(e.parkA)?e.parkA/60:null,en=Number.isFinite(e.parkB)?e.parkB/60:null;if(s==null||en==null)continue;(by.get(e.stand.id)||by.set(e.stand.id,[]).get(e.stand.id)).push({id:(e.a&&e.a.id)||(e.d&&e.d.id),s,en})}
   let pairs=0;for(const [sid,L] of by){L.sort((a,b)=>a.s-b.s);for(let i=1;i<L.length;i++)if(L[i].s<L[i-1].en-1)pairs++}
   return {pairs,stands:by.size,noStand:E.filter(e=>!e.stand).length}});
  console.log(clock,'overlapping pairs',r.pairs,'on',r.stands,'stands');
  assert.equal(r.noStand,0,'every aircraft has a stand');assert(r.pairs<=30,'too many stand conflicts: '+r.pairs);
 }
 assert.deepEqual(errors,[]);console.log('PASS: stand conflicts stay low and every aircraft has a stand');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
