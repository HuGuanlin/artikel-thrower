const {root,open,launch,words,stages,fs,path,address}=require('./browser.cjs');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await launch(process.argv[2]||'chromium');
 try{
 const p=await open(browser);
 await p.click('#home-levels');
 const errors=await p.evaluate(expected=>{
   const $=s=>document.querySelector(s),bad=[];
   let at=0;
   for(const g of $('#grades').children){
     g.click();
     for(let i=0;i<6;i++){
       $('#chapters').children[i].click();
       const scene=$('#chapters').children[i].querySelector('b').textContent;
       for(const entry of $('#stages').children){
         const s=expected[at++];
         if(entry.querySelector('b').textContent!==s.title||Number(entry.querySelector('em').textContent)!==at||s.level!==g.textContent||s.name!==scene)bad.push([at,s.title]);
       }
     }
   }
   if(at!==expected.length)bad.push(at);
   return bad;
 },stages.map(({level,name,title})=>({level,name,title})));
 assert.deepEqual(errors,[]);
 await p.click('#sources');
 const [opened]=await Promise.all([p.context().waitForEvent('page'),p.click('#open-book')]);
 await opened.waitForSelector('article');
 assert.equal(await opened.locator('article').count(),2520);
 await opened.close();
 console.log('Opened full book with 2520 entries.');
 const [file]=await Promise.all([p.waitForEvent('download'),p.click('#download')]);
 console.log('download',file.suggestedFilename(),await file.failure());
 assert.equal(file.suggestedFilename(),'Artikel thrower-词库与来源.html');
 const web=new URL(address).protocol!=='file:';
 const source=path.join(root,web?'docs':'build','vocabulary.html');
 assert.ok(fs.readFileSync(source).equals(fs.readFileSync(await file.path())));
 await p.goto(web?new URL('vocabulary.html',address).href:pathToFileURL(source).href);
 const present=await p.evaluate(()=>Array.from(document.querySelectorAll('article'),a=>[a.querySelector('b').textContent,a.children[0].querySelector('small').textContent,a.querySelector('span').textContent,a.children[1].querySelector('small').textContent]));
 assert.deepEqual(present,words.map(w=>[w.article+' '+w.word,w.zh,w.example,w.meaning]));
 for(const [width,height] of [[320,568],[568,320],[390,844],[768,1024],[1366,768]]){
   await p.setViewportSize({width,height});
   const size=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth,document.querySelector('nav').offsetHeight]);
   console.log(width,size);assert.ok(size[0]<=size[1]+1&&size[2]<height*.5);
 }
 for(const level of ['A1','A2','B1','B2','C1','C2']){
   await p.selectOption('[aria-label="等级"]',level);
   assert.equal(await p.textContent('output'),'找到 420 个词');
   assert.equal(await p.locator('#scene option').count(),7);
   await p.selectOption('#scene',{index:6});
   assert.equal(await p.textContent('output'),'找到 70 个词');
 }
 await p.selectOption('[aria-label="等级"]','');
 await p.fill('input','Geschwindigkeitsbegrenzung');
 assert.equal(await p.textContent('output'),'找到 1 个词');
 assert.deepEqual(p.errors,[]);console.log('360 menu entries, book download, 2,520 matching bilingual examples, grade and scene filters passed.');
 }finally{await browser.close()}
})().catch(err=>{console.error(err.message.slice(0,200),err.stack.split('\n').slice(-4));process.exitCode=1});
