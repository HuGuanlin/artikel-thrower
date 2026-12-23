const assert=require('node:assert/strict');
const {open,launch,checkLocalUI}=require('./browser.cjs');

async function mobile(browser){
  const p=await open(browser,{mobile:true,size:[390,844],options:{auto:true}});
  const term=word=>p.waitForFunction(expected=>document.getElementById('term').textContent===expected,word);
  const read=id=>p.textContent('#'+id);
  assert.equal((await read('brand')).trim(),'Artikel thrower');
  assert.equal(await p.locator('.home-actions button:visible').count(),4);
  assert.equal(await read('home-points'),'总积分 0');
  assert.equal(await read('home-nickname'),'玩家');
  const model=await p.isVisible('#home-model canvas');
  if(!model){
    const available=await p.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'));
    assert.ok(!available,'WebGL2 is available but the character did not load');
  }
  await p.tap('#home-player');
  await checkLocalUI(p);
  await p.fill('#account-nickname','Lena 07');
  if(model){
    await p.tap('#home-avatar');
    const options=p.locator('[data-opt=top] button');
    assert.equal(await options.count(),4);
    await options.nth(2).tap();
    await p.tap('#apply');
    assert.equal(await p.inputValue('#account-nickname'),'Lena 07');
  }
  await p.tap('#account .account-main');
  assert.equal(await read('home-nickname'),'Lena 07');
  await p.tap('#home-start');
  await term('Apfel');
  assert.equal(await p.locator('[data-bin]:visible').count(),3);
  await p.tap('[data-bin="0"]');
  await term('Tomate');
  assert.equal(Number(await read('points')),1);
  await p.tap('[data-bin="1"]');
  await term('Brot');
  assert.equal(Number(await read('points')),1);
  await p.reload();
  await p.waitForSelector('#home-start',{timeout:26000});
  assert.equal(await read('home-nickname'),'Lena 07');
  assert.equal(await read('home-points'),'总积分 1');
  assert.match(await read('home-learning'),/已学 2 \/ 2520 词/);
  assert.equal(await p.getAttribute('#home-start','aria-label'),'继续游戏');
  await p.tap('#home-start');
  await term('Brot');
  await p.keyboard.press('2');
  await term('Brötchen');
  assert.equal(Number(await read('points')),2);
  await p.tap('#go-home');
  await p.tap('#home-library');
  await p.selectOption('#library [aria-label="掌握程度"]','learning');
  assert.match(await read('library'),/共 3 个词/);
  await p.fill('#library input','das Brot');
  assert.equal(await p.textContent('.book-list summary b[lang=de]'),'das Brot');
  assert.deepEqual(p.errors,[]);
  console.log('Mobile profile, '+(model?'3D outfit, ':'')+'throws, local progress and vocabulary passed.');
  await p.close();
}

async function fallback(browser){
  const p=await open(browser,{mobile:false,flat:true,size:[1280,720],options:{auto:true}});
  assert.equal(await p.locator('#home-model canvas').count(),0);
  assert.equal(await p.textContent('#home-points'),'总积分 0');
  assert.equal(await p.textContent('#home-nickname'),'玩家');
  await p.click('#home-start');
  assert.ok(await p.isHidden('#wardrobe'));
  await p.keyboard.press('1');
  await p.waitForFunction(()=>document.getElementById('term').textContent==='Tomate');
  assert.equal(Number(await p.textContent('#points')),1);
  assert.deepEqual(p.errors,[]);
  console.log('Independent desktop session and WebGL fallback passed.');
}

(async()=>{
  const browser=await launch(process.argv[2]||'chromium');
  try{
    await mobile(browser);
    await fallback(browser);
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
