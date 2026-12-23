// Days are local calendar ordinals. Repeating an answer today cannot skip
// tomorrow's review.
export function calendarDay(now=new Date()){
  return Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000;
}
export const delays=[1,2,4,7,16,30];
const tier=[1,2,3,3,4,4,5];

export function createMemory(data={},persist=()=>{}){
  if(!data.cards||typeof data.cards!=='object'||Array.isArray(data.cards))data.cards={};
  const cards=data.cards;
  // An interrupted migration or a damaged local entry must not make every
  // other card (or the home screen) unreadable.
  for(const id in cards){
    const c=cards[id];
    if(!Number.isInteger(c?.step)||c.step<0||c.step>=tier.length||
      !Number.isSafeInteger(c.n)||c.n<0||!Number.isSafeInteger(c.w)||c.w<0||c.w>c.n||
      (c.step===6?c.due!==null:!Number.isSafeInteger(c.due)))delete cards[id];
  }
  function info(id){
    const c=cards[id];
    const count=c?.n??0,wrong=c?.w??0;
    return {tier:c?tier[c.step]:0,count,wrong,rate:count?Math.round((count-wrong)*100/count):null,
      due:c?.due??Infinity,last:c?.day??null};
  }
  function seed(profile,day=calendarDay()){
    // An old collection proves exposure only. Never invent attempt counts.
    for(const entry of profile?.queue??[]){
      if(entry?.id&&Number.isSafeInteger(entry.due)&&!cards[entry.id])cards[entry.id]={step:0,due:entry.due,n:0,w:0};
    }
    for(const id of profile?.collected??[]){
      if(!cards[id])cards[id]={step:1,due:day,n:0,w:0};
    }
  }
  function observe(id,hit,day=calendarDay()){
    const c=cards[id]??={step:0,n:0,w:0,due:day};
    c.n++;
    day=Math.max(c.day??day,day);
    if(!hit){
      c.w++;
      if(c.failed!==day)c.step=Math.max(0,Math.min(3,c.step-1));
      c.failed=day;
      c.due=day+1;
    }else if(c.failed!==day&&c.day!==day&&c.due!=null&&day>=c.due){
      c.step=Math.min(6,c.step+1);
      c.due=c.step===6?null:day+delays[c.step-1];
    }
    c.day=day;
    if(data.last!==day&&!(data.last>day)){
      data.streak=data.last===day-1?(data.streak??0)+1:1;
      data.last=day;
    }
    persist(data);
  }
  function summary(today=calendarDay()){
    let seen=0,mastered=0,due=0,next=Infinity;
    for(const c of Object.values(cards)){
      seen++;
      if(c.step>=4)mastered++;
      if(c.due!=null&&c.due<=today)due++;
      else if(c.due!=null)next=Math.min(next,c.due);
    }
    return {seen,mastered,due,next,streak:data.last>=today-1?data.streak:0};
  }
  return {seed,observe,info,summary};
}

function shuffle(items){
  for(let i=items.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [items[i],items[j]]=[items[j],items[i]];
  }
  return items;
}

// Select questions once per round and save that order for exact resume.
export function selectWords(stage,memory,day=calendarDay()){
  const pool=shuffle(stage.words.map((word,i)=>({id:word.id,unit:Math.floor(i/10),...memory.info(word.id)})));
  const risk=c=> (c.due<=day?30+Math.min(14,day-c.due):0)+
    (c.count?40*c.wrong/c.count:0)+(5-c.tier)*3+Math.min(10,c.wrong);
  if(stage.kind==='daily'){
    return pool.filter(c=>c.due<=day).sort((a,b)=>risk(b)-risk(a)).slice(0,10).map(c=>c.id);
  }
  if(stage.kind==='weak'){
    // Prefer actual mistakes, then less secure words if fewer than ten.
    pool.sort((a,b)=>Number(b.wrong>0)-Number(a.wrong>0)||risk(b)-risk(a));
  }else if(stage.kind==='mix'||stage.kind==='exam'){
    if(stage.kind==='exam')pool.sort((a,b)=>risk(b)-risk(a));
    const selected=new Set(pool.map(c=>c.unit));
    const picks=Array.from(selected,unit=>pool.find(c=>c.unit===unit));
    for(const c of pool)if(picks.length<10&&!picks.includes(c))picks.push(c);
    return shuffle(picks).map(c=>c.id);
  }
  return shuffle(pool.slice(0,10)).map(c=>c.id);
}
