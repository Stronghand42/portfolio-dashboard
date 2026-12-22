function runFreshnessTests(html){
 const js=html.match(/<script>([\s\S]+?)<\/script>/)[1],mod={exports:{}};new Function('module',js)(mod);const m=mod.exports;
 let n=0;const eq=(a,b,msg)=>{if(a!==b)throw Error(msg+': '+a+' != '+b);n++};
 const f=(date,instant,kind='published')=>m.publicationFreshness(kind,date,Date.parse(instant)).state;
 const expected=instant=>m.expectedPublishedDate(Date.parse(instant));
 eq(expected('2026-12-23T00:59:59Z'),'2026-12-21','before 20 Lima');
 eq(expected('2026-12-23T01:00:00Z'),'2026-12-22','at 20 Lima');
 eq(f('2026-12-21','2026-12-23T00:59:59Z'),'reported','still within schedule');
 eq(f('2026-12-21','2026-12-23T01:00:00Z'),'missing','missing after deadline');
 eq(f('2026-12-22','2026-12-22T19:00:00Z'),'pre-close','before NY winter close');
 eq(f('2026-12-22','2026-12-22T21:00:00Z'),'reported','normal NY close reached');
 eq(f('2026-12-24','2026-12-24T17:59:00Z'),'pre-close','early close before');
 eq(f('2026-12-24','2026-12-24T18:00:00Z'),'reported','early close reached');
 eq(expected('2026-12-26T03:00:00Z'),'2026-12-24','Christmas closed');
 eq(expected('2026-12-27T15:00:00Z'),'2026-12-24','weekend');
 eq(f('2026-12-25','2026-12-26T03:00:00Z'),'off-session','holiday row');
 eq(f('2026-12-28','2026-12-27T15:00:00Z'),'future','future date');
 eq(f('2026-07-06','2026-07-06T19:59:00Z'),'pre-close','DST before close');
 eq(f('2026-07-06','2026-07-06T20:00:00Z'),'reported','DST close');
 eq(f('2026-12-21','2026-12-23T01:10:00Z','local'),'local','no local monitoring');
 eq(expected('2029-01-01T08:00:00Z'),null,'future calendar unknown');
 eq(f('2028-12-29','2029-01-01T08:00:00Z'),'unknown','unknown calendar no claim');
 eq(f('2025-12-31','2026-12-23T01:00:00Z'),'unknown','old calendar unknown');
 eq(m.publicationFreshness('published','2026-12-22',Date.parse('2026-12-22T22:00:00Z')).text.includes('origen sigue pendiente'),true,'no proven close claim');
 eq(html.includes('id="publication-freshness"'),true,'dedicated status');
 return n;
}
if(typeof require!=='undefined'&&require.main===module){const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');console.log(runFreshnessTests(html)+' assertions passed');}
