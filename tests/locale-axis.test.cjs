function runLocaleAxisTests(html){
 const js=html.match(/<script>([\s\S]+?)<\/script>/)[1],mod={exports:{}};new Function('module',js)(mod);const m=mod.exports;
 let count=0;const eq=(a,b,msg)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(msg+': '+JSON.stringify(a)+' != '+JSON.stringify(b));count++};
 eq(m.compactDateLabel('2026-12-21'),'21/12','Peru date order');
 eq(m.compactDateLabel('2026-02-03'),'03/02','ambiguous day and month');
 eq(m.compactDateLabel('2027-01-04',true),'04/01/27','cross-year date');
 eq(m.compactDateLabel(null),'—','missing date');
 const day=d=>Date.parse(d+'T00:00:00Z');
 const series= m.validateCSV('date,nav,benchmark_nav\n2026-10-30,100,100\n2026-11-27,99,101\n2026-12-21,103,103\n2027-01-04,104,104').data;
 eq(m.monthlyBoundaryInfo(series,'published').get('2026-11').detail,'30/10 → 27/11','monthly');
 eq(m.monthlyBoundaryInfo(series,'published').get('2027-01').detail,'21/12/26 → 04/01/27','cross-year');
 const a=m.drawdownTimeTicks(day('2026-12-04'),day('2026-12-21'),220);
 eq(a.map(t=>t.fraction),[0,0.5,1],'uniform mobile time axis');
 eq(a.map(t=>t.label),['04/12','12/12','21/12'],'time labels');
 const b=m.drawdownTimeTicks(day('2026-12-30'),day('2027-01-04'),200);
 eq(b.map(t=>t.label),['30/12/26','04/01/27'],'compact cross-year');
 const c=m.drawdownTimeTicks(day('2026-12-01'),day('2026-12-02'),1000);
 eq(c.length,2,'avoid duplicate labels for two-day span');
 const d=m.drawdownTimeTicks(day('2026-01-01'),day('2026-12-31'),600);
 eq(d[0].label,'01/2026','long first date');eq(d.at(-1).label,'12/2026','long last date');
 eq(m.drawdownTimeTicks(day('2026-12-01'),day('2026-12-01'),200),[{fraction:0,label:'01/12'}],'single observation');
 eq(js.includes('drawdownTimeTicks(base.time,selected.at(-1).time,w-p.l-p.r)'),true,'chart uses new ticks');
 return count;
}

if(require.main===module){const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');console.log(runLocaleAxisTests(html)+' assertions passed');}
