import {words,lessonOf,stages} from './levels.js';
import {calendarDay} from './learning.js';

// Expose three mutually exclusive states while leaving the review schedule intact.
const states={new:'未学习',learning:'学习中',mastered:'已掌握'};
const stateOf=tier=>tier===0?'new':tier<4?'learning':'mastered';
export const statusLabel=tier=>states[stateOf(tier)];

const el=id=>document.getElementById(id);
function tag(name,value,css){
  const n=document.createElement(name);
  if(value!==undefined)n.textContent=value;
  if(css)n.className=css;
  return n;
}
function action(text,run,css){
  const b=tag('button',text,css);
  b.type='button';
  b.onclick=run;
  return b;
}
function label(day,today){
  if(!Number.isFinite(day))return '暂无安排';
  if(day<=today)return '今天复习';
  if(day===today+1)return '明天复习';
  const d=new Date(day*86400000);
  return (d.getUTCMonth()+1)+' 月 '+d.getUTCDate()+' 日复习';
}
function picker(text,choices){
  const select=tag('select');
  select.setAttribute('aria-label',text);
  for(const [key,value] of choices)select.add(new Option(value,key));
  return select;
}
const schedule='首次答对后，按第 1、3、7、14、30 天复习。错过日期会顺延，答错后次日再练。补投和跟练只计积分。';

export function reviewPlan(memory,showPanel,openBook,play){
  const area=el('review-plan'), today=calendarDay();
  const stats=memory.summary(today);
  const title=!stats.seen?'先来学一组新词':'今天的复习已完成';
  const heading=tag('h3',title);
  const next=tag('p',Number.isFinite(stats.next)?'下次安排 · '+label(stats.next,today):'完成新词练习后，这里会自动安排复习。');
  if(stats.seen&&!Number.isFinite(stats.next))next.textContent='所有已学词都已通过长期复习。';
  const preview=tag('div',undefined,'upcoming');
  const list=words.map(w=>memory.info(w.id)).filter(i=>Number.isFinite(i.due));
  for(const day of [...new Set(list.map(i=>i.due))].sort((a,b)=>a-b).slice(0,4)){
    const row=tag('div');
    row.append(tag('span',label(day,today)),tag('b',list.filter(i=>i.due===day).length+' 词'));
    preview.append(row);
  }
  area.replaceChildren(heading,next,preview,tag('p',schedule),action('继续学习',play,'primary'),action('我的词库',openBook));
  showPanel('review-plan','每日复习');
}

export function library({memory,showPanel,audio,daily,resume,go}){
  const root=el('library'),today=calendarDay();
  const stats=memory.summary(today);
  const entries=words.map(word=>({word,s:lessonOf.get(word.id),...memory.info(word.id)}));
  const top=tag('div',undefined,'book-top');
  const brief=tag('div');
  brief.append(tag('strong',stats.seen+' / '+words.length),tag('span','已学 · 掌握 '+stats.mastered+' 词'));
  top.append(brief,action(resume?'继续复习':'每日复习 · '+stats.due,daily,'primary'));
  const details=tag('details',undefined,'book-guide');
  details.append(tag('summary','学习状态与复习安排'),
    tag('p','没练过的词归入「未学习」。练过的词先进入「学习中」，通过第 7 天的复习后归入「已掌握」。已掌握的词答错后会回到「学习中」。'),
    tag('p',schedule));
  const search=tag('input');
  search.type='search';
  search.placeholder='搜索德语名词、中文或场景';
  search.setAttribute('aria-label',search.placeholder);
  const filters=tag('div',undefined,'book-filters');
  const level=picker('语言等级',[['','全部等级'],...Array.from(new Set(stages.map(s=>s.level)),v=>[v,v])]);
  const status=picker('掌握程度',[['','全部状态'],...Object.entries(states)]);
  const sort=picker('排序方式',[['course','按关卡'],['miss','常错优先'],['rate','正确率低'],['due','即将到期']]);
  const scene=picker('生活场景',[['','全部场景']]);
  filters.append(level,scene,status,sort);
  const note=tag('output'),list=tag('div',undefined,'book-list');
  const more=action('显示更多',()=>appendPage(),'more-words');
  root.replaceChildren(top,details,search,filters,note,list,more);
  let rows=[],shown=0;
  function card({word:w,s,count,wrong,rate,tier,due}){
    const detail=tag('details'),head=tag('summary');
    const text=tag('div'),term=tag('b',w.article+' '+w.word);
    term.lang='de';
    text.append(term,tag('small',w.zh+' · '+s.level+' '+s.name));
    const mark=tag('div',undefined,'book-mark');
    mark.dataset.status=stateOf(tier);
    mark.append(tag('b',statusLabel(tier)),tag('small',count?'正确率 '+rate+'% · 错 '+wrong:'暂无记录'));
    head.append(text,mark);
    const example=tag('div',undefined,'book-example');
    const phrase=tag('b',w.example);
    phrase.lang='de';
    const when=tier?label(due,today):'还未练习';
    const actions=tag('div');
    actions.append(action(s.level+' · 第 '+(stages.indexOf(s)+1)+' 关 ›',()=>go(stages.indexOf(s))));
    if(audio.canSpeak())actions.append(action('朗读',()=>audio.speak(w.article+' '+w.word+'. '+w.example)));
    example.append(phrase,tag('p',w.meaning),tag('small','独立作答 '+count+' 次 · 答错 '+wrong+' 次 · '+when),actions);
    detail.append(head,example);
    return detail;
  }
  function appendPage(){
    const next=rows.slice(shown,shown+25);
    list.append(...next.map(card));
    shown+=next.length;
    more.hidden=shown>=rows.length;
    more.textContent='再看 '+Math.min(rows.length-shown,25)+' 个词';
    note.textContent=rows.length?'共 '+rows.length+' 个词 · 点开查看例句与复习安排':'没有符合条件的词';
  }
  function render(){
    const q=search.value.trim().toLowerCase(),f=status.value;
    const section=entries.filter(({s})=>(!level.value||s.level===level.value)&&(!scene.value||s.name===scene.value));
    brief.replaceChildren(tag('strong',section.filter(e=>e.tier).length+' / '+section.length),
      tag('span','已学 · 掌握 '+section.filter(e=>e.tier>=4).length+' 词'));
    rows=section.filter(item=>{
      const {word:w,s,tier}=item;
      if(f&&stateOf(tier)!==f)return false;
      return !q||[w.article,w.word,w.zh,s.name,s.title].join(' ').toLowerCase().includes(q);
    });
    if(sort.value==='miss')rows.sort((a,b)=>b.wrong-a.wrong);
    if(sort.value==='rate')rows.sort((a,b)=>(a.rate??101)-(b.rate??101));
    if(sort.value==='due')rows.sort((a,b)=>a.due-b.due);
    list.replaceChildren();
    shown=0;appendPage();
  }
  function setScenes(){
    const available=new Set(stages.filter(s=>!level.value||s.level===level.value).map(s=>s.name));
    scene.replaceChildren(new Option('全部场景',''),...Array.from(available,name=>new Option(name,name)));
    render();
  }
  search.oninput=scene.onchange=status.onchange=sort.onchange=render;
  level.onchange=setScenes;
  setScenes();
  showPanel('library','我的词库');
}
