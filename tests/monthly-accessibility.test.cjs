const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const app={exports:{}};
new Function('module',html.match(/<script>([\s\S]+?)<\/script>/)[1])(app);
const m=app.exports;
let n=0;
const check=(value,label)=>{assert.ok(value,label);n++;};
function checkData(data,kind){
 const months=m.monthlyBoundaryInfo(data,kind);
 const years=[...new Set(data.map(d=>d.date.slice(0,4)))].sort().reverse();
 const rows=m.monthlyDetailsRows(months,years,y=>m.annualBoundaryInfo(data,y,kind));
 check(rows.length===months.size+years.length,'only observed periods + annual rows');
 const all=[...months.values(),...years.map(y=>m.annualBoundaryInfo(data,y,kind))];
 const normalize=x=>Number.isFinite(x.value)?(x.value>0?'+':'')+x.value.toFixed(2)+'%'+(x.partial?'*':''):'N/D'+(x.partial?'*':'');
 for(const item of all){
  check(rows.some(r=>r[1].text===normalize(item)&&r[2]===item.description),'same percentages and period metadata');
 }
 return rows;
}
const live=m.validateCSV(fs.readFileSync(path.join(__dirname,'../nav_history.csv'),'utf8')).data;
const rows=checkData(live,'published');
const latest=live.at(-1).date;
const names=['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
const lastMonth=names[Number(latest.slice(5,7))-1]+' '+latest.slice(0,4);
check(rows.some(r=>r[0]===lastMonth&&r[2].includes(latest)),'last public observation in its monthly detail');
check(rows.some(r=>r[0]==='Año / YTD '+latest.slice(0,4)&&r[2].includes(latest)),'last public observation in its annual detail');
const f=(...dates)=>dates.map((date,i)=>({date,time:Date.parse(date),nav:100+i,bench:100+i}));
const gaps=checkData(f('2025-12-31','2026-01-30','2026-03-31'),'local');
check(gaps.find(r=>r[0]==='Mar 2026')[1].text==='N/D*','gap retains ND');
check(!gaps.some(r=>r[0]==='Feb 2026'),'no invented rows');
check(gaps[0][0]==='Ene 2026','years descending');
check(/<details id="monthly-detail"><summary>Consultar límites de los períodos<\/summary>/.test(html),'native collapsed by default');
check(html.includes('.heatmap .boundary-dates{display:none}'),'no visible dates inside heatmap');
check(html.includes('tableRows(\'monthly-detail-table\',monthlyDetailsRows('),'render uses shared data');
check(html.includes('#monthly-detail summary:focus-visible'),'visible keyboard focus declared');
check(html.includes('min-height:44px;display:list-item'),'touch target declared');
console.log(n+' assertions passed (functional and static; not real mobile)');
