import {makeViews} from './views.js';
import {createPlayer} from './players.js';
import {createAudio} from './audio.js';
import {bindChoices} from './input.js';
import {celebrate,prepareBins} from './celebrate.js';
import {library,reviewPlan,statusLabel} from './library.js';
import {calendarDay} from './learning.js';
import {stages,words,lessonOf,daily,describe,showBackground,buildMenu} from './levels.js';
import {renderAccount} from './account-panel.js';

const articles=['der','das','die'];
const phrase=word=>word.article+' '+word.word;
// Use a short German sense cue even in exams when another common meaning
// has a different article. The cue does not contain the answer.
const sense={
  Gang:'im Flugzeug',Post:'Brief und Paket',Laden:'einkaufen',Braten:'als Gericht',
  Messer:'zum Schneiden',Koch:'in der Küche',Sieg:'im Wettkampf',Husten:'bei Erkältung',
  Schild:'zur Orientierung',Tor:'am Eingang',Bar:'Getränke bestellen',Laster:'auf der Straße',
  Orange:'zum Schälen',Reis:'zum Kochen',Hut:'auf dem Kopf',Trikot:'beim Sport',
  Alter:'in Jahren',Rasen:'im Garten',Mode:'Kleidung und Stil',Lift:'im Gebäude',
  Kiste:'beim Umzug',Tee:'zum Trinken',Nebel:'schlechte Sicht',Lauch:'als Gemüse'
};

