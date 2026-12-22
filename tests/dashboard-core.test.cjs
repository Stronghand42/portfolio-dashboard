// Run with node --test tests/dashboard-core.test.cjs
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {test} = require('node:test');
const html = readFileSync(join(__dirname,'..','index.html'),'utf8');
const app = {exports:{}};
new Function('module',html.match(/<script>([\s\S]+?)<\/script>/)[1])(app);
const {validateCSV,cadence,cadenceReport,riskEstimate,relativeMetrics,monthly,period} = app.exports;
const f = (...dates) => dates.map((date,i)=>({date,time:Date.parse(date),nav:100+i+i*i/10,bench:100+i/2}));
test('Thanksgiving is not a session; the shortened Friday is',()=>{
 const d=f('2026-11-25','2026-11-27','2026-11-30');
 assert.equal(cadence(d,252),true);
 assert.ok(Number.isFinite(riskEstimate(d,'nav',252,0).sharpe));
});
test('flag a supplied non-session row',()=>{
 assert.deepEqual(cadenceReport(f('2026-11-25','2026-11-26','2026-11-27'),252).extras,['2026-11-26']);
});
test('missing Monday prevents single-session risk metrics',()=>{
 const d=f('2026-11-27','2026-12-01','2026-12-02');
 assert.deepEqual(cadenceReport(d,252).missing,['2026-11-30']);
 assert.equal(riskEstimate(d,'nav',252,0).sharpe,null);
 assert.equal(relativeMetrics(d,252).beta,null);
});
test('market weekends are not gaps',()=>assert.equal(cadence(f('2026-12-04','2026-12-07'),252),true));
test('calendar days require weekends',()=>{
 assert.equal(cadence(f('2026-12-04','2026-12-05','2026-12-06'),365.25),true);
 assert.equal(cadence(f('2026-12-04','2026-12-06'),365.25),false);
});
test('calendar verification ends after 2028',()=>assert.equal(cadenceReport(f('2029-01-02','2029-01-03'),252).unknown,true));
test('weekend month-end resolves to the final session',()=>{
 const d=f('2026-09-30','2026-10-30');
 assert.equal(monthly(d,252).at(-1).partial,false);
 assert.equal(monthly(d,365.25).at(-1).partial,true);
 assert.ok(Math.abs(monthly(d,252).at(-1).value-1.1)<1e-9);
});
test('mark missing final session and following month with incomplete base',()=>{
 const m=monthly(f('2026-09-30','2026-10-29','2026-11-30'),252);
 assert.equal(m[1].partial,true);
 assert.equal(m[2].partial,true);
});
test('one-day display after weekend uses last observed close',()=>{
 const d=f('2026-12-03','2026-12-04','2026-12-07');
 assert.deepEqual(period(d,'1D').selected.map(x=>x.date),['2026-12-04','2026-12-07']);
});
test('invalid, duplicate and nonpositive input is rejected',()=>{
 const h='date,nav,benchmark_nav\n';
 assert.throws(()=>validateCSV(h+'2026-02-30,100,100\n2026-03-02,101,101'),/Fecha/);
 assert.throws(()=>validateCSV(h+'2026-12-10,100,100\n2026-12-10,101,101'),/duplicada/);
 assert.throws(()=>validateCSV(h+'2026-12-10,0,100\n2026-12-11,101,101'),/positivo/);
});
test('missing benchmark is never filled in',()=>{
 const {data,warnings}=validateCSV('date,nav,benchmark_nav\n2026-12-09,100,100\n2026-12-10,101,\n2026-12-11,102,102');
 assert.equal(data[1].bench,null);
 assert.equal(relativeMetrics(data,252).beta,null);
 assert.ok(warnings.some(w=>w.includes('Benchmark')));
});


