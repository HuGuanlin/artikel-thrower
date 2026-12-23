const {root,launch,probe,words,fs,path}=require('./browser.cjs');
const assert=require('node:assert/strict');
const {buildSync}=require('esbuild');
const js=buildSync({stdin:{resolveDir:path.join(root,'src'),contents:`
import {Box3,LoadingManager} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {makeItems} from './items.js';
window.probe=async words=>{
 const m=new LoadingManager(),loader=new GLTFLoader(m);
 const palette='data:image/png;base64,'+document.getElementById('palette').textContent.trim();
 m.setURLModifier(url=>url.endsWith('Textures/colormap.png')?palette:url);
 let glbs=0, cards=0,built=0;const issues=[];
 const items=await makeItems(async data=>{
    const model=await loader.parseAsync(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer,'');
    glbs++;
    return model.scene;
 });
 for(const w of words){
   try{
     const grip=items.select(w);
     const box=new Box3().setFromObject(items.group);
     if(!Number.isFinite(grip)||!Number.isFinite(box.max.y)||box.isEmpty()||items.group.children.length!==1||items.group.children[0].name!==w.id||box.max.y>.27||box.max.y<.003||box.max.x>.25||box.min.x<-.25)issues.push([w.word,box,grip]);
     if(items.group.getObjectByName('Wortkarte'))cards++;else built++;
   }catch(e){issues.push([w.word,e.message,e.stack.slice(0,200)])}
 }
 return {glbs,built,cards,issues};
};`},write:false,bundle:true,platform:'browser',format:'iife'}).outputFiles[0].text;
(async()=>{
 const browser=await launch();
 try{
 const p=await probe(browser);const warnings=[];
 p.on('console',e=>{if(e.type()==='warning'||e.type()==='error')warnings.push(e.text().slice(0,120))});
 const html=fs.readFileSync(path.join(root,'build','Artikel thrower.html'),'utf8');
 assert.doesNotMatch(html,/<script[^>]+id="body-data"/);
 for(const name of ['hand-data','second-data']){
   assert.ok(html.includes('id="'+name+'">Z2xURg'),'missing embedded GLB: '+name);
 }
 await p.setContent(html.slice(html.indexOf('<script type="application/json" id="props">'),html.indexOf('<script type="application/octet-stream" id="hand-data">')));
 await p.addScriptTag({content:js});
 const r=await p.evaluate(data=>window.probe(data),words);
 assert.deepEqual(p.errors,[]);
 console.log(JSON.stringify({warnings,...r}).slice(0,1700));assert.equal(warnings.length,0);assert.equal(r.issues.length,0);assert.equal(r.built+r.cards,2520);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
