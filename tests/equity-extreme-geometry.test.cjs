const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const begin=html.indexOf('function linePath('), end=html.indexOf('function advancedMetrics(',begin);
assert(begin>=0&&end>begin);
// Geometry-only harness. This deliberately does not certify browser rendering.
const render=new Function('w','series',`
const marks=[];
const document={createElementNS:(_,tag)=>({tag,attrs:{},setAttribute(k,v){this.attrs[k]=v},append(...nodes){marks.push(...nodes)},style:{}})};
const host={getBoundingClientRect:()=>({width:w}),append(){},closest:()=>null};
`+html.slice(begin,end)+`
const r=drawEquityChart({host,times:[0,86400000],series,labels:['Estrategia','VOO'],colors:['red','blue']});
return {w:r.w,p:r.p,plotWidth:r.w-r.p.l-r.p.r,x0:r.x(0),x1:r.x(1),marks};
`);
let cases=0;
for(const w of [240,260,280,320,390,560,1024,1363]) {
  for(const a of [0,1e-12,0.000001,0.01,10,100000,999999,1e6,1e20,9.99999e20,1e60,-1e-8,-99.99]) {
    for(const b of [0,10,1e20,-90]) {
      const r=render(w,[[0,a],[0,b]]);
      const context=JSON.stringify({w,a,b});
      assert(r.plotWidth>=63.999,context);
      assert(r.x1>r.x0,context);
      assert(r.marks.filter(x=>x.tag==='rect').every(x=>Number(x.attrs.x)+Number(x.attrs.width)<=r.w+0.01),context);
      assert(r.marks.every(x=>Object.values(x.attrs).every(v=>!/NaN|Infinity/.test(v))),context);
      cases++;
    }
  }
}
console.log(cases+' synthetic geometry cases passed');
