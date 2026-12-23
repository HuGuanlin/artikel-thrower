const {open,launch,out,path,stages,words}=require('./browser.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await launch();
 try{
 const size=(process.argv[2]||'390x844').split('x').map(Number);
 const page=await open(browser,{size,mobile:size[0]<=1180,flat:true,init:()=>{
   const normal=window.setTimeout.bind(window);
   window.setTimeout=(fn,t,...args)=>t===25||t===105?(queueMicrotask(fn),0):normal(fn,t,...args);
 }});
 assert.equal(await page.locator('#home-model canvas').count(),0);
 console.log('accelerated fallback session',size);
 page.on('console',m=>{if(m.type()==='log')console.log(m.text())});
 const results=await page.evaluate(async ({all,pools})=>{
   const $=s=>document.querySelector(s), seen=new Set(),problems=[];
   const check=(v,desc)=>{if(!v)throw Error(desc)};
   $('#home-start').click();
   check(!$('#instruction,#goal,#tip,#guide,#touch-buttons,[data-choice]'),'legacy answer controls remain');
   check(document.querySelectorAll('[data-bin]').length===3,'expected three target bins');
   check(!$('#stats')&&$('#score-savings svg'),'expected piggy bank scoreboard');
   let correct=0;
   for(const [index,stage] of pools.entries()){
     const used=new Set();
     check(document.title.includes('第 '+(index+1)+' 关'),document.title);
     for(let q=1;q<=10;q++){
       const w=$('#term').textContent;
       check(stage.set.includes(w)&&!used.has(w),[index,q,w]);
       used.add(w);seen.add(w);
       for(const sel of ['#focus-word','#term','#zh']){
         const label=$(sel);
         if(label.clientWidth&&label.scrollWidth>label.clientWidth+2)problems.push([w,sel,'text overflows',label.scrollWidth-label.clientWidth]);
       }
       const card=$('#focus-word').getBoundingClientRect();
       const controls=$('#console');
       if(!controls.hidden||controls.getClientRects().length)problems.push([w,'answer footer visible']);
       if(card.left< -2||card.top< -2||card.right>innerWidth+2||card.bottom>innerHeight+2)
         problems.push([w,'word outside viewport']);
       for(const sel of ['#actions','#example']){
         const b=$(sel).getBoundingClientRect();
         if(b.width&&Math.min(card.right,b.right)-Math.max(card.left,b.left)>2&&Math.min(card.bottom,b.bottom)-Math.max(card.top,b.top)>2)
           problems.push([w,sel,'overlap']);
       }
       if(stage.kind==='exam'&&/[\u4e00-\u9fff]/.test($('#zh').textContent))problems.push('exam leak '+w);
       check(Number($('#points').textContent)===correct,[w,correct,$('#points').textContent]);
       check($('#marks').childElementCount===10&&$('#marks').querySelectorAll('.scored').length===q-1,'progress '+index+' '+q);
       document.dispatchEvent(new KeyboardEvent('keydown',{key:String(all[w]),bubbles:true}));
       await Promise.resolve();
       correct++;
     }
     check($('#summary').hidden===false&&$('#total').textContent==='+10'&&$('#lifetime').textContent===String(correct),'round '+index);
     check($('#results').childElementCount===10&&!$('#results .miss'),'round records '+index);
     if((index+1)%60===0)console.log('completed '+(index+1)+' stages, '+seen.size+' words, '+correct+' pts');
     $('#continue').click();
   }
   check(!$('#journey').hidden,'end');
   $('#close').click();
   $('#close').click();
   return {seen:seen.size,correct,problems,stats:$('#home-stats').textContent,learning:$('#home-learning').textContent,points:$('#home-points').textContent};
 },{all:Object.fromEntries(words.map(w=>[w.word,['der','das','die'].indexOf(w.article)+1])),pools:stages.map(s=>({kind:s.kind,set:s.words.map(w=>w.word)}))});
 console.log({...results,issueCount:results.problems.length,problems:results.problems.slice(0,6)});
 assert.equal(results.problems.length,0);
 assert.equal(results.seen,2520);assert.equal(results.correct,3600);assert.match(results.stats,/360 \/ 360/);
 await page.reload();await page.waitForSelector('#home-start');
 assert.equal(await page.textContent('#home-points'),'总积分 3600');
 assert.match(await page.textContent('#home-stats'),/完成 360 \/ 360 关/);
 assert.match(await page.textContent('#home-learning'),/2520 \/ 2520/);
 assert.deepEqual(page.errors,[]);
 console.log('360-stage UI sweep and persistence passed.');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
