const {open,launch,out,path,stages}=require('./browser.cjs');
const assert=require('node:assert/strict');
const engine=process.argv[2]||'chromium';
(async()=>{
 const browser=await launch(engine);
 try{
 const p=await open(browser,{mobile:true,options:{reduce:false,'sound-fx':true,vibrate:true},init:()=>{
   window.pulses=[];
   Object.defineProperty(navigator,'vibrate',{configurable:true,value:pattern=>{
     window.pulses.push(pattern);return true;
   }});
   const normal=requestAnimationFrame.bind(window),cancel=cancelAnimationFrame.bind(window);
   let count=0,time,queue=new Map();
   window.freeze=()=>{
     time=performance.now();performance.now=()=>time;
     window.requestAnimationFrame=cb=>{queue.set(--count,cb);return count};
     window.cancelAnimationFrame=id=>id<0?queue.delete(id):cancel(id);
   };
   window.checkSigns=()=>{
     const signs=Array.from(document.querySelectorAll('[data-bin] .sign strong'),el=>getComputedStyle(el).color);
     if(signs.length!==3||signs.some(color=>color!=='rgb(255, 255, 255)'))
       throw Error('Expected three white articles during '+(document.querySelector('#field').dataset.outcome||'throw')+': '+signs.join(', '));
   };
   window.tick=ms=>{
     time+=ms;
     const frames=Array.from(queue.values());queue.clear();
     frames.forEach(f=>f(time));
     window.checkSigns();
   };
   window.sounds=[];
   const ctx=window.AudioContext||window.webkitAudioContext;
   if(ctx){
     const make=ctx.prototype.createOscillator;
     ctx.prototype.createOscillator=function(){
       const osc=make.call(this),set=osc.frequency.setValueAtTime.bind(osc.frequency);
       osc.frequency.setValueAtTime=(value,t)=>{sounds.push(Math.round(value));return set(value,t)};
       return osc;
     };
   }
 }});
 assert.ok(await p.locator('#home-model canvas').count());
 const shot=name=>p.screenshot({path:path.join(out,'impact-'+engine+'-'+name+'.png')});
 const tick=ms=>p.evaluate(ms=>window.tick(ms),ms);
 const selector=()=>p.evaluate(()=>({
   mode:document.querySelector('#field').dataset.outcome,
   burst:!!document.querySelector('.success-burst'),pieces:document.querySelectorAll('.bin-piece').length,
   shaking:document.querySelector('.rattle')?.dataset.piece,
   lit:Array.from(document.querySelectorAll('.bin-piece.lit'),piece=>piece.dataset.piece),
   stamp:!!document.querySelector('#stamp').getClientRects().length,
   correct:document.querySelector('[data-bin][data-correct]')?.dataset.bin,
   points:Number(document.querySelector('#points').textContent),tones:sounds.slice(),
   active:document.getElementById('go-home').disabled,word:document.getElementById('term').textContent
 }));
 const checkMiss=s=>{
   assert.equal(s.mode,'miss');
   assert.equal(s.stamp,false,'a miss should not display a word stamp');
   assert.ok(s.correct!==undefined);
   assert.deepEqual(s.lit,[s.correct],'only the correct bin should light up');
 };
 await p.tap('#home-start');await p.waitForTimeout(140);
 await p.evaluate(()=>{console.log('audio support',typeof OfflineAudioContext);freeze()});
 const libs=await p.evaluate(()=>[typeof AudioContext,typeof OfflineAudioContext,typeof webkitOfflineAudioContext]);
 console.log(engine,'audio APIs',libs);
 const press=async n=>{await p.evaluate(()=>{sounds.length=0});await p.keyboard.press(String(n));await p.waitForTimeout(25)};
 await press(1);await tick(260);await tick(64);
 let s=await selector();assert.equal(s.mode,'hit');assert.equal(s.burst,true);assert.equal(s.shaking,undefined);
 assert.ok(s.stamp);assert.deepEqual(s.lit,[]);
 assert.equal(s.points,1);assert.equal(s.correct,'0');assert.equal(s.pieces,3);
 assert.deepEqual(await p.evaluate(()=>pulses),[12]);
 if(libs[0]==='function'){assert.ok(s.tones.includes(784));assert.ok(s.tones.includes(1319));assert.ok(!s.tones.includes(880))}
 await shot('hit');
 await tick(174);s=await selector();assert.equal(s.active,false);assert.equal(s.word,'Tomate');
 await tick(265);assert.equal((await selector()).burst,false);
 await press(2);await tick(260);await tick(46);
 s=await selector();checkMiss(s);assert.equal(s.burst,false);assert.equal(s.shaking,'1');assert.equal(s.correct,'2');assert.equal(s.points,1);
 if(libs[0]==='function'){assert.ok(s.tones.includes(325));assert.ok(s.tones.includes(216));assert.ok(!s.tones.includes(784))}
 await p.evaluate(async()=>{
    for(const a of document.getAnimations()){a.pause();a.currentTime=41}
    window.checkSigns();
 });
 await shot('miss');
 await tick(222);s=await selector();assert.equal(s.active,false);assert.equal(s.shaking,undefined);
 assert.equal(s.stamp,false);
 assert.deepEqual(await p.evaluate(()=>pulses),[12,[30,55,30]]);
 await p.evaluate(()=>{for(const a of document.getAnimations())a.play();document.querySelector('#quick-sound').click()});
 await press(3);assert.deepEqual((await selector()).lit,[]);
 await tick(258);s=await selector();checkMiss(s);assert.equal(s.correct,'1');assert.equal(s.shaking,'2');assert.deepEqual(s.tones,[]);
 assert.deepEqual(await p.evaluate(()=>pulses),[12,[30,55,30],[30,55,30]]);
 await tick(269);await p.evaluate(()=>{
   document.querySelector('#open-options').click();
   document.querySelector('#reduce').click();
   document.querySelector('#vibrate').click();
   pulses.length=0;
   document.querySelector('#close').click();
 });
 await press(1);await tick(56);s=await selector();checkMiss(s);assert.equal(s.shaking,undefined);
 assert.equal(await p.evaluate(()=>document.querySelector('#field').getAnimations({subtree:true}).length),0);
 await tick(112);
 assert.deepEqual(await p.evaluate(()=>pulses),[]);
 await p.evaluate(()=>{
   document.querySelector('#open-options').click();
   document.querySelector('#vibrate').click();
   document.querySelector('#close').click();
   document.querySelector('#quick-sound').click();
 });
 for(let i=0;i<15;i++){
   const snap=await p.evaluate(()=>({word:document.querySelector('#term').textContent,remaining:document.querySelector('#counter').textContent,done:!document.querySelector('#summary').hidden}));
   if(snap.done)break;
   const w=stages[0].words.find(w=>w.word===snap.word),right=['der','das','die'].indexOf(w.article);
   const last=snap.remaining==='10 / 10'&&snap.word==='Kasse';
   await press(last?(right+1)%3+1:right+1);await tick(56);await tick(112);
 }
 assert.equal(await p.locator('#summary').isVisible(),true);
 // Four initial misses and three later correct recalls yield nine points.
 assert.equal(await p.textContent('#total'),'+9');
 assert.equal(await p.textContent('#lifetime'),'9');
 assert.equal(await p.locator('#results .miss').count(),4);
 assert.equal(await p.locator('#stats').count(),0);
 assert.ok(await p.isVisible('#score-savings svg'));
 assert.deepEqual(await p.evaluate(()=>pulses.at(-1)),[30,55,30]);
 s=await selector();
 if(libs[0]==='function'){assert.ok(s.tones.includes(325));assert.ok(!s.tones.includes(523),'wrong last throw played victory');}
 assert.deepEqual(p.errors,[]);console.log('hit, rebound, sound toggle, reduced motion, auto advance and final miss passed');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
