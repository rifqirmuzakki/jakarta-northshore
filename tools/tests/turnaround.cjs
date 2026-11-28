/* Long-haul pairs (GA 36 / GA 37 ...): directional block times and at least 85 minutes on the ground at the outstation. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'../..');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{
 const p=await b.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('file://'+root+'/index.html?incidents=off');
 await p.waitForFunction(()=>window.SIMCORE&&SIMCORE.FLEET&&SIMCORE.worldLegs&&window.JN_PHYS,null,{timeout:90000});
 const r=await p.evaluate(()=>{const A=SIMCORE.allFlights(),outs=new Map(A.out.map(o=>[o.c+'|'+o.id.split(' ')[1]+'|'+o.city,o])),mod=x=>((x%1440)+1440)%1440,day=SIMCORE.FLEET.day;
  const L=new Map();SIMCORE.worldLegs().forEach(l=>{if(l.d===day)L.set(l.id+'|'+l.dir,l)});
  const bad=[];let pairs=0,europe=0;
  for(const f of A.in){const n=+f.id.split(' ')[1],o=outs.get(f.c+'|'+(n-1)+'|'+f.city);if(!o)continue;const lo=L.get(o.id+'|out'),li=L.get(f.id+'|in');if(!lo||!li)continue;
   const bo=lo.sta-lo.std,bi=li.sta-li.std;if(JN_PHYS.routeKm(f.city)<4000)continue;
   if(bo%5||bi%5)bad.push(f.id+' block is not a multiple of 5');
   const turn=mod(li.std-lo.sta);pairs++;if(turn<85)bad.push(o.id+'/'+f.id+' '+f.city+' turnaround '+turn);
   if(/^(Amsterdam|London|Frankfurt|Paris|Munich|Helsinki)$/.test(f.city)){europe++;if(!(bi<bo))bad.push(f.id+' return block should be shorter than outbound ('+bi+' vs '+bo+')')}}
  return {bad,pairs,europe}});
 assert.deepEqual(r.bad,[]);assert(r.pairs>20,'need coverage');assert(r.europe>=4,'Europe pairs missing');
 assert.deepEqual(errors,[]);console.log('PASS: turnaround at least 85 min on',r.pairs,'long-haul pairs; return blocks shorter from Europe');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
