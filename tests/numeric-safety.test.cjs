// Run: node tests/numeric-safety.test.cjs
function runNumericSafetyTests(html){
 const mod={exports:{}};new Function('module',html.match(/<script>([\s\S]+?)<\/script>/)[1])(mod);
 const m=mod.exports, csv=rows=>'date,nav,benchmark_nav\n'+rows.join('\n');
 let count=0;
 const assert=(condition,label)=>{if(!condition)throw Error(label);count++;};
 const reject=rows=>{let message='';try{m.validateCSV(csv(rows));}catch(e){message=e.message;}assert(message.includes('rango numérico seguro'),'expected numerical guard');};
 reject(['2026-12-01,1e-200,100','2026-12-02,1e308,101']);
 reject(['2026-12-01,100,1e-200','2026-12-02,101,1e308']);
 reject(['2026-12-01,1,100','2026-12-02,1e100,101']);
 reject(['2026-12-01,1e100,100','2026-12-02,1,101']);
 reject(['2026-12-01,100,1','2026-12-02,101,','2026-12-03,102,1e100']);
 const normal=m.validateCSV(csv(['2026-12-01,100,100','2026-12-02,101,99','2026-12-03,102,102'])).data;
 const scaled=m.validateCSV(csv(['2026-12-01,1e200,1e-200','2026-12-02,1.01e200,9.9e-201','2026-12-03,1.02e200,1.02e-200'])).data;
 assert(normal.every((d,i)=>Math.abs(d.cum-scaled[i].cum)<1e-10),'scale invariance');
 assert(m.cagr(m.validateCSV(csv(['2026-12-01,1,1','2026-12-02,1e10,1'])).data,'nav')===null,'overflowing CAGR must be N/D');
 const boundary=m.validateCSV(csv(['2026-12-01,1,1','2026-12-02,1e59,1e59','2026-12-03,2,2'])).data;
 assert(boundary.every(d=>Number.isFinite(d.cum)&&Number.isFinite(d.dd)),'finite returns near boundary');
 assert(Number.isFinite(m.risk(boundary,'nav',252).vol),'finite standard deviation near boundary');
 assert(Number.isFinite(m.relativeMetrics(boundary,252).correlation),'finite covariance near boundary');
 const incomplete=m.validateCSV(csv(['2026-12-01,100,','2026-12-02,101,'])).data;
 assert(incomplete.every(d=>d.bench===null),'benchmark absence retained');
 assert(m.validateCSV(csv(['2026-12-01,100,100','2026-12-02,101,101'])).data.length===2,'standard data accepted');
 return count;
}
if(typeof require!=='undefined'&&require.main===module){const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');console.log(runNumericSafetyTests(html)+' assertions passed');}