const el=id=>document.getElementById(id);
const bins=Array.from(document.querySelectorAll('[data-bin]'));
const player=createPlayer(stages);
const {saves}=player;
let at=player.at;
let stage=stages[at],progress=saves[at];
const audio=createAudio();
const settingsKey='wortwurf.options.v2';
const flags={
  translation:true,'sound-fx':true,speech:true,vibrate:true,
  reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,auto:true
};
try{
  const saved=localStorage.getItem(settingsKey);
  const current=JSON.parse(saved??localStorage.getItem('wortwurf.options.v1'));
  for(const key of Object.keys(flags)){
    if(!saved&&key==='auto')continue;
    if(typeof current?.[key]==='boolean')flags[key]=current[key];
  }
}catch{}
const panel=el('panel');
let views,throwing=false,wardrobe=false,home=true,modal='',stampTimer,serial=0,toastTimer;
const binArt=prepareBins(el('street'));
const pad=n=>String(n).padStart(2,'0');
const active=()=>Boolean(views)&&!home&&!panel.open&&!wardrobe&&!throwing&&!document.hidden;
function node(tag,text,css){
  const element=document.createElement(tag);
  if(css)element.className=css;
  if(text!==undefined)element.textContent=text;
  return element;
}
// Keep captions, spoken names and desktop hints in sync.
function setAction(id,label,icon){
  const button=el(id);
  button.setAttribute('aria-label',label);
  button.title=label;
  const caption=button.querySelector('.caption');
  if(caption)caption.textContent=label;
  if(icon)button.querySelector('use').setAttribute('href','#'+icon);
}
function notify(text){
  el('toast').textContent=text;
  el('toast').hidden=false;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>el('toast').hidden=true,2400);
}
function syncOptions(){
  for(const key in flags)el(key).checked=flags[key];
  audio.configure({sound:flags['sound-fx'],haptic:flags.vibrate});
  document.body.classList.toggle('still',flags.reduce);
  el('quick-sound').setAttribute('aria-pressed',String(flags['sound-fx']));
  el('quick-sound').querySelector('use').setAttribute('href',flags['sound-fx']?'#sound':'#mute');
  el('vibrate').disabled=typeof navigator.vibrate!=='function';
  const notes=[];
  if(!audio.canSpeak())notes.push('设备未提供本地德语语音，暂用文字提示。');
  if(el('vibrate').disabled)notes.push('此浏览器不支持振动。');
  el('voice-help').textContent=notes.join(' ');
}
function setFlag(key,value){
  flags[key]=value;
  syncOptions();
  try{localStorage.setItem(settingsKey,JSON.stringify(flags))}catch{}
}
function interrupt(reason){
  serial++;
  if(reason==='summary')audio.stopSpeech();
  else audio.stop({keepVibration:reason==='next'});
  el('hear').disabled=false;
}
function autoNext(){
  const state=progress.read();
  if(!active()||!flags.auto||!['feedback','fix'].includes(state.phase))return;
  if(state.phase==='feedback'&&!state.feedback.hit)progress.advance();
  advance(true);
}
async function readWord(word){
  const id=++serial;
  el('hear').disabled=true;
  const ok=await audio.speak(phrase(word));
  if(id!==serial)return;
  el('hear').disabled=false;
  if(!ok)notify('本机暂时无法朗读德语');
}
function savedNote(s){
  const messages=[];
  if(!player.saved||!s.saved)messages.push('浏览器未允许存档，进度仅本次有效。');
  if(views?.static)messages.push('3D 画面不可用，已启用图标模式。');
  el('storage').textContent=messages.join(' ');
  el('storage').hidden=!messages.length;
  el('due-dot').hidden=home?!player.memory.summary().due:!s.pending.length;
}
function hud(s){
  const recall=s.mode==='review';
  el('level-title').textContent=recall?'错词回忆':stage.part?stage.title:stage.name;
  el('level-tag').textContent=recall?'复习':stage.level;
  setAction('levels',el('level-tag').textContent+' '+el('level-title').textContent+'，选择关卡');
  el('counter').textContent=pad(s.index)+' / '+pad(s.total);
  const total=String(player.total);
  el('points').textContent=total.padStart(4,'0');
  el('points').style.setProperty('--digits',Math.max(4,total.length));
  el('streak').textContent='总积分 · '+(recall?'复习':s.streak+' 连中');
  const marks=[];
  for(let i=0;i<s.total;i++){
    const attempt=s.records[i];
    marks.push(node('i',undefined,attempt?(attempt.hit?'scored':'missed'):i===s.index-1?'active':''));
  }
  el('marks').replaceChildren(...marks);
  savedNote(s);
}
function clearSigns(keepStamp=false){
  for(const piece of binArt)piece.classList.remove('rattle','lit');
  delete el('field').dataset.outcome;
  for(const b of bins){
    for(const k of ['hover','active','correct','wrong'])delete b.dataset[k];
  }
  if(!keepStamp){
    clearTimeout(stampTimer);
    el('stamp').hidden=true;
  }
}
function lockChoices(s){
  const playable=!throwing&&['ask','fix'].includes(s.phase);
  for(const [i,bin] of bins.entries()){
    const locked=!playable||(s.phase==='fix'&&s.word.article!==articles[i]);
    bin.setAttribute('aria-disabled',String(locked));
  }
  el('item-drag').setAttribute('aria-disabled',String(!playable));
  for(const name of ['go-home','levels','open-options','open-cards','wardrobe','next','hear']){
    el(name).disabled=throwing;
  }
}
function report(s){
  const {hit,fix}=s.feedback;
  if(!hit)return s.review?'再记一次':'连击中断';
  if(fix)return '已纠正 +1';
  if(s.review)return '复习答对 +1';
  if(s.streak===10)return '全对！ +1';
  return [3,5].includes(s.streak)?s.streak+' 连中 +1':'+1';
}
function paint(s,keepStamp=false){
  const w=s.word;
  hud(s);
  clearSigns(keepStamp);
  lockChoices(s);
  if(!w)return;
  if(!throwing)views.hold(w);
  const known=s.phase==='fix'||s.phase==='feedback';
  const manual=known&&!flags.auto;
  el('play').classList.toggle('manual',manual);
  const miss=known&&!s.feedback.hit;
  const text=manual?phrase(w):w.word;
  el('term').textContent=text;
  el('term').style.setProperty('--letters',Math.max(text.length,7));
  const clue=flags.translation&&(stage.kind!=='exam'||known)?w.zh:(w.hint||sense[w.word]||'');
  el('focus-word').classList.toggle('stack',!!clue&&(text.length>10||clue.length>4));
  el('zh').textContent=clue;
  el('console').hidden=!manual;
  el('example').hidden=!manual;
  el('next').hidden=!manual;
  el('hear').hidden=!manual||!audio.canSpeak();
  setAction('next',miss?'跳过补投':'下一题',miss?'skip':'forward');
  if(known){
    const answer=articles.indexOf(w.article);
    el('field').dataset.outcome=miss?'miss':'hit';
    bins[answer].dataset.correct='';
    if(miss){
      bins[s.feedback.pick].dataset.wrong='';
      if(throwing){
        binArt[answer].classList.add('lit');
        if(!flags.reduce)binArt[s.feedback.pick].classList.add('rattle');
      }
    }else{
      el('stamp').style.setProperty('--length',Math.max(phrase(w).length,8));
      const correction=node('b',phrase(w));
      correction.lang='de';
      el('stamp').replaceChildren(correction,node('small',report(s)));
      el('stamp').hidden=false;
      if(flags.auto)stampTimer=setTimeout(()=>el('stamp').hidden=true,1100);
    }
    el('sentence').textContent=w.example;
    el('meaning').textContent=w.meaning;
    el('example').scrollTop=0;
    el('announcement').textContent=report(s)+'，'+phrase(w)+'。'+(manual&&miss?'请补投 '+w.article:'');
  }
}

