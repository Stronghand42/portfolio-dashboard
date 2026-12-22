function runSharedRangeTests(html){
 const js=html.match(/<script>([\s\S]+?)<\/script>/)[1],mod={exports:{}};new Function('module',js)(mod);const m=mod.exports;
 let count=0;const eq=(a,b,msg)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(msg+': '+JSON.stringify(a));count++};
 const csv='date,nav,benchmark_nav\n2026-12-11,100,100\n2026-12-15,91,102\n2026-12-16,92,103\n2026-12-17,95,104\n2026-12-18,96,105';
 const data=m.validateCSV(csv).data;
 const sel=m.customDateWindow(data,'2026-12-14','2026-12-17');
 const selected=data.filter(d=>d.time>=sel.window[0]&&d.time<=sel.window[1]);
 const selectedDD=m.benchmarkDrawdowns(data);data.forEach((d,i)=>d.benchDD=selectedDD[i]);
 const selection=m.customDateWindow(data,'2026-12-14','2026-12-17');
 eq(selection.first,'2026-12-15','normalized start');eq(selected.length,3,'three actual observations');
 const dom={},get=id=>dom[id]??=(id==='compare-dd'?{checked:true}:{}),writes={},graphs=[],tables=[];
 const renderDD=js.slice(js.indexOf(' function renderDrawdown('),js.indexOf(' function rangeFeedback('));
 const fn=new Function('$','set','graph','pagedTable','fmtDD','color',renderDD+';return renderDrawdown')(get,(id,t)=>writes[id]=t,(id,rows,dd)=>graphs.push({id,dates:rows.map(d=>d.date),dd}),(id,rows,transform)=>tables.push(rows.map(transform)),m.fmtDD,v=>v===0?'neutral':'negative');
 fn(selected);eq(writes['dd-range'],'Rango mostrado: 2026-12-15 → 2026-12-17','shared period shown');eq(graphs[0].dates,['2026-12-15','2026-12-16','2026-12-17'],'same dates');eq(tables[0][0][1].text,'-9.0000%','not rebased');eq(tables[0][0][2].text,'0.0000%','VOO retained');eq(get('dd-table-heading').hidden,false,'VOO column');get('compare-dd').checked=false;fn(selected);eq(get('dd-table-heading').hidden,true,'VOO hidden');eq(tables.at(-1)[0].length,2,'two columns only');
 const acceptBody=js.slice(js.indexOf(' function accept('),js.indexOf(' async function load('));
 function run(kind,source,window,text,draft=true){
  const messages=[];let rendered=0;
  const state=new Function('validateCSV','text','kind','initialSource','initialWindow','draft','messages','render', 'let data=[],sourceKind=initialSource,customWindow=initialWindow,rangeDraft=draft,warnings=[];function rangeFeedback(m,e){messages.push([m,e??false])}'+acceptBody+';accept(text,kind);return {sourceKind,customWindow,rangeDraft,length:data.length};')(m.validateCSV,text,kind,source,window,draft,messages,()=>rendered++);
  return {state,messages,rendered};
 }
 const win=sel.window;
 eq(run('published-auto','published',win,csv).state.customWindow,win,'automatic keep');
 eq(run('published','published',win,csv).state.customWindow,win,'manual keep');
 const removed=csv.replace('2026-12-15,91,102\n','');
 const reset=run('published-auto','published',win,removed);
 eq(reset.state.customWindow,null,'removed endpoint resets');eq(reset.state.rangeDraft,false,'clear stale draft');eq(reset.messages.at(-1)[1],true,'explain reset');eq(reset.rendered,1,'one render');
 eq(run('local','published',win,csv).state.customWindow,null,'new local source no stale range');
 eq(run('published','local',win,csv).state.customWindow,null,'public different source no stale range');
 eq(html.includes('id="dd-range"'),true,'visible element');eq(html.includes('href="#curva">Cambiar período'),true,'mobile shortcut');
 return count;
}

if(require.main===module){const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');console.log(runSharedRangeTests(html)+' assertions passed');}
