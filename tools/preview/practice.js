// The first round follows the supermarket storyboard. Replays shuffle only the
// ten scored questions; a delayed recall is always a separate, unscored turn.
const groceries=[
  ['Apfel','苹果',0],['Tomate','番茄',2],['Brot','面包',1],
  ['Brötchen','小圆面包',1],['Milch','牛奶',2],['Käse','奶酪',0],
  ['Ei','鸡蛋',1],['Saft','果汁',0],['Tüte','购物袋',2],['Kasse','收银台',2],
];
const articles=['der','das','die'];
const phrase=word=>articles[word[2]]+' '+word[0];

export function setupPractice(){
  const view=document.getElementById('throw');
  const foot=view.querySelector('.foot');
  const slot=foot.querySelector('.instruction');
  const choices=Array.from(foot.querySelectorAll('[data-bin]'));
  const labels=choices.map(b=>[b.lastChild.textContent,b.getAttribute('aria-label')]);
  const panel=document.createElement('div');
  const toggle=document.createElement('button');
  panel.id='practice';
  panel.hidden=true;
  panel.innerHTML=`
    <style>
      #throw .p-toggle{color:var(--accent);padding-inline:7px;letter-spacing:.03em;white-space:nowrap}
      #throw .instruction .p-toggle:before{content:'';border:6px solid transparent;border-left:9px solid; margin-right:-6px}
      #throw.is-practicing .instruction{display:none}
      #throw.is-practicing .aim{width:100%;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
      #throw.is-practicing .aim button{font:700 19px/1 var(--ui);background:#10171b;min-height:44px}
      #throw.is-practicing .aim button:before{content:'';width:9px;height:9px;margin-right:2px;background:#67be87;border-radius:50%}
      #throw.is-practicing .aim [data-bin="1"]:before{border-radius:0;background:#f08068}
      #throw.is-practicing .aim [data-bin="2"]:before{border-radius:0;background:#f9ce50;clip-path:polygon(50% 0,100% 100%,0 100%)}
      #throw.is-practicing .aim button[data-correct]{box-shadow:inset 0 0 0 2px #99e99f;color:#99e99f}
      #throw.is-practicing .aim button[data-wrong]{box-shadow:inset 0 0 0 2px #ff9475;color:#ff9475}
      #throw.is-practicing .aim button:enabled:hover{background:#283e4a}
      #practice{font-size:14px;text-shadow:1px 2px #000;container-type:inline-size}
      #practice .p-prompt,#practice .p-tools{display:flex;align-items:center;gap:8px;min-height:44px}
      #practice .p-tools{border-top:1px solid var(--line);font-size:13px;font-variant-numeric:tabular-nums}
      #practice .p-prompt{justify-content:space-between;padding-block:4px;flex-wrap:wrap}
      #practice .p-word{font:700 clamp(21px,3vw,30px)/1.2 var(--ui)}
      #practice .p-note{color:var(--accent)}
      #practice .p-note[data-hit=yes]{color:#a7e8a2}
      #practice .p-note[data-hit=no]{color:#ff9e7a}
      #practice .p-score{margin-right:auto;white-space:pre-wrap}
      #practice .p-sound{padding:0;min-width:44px}
      #practice .p-sound[aria-pressed=true] .p-off,#practice .p-sound[aria-pressed=false] .p-on{display:none}
      #practice .p-next{background:var(--paper);color:#171a1a;text-shadow:none;padding-inline:9px}
      #practice .p-list{font-size:14px;color:var(--accent);padding-bottom:8px}
      @container(max-width:445px){
        #practice .p-prompt{display:grid;grid-template-columns:1fr auto;gap:2px}
        #practice .p-next{grid-row:1/3;grid-column:2}
        #practice .p-note{font-size:13px}
        #practice .p-tools{gap:0;font-size:12px}
        #practice .p-tools .p-toggle{padding:0 3px}
      }
      @media(min-width:601px){
        main:has(#throw.is-practicing:not([hidden])){width:min(100%,1120px,max(400px,calc((100svh - 246px)*1.5015)))}
      }
    </style>
    <div class="p-prompt" role="status" aria-atomic="true">
      <strong class="p-word" lang="de"></strong>
      <span class="p-note"></span>
      <button class="p-next" hidden></button>
    </div>
    <div class="p-tools">
      <span class="p-score"></span>
      <button class="p-sound" aria-label="音效" aria-pressed="true">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path class="p-on" d="M17 8q4 4 0 8"/><path class="p-off" d="M17 10l4 4m-4 0 4-4"/></svg>
      </button>
    </div>
    <div class="p-list" hidden></div>`;
  foot.after(panel);
  toggle.className='p-toggle';
  toggle.textContent='开始练习';
  slot.replaceChildren(toggle);
  const get=cls=>panel.querySelector('.p-'+cls);
  const word=get('word'),note=get('note'),score=get('score'),next=get('next'),sound=get('sound'),list=get('list');
  let audio,soundOn=true,run=null,shot=null,delay=0,played=false;
  function unlockAudio(){
    if(!soundOn)return;
    try{
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(Audio&&!audio) audio=new Audio();
      if(audio?.state==='suspended')audio.resume().catch(()=>{});
    }catch{}
  }
  function chime(ok){
    if(!soundOn||audio?.state!=='running')return;
    try{
      const tones=!ok?[208,156]:[3,5,10].includes(run.streak)&&!run.review&&!run.fix?[523,659,784,1047]:[523,784];
      tones.forEach((hz,i)=>{
        const time=audio.currentTime+i*.088;
        const osc=audio.createOscillator(),gain=audio.createGain();
        osc.type=ok?'sine':'triangle';
        osc.frequency.value=hz;
        gain.gain.setValueAtTime(.0001,time);
        gain.gain.exponentialRampToValueAtTime(.13,time+.009);
        gain.gain.exponentialRampToValueAtTime(.0001,time+.205);
        osc.connect(gain);gain.connect(audio.destination);
        osc.start(time);osc.stop(time+.21);
      });
    }catch{}
  }
  sound.onclick=()=>{
    soundOn=!soundOn;
    sound.setAttribute('aria-pressed',String(soundOn));
    if(soundOn)unlockAudio();
  };
  function showStats(){
    const r=run;
    const progress=r.done?'最高连对 '+r.best:r.streak+' 连对';
    const label=r.done?'结算':r.review?'复习':(r.index+1)+'/10';
    score.textContent=label+'  ·  '+r.hits*100+' 分  ·  '+progress;
  }
  function clearMarks(){
    for(const b of choices){
      b.removeAttribute('data-wrong');
      b.removeAttribute('data-correct');
    }
    note.removeAttribute('data-hit');
  }
  function prompt(){
    const r=run;
    clearMarks();
    next.hidden=true;
    showStats();
    word.lang='de';
    word.textContent=r.word[0];
    note.textContent=r.word[1]+' · '+(r.review?'再试一次':'选单数第一格冠词');
  }
  function start(){
    const deck=groceries.slice();
    if(played){
      for(let i=deck.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [deck[i],deck[j]]=[deck[j],deck[i]];
      }
    }
    run={deck,index:0,word:deck[0],hits:0,streak:0,best:0,queue:[],wrong:[],review:false,reviewed:0,recalled:0,done:false,fix:false};
    view.classList.add('is-practicing');
    get('tools').append(toggle);
    toggle.textContent='退出练习';
    panel.hidden=false;
    list.hidden=true;
    choices.forEach((b,i)=>{
      b.disabled=false;
      b.lastChild.textContent=articles[i];
      b.setAttribute('aria-label',articles[i]+'，'+labels[i][1]);
    });
    prompt();
    unlockAudio();
  }
  function advance(){
    const r=run;
    r.fix=false;
    if(!r.review)r.index++;
    r.review=r.queue[0]?.due===r.index;
    if(r.review)r.word=r.queue.shift().word;
    else r.word=r.deck[r.index];
    if(r.word){prompt();return}
    played=true;
    r.done=true;
    clearMarks();
    showStats();
    choices.forEach(b=>b.disabled=true);
    word.lang='zh-CN';
    word.textContent='首答 '+r.hits+'/10';
    note.textContent=r.reviewed?'复习答对 '+r.recalled+'/'+r.reviewed:r.hits===10?'全部答对！':'练习完成';
    next.textContent='再来一局';
    next.hidden=false;
    list.hidden=!r.wrong.length;
    list.textContent='本局错词　'+r.wrong.map(phrase).join(' · ');
  }
  toggle.onclick=()=>{
    if(!run){if(!shot)start();return}
    clearTimeout(delay);delay=0;
    shot=null;run=null;
    clearMarks();
    choices.forEach((b,i)=>{
      b.disabled=false;
      b.lastChild.textContent=labels[i][0];
      b.setAttribute('aria-label',labels[i][1]);
    });
    toggle.textContent='开始练习';
    slot.append(toggle);
    panel.hidden=true;
    view.classList.remove('is-practicing');
  };
  next.onclick=()=>{
    if(!run||shot||delay)return;
    if(run.done)start();
    else if(run.fix)advance();
  };
  function begin(i){
    if(shot||delay||run?.done)return false;
    if(!run){shot={free:true};return true}
    if(run.fix&&i!==run.word[2])return false;
    unlockAudio();
    shot={i,hit:i===run.word[2],landed:false};
    next.hidden=true;
    return shot.hit?true:'miss';
  }
  function land(){
    if(!run||!shot||shot.free||shot.landed)return;
    shot.landed=true;
    const r=run,{i,hit}=shot;
    clearMarks();
    word.textContent=phrase(r.word);
    note.dataset.hit=hit?'yes':'no';
    choices[r.word[2]].dataset.correct='';
    if(!hit)choices[i].dataset.wrong='';
    if(r.fix)note.textContent='✓ 已纠正';
    else if(r.review){
      r.reviewed++;
      if(hit)r.recalled++;
      note.textContent=hit?'✓ 复习答对':'复习答错 · 请补投';
    }else if(hit){
      r.hits++;r.streak++;
      r.best=Math.max(r.best,r.streak);
      note.textContent=([3,5,10].includes(r.streak)?'★ '+r.streak+' 连中':'✓ 答对了')+'  +100';
    }else{
      r.streak=0;
      r.wrong.push(r.word);
      if(r.wrong.length<=3&&r.index+4<=10)r.queue.push({word:r.word,due:r.index+4});
      note.textContent='答错了 · 请补投 '+articles[r.word[2]];
    }
    showStats();chime(hit);
  }
  function end(){
    if(!shot)return;
    if(shot.free){shot=null;return}
    land();
    const hit=shot.hit;
    shot=null;
    if(!hit){
      run.fix=true;
      next.textContent='跳过';
      next.hidden=false;
    }else delay=setTimeout(()=>{delay=0;advance()},540);
  }
  function cancel(){
    if(shot?.landed){end();return}
    shot=null;
    if(run?.fix&&!delay)next.hidden=false;
  }
  return {begin,land,end,cancel};
}