function next(){
  if(!active())return;
  interrupt('next');
  advance(false);
}
function advance(keepStamp){
  const lastHit=progress.read().feedback?.hit;
  if(!progress.advance())return;
  const s=progress.read();
  if(s.phase==='done'){
    finish(s);
    if(lastHit)audio.finish(keepStamp&&flags.reduce ? .14 : 0);
  }else{
    paint(s,keepStamp);
    if(document.activeElement===el('next'))bins[0].focus({preventScroll:true});
  }
}
function choose(index){
  if(!active()||!Number.isInteger(index)||index<0||index>=3)return;
  const before=progress.read();
  if(!progress.answer(index))return;
  interrupt('next');
  throwing=true;
  clearSigns();
  lockChoices(before);
  const s=progress.read();
  const hit=s.feedback.hit;
  const combo=s.review||s.feedback.fix?0:s.streak;
  el('hear').hidden=el('next').hidden=true;
  bins[index].dataset.active='';
  audio.unlock();
  audio.launch(flags.reduce);
  views.toss(index,{
    hit,combo,reduce:flags.reduce,
    onLand(){
      audio.land(hit,combo);
      if(hit)celebrate(el('field'),index,combo,flags.reduce);
      paint(s);
      if(flags.speech&&audio.canSpeak()&&!document.hidden){
        const turn=serial;
        // Let both notes speak before narration. A new throw cancels this cue.
        setTimeout(()=>{if(turn===serial&&!document.hidden)readWord(s.word)},105);
      }
    },
    onEnd(){
      throwing=false;
      if(!hit){
        binArt[articles.indexOf(s.word.article)].classList.remove('lit');
        progress.advance();
      }
      if(flags.auto){
        // The next prop replaces the previous one in the same frame the
        // hand returns. Pronunciation and the cue above never gate input.
        advance(true);
        return;
      }
      const current=progress.read();
      lockChoices(current);
      if(!hit&&bins.includes(document.activeElement))bins[articles.indexOf(s.word.article)].focus({preventScroll:true});
    }
  });
}

