/* One-way taxiway lanes (west dual taxiway): the lanes block only one direction in the route search, every stand stays reachable from every runway exit and entry,
   routes get little longer, the arrows are drawn, and the ground simulation still runs (no stand left without a route). */
const {chromium}=require('playwright');
const file='file://'+require('path').resolve(__dirname,'../../index.html')+'?incidents=off';
const opt=process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:{args:['--no-sandbox']};
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok  ',m)};
(async()=>{const b=await chromium.launch(opt);
 const run=async lanes=>{const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  if(lanes)await p.addInitScript(l=>{window.JN_TWY_ONEWAY=l},lanes);
  await p.goto(file);await p.waitForFunction(()=>window.SIMCORE&&SIMCORE.twyCheck&&SIMCORE.ENTS,null,{timeout:150000});
  const r=await p.evaluate(()=>({c:SIMCORE.twyCheck(),arrows:(()=>{const g=document.getElementById('jn-twy-arrows'),q=g&&g.querySelector('path');return q?q.getAttribute('d').length:0})(),
    lanes:(window.JN_TWY_ONEWAY||[]).map(l=>l.id)}));
  await p.close();return {...r,errs};};
 const base=await run([]),def=await run(null);
 ok(def.errs.length===0&&base.errs.length===0,'no page errors');
 ok(def.c.lanes===2&&def.c.blockedMoves>100,'two one-way lanes block moves ('+def.c.blockedMoves+')');
 ok(base.c.blockedMoves===0,'with no lanes nothing is blocked');
 ok(def.c.stands>=300,'stands checked: '+def.c.stands);
 ok(def.c.noArrivalRoute.length===0,'every stand reachable from every runway exit');
 ok(def.c.noDepartureRoute.length===0,'every stand has a route to every runway entry');
 ok(def.c.meanArrivalDist<=base.c.meanArrivalDist*1.03,'mean arrival taxi route within 3% ('+base.c.meanArrivalDist+' to '+def.c.meanArrivalDist+' m)');
 ok(def.c.meanDepartureDist<=base.c.meanDepartureDist*1.03,'mean departure taxi route within 3% ('+base.c.meanDepartureDist+' to '+def.c.meanDepartureDist+' m)');
 ok(def.arrows>1000&&base.arrows===0,'direction arrows are drawn for the lanes only');
 await b.close();console.log(fails?'FAILED':'PASS');process.exit(fails?1:0)})().catch(e=>{console.error(e.message);process.exit(1)});
