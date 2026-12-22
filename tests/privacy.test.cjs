// Regression: privacy and local CSV handling. No network calls or private fixtures.
async function runPrivacyTests(html){
 const js=html.match(/<script>([\s\S]+?)<\/script>/)[1],mod={exports:{}};new Function('module',js)(mod);const m=mod.exports;
 let n=0;const ok=(v,label)=>{if(!v)throw Error(label);n++};
 const valid='date,nav,benchmark_nav\n2026-12-01,100,100\n2026-12-02,101,99';
 for(const header of ['weight','positions','signals','token','account_id','password','strategy','<img src=x>','benchmark_nav']){
  const x='date,nav,benchmark_nav,'+header+'\n2026-12-01,100,100,fixture\n2026-12-02,101,99,fixture';
  let error;try{m.validateCSV(x)}catch(e){error=e.message}ok(Boolean(error),'reject non-aggregate or duplicate '+header);
 }
 for(const bad of ['2026-12-01<script>','<img src=x onerror=alert(1)>','2026-02-31']){
  let error;try{m.validateCSV('date,nav\n'+bad+',100\n2026-12-02,101')}catch(e){error=e.message}ok(Boolean(error),'reject invalid date');
 }
 for(const bad of ['=COMMAND()','<img src=x>','NaN','Infinity']){
  let error;try{m.validateCSV('date,nav\n2026-12-01,'+bad+'\n2026-12-02,101')}catch(e){error=e.message}ok(Boolean(error),'reject nonnumeric payload');
 }
 ok(!m.canAutoRefresh('local',true,false,600000,0),'local does not request public update');
 ok(!m.canAutoRefresh('published',true,true,600000,0),'uploads block refresh');
 ok(!m.canAutoRefresh('published',false,false,600000,0),'hidden tab idle');
 const block=js.slice(js.indexOf(" $('file').onchange="),js.indexOf(" function saveCSV"));
 const els=new Map(),$=id=>{if(!els.has(id))els.set(id,{disabled:false});return els.get(id)};
 const events=[];
 const state=new Function('$','m','events','valid',`let generation=0,localTicket=null,controller={abort(){events.push('abort')}},data=m.validateCSV(valid).data,source='published';
 function status(message,error,kind){events.push({message,error,kind})}
 function accept(text){const parsed=m.validateCSV(text);data=parsed.data;source='local';events.push('accepted-local');}
 ${block}
 return {data:()=>data,source:()=>source,ticket:()=>localTicket,invalidate:()=>++generation};`)($,m,events,valid);
 const original=state.data();
 const file=(text,size=text.length)=>({target:{files:[{size,text:async()=>text}],value:'chosen'}});
 let event=file('date,nav,weight\n2026-12-01,100,private_fixture\n2026-12-02,101,private_fixture');
 await $('file').onchange(event);ok(state.data()===original,'malformed local upload preserves last data');ok(state.source()==='published','failed upload not marked local');ok(event.target.value==='','file chooser clears');ok(events.some(e=>e.kind==='local'&&e.error),'local retry type');
 event=file(valid);await $('file').onchange(event);ok(state.source()==='local','valid local source');ok(state.ticket()===null,'ticket cleared');
 let resolve;const late={target:{files:[{size:3,text:()=>new Promise(r=>{resolve=r})}],value:'chosen'}};const pending=$('file').onchange(late);const before=state.data();state.invalidate();resolve(valid);await pending;ok(state.data()===before,'stale async upload cannot replace current data');
 ok(!/\b(?:innerHTML|outerHTML|insertAdjacentHTML|eval)\b/.test(js),'DOM text rendering no dynamic HTML sink');
 const requests=[...js.matchAll(/\bfetch\(([^\n;]*)/g)];ok(requests.length===1&&requests[0][1].startsWith("'nav_history.csv'"),'only same-origin CSV fetch');
 ok(!/<(?:script|img)\b[^>]*\bsrc\s*=/i.test(html),'no remote script or image asset');
 ok(!/\b(?:sendBeacon|XMLHttpRequest|WebSocket)\b/.test(js),'no extra network transports');
 ok(!m.sourceReviewLabels('local',1).filename.includes('publicado'),'local export remains local');
 return n;
}
if(typeof require!=='undefined'&&require.main===module){const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');runPrivacyTests(html).then(n=>console.log(n+' assertions passed')).catch(e=>{console.error(e);process.exitCode=1});}