function showPanel(name,title){
  // A fast final throw may still be sounding when its results open.
  interrupt(name);
  modal=name;
  panel.dataset.view=name;
  el('panel-title').textContent=title;
  for(const id of ['album','settings','summary','confirm','journey','bibliography','account','library','review-plan'])el(id).hidden=id!==name;
  setAction('close',name==='summary'?'关闭并返回主界面':'关闭',name==='summary'?'house':'cross');
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;
  if(name==='summary')el('continue').focus({preventScroll:true});
  else el('close').focus({preventScroll:true});
}
function closePanel(){
  if(!panel.open)return;
  if(modal==='summary'){showHome();return}
  if(modal==='confirm'){album();return}
  const s=progress.read();
  if(!home&&s.phase==='done'){finish(s);return}
  panel.close();
  modal='';
  interrupt();
  if(home)return;
  paint(s);
  autoNext();
}
function finish(s){
  hud(s);
  lockChoices(s);
  clearSigns();
  const review=s.mode==='review';
  el('lifetime').textContent=String(player.total);
  el('lifetime').style.setProperty('--digits',Math.max(4,String(player.total).length));
  el('total').textContent='+'+s.score;
  el('score-savings').setAttribute('aria-label','总积分 '+player.total+'，本局获得 '+s.score+' 分');
  el('results').replaceChildren(...s.records.map(({word,hit,pick})=>{
    const row=node('div',undefined,hit?'':'miss');
    const term=node('strong',phrase(word));
    term.lang='de';
    row.append(node('i',hit?'•':'×'),term,node('span',hit?word.zh:'误选 '+articles[pick]));
    return row;
  }));
  const statsToday=player.memory.summary();
  const due=statsToday.due;
  const message=s.wrong.length?'明天再练 '+s.wrong.length+' 个错词':'已掌握 '+statsToday.mastered+' 个词';
  el('reminder').textContent=message+'　·　'+(due?'今日待复习 '+due+' 个':'今天的复习已完成');
  el('restart').hidden=stage===daily;
  setAction('restart',review?'返回本关':'再来一局',review?'return':'again');
  setAction('list-cards',stage===daily?'我的词库':'词卡',stage===daily?'book':'cards');
  if(stage===daily)setAction('continue',due?'下一组':'回主界面',due?'forward':'house');
  else if(at<stages.length-1)setAction('continue','下一关','forward');
  else setAction('continue','选择关卡','flag');
  showPanel('summary',stage===daily?'每日复习完成':review?'复习完成':s.hits===s.total?'满分通关！':'第 '+(at+1)+' 关 · 本局成绩');
}

