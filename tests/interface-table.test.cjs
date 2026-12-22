// Run: node --test tests/interface-table.test.cjs
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const html=readFileSync(join(__dirname,'..','index.html'),'utf8');
const js=html.match(/<script>([\s\S]+?)<\/script>/)[1];
const mod={exports:{}};new Function('module',js)(mod);
const {pageSlice}=mod.exports;
test('short tables need no pagination and clamping is safe',()=>{
 assert.equal(pageSlice(61,0).pages,1);
 assert.equal(pageSlice(61,999).page,0);
 assert.equal(pageSlice(101,-1).page,0);
});
test('long tables bound each view to one hundred rows',()=>{
 assert.deepEqual(pageSlice(25000,249),{page:249,pages:250,start:24900,end:25000,previous:true,next:false});
 assert.equal(pageSlice(101,1).end,101);
});
test('table controls navigate, preserve the current page on refresh, and reset when dates change',()=>{
 const block=js.slice(js.indexOf(' const tablePages=new Map();'),js.indexOf(' function svgNode('));
 const els=new Map(),rendered=new Map(),get=id=>{
  if(!els.has(id))els.set(id,{hidden:false,disabled:false,textContent:'',onclick:null});
  return els.get(id);
 };
 const pagedTable=new Function('$','set','tableRows','pageSlice',block+';return pagedTable;')(get,(id,t)=>get(id).textContent=t,(id,rows)=>rendered.set(id,rows),pageSlice);
 const ds=Array.from({length:250},(_,i)=>({date:String(i).padStart(3,'0'),v:i}));
 pagedTable('chart-table',ds,d=>[d.date,d.v]);
 assert.equal(rendered.get('chart-table').length,100);
 assert.equal(get('chart-table-prev').disabled,true);
 get('chart-table-next').onclick();
 assert.equal(rendered.get('chart-table')[0][0],'100');
 assert.equal(get('chart-table-count').textContent,'Registros 101–200 de 250');
 pagedTable('chart-table',ds,d=>[d.date,d.v*2]);
 assert.equal(rendered.get('chart-table')[0][1],200);
 get('chart-table-next').onclick();
 assert.equal(rendered.get('chart-table').length,50);
 assert.equal(get('chart-table-next').disabled,true);
 pagedTable('chart-table',ds.slice(10,50),d=>[d.date,d.v]);
 assert.equal(rendered.get('chart-table')[0][0],'010');
 assert.equal(get('chart-table-pager').hidden,true);
 assert.equal(get('chart-table-prev').disabled,true);
});

