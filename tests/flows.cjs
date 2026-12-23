const {open,launch,checkLocalUI,out,path,words,stages}=require('./browser.cjs');
const assert=require('node:assert/strict');
const engine=process.argv[2]||'chromium',desktop=process.argv.includes('desktop');
const screens=desktop?[[1366,768],[1920,1080]]:[[320,568],[375,525],[568,320],[390,844],[844,390],[820,1180],[1180,820]];
const names=new Map(words.map(w=>[w.word,['der','das','die'].indexOf(w.article)+1]));
(async()=>{
 const browser=await launch(engine);
 let p;
 try{
 p=await open(browser,{mobile:!desktop,size:screens[0],scale:desktop?1:2,options:{reduce:false,'sound-fx':true}});
 assert.ok(await p.locator('#home-model canvas').count(),'expected 3D');
 assert.match(await p.title(),/Artikel thrower/);
 assert.equal((await p.textContent('#brand')).trim(),'Artikel thrower');
 const tap=s=>desktop?p.click(s):p.tap(s);
 const wait=s=>p.waitForSelector(s);
 const read=s=>p.textContent(s);
 const label=s=>p.getAttribute(s,'aria-label');
 const answer=async()=>{
   const initial=await read('#term');
   const n=names.get(initial);assert.ok(n);
   if(desktop)await p.keyboard.press(String(n));
   else {
     // Reduced motion can return to the next question before the bin's
     // double-tap guard expires. Leave room for consecutive identical picks.
     await p.waitForTimeout(340);
     await tap('[data-bin="'+(n-1)+'"]');
   }
   await wait('#go-home:not([disabled])');
   assert.ok(await p.isVisible('#summary')||await read('#term')!==initial,'input did not advance '+initial);
 };
 const checkQuestion=async()=>{
   assert.equal(await p.locator('#console[hidden]').count(),1);
   assert.equal(await p.locator('#console').isVisible(),false);
   assert.equal(await p.locator('[data-bin]:visible').count(),3);
 };
 const checkFeedback=async()=>{
   await wait('#console:not([hidden]) #next:not([disabled])');
   assert.ok(await p.isVisible('#example'));
   assert.ok((await read('#sentence')).trim());
   assert.ok((await read('#meaning')).trim());
 };
 const checkSummary=async(points,lifetime,count,misses=0)=>{
   await wait('#summary');
   await checkLocalUI(p);
   assert.equal(await read('#total'),'+'+points);
   assert.equal(await read('#lifetime'),String(lifetime));
   assert.equal(await p.locator('#stats').count(),0);
   assert.ok(await p.isVisible('#score-savings svg'));
   assert.equal(await p.locator('#results > div').count(),count);
   assert.equal(await p.locator('#results > .miss').count(),misses);
 };
 const snap=k=>p.screenshot({path:path.join(out,engine+'-'+k+'.png'),scale:'css'});
 const checkPanel=async label=>{
   await p.waitForTimeout(70);
   const failures=await p.evaluate(()=>{
     const errors=[];
     for(const id of ['panel','closet','controls','home','account','review-plan','summary','score-savings','collection','settings','library','confirm']){
       const e=document.getElementById(id);
       if(e?.clientWidth&&e.scrollWidth-e.clientWidth>3)errors.push([id,e.scrollWidth,e.clientWidth]);
     }
     if(document.documentElement.scrollWidth>innerWidth+2)errors.push('horizontal overflow');
     return errors;
   });
   assert.deepEqual(failures,[],label+' '+JSON.stringify(failures));
 };
 const profileButton='#bar .tools #open-options + #home-player';
 const checkProfile=async()=>{
   await wait('#panel[open] #account #home-avatar');
   assert.equal(await read('#panel-title'),'个人资料');
   assert.ok(await p.isVisible('#account-nickname'));
   assert.ok(await p.isHidden('#closet'));
   await checkLocalUI(p);
   await checkPanel('profile');
 };
 const openProfile=async()=>{
   await tap(profileButton);
   await checkProfile();
 };
 assert.equal((await p.innerText(profileButton)).trim(),'个人资料');
 assert.ok(await p.isVisible('#home-player svg'));
 assert.equal(await p.locator('.home-actions button').count(),4);
 assert.equal(await p.locator('#home-stage #home-nickname,#home-stage #home-points').count(),2);
 assert.equal(await read('#home-nickname'),'玩家');
 assert.equal(await read('#home-points'),'总积分 0');
 await openProfile();
 assert.equal(await read('#account .account-stats strong'),'0');
 for(const invalid of ['X','   ','<b>test</b>','12345678901234567']){
   await p.fill('#account-nickname',invalid);await tap('.account-main');
   assert.ok(await read('#nickname-error'));
   assert.equal(await p.getAttribute('#account-nickname','aria-invalid'),'true');
   assert.equal(await read('#home-nickname'),'玩家');
 }
 const nickname='试投玩家1234567890';
 await p.fill('#account-nickname','  '+nickname+'  ');await tap('.account-main');await p.waitForSelector('#panel',{state:'hidden'});
 assert.equal(await read('#home-nickname'),nickname);
 await tap('#home-daily');assert.match(await read('#review-plan'),/新词/);await tap('#close');
 await openProfile();
 await p.fill('#account-nickname','未保存的昵称');
 await tap('#account #home-avatar');await wait('#closet');
 assert.ok(await p.isHidden('#home-player'));
 assert.equal(await p.locator('[data-opt=preset]').count(),0);
 const tops=p.locator('[data-opt=top] button');
 assert.equal(await tops.count(),4);
 const wear=async index=>{
   const top=tops.nth(index);
   if(desktop)await top.click();else await top.tap();
   assert.equal(await top.getAttribute('aria-pressed'),'true');
   assert.equal(await p.locator('[data-opt=top] button[aria-pressed=true]').count(),1);
 };
 for(let i=0;i<4;i++)await wear(i);
 for(const [width,height] of screens){
   await p.setViewportSize({width,height});await checkPanel('wardrobe '+width);
   await wear(1);await checkPanel('stripe '+width);
   if(width===390||width===1366)await snap('outfit-'+width);
   await wear(0);
 }
 await wear(3);await tap('#apply');
 await checkProfile();
 assert.equal(await p.inputValue('#account-nickname'),'未保存的昵称');
 await tap('#close');await wait('#home-start');
 assert.equal(await read('#home-nickname'),nickname);
 await p.setViewportSize({width:screens[0][0],height:screens[0][1]});
 await tap('#home-start');assert.equal(await read('#term'),'Apfel');
 assert.ok(await p.isHidden('#home-player'));
 await tap('#wardrobe');await wait('#closet');await tap('#back');
 await wait('#play');assert.ok(await p.isHidden('#panel'));
 assert.equal(await read('#term'),'Apfel');
 assert.equal(await p.locator('#instruction,#goal,#tip,#guide,#touch-buttons,[data-choice]').count(),0);
 await checkQuestion();
 const move=await p.locator('#item-drag').boundingBox(),bin=await p.locator('[data-bin="0"]').boundingBox();
 await p.mouse.move(move.x+move.width/2,move.y+move.height/2);
 await p.mouse.down();await p.mouse.move(bin.x+bin.width/2,bin.y+bin.height/2,{steps:10});await p.mouse.up();
 await p.waitForFunction(()=>document.querySelector('#term').textContent==='Tomate');
 assert.equal(Number(await read('#points')),1);
 await tap('[data-bin="2"]');await wait('#go-home:not([disabled])');
 await checkQuestion();
 assert.equal(await read('#term'),'Brot');await tap('#open-options');await checkPanel('options');
 await tap('#auto');await tap('#reduce');await tap('#close');
 await checkQuestion();
 await tap('[data-bin="0"]');await checkFeedback();
 assert.ok(await p.isHidden('#stamp'));
 assert.equal(await label('#next'),'跳过补投');
 assert.equal(await p.getAttribute('[data-bin="1"]','aria-disabled'),'false');
 assert.equal(await p.locator('[data-bin][aria-disabled=true]').count(),2);
 assert.equal(Number(await read('#points')),2);
 await tap('[data-bin="1"]');await checkFeedback();assert.equal(Number(await read('#points')),3);
 await tap('#next');await checkQuestion();await tap('#go-home');await p.reload();await wait('#home-start');
 assert.equal(await read('#home-nickname'),nickname);
 assert.equal(await read('#home-points'),'总积分 3');
 assert.equal(await label('#home-start'),'继续游戏');
 assert.match(await read('#home-learning'),/已学 3 \/ 2520 词/);
 await openProfile();
 await tap('#account #home-avatar');await wait('#closet');
 assert.equal(await tops.nth(3).getAttribute('aria-pressed'),'true');
 await tap('#back');await checkProfile();await tap('#close');await wait('#home-start');
 await tap('#home-start');assert.equal(await read('#term'),'Brötchen');
 await tap('#wardrobe');await wait('#closet');await tap('#apply');
 await wait('#play');assert.ok(await p.isHidden('#panel'));
 assert.equal(await read('#term'),'Brötchen');
 await tap('#open-options');await tap('#auto');await tap('#close');
 for(let i=0;i<3;i++)await answer();
 assert.equal(await read('#term'),'Brot');await checkQuestion();
 for(let i=0;i<5;i++)await answer();
 // Nine first hits, one correction and one successful spaced recall.
 await checkSummary(11,11,10,1);
 if(!desktop)await snap('summary');
 assert.match(await read('#results .miss'),/das Brot/);
 await checkPanel('summary');await tap('#list-cards');await tap('#collection summary');await checkPanel('album');
 await tap('#review');assert.equal(await read('#term'),'Brot');await answer();
 await checkSummary(1,12,1);await tap('#close');
 await wait('#home-start');
 assert.equal(await read('#home-points'),'总积分 12');
 assert.match(await read('#home-stats'),/完成 1 \/ 360 关/);
 assert.match(await read('#home-learning'),/已学 10 \/ 2520 词/);
 await openProfile();
 assert.equal(await read('#account .account-stats strong'),'12');
 assert.equal(await p.inputValue('#account-nickname'),nickname);
 await tap('#close');
 console.log('passed avatar, nickname, touch, drag, wrong answer, correction, resume, recall and score');
 await tap('#home-library');
 const status=p.locator('#library [aria-label="掌握程度"]');
 assert.deepEqual(await status.locator('option').evaluateAll(options=>options.map(o=>[o.value,o.text])),
   [['','全部状态'],['new','未学习'],['learning','学习中'],['mastered','已掌握']]);
 const marks=p.locator('.book-list .book-mark b');
 assert.equal(await status.inputValue(),'');
 await status.selectOption('learning');
 assert.match(await read('#library output'),/^共 10 个词/);
 assert.deepEqual(await marks.allTextContents(),Array(10).fill('学习中'));
 assert.deepEqual(await p.locator('.book-list summary b[lang=de]').allTextContents(),
   stages[0].words.map(w=>w.article+' '+w.word));
 await p.fill('#library input','das Brot');
 assert.equal(await marks.count(),1);
 await tap('.book-list summary');
 assert.equal(await read('.book-list details[open] .book-mark b'),'学习中');
 await status.selectOption('new');
 assert.equal(await marks.count(),0);
 await p.fill('#library input','');
 assert.match(await read('#library output'),/^共 2510 个词/);
 const unseen=await marks.allTextContents();
 assert.ok(unseen.length&&unseen.every(text=>text==='未学习'));
 await tap('.book-list summary');
 assert.equal(await read('.book-list details[open] .book-mark b'),'未学习');
 await status.selectOption('mastered');
 assert.equal(await marks.count(),0);
 assert.match(await read('#library output'),/没有符合条件的词/);
 await status.selectOption('');
 assert.match(await read('#library output'),/^共 2520 个词/);
 assert.deepEqual([...new Set(await marks.allTextContents())],['学习中','未学习']);
 await p.selectOption('[aria-label="语言等级"]','C1');assert.match(await read('#library output'),/420 个词/);
 await p.selectOption('[aria-label="生活场景"]','地铁站');assert.match(await read('#library output'),/70 个词/);
 await p.fill('#library input','Geschwindigkeitsbegrenzung');
 assert.match(await read('#library output'),/^共 1 个词/);
 assert.equal(await read('.book-list summary b[lang=de]'),'die Geschwindigkeitsbegrenzung');
 await p.click('.book-list summary');await checkPanel('library card');
 await p.click('.book-example button');assert.match(await p.title(),/246/);await tap('#go-home');
 await tap('#home-levels');await p.click('#grades button:last-child');await p.click('#chapters button:last-child');await p.click('#stages button:last-child');
 assert.match(await p.title(),/360/);assert.doesNotMatch(await read('#zh'),/[\u4e00-\u9fff]/);
 for(let i=0;i<10;i++)await answer();
 await checkSummary(10,22,10);await checkPanel('C2 exam');await tap('#continue');await wait('#journey');await tap('#close');await tap('#close');
 assert.match(await read('#home-stats'),/2 \/ 360/);
 await tap('#home-daily');assert.match(await read('#review-plan'),/明天复习/);await tap('#close');
 const tomorrow=await p.evaluate(()=>{
   const now=new Date();
   return new Date(now.getFullYear(),now.getMonth(),now.getDate()+1,12).getTime();
 });
 // Installing the clock resets performance.now(). Start the next day on a fresh page
 // so the previous page's last touch cannot sit in the future of the new clock.
 await p.clock.setFixedTime(new Date(tomorrow));
 await p.reload();await wait('#home-start');
 assert.equal(await read('#due-count'),'20');
 assert.equal(await read('#home-points'),'总积分 22');
 await tap('#home-daily');await wait('#play');assert.match(await p.title(),/每日复习/);
 await answer();
 const nextDue=await read('#term');
 await tap('#go-home');assert.match(await label('#home-daily'),/继续复习/);
 await p.reload();await wait('#home-start');
 assert.equal(await read('#home-nickname'),nickname);
 assert.equal(await read('#home-points'),'总积分 23');
 assert.equal(await read('#due-count'),'19');
 assert.equal(await label('#home-daily'),'继续复习');
 await tap('#home-daily');
 assert.equal(await read('#term'),nextDue);
 assert.deepEqual((await read('#counter')).split('/').map(Number),[2,10]);
 for(let i=1;i<10;i++)await answer();
 await checkSummary(10,32,10);assert.equal(await label('#continue'),'下一组');await tap('#continue');
 for(let i=0;i<10;i++)await answer();
 await checkSummary(10,42,10);assert.match(await label('#continue'),/主界面/);await tap('#continue');await wait('#home-start');
 assert.equal(await read('#home-points'),'总积分 42');
 assert.ok(await p.isHidden('#due-count'));
 assert.equal(await label('#home-daily'),'每日复习');
 assert.match(await read('#home-learning'),/已学 20 \/ 2520 词/);
 await checkLocalUI(p);
 assert.deepEqual(p.errors,[]);console.log('passed search, C2 exam, daily due and next group',engine,desktop?'desktop':'mobile');
 }catch(e){if(p){console.log(await p.title(),await p.locator('body').innerText().then(x=>x.slice(0,200)));await p.screenshot({path:path.join(out,engine+'-failure'+(desktop?'-desktop':'')+'.png'),scale:'css'})}throw e}
 finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