function reviewing(){
  return ['ask','feedback','fix'].includes(player.daily.read().phase);
}
function openLibrary(){
  library({memory:player.memory,showPanel,audio,daily:openDaily,resume:reviewing(),go:i=>enterStage(i,true)});
}
function openDaily(){
  if(throwing)return;
  const {memory,daily:session}=player;
  if(!reviewing()&&!session.start('level')){
    reviewPlan(memory,showPanel,openLibrary,()=>enterStage(at,true));
    return;
  }
  interrupt();
  if(panel.open)panel.close();
  modal='';
  stage=daily;
  progress=session;
  const s=session.read();
  showBackground(lessonOf.get(s.word?.id)??stages[at]);
  home=false;
  switchView();
  document.title='Artikel thrower · 每日复习';
  el('stage-info').textContent='每日复习';
  el('play').setAttribute('aria-label','每日复习');
  if(s.phase==='feedback'&&!s.feedback.hit)session.advance();
  paint(session.read());
  autoNext();
}
function album(){
  const s=progress.read();
  const pending=new Set(s.pending);
  const visible=stage.kind==='lesson'?[...s.pending,...s.collected.filter(w=>!pending.has(w))]:
    s.records.map(r=>r.word);
  el('album-meta').replaceChildren(node('b',stage.kind==='lesson'?'本关已练 '+visible.length+' / 10':'本局已练 '+visible.length+' / 10'),node('span','最佳首答 '+s.bestHits+'/10'));
  el('review-note').textContent=s.pending.length?
    '本关错词 '+s.pending.length+' 个。可立即练习，跨天复习请从主页进入「每日复习」。':
    visible.length?'点开词卡查看例句。所有学习记录都在「我的词库」。':'投掷后可以在这里查看练过的单词。';
  el('collection').replaceChildren(...visible.map(w=>{
    const card=node('details'),head=node('summary');
    const title=node('b',phrase(w));
    title.lang='de';
    head.append(title,node('span',w.zh));
    const info=player.memory.info(w.id);
    head.append(node('small',pending.has(w)?'错词':statusLabel(info.tier)));
    const content=node('div',undefined,'example-note');
    const line=node('p',w.example);
    line.lang='de';
    const meaning=node('span',w.meaning);
    meaning.lang='zh-CN';
    line.append(node('br'),meaning);
    content.append(line);
    if(audio.canSpeak()){
      const speak=node('button','朗读');
      speak.onclick=()=>audio.speak(phrase(w)+'. '+w.example);
      content.append(speak);
    }
    card.append(head,content);
    return card;
  }));
  el('review').hidden=!s.pending.length||s.mode==='review'&&s.phase!=='done';
  showPanel('album',stage.level+' '+stage.name+' · 词卡');
}
function start(mode){
  interrupt();
  if(!progress.start(mode))return;
  if(panel.open)panel.close();
  modal='';
  if(home){
    home=false;
    switchView();
    document.title='Artikel thrower · '+describe(at);
  }
  paint(progress.read());
  audio.enter();
}
function switchView(){
  const playing=!wardrobe&&!home;
  el('play').hidden=!playing;
  el('home').hidden=!home||wardrobe;
  el('bar').classList.toggle('on-home',home&&!wardrobe);
  el('closet').hidden=!wardrobe;
  el('cabinet').classList.toggle('outfit',wardrobe);
  el('brand').hidden=playing;
  el('go-home').hidden=el('levels').hidden=!playing;
  for(const b of document.querySelectorAll('.tools button'))b.hidden=wardrobe;
  el('back').hidden=!wardrobe;
  el('wardrobe').hidden=!playing||views.static;
  el('home-player').hidden=!home||wardrobe;
  setAction('apply',home?'返回个人资料':'穿这套回到关卡');
  setAction('dismiss-help',home?'返回主界面':'继续游戏',home?'house':'start');
  views.show(wardrobe?'closet':home?'home':'game');
}
function showHome(){
  if(throwing||wardrobe)return;
  interrupt();
  if(panel.open)panel.close();
  modal='';
  home=true;
  if(stage===daily){
    stage=stages[at];
    progress=saves[at];
    showBackground(stage);
  }
  clearSigns();
  renderHome();
  el('home-start').focus({preventScroll:true});
}
function renderHome(){
  const s=progress.read();
  const completed=saves.reduce((n,save)=>n+Number(save.totals().rounds>0),0);
  const memory=player.memory.summary();
  el('home-grade').textContent=stage.level;
  el('home-number').textContent='第 '+pad(at+1)+' 关';
  el('home-nickname').textContent=player.name;
  el('home-points').textContent='总积分 '+player.total;
  el('home-name').textContent=stage.name;
  const status=s.phase==='idle'?'10 个词':s.phase==='done'?
    (s.mode==='review'?'复习完成':'本局 '+s.score+' 分'):(s.mode==='review'?'复习 ':'第 ')+s.index+' / '+s.total+' 题';
  el('home-topic').textContent=stage.title+' · '+status;
  setAction('home-start',s.phase==='idle'?'开始游戏':
    s.phase==='done'?'再玩本关':s.mode==='review'?'继续复习':'继续游戏',s.phase==='done'?'again':'start');
  el('home-stats').replaceChildren(node('span','完成 '+completed+' / '+stages.length+' 关'),node('span','连续学习 '+memory.streak+' 天'));
  el('home-learning').replaceChildren(node('span','已学 '+memory.seen+' / '+words.length+' 词'),node('b','已掌握 '+memory.mastered+' 词'));
  el('home-meter').style.setProperty('--seen',memory.seen/words.length*100+'%');
  el('home-meter').style.setProperty('--known',memory.mastered/words.length*100+'%');
  el('due-count').textContent=memory.due;
  el('due-count').hidden=!memory.due;
  setAction('home-daily',reviewing()?'继续复习':'每日复习');
  el('stage-info').textContent=describe(at);
  el('play').setAttribute('aria-label',describe(at));
  document.title='Artikel thrower · 主界面';
  savedNote(s);
  switchView();
}
function openProfile(){
  showPanel('account','个人资料');
  renderAccount({
    nickname:player.name,total:player.total,
    onRename(name){
      const saved=player.rename(name);
      showHome();
      if(!saved)notify('昵称仅本次有效，浏览器未允许保存。');
    },
    onAvatar:views.static?null:()=>{
      if(!home)return;
      panel.close();
      modal='';
      outfit(true);
    }
  });
}
function outfit(open){
  if(throwing||panel.open||!views||views.static)return;
  interrupt();
  wardrobe=open;
  switchView();
  if(!open){
    // Reopen the same profile form so a nickname draft survives a trip to the closet.
    if(home)showPanel('account','个人资料');
    (home?el('home-avatar'):el('wardrobe')).focus({preventScroll:true});
    autoNext();
  }
  if(el('bar').getBoundingClientRect().top<0)window.scrollTo(0,0);
}

