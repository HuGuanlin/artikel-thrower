// Render the game's real synthesizer through the browser's audio engine.
const {launch,probe,root,out,path,fs}=require('./browser.cjs');
const assert=require('node:assert/strict');
const engine=process.argv[2]||'chromium';
const rate=44100;
function wav(samples){
  const n=samples.length*2,b=Buffer.alloc(44+n);
  b.write('RIFF');b.writeUInt32LE(36+n,4);b.write('WAVEfmt ',8);
  b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);
  b.writeUInt32LE(rate,24);b.writeUInt32LE(2*rate,28);b.writeUInt16LE(2,32);
  b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n,40);
  samples.forEach((v,i)=>b.writeInt16LE(Math.round(v*32767),44+2*i));
  return b;
}
(async()=>{
  const browser=await launch(engine);
  try{
    const p=await probe(browser);
    await p.addScriptTag({content:fs.readFileSync(path.join(root,'src/audio.js'),'utf8').replace('export function','function')});
    const result=await p.evaluate(async rate=>{
      const result={};
      for(const [key,hit,combo] of [['hit',true,1],['miss',false,0],['chain',true,10],['muted',false,0]]){
        const ctx=new OfflineAudioContext(1,Math.round(rate*.6),rate);
        window.AudioContext=class{constructor(){
          return new Proxy(ctx,{get:(o,k)=>k==='state'?'running':typeof o[k]==='function'?o[k].bind(o):o[k]});
        }};
        const audio=createAudio();
        audio.configure({haptic:false});
        await audio.unlock();
        if(key==='muted')audio.configure({sound:false});
        audio.land(hit,combo);
        const pcm=(await ctx.startRendering()).getChannelData(0);
        result[key]=Array.from(pcm);
      }
      return result;
    },rate);
    const stats={};
    for(const [key,x] of Object.entries(result)){
      const sample=x.slice(0,rate*.22);
      const peak=Math.max(...x.map(Math.abs));
      const rms=Math.sqrt(sample.reduce((s,n)=>s+n*n,0)/sample.length);
      const pitch=(ms,end)=>{let count=0;for(let i=Math.round(rate*ms/1000);i<rate*end/1000;i++)if(x[i]<=0&&x[i+1]>0)count++;return Math.round(1000*count/(end-ms))};
      stats[key]={peak:+peak.toFixed(3),rms:+rms.toFixed(3),earlyHz:pitch(22,62),lateHz:pitch(103,143)};
      assert.ok(peak<.99);
      if(key==='muted')assert.equal(peak,0);else assert.ok(rms>.01);
      if(key!=='muted')fs.writeFileSync(path.join(out,engine+'-'+key+'.wav'),wav(x));
    }
    console.log(engine,stats);
    assert.deepEqual(p.errors,[]);
    assert.ok(stats.hit.earlyHz>2*stats.miss.earlyHz);
    assert.ok(stats.hit.lateHz>stats.hit.earlyHz);
    assert.ok(stats.miss.lateHz<stats.miss.earlyHz);
    assert.ok(Math.abs(20*Math.log10(stats.hit.rms/stats.miss.rms))<4);
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
