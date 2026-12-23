const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const out=path.join(root,'build','qa');
fs.mkdirSync(out,{recursive:true});
const pw=require('playwright');
const artifact=name=>pathToFileURL(path.join(root,'build',name)).href;
const offline=artifact('Artikel thrower.html');
const vocabulary=artifact('vocabulary.html');
const address=process.env.GAME_URL||offline;
const entry=new URL(address),base=new URL('.',entry);
if(!(entry.protocol==='file:'&&!entry.hostname)&&
  !(['http:','https:'].includes(entry.protocol)&&['localhost','127.0.0.1','[::1]'].includes(entry.hostname)))
  throw Error('GAME_URL must point to a local file or a loopback static server');
const {stages,words,lessons}=require('../src/course.cjs');
async function guardRequests(p){
  const context=p.context();
  await context.route('**/*',route=>{
    const req=route.request(),url=new URL(req.url());
    const localFile=url.href===vocabulary||entry.protocol==='file:'&&url.href===entry.href;
    const localAsset=entry.protocol!=='file:'&&url.origin===entry.origin&&url.pathname.startsWith(base.pathname)
      &&!/(^|\/)api(\/|$)/i.test(url.pathname);
    if(['GET','HEAD'].includes(req.method())&&
       (localFile||localAsset||['data:','blob:','about:'].includes(url.protocol)))return route.continue();
    p.errors.push('Unexpected request: '+req.method()+' '+url.href.slice(0,200));
    return route.abort('blockedbyclient');
  });
  await context.routeWebSocket?.('**/*',socket=>{
    p.errors.push('Unexpected WebSocket: '+socket.url());
    return socket.close();
  });
  context.on('response',response=>{
    if(response.status()>=400)p.errors.push(response.status()+' '+response.url().slice(0,200));
  });
}
async function checkLocalUI(p){
  assert.equal(await p.locator('#home-ranking,#rank-label,#ranking,.rank-score,.account-ranking').count(),0);
  const controls=await p.locator('button,[role=button],a').evaluateAll(nodes=>
    nodes.map(n=>[n.textContent,n.title,n.getAttribute('aria-label')].join(' ')).join(' '));
  assert.doesNotMatch(controls,/排行榜|积分榜|排名|切换玩家|新建玩家|登录|注册|leaderboard/i);
}
async function launch(engine='chromium'){
  assert.ok(['chromium','webkit'].includes(engine),'Choose chromium or webkit');
  return pw[engine].launch({headless:true,downloadsPath:out,...(engine==='chromium'?{
    executablePath:process.env.CHROME_PATH||undefined,
    args:['--enable-unsafe-swiftshader','--disable-background-networking']
  }:{})});
}
async function probe(browser,options={}){
  const p=await browser.newPage({serviceWorkers:'block',...options});
  p.errors=[];
  await guardRequests(p);
  p.on('pageerror',err=>{console.error(err.message);p.errors.push(err.message)});
  return p;
}
async function open(browser,{mobile=true,size=[390,844],flat=false,options={},scale=1,init}={}){
  const [width,height]=size;
  const p=await probe(browser,{viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:scale,acceptDownloads:true});
  p.setDefaultTimeout(13000);
  p.on('console',m=>{if(flat&&/Error creating WebGL context|3D unavailable/.test(m.text()))return;
    if(['warning','error'].includes(m.type())&&!m.text().includes('performance stall')&&!m.text().includes('ReadPixels'))console.log(m.type(),m.text().slice(0,200))});
  await p.addInitScript(({flat,options})=>{
    if(flat){
      const ctx=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){if(type.startsWith('webgl'))return null;return ctx.call(this,type,...args)};
    }
    if(!localStorage.getItem('wortwurf.options.v2'))localStorage.setItem('wortwurf.options.v2',JSON.stringify({speech:false,reduce:true,'sound-fx':false,vibrate:false,...options}));
  },{flat,options});
  if(init)await p.addInitScript(init);
  await p.goto(address,{waitUntil:'domcontentloaded'});
  await p.waitForSelector('#home-start',{timeout:26000});
  await checkLocalUI(p);
  if(!flat&&!(await p.locator('#home-model canvas').count()))console.warn('No 3D context',browser.browserType().name());
  return p;
}
module.exports={open,probe,launch,checkLocalUI,root,out,words,stages,lessons,address,fs,path};
