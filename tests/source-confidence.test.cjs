// Run: node tests/source-confidence.test.cjs
function runSourceConfidence(html){
 const js=html.match(/<script>([\s\S]+?)<\/script>/)[1],mod={exports:{}};new Function('module',js)(mod);const m=mod.exports;
 let n=0;const eq=(a,b,msg)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(msg);n++;};
 for(const rows of [3,59,60,61,1000]){
 const pub=m.sourceReviewLabels('published',rows),local=m.sourceReviewLabels('local',rows);
 eq(pub.label,'Origen provisional','published never loses provisional status');
 eq(local.label,'Origen no verificado','local never inherits published verification');
 eq(pub.sample.includes('muestra corta'),rows<60,'sample separate from provenance');
 }
 const data=m.validateCSV('date,nav,benchmark_nav\n2026-12-01,100,100\n2026-12-02,101,99').data;
 function capture(kind){
 const link={click(){this.clicked=true}},download={},files=[];
 const URL={createObjectURL(blob){files.push(blob.parts[0]);return 'blob:fixture'},revokeObjectURL(){}};
 const Blob=function(parts){this.parts=parts};const document={createElement:()=>link};
 const handler=js.slice(js.indexOf(" $('download').onclick="),js.indexOf(' let resizeTimer'));
 new Function('$','data','sourceKind','sourceReviewLabels','URL','Blob','document','setTimeout',handler)(()=>download,data,kind,m.sourceReviewLabels,URL,Blob,document,f=>f());
 download.onclick();eq(link.clicked,true,'download invoked');return {name:link.download,content:files[0]};
 }
 const p=capture('published'),l=capture('local');
 eq(p.name,'nav_history_publicado_provisional.csv','published file not labeled validated');
 eq(l.name,'nav_history_local.csv','local filename');
 eq(p.content,l.content,'only source-sensitive filename');
 eq(p.content,'date,nav,benchmark_nav,daily_return_pct,cum_ret_pct,drawdown_pct\n'+data.map(d=>[d.date,d.nav,d.bench??'',d.daily??'',d.cum,d.dd].join(',')).join('\n'),'original output unchanged');
 for(const kind of ['published','local']){
  const els=new Map(),$=id=>{if(!els.has(id))els.set(id,{checked:true});return els.get(id)},saved=[];
  const handlers=js.slice(js.indexOf(" $('download-period').onclick="),js.indexOf(" $('download').onclick="));
  const dd=m.benchmarkDrawdowns(data);data.forEach((d,i)=>d.benchDD=dd[i]);
  new Function('$','data','sourceKind','selectedWindow','saveCSV','rangeCSV','periodFilename',handlers)($,data,kind,()=>({selected:data}),(content,name)=>saved.push({content,name}),m.rangeCSV,m.periodFilename);
  $('download-period').onclick();$('download-drawdown-period').onclick();
  const suffix=kind==='published'?'_publicado_provisional':'_local';
  eq(saved[0].name,'rendimiento_2026-12-01_2026-12-02'+suffix+'.csv','period name');
  eq(saved[1].name,'drawdown_2026-12-01_2026-12-02'+suffix+'.csv','drawdown name');
  eq(saved[0].content,m.rangeCSV(data,'performance'),'period payload unchanged');
  eq(saved[1].content,m.rangeCSV(data,'drawdown',true),'drawdown payload unchanged');
 }
 eq(html.includes('Validación de origen pendiente.'),true,'approved notice unchanged');
 return n;
}
if(typeof require!=='undefined'&&require.main===module){const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');console.log(runSourceConfidence(html)+' assertions passed');}
