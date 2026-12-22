// Run with node tests/custom-range.test.cjs.
function runDateRangeTests(html){
 const js=html.match(/<script>([\s\S]+?)<\/script>/)[1],mod={exports:{}};new Function('module',js)(mod);
 const m=mod.exports, data=m.validateCSV('date,nav,benchmark_nav\n2026-12-04,100,100\n2026-12-07,101,102\n2026-12-09,99,101\n2026-12-10,105,104').data;
 let n=0;const assert=(ok,label)=>{if(!ok)throw Error(label);n++},eq=(a,b,label)=>assert(JSON.stringify(a)===JSON.stringify(b),label);
 const choose=(a,b)=>m.customDateWindow(data,a,b);
 eq(choose('2026-12-04','2026-12-10').window,[data[0].time,data[3].time],'inclusive');
 eq(choose('2026-12-05','2026-12-09').window,[data[1].time,data[2].time],'weekend start uses actual records');
 eq(choose('2026-12-04','2026-12-08').last,'2026-12-07','absent end uses last real record');
 function reject(a,b,message){let error;try{choose(a,b)}catch(e){error=e.message}assert(error?.includes(message),message);}
 reject('2026-12-10','2026-12-04','anterior');
 reject('2026-12-05','2026-12-08','dos registros');
 reject('2026-12-07','2026-12-07','dos registros');
 reject('2026-12-01','2026-12-10','dentro');
 reject('2026-12-04','2026-12-11','dentro');
 reject('2026-02-30','2026-12-10','inexistente');
 reject('','2026-12-10','inválida');
 const els=new Map(),$=id=>{if(!els.has(id))els.set(id,{value:'',hidden:true,disabled:true,textContent:'',className:''});return els.get(id)};
 const controls=js.slice(js.indexOf(' function rangeFeedback('),js.indexOf(' function selectedWindow('));
 const handlers=js.slice(js.indexOf(" $('reset-zoom').onclick="),js.indexOf("$('mar').onchange"));
 const run=new Function('$','data','customDateWindow',`let rangeDraft=false,customWindow=null,renders=0;${controls}
 function renderRange(){renders++;syncRangeForm(customWindow?data.filter(x=>x.time>=customWindow[0]&&x.time<=customWindow[1]):data);}
 ${handlers}
 return {renderRange,getWindow:()=>customWindow,getDraft:()=>rangeDraft,getRenders:()=>renders};`)($,data,m.customDateWindow);
 run.renderRange();
 eq($('range-start').value,'2026-12-04','first value');
 eq($('range-end').max,'2026-12-10','last limit');
 assert(!$('range-apply').disabled,'apply enabled after data');
 $('range-start').value='2026-12-05';$('range-start').oninput();$('range-end').value='2026-12-09';$('range-end').oninput();
 run.renderRange();eq($('range-start').value,'2026-12-05','draft preserved on resize or refresh');
 $('range-form').onsubmit({preventDefault(){}});
 eq(run.getWindow(),[data[1].time,data[2].time],'valid apply');
 eq($('range-start').value,'2026-12-07','normalized to actual start');
 assert($('range-feedback').textContent.includes('2026-12-07'),'reports actual date');
 const previous=run.getWindow(),before=run.getRenders();$('range-end').value='2026-12-07';$('range-end').oninput();$('range-form').onsubmit({preventDefault(){}});
 eq(run.getWindow(),previous,'invalid apply preserves chart');eq(run.getRenders(),before,'invalid apply does not render');
 assert($('range-feedback').className.includes('error'),'inline error');
 $('reset-zoom').onclick();eq(run.getWindow(),null,'reset original range');eq($('range-start').value,'2026-12-04','reset form');
 return n;
}
if(typeof require!=='undefined'&&require.main===module){const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');console.log(runDateRangeTests(html)+' assertions passed');}
