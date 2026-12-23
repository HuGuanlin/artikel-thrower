const {open,launch,out,fs,path,words,stages}=require('./browser.cjs');
const assert=require('node:assert/strict');
const engine=process.argv[2]||'chromium';
const sizes=[[320,568],[360,640],[375,525],[375,667],[390,844],[430,932],[568,320],[667,375],[844,390],[932,430],[768,1024],[820,1180],[1024,1366],[1024,768],[1180,820],[1366,1024],[1280,720],[1366,768],[1440,900],[1920,1080],[900,690],[600,550],[375,550]];
const sample=new Set([320,390,568,844,768,1024,1366]);
const file=(view,w,h)=>path.join(out,[engine,view,w,h].join('-')+'.png');
(async()=>{
 const browser=await launch(engine);
 try{
 const problems=[];
 const p=await open(browser,{mobile:true,options:{auto:false}});
 await p.evaluate(()=>document.fonts.ready.then(()=>true));
 assert.equal((await p.textContent('#brand')).trim(),'Artikel thrower');
 const shot=async view=>{
   for(const [w,h] of sizes){
     await p.setViewportSize({width:w,height:h});
     await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
     const issues=await p.evaluate(({view,title})=>{
       const $=s=>document.querySelector(s),box=s=>$(s)?.getBoundingClientRect();
       let errors=[];
       const within=(a)=>{const b=box(a);if(b?.width&&(b.left< -2||b.top< -2||b.bottom>innerHeight+2||b.right>innerWidth+2))errors.push(a+' outside')};
       const cross=(a,b)=>{const x=box(a),y=box(b);if(x?.width&&y?.width&&Math.min(x.right,y.right)-Math.max(x.left,y.left)>2&&Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top)>2)errors.push(a+' v '+b)};
       const inside=(a)=>{const b=$(a);if(b?.clientWidth&&b.scrollWidth>b.clientWidth+2)errors.push(a+' overflow '+(b.scrollWidth-b.clientWidth))};
       const bg=box('#location');
       if(!bg||bg.width<innerWidth-1||bg.height<innerHeight-1||getComputedStyle($('#location')).backgroundImage==='none')errors.push('bg');
       const home=view.startsWith('home'),closet=view==='wardrobe';
       const levels=$('#levels');
       if((home||closet)&&levels.getClientRects().length&&getComputedStyle(levels).visibility!=='hidden')
         errors.push('level selector outside gameplay');
       const profile=$('#home-player');
       const profileVisible=!!profile?.getClientRects().length&&getComputedStyle(profile).visibility!=='hidden';
       if(!$('#panel').open&&profileVisible!==home)errors.push('unexpected profile button visibility');
       if(closet){
         if($('#closet').hidden)errors.push('wardrobe did not open');
         if($('[data-opt=preset]')||document.querySelectorAll('[data-opt=top] button').length!==4)
           errors.push('expected four stripe colours and no character switch');
         return errors;
       }
       if($('#panel').open){
         within('#panel');inside('#panel');within('#close');inside('#journey');inside('#library');inside('#panel-title');
         cross('#panel-title','#close');
         if(view==='profile'){
           inside('#account');inside('#account-nickname');
           if(!box('#account-nickname')?.width)errors.push('profile editor missing');
           if($('#home-model canvas')&&!box('#account #home-avatar')?.width)errors.push('profile wardrobe action missing');
           if($('#account #home-avatar'))cross('#home-avatar','#account-nickname');
         }
       }else{
         const menu=['#home-start','#home-daily','#home-library','#home-levels'];
         const tools=['#open-cards','#quick-sound','#open-options'];
         const icons=['#go-home','#wardrobe','#next','#hear',...tools,...menu];
         for(const id of icons){
           const button=$(id);
           if(!button){errors.push(id+' missing');continue}
           if(!button.getClientRects().length||getComputedStyle(button).visibility==='hidden'){
             if(home&&menu.includes(id))errors.push(id+' hidden');
             continue;
           }
           const label=button.getAttribute('aria-label')?.trim();
           if(!label)errors.push(id+' missing accessible label');
           const icon=button.querySelector('svg');
           if(!icon?.getBoundingClientRect().width||getComputedStyle(icon).visibility==='hidden')errors.push(id+' missing visible icon');
           if(home&&tools.includes(id))continue;
           const text=button.innerText.trim();
           if(home&&menu.includes(id)){
             const name=(id==='#home-daily'?text.replace(/\d+/g,''):text).replace(/\s+/g,'');
             if(!/[\u4e00-\u9fff]/.test(name)||name!==label)errors.push(id+' action '+name+' differs from '+label);
           }else if(text)errors.push(id+' visible action text: '+text);
         }
         if($('#levels').innerText.includes('选关'))errors.push('levels shows action text');
         // Inspect declared font stacks, independent of fonts installed on the test device.
         const roots='#bar,#home-menu,#hud,#targets,#focus-word,#stamp,#console';
         const scores='#home-points,#points,#counter,#term,.sign strong,#stamp b';
         const checked=new Set();
         for(const el of document.querySelectorAll(':is('+roots+'),:is('+roots+') *')){
           if(!el.getClientRects().length)continue;
           const style=getComputedStyle(el);
           if(style.visibility==='hidden')continue;
           const label=el.id?'#'+el.id:el.closest('[id]').id+' '+el.localName;
           if(style.textShadow&&style.textShadow!=='none')errors.push(label+' text-shadow');
           if(parseFloat(style.getPropertyValue('-webkit-text-stroke-width'))>0)errors.push(label+' text stroke');
           if(el.matches(scores)){
             const names=style.fontFamily.split(',').map(s=>s.trim().replace(/["']/g,'').toLowerCase());
             if(!names.includes('noto sans sc'))errors.push(label+' missing Noto Sans SC: '+style.fontFamily);
             if(names.some(s=>['georgia','impact','arial black'].includes(s)))errors.push(label+' legacy font '+style.fontFamily);
           }
           // A filter on an ancestor casts a shadow around its SVG and text too.
           for(let node=el;node&&!checked.has(node);node=node.parentElement){
             checked.add(node);
             if(getComputedStyle(node).filter.includes('drop-shadow('))errors.push((node.id||node.localName)+' drop-shadow');
           }
         }
         within('#bar');cross('#bar h1','.tools');
         if(view.startsWith('home')){
           within('#home-menu');inside('#home-menu');
           if(document.querySelectorAll('.home-actions button').length!==menu.length||menu.some(id=>!$('.home-actions '+id)))
             errors.push('expected four central home actions');
           for(const [i,id] of menu.entries()){
             const button=$(id),r=box(id);
             if(!r?.width||button.disabled||!button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
               errors.push(id+' center not clickable');
             for(const other of menu.slice(i+1))cross(id,other);
           }
           if(!$('#bar .tools #open-options + #home-player')||profile?.innerText.trim()!=='个人资料'||!box('#home-player svg')?.width)
             errors.push('expected a labelled profile icon after settings');
           const settings=box('#open-options'),player=box('#home-player');
           if(player&&(player.left<settings.right-1||Math.abs(player.y+player.height/2-settings.y-settings.height/2)>3))
             errors.push('profile must sit to the right of settings');
           if(player&&!profile.contains(document.elementFromPoint(player.x+player.width/2,player.y+player.height/2)))
             errors.push('profile button center covered');
           for(const id of ['#home-nickname','#home-points']){
             const node=$('#home-stage '+id);
             if(!node?.getClientRects().length||node.closest('button,a,[role=button]'))errors.push(id+' must be static in the stage header');
           }
           for(const id of [...menu,'#home-player','#home-stats','#home-learning','#home-stage']){inside(id);within(id)}
           cross('#home-stage','#bar');cross('#home-model','#home-menu');
         }else{
           const house=box('#go-home'),selector=box('#levels'),progress=box('.progress');
           if(!levels.closest('#bar'))errors.push('levels outside top bar');
           if(selector.left<house.right-1||Math.abs(selector.y+selector.height/2-house.y-house.height/2)>3)
             errors.push('level selector must be immediately right of home on the same row');
           if(!progress.width||progress.top<Math.max(selector.bottom,house.bottom)-1)
             errors.push('progress must sit below the top controls');
           if(Math.abs(progress.left+progress.width/2-innerWidth/2)>2)errors.push('progress not centered');
           const marks=document.querySelectorAll('#marks > *');
           if(marks.length!==10||Array.from(marks).some(el=>{
             const r=el.getBoundingClientRect();
             return !r.width||!r.height||r.left<progress.left-1||r.right>progress.right+1;
           }))errors.push('expected ten visible progress segments');
           cross('.progress','.points');cross('.progress','#bar');
           cross('#levels','.tools');cross('#go-home','.tools');cross('#levels','#go-home');
           for(const id of ['#go-home','#levels']){
             const button=$(id),r=box(id);
             const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
             if(!r.width||!r.height||button.disabled||button.getAttribute('aria-disabled')==='true'||!button.contains(hit))
               errors.push(id+' center not clickable');
           }
           const name=$('#level-title'),label=levels.getAttribute('aria-label')||'';
           if(name.textContent!==title||!label.includes(title)||!label.includes('选择关卡'))
             errors.push('full level title or accessible name missing');
           if(!name.getBoundingClientRect().width)errors.push('level title hidden');
           if(name.scrollWidth>name.clientWidth+1&&getComputedStyle(name).textOverflow!=='ellipsis')
             errors.push('clipped level title without ellipsis');
           if($('#instruction,#goal,#tip,#guide,#touch-buttons,[data-choice]'))errors.push('legacy answer controls remain');
           const feedback=view==='manual'||view==='long';
           if($('#console').hidden===feedback||Boolean(box('#console').width)!==feedback)errors.push('unexpected footer');
           if(feedback&&(!box('#example').width||!box('#next').width))errors.push('missing manual feedback');
           if(document.querySelectorAll('[data-bin]').length!==3)errors.push('target count');
           for(let id of ['#term','#zh','#focus-word','.points','#stamp','#go-home','#levels','#console','#example','#next','.progress']){within(id);inside(id)}
           for(let id of ['#levels','.points','.progress','.tools','#bar h1','#go-home','.sign strong'])cross('#stamp',id);
           for(let id of ['#actions','#example','#console','.sign strong'])cross('#focus-word',id);
           cross('#levels','.points');cross('#example','#next');
           for(const bin of document.querySelectorAll('[data-bin]')){
             const signs=bin.querySelectorAll('.sign strong');
             if(signs.length!==1||getComputedStyle(signs[0]).color!=='rgb(255, 255, 255)')
               errors.push('expected white article on bin '+bin.dataset.bin);
             const b=bin.getBoundingClientRect();
             const c=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
             if(c?.closest('[data-bin]')!==bin)errors.push('covered '+bin.dataset.bin);
           }
         }
       }
       return errors;
     },{view,title:view==='long'?'新闻自由与报道责任':stages[0].title});
     if(issues.length)problems.push([view,w,h,issues]);
     if(process.env.SHOTS!=='no'&&(sample.has(w)||(w===375&&h===525))&&['home','profile','game','manual','journey','library','long','home-full','auto-long'].includes(view))
       await p.screenshot({path:file(view,w,h),scale:'css'});
   }
 };
 const click=s=>p.evaluate(s=>document.querySelector(s).click(),s);
 await shot('home');
 await click('#home-player');await p.waitForSelector('#account-nickname');await shot('profile');await click('#close');
 await p.evaluate(()=>{
   const set=(id,txt)=>document.getElementById(id).textContent=txt;
   set('home-grade','C1');set('home-name','新闻编辑部');set('home-number','第 297 关');
   set('home-topic','新闻自由与报道责任 · 第 10 / 10 题');
   set('home-nickname','练习德语的十六个字昵称ABC123');set('home-points','总积分 123456');
   set('due-count','2520');document.getElementById('due-count').hidden=false;
   set('home-stats','完成 360 / 360 关　连续学习 999 天');set('home-learning','已学 2520 / 2520 词　已掌握 2520 词');
 });
 await shot('home-full');
 await click('#home-levels');
 await click('#grades button:nth-child(5)');await click('#chapters button:nth-child(6)');await shot('journey');
 await click('#close');await click('#home-library');await shot('library');await click('#close');
 await click('#home-start');await shot('game');
 const hasOutfit=await p.isVisible('#wardrobe');
 if(hasOutfit){
   await click('#wardrobe');await shot('wardrobe');await click('#back');
 }
 await p.setViewportSize({width:375,height:525});
 await p.tap('#levels');await p.waitForSelector('#journey');await click('#close');
 await p.tap('[data-bin="0"]');await p.waitForSelector('#next:not([disabled])');await shot('manual');
 await p.evaluate(w=>{
   const term=document.querySelector('#term'),phrase=w.article+' '+w.word;term.textContent=phrase;term.style.setProperty('--letters',phrase.length);
   document.querySelector('#zh').textContent=w.zh;document.querySelector('#focus-word').classList.add('stack');
   document.querySelector('#level-title').textContent='新闻自由与报道责任';
   document.querySelector('#levels').setAttribute('aria-label',document.querySelector('#level-tag').textContent+' 新闻自由与报道责任，选择关卡');
   document.querySelector('#stamp b').textContent=phrase;document.querySelector('#stamp').style.setProperty('--length',phrase.length);
   document.querySelector('#sentence').textContent=w.example;
 },words.toSorted((a,b)=>b.word.length-a.word.length)[0]);
 await shot('long');
 await click('#next');
 await click('#open-options');await click('#auto');await click('#close');
 await p.evaluate(({word,zh})=>{
   const term=document.getElementById('term');
   term.textContent=word;
   term.style.setProperty('--letters',Math.max(word.length,7));
   document.getElementById('zh').textContent=zh;
   document.getElementById('focus-word').classList.toggle('stack',!!zh&&(word.length>10||zh.length>4));
 },words.find(w=>w.word==='Geschwindigkeitsbegrenzung'));
 await shot('auto-long');
 console.log('engine',engine,'sizes',sizes.length,'states',hasOutfit?10:9,'issues',problems.length,JSON.stringify(problems.slice(0,14)));
 fs.writeFileSync(path.join(out,engine+'-layout.json'),JSON.stringify(problems,null,2));
 assert.deepEqual(p.errors,[]);assert.equal(problems.length,0);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
