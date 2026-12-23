const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const js=html.match(/<script>([\s\S]+?)<\/script>/)[1],m={exports:{}};
new Function('module',js)(m);
let n=0;const eq=(a,b,label)=>{assert.deepEqual(a,b,label);n++;};
const link=html.match(/<a id="download-original"[^>]*>([^<]*)<\/a>/)[0];
eq(link.includes('href="nav_history.csv"'),true,'actual public source');
eq(link.includes('download="nav_history_original_publicado.csv"'),true,'original distinct filename');
eq(link.includes('hidden>'),true,'hidden initially');
eq(html.includes('Descargar CSV calculado'),true,'calculated label');
eq(html.includes('archivo público vigente, sin recálculo'),true,'not claim loaded snapshot');
const els=new Map(),$=id=>{if(!els.has(id))els.set(id,{});return els.get(id)};
const start=js.indexOf('const notices=sourceNoticeFlags(sourceKind);'),end=js.indexOf("$('last-check').hidden=",start);
const update=new Function('$','sourceKind','sourceNoticeFlags',js.slice(start,end));
for(const kind of ['pending','published','local','published','local']){
 update($,kind,m.exports.sourceNoticeFlags);eq($('download-original').hidden,kind!=='published','only published link');
}
eq(js.includes("$('download').onclick=()=>{const content='date,nav,benchmark_nav,daily_return_pct,cum_ret_pct,drawdown_pct"),true,'calculated handler unchanged');
eq(html.includes('.heatmap .boundary-dates{display:none}'),true,'monthly preference preserved');
console.log(n+' assertions passed (static and mocked DOM)');