test('freshness uses the Lima cutoff rather than a rolling seven-day delay',()=>{
 const {expectedSessionAt,freshnessMessage}=app.exports;
 const time=Date.parse;
 assert.equal(expectedSessionAt(time('2026-12-22T00:59:59Z'),252),'2026-12-18');
 assert.equal(expectedSessionAt(time('2026-12-22T01:00:00Z'),252),'2026-12-21');
 assert.equal(expectedSessionAt(time('2026-11-27T02:00:00Z'),252),'2026-11-25');
 assert.equal(expectedSessionAt(time('2026-11-28T01:01:00Z'),252),'2026-11-27');
 assert.equal(expectedSessionAt(time('2026-12-21T02:00:00Z'),252),'2026-12-18');
 assert.equal(expectedSessionAt(time('2026-12-20T02:00:00Z'),365.25),'2026-12-19');
 assert.equal(expectedSessionAt(time('2029-01-03T02:00:00Z'),252),null);
 assert.equal(freshnessMessage('2026-12-18',time('2026-12-22T00:59:59Z'),252),'');
 assert.ok(freshnessMessage('2026-12-18',time('2026-12-22T01:00:00Z'),252).includes('2026-12-21'));
});
test('equity curve does not bridge absent benchmark observations',()=>{
 const {equitySegments,drawEquityChart}=app.exports;
 assert.deepEqual(equitySegments([0,null,2,3],i=>i,v=>v),[[[0,0]],[[2,2],[3,3]]]);
 class Stub {
  constructor(name){this.name=name;this.attrs={};this.children=[];this.style={}}
  setAttribute(k,v){this.attrs[k]=v}
  append(...n){this.children.push(...n)}
  getBoundingClientRect(){return {width:270}}
  closest(){return {classList:{add(){}}}}
 }
 const previous=globalThis.document;
 try {
  globalThis.document={createElementNS:(_,name)=>new Stub(name)};
  const host=new Stub('host');
  const graph=drawEquityChart({host,times:[0,864e5,2*864e5,3*864e5],series:[[0,1,2,3],[0,null,2,3]],labels:['Estrategia','VOO'],colors:['#176563','#63768b']});
  const series=host.children[0].children.filter(n=>n.name==='path'&&'data-equity-series' in n.attrs);
  const lengths=k=>series.filter(n=>n.attrs['data-equity-series']===String(k)).map(n=>n.attrs['data-point-count']);
  assert.deepEqual(lengths(0),['4']);
  assert.deepEqual(lengths(1),['1','2']);
  assert.ok(graph.w-graph.p.r-graph.p.l>0);
 } finally {
  if(previous===undefined)delete globalThis.document;else globalThis.document=previous;
 }
});
test('year-end and YTD share a verified start without joining missing years',()=>{
 const {yearWindow}=app.exports;
 const a=f('2027-12-31','2028-01-03','2028-12-29');
 assert.equal(yearWindow(a,2028).partial,false);
 assert.equal(yearWindow(a,2028,365.25).partial,true);
 const g=f('2026-12-31','2028-01-03','2028-12-29');
 assert.equal(yearWindow(g,2028).partial,true);
 assert.equal(period(g,'YTD').selected[0].date,'2028-01-03');
 assert.equal(period(g,'YTD').partial,true);
 const p=f('2027-12-30','2028-01-03','2028-12-29');
 assert.equal(period(p,'YTD').partial,true);
 const y=f('2027-12-31','2028-01-03','2028-04-05');
 assert.equal(yearWindow(y,2028).partial,true);
 assert.equal(period(y,'YTD').partial,false);
 assert.equal(yearWindow(y,2028).return,period(y,'YTD').return);
});
test('live date guard recognizes NY session time, DST and early closures',()=>{
 const f=app.exports.liveTimingIssue,t=Date.parse;
 assert.ok(f('2026-12-23',t('2026-12-23T02:00:00Z')));
 assert.ok(f('2026-12-22',t('2026-12-22T20:59:59Z')));
 assert.equal(f('2026-12-22',t('2026-12-22T21:00:00Z')),'');
 assert.ok(f('2026-09-22',t('2026-09-22T19:59:59Z')));
 assert.equal(f('2026-09-22',t('2026-09-22T20:00:00Z')),'');
 assert.ok(f('2026-11-27',t('2026-11-27T17:59:59Z')));
 assert.equal(f('2026-11-27',t('2026-11-27T18:00:00Z')),'');
 assert.equal(f('2026-11-26',t('2026-11-26T17:00:00Z')),'');
 assert.equal(f('2026-12-21',t('2026-12-22T12:00:00Z')),'');
});
test('gap counting is exact without allocating every absent calendar day',()=>{
 const d=f('1900-01-01','9999-12-31'),n=(d[1].time-d[0].time)/864e5-1;
 const report=cadenceReport(d,365.25);
 assert.equal(report.ok,false);
 assert.equal(report.missingCount,n);
 assert.equal(report.missing.length,10);
 assert.ok(app.exports.cadenceMessage(report).includes(String(n)));
 const normal=cadenceReport(f('2026-11-27','2026-12-01'),252);
 assert.equal(normal.missingCount,1);assert.deepEqual(normal.missing,['2026-11-30']);
});
test('benchmark note distinguishes missing base, missing values and unverified provenance',()=>{
 const f=app.exports.benchmarkNotice;
 assert.equal(f([]),'');
 assert.ok(f([{bench:null},{bench:100}]).includes('primera fecha'));
 assert.ok(f([{bench:100},{bench:null}]).includes('incompleto'));
 assert.ok(f([{bench:100},{bench:101}]).includes('no está validada'));
});
test('a missing anchor makes fixed-horizon performance partial, but holidays do not',()=>{
 const d=f('2026-11-25','2026-11-27');
 assert.equal(period(d,'1D',252).partial,false);
 assert.equal(period(d,'1D',365.25).partial,true);
 const extra=f('2026-11-25','2026-11-26','2026-11-27');
 assert.equal(period(extra,'1D',252).partial,true);
 assert.equal(period(f('2026-12-02','2026-12-07'),'1D',252).partial,true);
 assert.equal(period(f('2026-11-13','2026-12-21'),'1M',252).partial,true);
 assert.equal(period(f('2026-11-20','2026-12-21'),'1M',252).partial,false);
 assert.equal(period(f('2026-11-13','2026-12-21'),'ALL',252).partial,false);
});

test('provenance warning is visible overall and header labels the last published observation',()=>{
 assert.ok(html.includes('Último registro publicado'));
 assert.ok(html.includes('id="source-confidence"><strong>Datos pendientes de validación de origen.'));
 assert.ok(html.includes('La comparación con VOO es provisional.'));
 assert.ok(!html.includes('Historial al cierre de mercado, comparado con VOO.'));
});

test('monthly periods with no preceding month or unknown market calendar stay partial',()=>{
 const gap=monthly(f('2026-09-30','2026-11-30'),252).at(-1);
 assert.equal(gap.value,null);assert.equal(gap.partial,true);
 const unknown=monthly(f('2029-01-31','2029-02-28'),252).at(-1);
 assert.ok(Number.isFinite(unknown.value));assert.equal(unknown.partial,true);
 const calendar=monthly(f('2029-01-31','2029-02-28'),365.25).at(-1);
 assert.equal(calendar.partial,false);
});
