const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const css=html.slice(0,html.indexOf('</head>'));
const roots=[...css.matchAll(/:root\{([^}]+)\}/g)].map(m=>m[1]).join(';');
const dark=css.match(/:root\[data-theme="dark"\]\{([^}]+)\}/)[1];
const varHex=(source,name)=>[...source.matchAll(new RegExp('--'+name+':#([0-9a-f]{6})(?:;|$)','gi'))].at(-1)[1];
const lightRed=css.match(/:root:not\(\[data-theme="dark"\]\) \.heatmap td\.negative\{color:#([0-9a-f]{6})\}/i)[1];
const darkBG=cls=>css.match(new RegExp('\\.heatmap td\\.'+cls+'\\{background:#([0-9a-f]{6})!important\\}','i'))[1];
const hex=h=>h.match(/[0-9a-f]{2}/gi).map(v=>parseInt(v,16));
const luminance=arr=>arr.map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0);
const ratio=(a,b)=>{const x=[luminance(a),luminance(b)].sort((a,b)=>b-a);return(x[0]+.05)/(x[1]+.05)};
const a=html.indexOf('function cell('),b=html.indexOf('function tableRows(',a);
const makeCell=new Function('heat',`const document={createElement:()=>({style:{},setAttribute(){},append(){}})};let result;const tr={append(x){result=x}};`+html.slice(a,b)+`;cell(tr,'0','neutral',heat);return result.style.backgroundColor;`);
function background(style){if(style.startsWith('#'))return hex(style.slice(1));const [r,g,b,a]=style.match(/[\d.]+/g).map(Number);return [r,g,b].map(x=>Math.round(x*a+255*(1-a)));}
let count=0,worst=Infinity;
for(let heat=-100;heat<=100;heat+=.25){const kind=heat===0?'neutral':heat>0?'positive':'negative',token=kind==='neutral'?'muted':kind==='positive'?'green':'red';
 const light=ratio(hex(kind==='negative'?lightRed:varHex(roots,token)),background(makeCell(heat)));
 const night=ratio(hex(varHex(dark,token)),hex(darkBG(kind)));
 assert(light>=4.5,'light contrast '+heat+': '+light);assert(night>=4.5,'dark contrast '+heat+': '+night);
 count++;worst=Math.min(worst,light,night);
}
console.log(count+' heatmap magnitudes passed static contrast; minimum '+worst.toFixed(2)+':1');
