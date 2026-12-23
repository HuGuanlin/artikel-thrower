// Each round and its recall queue share one atomic local snapshot.
// Only IDs are stored. Text, pronunciation and examples come from today's word list.

import {calendarDay,selectWords} from './learning.js';
const articles=['der','das','die'];
const gap=3, maxRecalls=3;


function shuffled(ids,previous){
  const order=ids.slice();
  if(!previous.length) return order;
  for(let i=order.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [order[i],order[j]]=[order[j],order[i]];
  }
  if(order.length>1&&order.every((id,i)=>id===previous[i])) order.push(order.shift());
  return order;
}

export function createProgress(words,storageKey='wortwurf.supermarket.v1',{kind='lesson',memory,storage}={}){
  const vocabulary=new Map(words.map(word=>[word.id,word]));
  const ids=[...vocabulary.keys()];
  const wordFor=id=>vocabulary.get(id);
  const known=id=>vocabulary.has(id);
  const profile={
    previous:[], collected:[], queue:[], bestHits:0,
    stats:{rounds:0,answered:0,hits:0,reviewed:0,recalled:0,corrections:0},
    round:null,
  };
  let saved=true;

  function restoreRound(r){
    if(!r||!['level','review'].includes(r.mode)||!['ask','feedback','fix','done'].includes(r.phase)) return;
    if(!Array.isArray(r.order)||!r.order.length||r.order.length>10||!r.order.every(known)||new Set(r.order).size!==r.order.length) return;
    if(r.mode==='review'?kind!=='lesson':kind!=='daily'&&r.order.length!==10)return;
    if(!Number.isInteger(r.at)||r.at<0||r.at>r.order.length) return;
    if(r.extra!==null&&(!known(r.extra)||r.mode!=='level'||kind!=='lesson'||r.extra!==r.order[r.at-gap-1])) return;
    if((r.phase==='done')!==(r.at===r.order.length&&r.extra===null)) return;
    for(const entries of [r.main,r.checks]){
      if(!Array.isArray(entries)||!entries.every(e=>known(e?.id)&&typeof e.hit==='boolean'&&Number.isInteger(e.pick)&&articles[e.pick])) return;
    }
    const answered=r.phase==='feedback'||r.phase==='fix';
    const primary=r.mode==='review'?r.checks:r.main;
    if(primary.length!==r.at+Number(answered&&r.extra===null)||!primary.every((e,i)=>e.id===r.order[i]))return;
    if(r.mode==='review'?r.main.length:r.checks.length>maxRecalls)return;
    if(answered){
      if(typeof r.feedback?.hit!=='boolean'||!Number.isInteger(r.feedback.pick)||!articles[r.feedback.pick])return;
      if(r.phase==='fix'&&r.feedback.hit)return;
    }else if(r.feedback!=null)return;
    if(!Number.isSafeInteger(r.corrections)||r.corrections<0)r.corrections=0;
    profile.round=r;
  }
  try{
    const data=JSON.parse((storage??localStorage).getItem(storageKey));
    if(data){
      for(const field of ['previous','collected']){
        if(Array.isArray(data[field])) profile[field]=[...new Set(data[field].filter(known))];
      }
      if(Array.isArray(data.queue)){
        for(const entry of data.queue){
          if(!known(entry?.id)||!Number.isInteger(entry.due)||!Number.isInteger(entry.step)) continue;
          if(!profile.queue.some(q=>q.id===entry.id)) profile.queue.push(entry);
        }
      }
      // Earlier builds saved the best round as 100 points per first hit.
      // This personal record is separate from the lifetime counters.
      const best=data.bestHits??(data.high/100);
      if(Number.isInteger(best)&&best>=0&&best<=ids.length)profile.bestHits=best;
      for(const key of Object.keys(profile.stats)){
        const n=data.stats?.[key];
        if(Number.isSafeInteger(n)&&n>=0) profile.stats[key]=n;
      }
      restoreRound(data.round);
      if(kind==='lesson')memory?.seed(profile);
    }
  }catch{saved=false}

  function save(){
    try{
      (storage??localStorage).setItem(storageKey,JSON.stringify(profile));
      saved=true;
    }catch{saved=false}
  }

  function pending(){
    return profile.queue.slice().sort((a,b)=>a.due-b.due);
  }

  function schedule(id,hit,day){
    // Local mistake cards are for optional practice. All dated review
    // sessions use the shared vocabulary history, including correct words.
    if(kind!=='lesson')return;
    profile.queue=profile.queue.filter(q=>q.id!==id);
    if(!hit)profile.queue.push({id,due:day+1,step:0});
  }

  function start(mode='level',requested=null,day=calendarDay()){
    if(!['level','review'].includes(mode)) return false;
    const active=profile.round;
    if(active&&active.phase!=='done'&&(mode==='level'||active.mode==='review'))return false;
    const available=mode==='review'?pending().map(q=>q.id):ids;
    if(mode==='review'&&kind!=='lesson')return false;
    const order=requested??(mode==='review'?available:kind==='lesson'?shuffled(ids,profile.previous):
      selectWords({words,kind},memory,day));
    const size=mode==='review'?available.length:kind==='daily'?order?.length:10;
    if(!Array.isArray(order)||!order.length||order.length>10||order.length!==size||
      new Set(order).size!==order.length||!order.every(id=>available.includes(id)))return false;
    // A resumed order is never redrawn, even when the calendar day changes.
    if(kind==='daily'&&order.some(id=>!(memory.info(id).due<=day)))return false;
    if(kind==='mix'||kind==='exam'){
      const units=new Set(order.map(id=>Math.floor(ids.indexOf(id)/10)));
      if(units.size!==Math.ceil(ids.length/10))return false;
    }
    if(kind==='weak'){
      const mistakes=ids.filter(id=>memory.info(id).wrong>0);
      if(order.filter(id=>mistakes.includes(id)).length<Math.min(mistakes.length,10))return false;
    }
    if(mode==='level') profile.previous=order.slice();
    profile.round={
      mode,phase:'ask',order,at:0,extra:null,
      main:[],checks:[],corrections:0,feedback:null,
    };
    save();
    return true;
  }

  // These counters share the saved answer's snapshot. Reopening the game,
  // rendering the score or finishing the round cannot award it a second time.
  function totals(){
    const {hits,recalled,corrections,rounds}=profile.stats;
    return {points:hits+recalled+corrections,rounds,saved};
  }

  function read(){
    const r=profile.round;
    const queue=pending(), day=calendarDay();
    const total=r?.order.length??0;
    const review=r?.mode==='review'||r?.extra!=null;
    const current=r&&r.phase!=='done' ? wordFor(r.extra??r.order[r.at]) : null;
    let hits=0,streak=0,best=0;
    for(const [i,entry] of (r?.main??[]).entries()){
      if(entry.hit){
        hits++;
        best=Math.max(best,++streak);
      }else streak=0;
      // A missed follow-up breaks the combo at the point it was inserted.
      // Correct follow-ups and retries give points but are not first hits.
      if(i>=gap&&r.checks.some(c=>!c.hit&&c.id===r.main[i-gap].id))streak=0;
    }
    const attempts=r?.mode==='review' ? r.checks : r?.main??[];
    const records=attempts.map(({id,hit,pick})=>({word:wordFor(id),hit,pick}));
    const recalled=r?.checks.filter(e=>e.hit).length??0;
    const corrections=r?.corrections??0;
    return {
      mode:r?.mode??null,phase:r?.phase??'idle',word:current,
      index:r?Math.min(total,r.at+(r.extra===null?1:0)):0,total,review,
      score:hits+recalled+corrections,hits,streak,best,
      reviewed:r?.checks.length??0,recalled,corrections,
      wrong:records.filter(e=>!e.hit).map(e=>e.word),records,
      pending:queue.map(q=>wordFor(q.id)),due:queue.filter(q=>q.due<=day).map(q=>wordFor(q.id)),
      collected:profile.collected.map(wordFor),bestHits:profile.bestHits,rounds:profile.stats.rounds,saved,
      feedback:r?.feedback?{...r.feedback}:null,
    };
  }

  function answer(pick,day=calendarDay()){
    const r=profile.round;
    if(!r||!['ask','fix'].includes(r.phase)||!Number.isInteger(pick)||pick<0||pick>=articles.length) return false;
    const id=r.extra??r.order[r.at];
    const fix=r.phase==='fix';
    const hit=articles[pick]===wordFor(id).article;
    if(fix&&!hit) return false;
    if(fix){
      // Only a player-submitted, correct retry reaches this branch. Skipping
      // a missed word in fast mode calls advance() without an answer.
      r.corrections++;
      profile.stats.corrections++;
    }else{
      const entry={id,hit,pick};
      if(r.extra===null)memory?.observe(id,hit,day);
      if(r.mode==='review'||r.extra!==null){
        r.checks.push(entry);
        profile.stats.reviewed++;
        if(hit) profile.stats.recalled++;
        // A same-round recall never cancels tomorrow's independent review.
        if(r.mode==='review')schedule(id,hit,day);
      }else{
        r.main.push(entry);
        profile.stats.answered++;
        if(hit) profile.stats.hits++;
        schedule(id,hit,day);
      }
      if(hit&&!profile.collected.includes(id)) profile.collected.push(id);
    }
    r.phase='feedback';
    r.feedback={hit,pick,fix};
    save();
    return true;
  }

  function advance(){
    const r=profile.round;
    if(!r||!['feedback','fix'].includes(r.phase)) return false;
    if(r.phase==='feedback'&&!r.feedback.hit){
      r.phase='fix';
      save();
      return true;
    }
    r.feedback=null;
    if(r.extra!==null){
      r.extra=null;
    }else{
      // Only a primary question advances this cursor. Check for an insertion
      // before closing the round, so an error on question 7 can return after 10.
      r.at++;
      const old=r.main[r.at-gap-1];
      if(kind==='lesson'&&r.mode==='level'&&old&&!old.hit&&r.checks.length<maxRecalls) r.extra=old.id;
    }
    if(r.at===r.order.length&&r.extra===null){
      r.phase='done';
      if(r.mode==='level'){
        profile.stats.rounds++;
        profile.bestHits=Math.max(profile.bestHits,r.main.filter(e=>e.hit).length);
      }
    }else r.phase='ask';
    save();
    return true;
  }

  return {start,read,totals,answer,advance};
}
