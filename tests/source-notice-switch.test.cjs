const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const js=html.match(/<script>([\s\S]+?)<\/script>/)[1],m={exports:{}};
new Function('module',js)(m);
let n=0;const eq=(a,b,label)=>{assert.deepEqual(a,b,label);n++;};
const elements=new Map();
const $=id=>{if(!elements.has(id))elements.set(id,{});return elements.get(id);};
const start=js.indexOf('const notices=sourceNoticeFlags(sourceKind);');
const end=js.indexOf("$('last-check').hidden=",start);
const apply=new Function('$','sourceKind','sourceNoticeFlags',js.slice(start,end));
for(const [kind,publicVisible] of [['pending',true],['published',true],['local',false],['published',true],['local',false]]){
 apply($,kind,m.exports.sourceNoticeFlags);
 eq($('source-confidence').hidden,!publicVisible,'published notice visibility');
 eq($('local-source-confidence').hidden,publicVisible,'local notice visibility');
}
eq(html.includes('id="local-source-confidence" role="note" hidden'),true,'local default hidden');
eq(html.includes('Se identificaron diferencias entre el historial publicado de VOO y cierres externos de referencia.'),true,'public text exact');
eq(html.includes('Estas cifras proceden del CSV seleccionado, no del historial público.'),true,'local distinct source');
eq(html.includes('[hidden]{display:none!important}'),true,'hidden attribute supported');
eq(html.includes('.heatmap .boundary-dates{display:none}'),true,'preserve user preference');
console.log(n+' assertions passed (mocked DOM and static)');