function enterStage(index,replay=false){
  if(throwing||!stages[index])return;
  interrupt();
  if(panel.open)panel.close();
  modal='';
  at=index;
  progress=saves[index];
  stage=stages[index];
  home=false;
  switchView();
  player.remember(index);
  showBackground(stage);
  el('stage-info').textContent=describe(index);
  el('play').setAttribute('aria-label',describe(index));
  document.title='Artikel thrower · '+describe(index);
  let s=progress.read();
  if(s.phase==='idle'||(replay&&s.phase==='done'))progress.start('level');
  if(s.phase==='feedback'&&!s.feedback.hit)progress.advance();
  s=progress.read();
  if(s.phase==='done')finish(s);
  else {paint(s);autoNext()}
}
function bindInput(){
  const isDragging=bindChoices({bins,choose,active,grip:el('item-drag')});
  el('item-drag').addEventListener('pointerdown',()=>audio.unlock());
  const menu=buildMenu(()=>saves,()=>at,showPanel,i=>enterStage(i,true));
  el('go-home').onclick=showHome;
  el('home-start').onclick=()=>enterStage(at,true);
  el('home-levels').onclick=el('levels').onclick=menu;
  el('home-library').onclick=openLibrary;
  el('home-daily').onclick=openDaily;
  el('home-player').onclick=openProfile;
  el('continue').onclick=()=>{
    if(stage===daily)return player.memory.summary().due?openDaily():showHome();
    if(at+1<stages.length)enterStage(at+1,true);
    else menu();
  };
  document.addEventListener('keydown',e=>{
    if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||!views||panel.open||el('head-full').open)return;
    if(e.key==='Escape'){
      if(wardrobe)outfit(false);
      else if(active())openSettings();
      return;
    }
    if(!active()||isDragging())return;
    if(/^[123]$/.test(e.key)){
      e.preventDefault();
      choose(Number(e.key)-1);
    }else if(e.key===' '&&!el('next').hidden&&!e.target.closest('button')){
      e.preventDefault();next();
    }
  });
  el('next').onclick=next;
  el('hear').onclick=()=>{
    const s=progress.read();
    if(active()&&s.feedback)readWord(s.word);
  };
  el('wardrobe').onclick=()=>outfit(true);
  el('back').onclick=el('apply').onclick=()=>outfit(false);
  el('open-cards').onclick=el('list-cards').onclick=()=>home||stage===daily?openLibrary():album();
  el('restart').onclick=()=>start('level');
  el('review').onclick=()=>{
    const s=progress.read();
    if(s.phase!=='done'&&s.records.length)showPanel('confirm','结束本局并复习？');
    else start('review');
  };
  el('cancel-review').onclick=album;
  el('confirm-review').onclick=()=>start('review');
  el('dismiss-help').onclick=el('close').onclick=closePanel;
  panel.oncancel=e=>{e.preventDefault();closePanel()};
  panel.onclick=e=>{
    const rect=panel.getBoundingClientRect();
    if(e.target===panel&&(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom))closePanel();
  };
  function openSettings(){
    syncOptions();
    showPanel('settings','设置与玩法');
  }
  el('open-options').onclick=openSettings;
  el('quick-sound').onclick=()=>{
    setFlag('sound-fx',!flags['sound-fx']);
    if(flags['sound-fx'])audio.enter();
  };
  for(const name of Object.keys(flags)){
    el(name).onchange=e=>{
      setFlag(name,e.target.checked);
      if(name==='sound-fx'&&flags[name])audio.enter();
    };
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){interrupt()}
    else if(home&&!wardrobe&&!panel.open)renderHome();
    else autoNext();
  });
  let day=calendarDay();
  setInterval(()=>{
    if(day===calendarDay())return;
    day=calendarDay();
    if(home&&!wardrobe&&!panel.open)renderHome();
  },60000);
}

async function boot(){
  for(const b of document.querySelectorAll('.tools button'))b.disabled=true;
  syncOptions();
  showBackground(stage);
  // Canvas word cards cache their glyphs when the texture is created.
  [views]=await Promise.all([makeViews(player.avatarKey),document.fonts.ready]);
  bindInput();
  el('status').hidden=true;
  for(const b of document.querySelectorAll('.tools button'))b.disabled=false;
  showHome();
}
boot().catch(error=>{
  console.error(error);
  el('status').hidden=false;
  el('status').textContent='本关加载失败，请重新打开完整的游戏文件。';
});
