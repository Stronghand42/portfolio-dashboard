function runTouchTargetSourceChecks(html){
 const css=html.match(/<style id="interaction-targets">([\s\S]+?)<\/style>/)[1];
 const mobile=css.slice(css.indexOf('@media(max-width:560px)'));
 let n=0;function assert(v,s){if(!v)throw Error(s);n++}
 for(const selector of ['.equity-panel .ranges button','.compare-toggle','#caidas a[href="#curva"]','.custom-range summary','.chart-table summary','#reset-zoom','.tools button','.tools select','.tools .file-label','.tools input[type=number]','.range-form input[type=date]','.range-form button'])assert(mobile.split('{min-height:44px}')[0].includes(selector),'source selector '+selector);
 assert(mobile.includes('min-height:44px'),'touch target declaration');
 assert(css.includes('.compare-toggle:focus-within{outline:2px solid var(--accent)'),'keyboard focus outline');
 assert(html.includes('href="#curva">Cambiar período'),'range shortcut present');
 return n;
}
if(require.main===module){const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');console.log(runTouchTargetSourceChecks(html)+' CSS source checks passed (not mobile visual certification)');}
