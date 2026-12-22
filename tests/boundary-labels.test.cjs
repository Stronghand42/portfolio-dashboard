function runBoundaryTests(html){
 const js=html.match(/<script>([\s\S]+?)<\/script>/)[1],mod={exports:{}};new Function('module',js)(mod);const m=mod.exports;
 const csv=r=>'date,nav,benchmark_nav\n'+r.map(([d,v])=>d+','+v+','+v).join('\n');
 let n=0;const eq=(a,b,label)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(label);n++};
 const sample=m.validateCSV(csv([['2026-09-30',100],['2026-10-30',103],['2026-11-27',99],['2026-12-21',106]])).data;
 let p=m.monthlyBoundaryInfo(sample,'published');
 eq(m.expectedMonthEnd('2026-10','published'),'2026-10-30','weekend');
 eq(m.expectedMonthEnd('2027-12','published'),'2027-12-31','business day');
 eq(m.expectedMonthEnd('2025-12','published'),null,'unknown year');
 eq(m.expectedMonthEnd('2026-10','local'),null,'local calendar not assumed');
 eq(p.get('2026-10').partial,false,'complete weekend boundary');
 eq(p.get('2026-11').partial,true,'missing Nov end');
 eq(p.get('2026-11').to,'2026-11-27','observed last November');
 eq(p.get('2026-12').basePartial,true,'partial prior base propagated');
 eq(p.get('2026-12').from,'2026-11-27','actual base');
 eq([...p.values()].map(x=>x.value),m.monthly(sample).map(x=>x.value),'observed values unchanged');
 const local=m.monthlyBoundaryInfo(sample,'local');
 eq(local.get('2026-10').partial,true,'unknown local boundary');
 eq(local.get('2026-10').description.includes('no verificada'),true,'explicit unknown local');
 const gap=m.validateCSV(csv([['2026-09-30',100],['2026-11-30',103]])).data;
 eq(m.monthlyBoundaryInfo(gap,'published').get('2026-11').from,null,'no invented base');
 eq(m.monthlyBoundaryInfo(gap,'published').get('2026-11').value,null,'no invented return');
 const badYear=m.validateCSV(csv([['2026-12-21',100],['2027-01-04',110],['2027-01-05',121]])).data;
 eq(m.ytdBoundary(badYear,'published').partial,true,'prior year boundary missing');
 eq(m.ytdBoundary(badYear,'published').from,'2026-12-21','actual YTD base');
 eq(m.period(badYear,'YTD').return,m.ytdBoundary(badYear,'published').value,'unchanged YTD');
 const goodYear=m.validateCSV(csv([['2026-12-31',100],['2027-01-04',110],['2027-01-05',121]])).data;
 eq(m.ytdBoundary(goodYear,'published').partial,false,'valid prev year end, current ongoing');
 eq(m.ytdBoundary(goodYear,'local').partial,true,'local year boundary unknown');
 eq(m.annualBoundaryInfo(goodYear,'2027','published').endPartial,true,'annual display partial during year');
 eq(m.ytdBoundary(goodYear,'published').to,'2027-01-05','actual end');
 eq(html.includes('Fechas = base y último registro observados'),true,'caption clear');
 return n;
}
if(typeof require!=='undefined'&&require.main===module){const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');console.log(runBoundaryTests(html)+' assertions passed');}
