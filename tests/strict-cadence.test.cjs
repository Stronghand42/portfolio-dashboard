function runCadenceTests(html){
 const js=html.match(/<script>([\s\S]+?)<\/script>/)[1],mod={exports:{}};new Function('module',js)(mod);const m=mod.exports;
 const d=days=>m.validateCSV('date,nav,benchmark_nav\n'+days.map((x,i)=>x+','+(100+i*2)+(i%2?'.5':'')+','+(90+i*1.2)).join('\n')).data;
 let n=0;const eq=(a,b,msg)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(msg);n++};
 const valid=d(['2026-11-25','2026-11-27','2026-11-30','2026-12-01']);
 eq(m.cadenceReport(valid,252,'published').ok,true,'holiday and weekend legit');
 eq(Number.isFinite(m.riskEstimate(valid,'nav',252,0,'published').vol),true,'valid risk');
 const holiday=d(['2026-11-25','2026-11-26','2026-11-27','2026-11-30']);
 eq(m.cadenceReport(holiday,252,'published').extras,['2026-11-26'],'holiday row extra');
 eq(m.riskEstimate(holiday,'nav',252,0,'published').vol,null,'holiday risk N/D');
 const missing=d(['2026-11-25','2026-11-27','2026-12-01']);
 eq(m.cadenceReport(missing,252,'published').missing,['2026-11-30'],'missing session');
 eq(m.riskEstimate(missing,'nav',252,0,'published').sharpe,null,'missing risk');
 eq(m.advancedMetrics(missing,'nav',252,0,'published').sortino,null,'Sortino gated');
 eq(m.advancedMetrics(missing,'nav',252,0,'published').omega,null,'Omega gated');
 eq(m.relativeMetrics(missing,252,'published').tracking,null,'Tracking error gated');
 eq(m.relativeMetrics(missing,252,'published').beta,null,'beta gated');
 eq(m.relativeMetrics(missing,252,'published').correlation,null,'correlation gated');
 eq(m.relativeMetrics(missing,252,'published').information,null,'information ratio gated');
 eq(m.cadenceReport(valid,252,'local').reason,'local','local calendar not assumed');
 eq(m.riskEstimate(valid,'nav',252,0,'local').vol,null,'local business cadence unavailable');
 const allDays=d(['2026-11-25','2026-11-26','2026-11-27','2026-11-28']);
 eq(m.cadenceReport(allDays,365,'local').ok,true,'explicit daily calendar valid');
 eq(Number.isFinite(m.riskEstimate(allDays,'nav',365,0,'local').vol),true,'daily local valid');
 eq(m.cadenceReport(valid,365,'published').ok,false,'calendar mismatch');
 eq(m.cadenceReport(d(['2025-12-29','2025-12-30','2025-12-31']),252,'published').reason,'coverage','unknown date range');
 eq(m.cadenceReport(valid,999,'published').reason,'frequency','unsupported');
 eq(m.cadenceMessage(m.cadenceReport(missing,252,'published')).includes('2026-11-30'),true,'reason shown');
 eq(m.cadenceMessage(m.cadenceReport(valid,252,'local')).includes('local'),true,'local unknown shown');
 eq(m.period(missing,'ALL').return,(missing.at(-1).nav/missing[0].nav-1)*100,'observed total retained');
 return n;
}
if(typeof require!=='undefined'&&require.main===module){const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');console.log(runCadenceTests(html)+' assertions passed');}