test('retry is shown only after a loading error and uses the correct source',()=>{
 const start=js.indexOf(" function status(message,error=false,kind='published')");
 const block=js.slice(start,js.indexOf('\n',start));
 const retry={dataset:{},setAttribute(k,v){this[k]=v}};
 let files=0,remote=0;
 const elements={status:{},'retry-load':retry,file:{click(){files++}}};
 const status=new Function('$','set',block+';return status;')(id=>elements[id],(id,t)=>elements[id].text=t);
 status('Cargando historial…');assert.equal(retry.hidden,true);assert.equal(elements.status.hidden,false);
 status('Error de red',true);assert.equal(retry.hidden,false);assert.equal(elements.status.className,'status error');assert.equal(retry.dataset.kind,'published');
 status('Archivo inválido',true,'local');assert.equal(retry.textContent,'Elegir otro CSV');assert.equal(retry.dataset.kind,'local');
 const route=js.match(/\$\('retry-load'\)\.onclick=\(\)=>\{[^}]+\};/)[0];
 new Function('$','load',route)(id=>elements[id],()=>remote++);
 retry.onclick();assert.equal(files,1);assert.equal(remote,0);
 status('Error de red',true);retry.onclick();assert.equal(remote,1);
 status('Actualizando historial');assert.equal(retry.hidden,true);
 status('');assert.equal(elements.status.hidden,true);
});
test('theme follows system, honors manual selection, and tolerates blocked storage',()=>{
 const {resolveTheme,installTheme}=mod.exports;
 assert.equal(resolveTheme('dark',false),'dark');
 assert.equal(resolveTheme('invalid',false),'light');
 const root={dataset:{}},selector={value:''},media={matches:true,addEventListener(n,f){this.change=f}};
 const storage={value:'system',getItem(){return this.value},setItem(k,v){this.value=v}};
 installTheme(root,selector,media,storage);
 assert.equal(root.dataset.theme,'dark');
 selector.value='light';selector.onchange();assert.equal(root.dataset.theme,'light');assert.equal(storage.value,'light');
 media.change();assert.equal(root.dataset.theme,'light');
 selector.value='system';selector.onchange();media.matches=false;media.change();assert.equal(root.dataset.theme,'light');
 const blocked={dataset:{}};installTheme(blocked,{value:''},null,{getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}});
 assert.equal(blocked.dataset.theme,'light');
});
test('mobile closing labels identify each series and do not overlap at equal values',()=>{
 class Stub{
  constructor(name,width=270){this.name=name;this.attrs={};this.children=[];this.style={};this.width=width}
  setAttribute(k,v){this.attrs[k]=v}
  append(...n){this.children.push(...n)}
  getBoundingClientRect(){return {width:this.width}}
  closest(){return {classList:{add(){}}}}
 }
 const previous=globalThis.document;
 try{
  globalThis.document={createElementNS:(_,name)=>new Stub(name)};
  for(const width of [270,340,1100]){
   const host=new Stub('host',width);
   const g=mod.exports.drawEquityChart({host,times:[0,864e5,2*864e5],series:[[0,10,5],[0,-4,5]],labels:['Estrategia','VOO'],colors:['#176563','#63768b']});
   const groups=g.svg.children.filter(n=>n.name==='g'&&n.attrs.class==='equity-end-label');
   const labels=groups.map(n=>n.children.find(x=>x.name==='text').textContent);
   assert.ok(labels.some(t=>t.startsWith(width<560?'Est.':'Estrategia')));
   assert.ok(labels.some(t=>t.startsWith('VOO')));
   const y=groups.map(n=>Number(n.children.find(x=>x.name==='rect').attrs.y));
   assert.ok(Math.abs(y[0]-y[1])>=28);
   assert.ok(g.w-g.p.l-g.p.r>80);
   assert.equal(groups.find(n=>n.attrs['data-equity-label']==='1').children.find(x=>x.name==='line').attrs['stroke-dasharray'],'4 3');
  }
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
test('period export contains only visible aggregates and leaves missing benchmark blank',()=>{
 const d=[{date:'2026-12-17',nav:100,bench:100,dd:-2,benchDD:-3},{date:'2026-12-18',nav:105,bench:null,dd:0,benchDD:null},{date:'2026-12-21',nav:110,bench:104,dd:-1,benchDD:-2}];
 const f=mod.exports.rangeCSV,p=f(d,'performance').split('\n');
 assert.equal(p[0],'date,portfolio_return_pct,benchmark_return_pct,difference_pp');
 assert.equal(p[1],'2026-12-17,0,0,0');assert.equal(p[2],'2026-12-18,5,,');assert.equal(p[3],'2026-12-21,10,4,6');
 assert.equal(f(d,'drawdown',false).split('\n')[0],'date,portfolio_drawdown_pct');
 assert.equal(f(d,'drawdown',true).split('\n')[2],'2026-12-18,0,');
 assert.equal(f([],'performance'),'');
});
test('public dashboard uses its own aggregate CSV and has no third-party loaded assets',()=>{
 const assets=[...html.matchAll(/<(?:script|img|iframe|link)\b[^>]*(?:src|href)=["']([^"']+)["']/gi)].map(m=>m[1]);
 assert.deepEqual(assets,[]);
 const calls=[...js.matchAll(/\bfetch\(\s*(['"])([^'"]+)\1/g)].map(m=>m[2]);
 assert.deepEqual(calls,['nav_history.csv']);
 assert.ok(!js.includes('navigator.sendBeacon'));
 assert.ok(!js.includes('XMLHttpRequest'));
});
test('local files are labeled as unpublished and a failed file does not change the source',()=>{
 const f=mod.exports.sourceCaption;
 assert.equal(f('local',10),'Archivo local · No publicado · 10 registros');
 assert.equal(f('published',61),'Historial publicado · 61 registros');
 const block=js.match(/ function accept\(text,kind='local'\)\{[^\n]+\}/)[0];
 const harness=new Function('validateCSV','render',"let data=[],sourceKind='pending',warnings=[],customWindow=null;"+block+";return {accept,source:()=>sourceKind};")(
  text=>{if(text==='invalid')throw Error('invalid');return {data:[1],warnings:[]};},()=>{}
 );
 harness.accept('valid','published');assert.equal(harness.source(),'published');
 assert.throws(()=>harness.accept('invalid'),/invalid/);assert.equal(harness.source(),'published');
 harness.accept('valid');assert.equal(harness.source(),'local');
 assert.ok(js.includes("accept(text,background?'published-auto':'published')"));
});
test('automatic refresh skips hidden tabs, busy requests and local previews',()=>{
 const gate=mod.exports.canAutoRefresh;
 assert.equal(gate('published',true,false,300000,0),true);
 assert.equal(gate('local',true,false,999999,0),false);
 assert.equal(gate('published',false,false,999999,0),false);
 assert.equal(gate('published',true,true,999999,0),false);
 assert.equal(gate('published',true,false,299999,0),false);
 assert.ok(js.includes("document.addEventListener('visibilitychange',maybeRefresh)"));
});
test('automatic published refresh keeps zoom only if both original dates still exist',()=>{
 const block=js.match(/ function accept\(text,kind='local'\)\{[^\n]+\}/)[0];
 const harness=new Function('validateCSV','render',"let data=[],sourceKind='pending',warnings=[],customWindow=[10,20];"+block+";return {accept,source:()=>sourceKind,zoom:()=>customWindow,set:x=>{customWindow=x;}};")(input=>({data:input.map(time=>({time})),warnings:[]}),()=>{});
 harness.accept([10,20,30],'published-auto');assert.equal(harness.source(),'published');assert.deepEqual(harness.zoom(),[10,20]);
 harness.accept([10,30],'published-auto');assert.equal(harness.zoom(),null);
 harness.set([10,30]);harness.accept([10,30]);assert.equal(harness.zoom(),null);assert.equal(harness.source(),'local');
});
test('background reload ignores identical input and an older completion cannot replace the newest load',async()=>{
 const start=js.indexOf(' async function load(auto=false)'),block=js.slice(start,js.indexOf('\n',start));
 let checks=0;const accepted=[],requests=[],elements={reload:{disabled:false},status:{classList:{contains(){return false}}}};
 const deferred=()=>new Promise(resolve=>requests.push(resolve));
 const harness=new Function('$','location','fetch','status','render','AbortController','setTimeout','clearTimeout','accepted','recordLiveCheck',
  "let data=[1],generation=0,controller=null,sourceKind='published',lastLiveAttempt=0,lastPublishedText='same';"+
  "function accept(text,kind){accepted.push([text,kind]);sourceKind='published';}"+block+";return load;"
 )(
  id=>elements[id],{protocol:'https:'},deferred,()=>{},()=>{},class{constructor(){this.signal={}}abort(){this.aborted=true}},()=>0,()=>{},accepted,()=>checks++
 );
 const response=text=>({ok:true,text:async()=>text});
 let pending=harness(true);requests.shift()(response('same'));await pending;assert.equal(accepted.length,0);
 pending=harness(true);requests.shift()(response('new'));await pending;assert.deepEqual(accepted,[['new','published-auto']]);
 const older=harness(true),resolveOlder=requests.shift();
 const newer=harness(false),resolveNewer=requests.shift();
 resolveOlder(response('stale'));await older;assert.equal(elements.reload.disabled,true);
 assert.deepEqual(accepted,[['new','published-auto']]);
 resolveNewer(response('latest'));await newer;
 assert.deepEqual(accepted,[['new','published-auto'],['latest','published']]);assert.equal(elements.reload.disabled,false);assert.equal(checks,3);
});
test('last successful check is displayed in Lima time, distinct from a close date',()=>{
 assert.equal(mod.exports.checkCaption(Date.parse('2026-12-22T01:10:00Z')),'Consulta del archivo: 21/12/2026 20:10 (Lima)');
});
test('changing risk settings does not dismiss a failed or pending load',()=>{
 const controls=js.slice(js.indexOf("$('frequency').onchange="),js.indexOf("document.querySelectorAll('[data-range]').forEach(b=>b.onclick="));
 const fields={frequency:{},rf:{value:'0',checkValidity:()=>true}},calls=[];
 new Function('$','data','render',controls)(id=>fields[id],[1],keep=>calls.push(keep));
 fields.frequency.onchange();fields.rf.onchange();assert.deepEqual(calls,[true,true]);
 const end=js.slice(js.indexOf('const age=Math.floor((Date.now()-last.time)/DAY);if(!keepLoadStatus)'),js.indexOf('\n }\n function accept('));
 assert.ok(end.startsWith('const age='));
 const events=[];
 const tail=new Function('keepLoadStatus','last','DAY','status','renderAdvanced','renderRange',end);
 tail(true,{time:Date.now()},86400000,x=>events.push(x),()=>{},()=>{});assert.deepEqual(events,[]);
 tail(false,{time:Date.now()},86400000,x=>events.push(x),()=>{},()=>{});assert.deepEqual(events,['']);
});

test('focused chart restores the same date after redraw or uses last visible date',()=>{
 const {chartCursor}=mod.exports,d=[{date:'2026-12-17'},{date:'2026-12-18'},{date:'2026-12-21'}];
 assert.equal(chartCursor(d,'2026-12-18'),1);
 assert.equal(chartCursor(d.slice(1),'2026-12-18'),0);
 assert.equal(chartCursor(d,'2026-12-16'),2);
 assert.equal(chartCursor(d,null),2);
 assert.ok(js.includes('focused=document.activeElement===host,previous=host.dataset.cursorDate'));
 assert.ok(js.includes('host.dataset.cursorDate=row.date'));
 assert.ok(js.includes("if(focused){tooltip.setAttribute('aria-live','polite');show(cursor);}"));
});

test('equity display never bridges missing benchmark values',()=>{
 class Stub{
  constructor(name){this.name=name;this.attrs={};this.children=[];this.style={}}
  setAttribute(k,v){this.attrs[k]=v}
  append(...n){this.children.push(...n)}
  getBoundingClientRect(){return {width:390}}
  closest(){return {classList:{add(){}}}}
 }
 const old=globalThis.document;
 try{
  globalThis.document={createElementNS:(_,name)=>new Stub(name)};
  const chart=values=>mod.exports.drawEquityChart({host:new Stub('host'),times:values.map((_,i)=>i*864e5),series:[values.map((_,i)=>i),values],labels:['Estrategia','VOO'],colors:['#176563','#63768b']}).svg.children.filter(n=>n.attrs['data-equity-series']==='1');
  const split=chart([0,1,null,3,4]);
  assert.equal(split.length,2);
  assert.ok(split.every(n=>n.name==='path'&&n.attrs['data-point-count']==='2'));
  assert.equal((split[0].attrs.d.match(/L/g)||[]).length,1);
  assert.equal((split[1].attrs.d.match(/L/g)||[]).length,1);
  const isolated=chart([0,null,2]);assert.equal(isolated.length,2);
  assert.ok(isolated.every(n=>n.name==='circle'));
  assert.equal(chart([null,null,null]).length,0);
  const d=[{date:'2026-12-17',nav:100,bench:100},{date:'2026-12-18',nav:101,bench:null},{date:'2026-12-21',nav:102,bench:103}];
  assert.deepEqual(mod.exports.rangeCSV(d,'performance').split('\n')[2].split(',').slice(2),['','']);
 }finally{if(old===undefined)delete globalThis.document;else globalThis.document=old;}
});

test('long synthetic histories keep full graph observations and paginated tables',()=>{
 const {validateCSV,drawEquityChart,pageSlice}=mod.exports,lines=['date,nav,benchmark_nav'];
 const day=86400000;
 for(let t=Date.parse('2000-01-01'),i=0;t<Date.parse('2026-12-22');t+=day,i++){
  const d=new Date(t);if([0,6].includes(d.getUTCDay()))continue;
  const nav=100*(1+i/10000+.04*Math.sin(i/13)),bench=100*(1+i/20000+.02*Math.cos(i/19));
  lines.push(d.toISOString().slice(0,10)+','+nav+','+bench);
 }
 const d=validateCSV(lines.join('\n')).data;
 assert.equal(d.length,7036);
 const old=globalThis.document;
 class Stub{
  constructor(name){this.name=name;this.attrs={};this.children=[];this.style={}}
  setAttribute(k,v){this.attrs[k]=v} append(...n){this.children.push(...n)}
  getBoundingClientRect(){return {width:1100}} closest(){return {classList:{add(){}}}}
 }
 try{
  globalThis.document={createElementNS:(_,name)=>new Stub(name)};
  const {svg}=drawEquityChart({host:new Stub('host'),times:d.map(x=>x.time),series:[d.map(x=>x.cum),d.map(x=>(x.bench/d[0].bench-1)*100)],labels:['Estrategia','VOO'],colors:['#176563','#63768b']});
  const paths=svg.children.filter(n=>n.name==='path'&&'data-equity-series' in n.attrs);
  assert.equal(paths.length,2);
  assert.ok(paths.every(n=>Number(n.attrs['data-point-count'])===7036));
  assert.equal(pageSlice(d.length,0).end,100);
  assert.equal(pageSlice(d.length,70).end,7036);
 }finally{if(old===undefined)delete globalThis.document;else globalThis.document=old;}
});

test('difference guide stays distinct from the chart background in both themes',()=>{
 const line=js.match(/const gap=svgNode\('line',\{([^}]+)\}\)/)[1];
 assert.ok(line.includes("class:'comparison-gap'"));
 assert.ok(line.includes("stroke:'var(--muted)'"));
 const opacity=Number(line.match(/'stroke-opacity':'([^']+)'/)[1]);
 const roots=[...html.matchAll(/:root(?:\[data-theme="dark"\])?\{([^}]+)\}/g)].map(m=>m[1]).filter(s=>s.includes('--card:')&&s.includes('--muted:'));
 const light=roots.at(-2),dark=roots.at(-1);
 const rgb=s=>s.match(/../g).map(x=>parseInt(x,16));
 const luminance=arr=>arr.map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
 for(const theme of [light,dark]){
  const bg=rgb(theme.match(/--card:#([0-9a-f]{6})/)[1]),fg=rgb(theme.match(/--muted:#([0-9a-f]{6})/)[1]);
  const a=luminance(bg),b=luminance(fg.map((x,i)=>x*opacity+bg[i]*(1-opacity)));
  assert.ok((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=3);
 }
});

test('daily risk requires every official session and excludes market holidays',()=>{
 const {validateCSV,cadenceReport,riskEstimate,advancedMetrics,relativeMetrics}=mod.exports;
 const samples=ds=>validateCSV('date,nav,benchmark_nav\n'+ds.map((s,i)=>s+','+(100+i+i%2)+','+(100+i*2-i%2)).join('\n')).data;
 const valid=samples(['2026-11-25','2026-11-27','2026-11-30','2026-12-01']);
 assert.equal(cadenceReport(valid,252).ok,true);
 assert.notEqual(riskEstimate(valid,'nav',252,0).vol,null);
 const damaged=samples(['2026-11-25','2026-11-26','2026-11-27','2026-12-01']);
 assert.deepEqual(cadenceReport(damaged,252).missing,['2026-11-30']);
 assert.deepEqual(cadenceReport(damaged,252).extras,['2026-11-26']);
 assert.deepEqual(riskEstimate(damaged,'nav',252,0),{vol:null,sharpe:null});
 assert.deepEqual(relativeMetrics(damaged,252),{beta:null,correlation:null,tracking:null,information:null});
 assert.equal(advancedMetrics(damaged,'nav',252,0).sortino,null);
 assert.notEqual(mod.exports.cagr(damaged,'nav'),null);
});
test('unverified historical market calendar cannot certify daily cadence',()=>{
 const d=mod.exports.validateCSV('date,nav\n2000-01-03,100\n2000-01-04,101\n2000-01-05,100').data;
 assert.equal(mod.exports.cadenceReport(d,252).unknown,true);
 assert.deepEqual(mod.exports.riskEstimate(d,'nav',252,0),{vol:null,sharpe:null});
 assert.match(html,/id="metric-cadence"/);
 assert.ok(js.includes("$('metric-cadence').hidden=!cadenceNote"));
});

test('month and trailing periods identify missing official base or end sessions',()=>{
 const {validateCSV,monthly,period}=mod.exports;
 const d=validateCSV('date,nav\n2026-10-30,100\n2026-11-27,95\n2026-12-01,100\n2026-12-14,101\n2026-12-16,103').data;
 assert.equal(monthly(d,252).find(x=>x.key==='2026-11').partial,true);
 assert.equal(monthly(d,252).find(x=>x.key==='2026-12').partial,true);
 assert.equal(period(d,'1D',252).partial,true);
 const holiday=validateCSV('date,nav\n2026-11-25,100\n2026-11-27,101').data;
 assert.equal(period(holiday,'1D',252).partial,false);
});
test('calendar year end labels last actual session rather than last calendar day',()=>{
 const {validateCSV,yearWindow}=mod.exports;
 const d=validateCSV('date,nav\n2026-12-31,100\n2027-01-04,101\n2027-12-31,105').data;
 assert.equal(yearWindow(d,2027,252).partial,false);
 const missing=validateCSV('date,nav\n2026-12-30,100\n2027-01-04,101\n2027-12-31,105').data;
 assert.equal(yearWindow(missing,2027,252).basePartial,true);
});
