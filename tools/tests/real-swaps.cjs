/* Swaps are real: the controller's second pass re-pairs arrivals and departures on the ground (including aircraft parked overnight), and a manual swap with a parked aircraft is offered. */
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'../..');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{
 const p=await b.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 const ready=()=>p.waitForFunction(()=>window.SIMCORE&&SIMCORE.ENTS&&SIMCORE.ops&&SIMCORE.groundSwapLog&&document.querySelector('#bk')&&getComputedStyle(document.querySelector('#bk')).display==='none',null,{timeout:90000});
 await p.goto('file://'+root+'/index.html?clock=2026-11-30T23:58');await ready();
 const r=await p.evaluate(()=>{const L=SIMCORE.groundSwapLog();const E=SIMCORE.ENTS.filter(e=>e.a&&e.d&&Number.isFinite(e.pushT));const late=E.map(e=>e.pushT/60-e.d.t);
  const ga=id=>SIMCORE.ENTS.filter(e=>e.d&&e.d.id===id).map(e=>Math.round(e.pushT/60-e.d.t));
  const sw=SIMCORE.ops.swapOptions('GA 969',0);
  return {swaps:L.length,overnight:L.filter(x=>x.parkedOvernight).length,over60:late.filter(x=>x>=60).length,ga2:ga('GA 2'),overnightOptions:(sw.all||[]).filter(x=>x.overnight).length,badNote:L.filter(x=>!x.note||!x.flight).length}});
 console.log(JSON.stringify(r));
 assert(r.swaps>0,'the controller made swaps');assert(r.overnight>0,'some swaps use an aircraft parked overnight');assert.equal(r.badNote,0,'every swap is logged with a note');
 assert(r.ga2.length&&r.ga2[0]<75,'GA 2 is no longer about 100 minutes late: '+r.ga2);
 assert(r.over60<250,'departures 60+ minutes late on the disrupted day: '+r.over60);
 assert(r.overnightOptions>=1,'the manual swap offers an aircraft parked overnight');
 assert.deepEqual(errors,[]);console.log('PASS: real swaps: ground pairing follows swaps, overnight aircraft used, manual option offered');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
