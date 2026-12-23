// Run with Node 22.15+ (or 24+): node --test tests/learning.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import course from '../src/course.cjs';
import {calendarDay,createMemory,selectWords} from '../src/learning.js';
import {createProgress} from '../src/progress.js';

const {stages,lessons,words,daily}=course;
const today=calendarDay(),first=lessons[0],articles=['der','das','die'];
const pick=(word,right=true)=>(articles.indexOf(word.article)+(right?0:1))%3;
const ids=items=>items.map(w=>w.id);
const copy=value=>JSON.parse(JSON.stringify(value));
function randomSeed(t,seed=173){
  t.mock.method(Math,'random',()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296));
}
function client(initial={}){
  const state=copy(initial);
  state.rounds??={};
  const memory=createMemory(state.learning??={});
  const storage={
    getItem(id){return JSON.stringify(state.rounds[id]??null)},
    setItem(id,text){state.rounds[id]=JSON.parse(text)}
  };
  const open=({words,id,kind})=>createProgress(words,id,{storage,kind,memory});
  const total=()=>[...stages,daily].filter(s=>state.rounds[s.id])
    .reduce((sum,s)=>sum+open(s).totals().points,0);
  return {state,memory,open,total};
}
function answer(s,right=true,day=today){
  const before=s.read(),bin=pick(before.word,right);
  assert.ok(s.answer(bin,day));
  const after=s.read();
  assert.equal(after.phase,'feedback');
  assert.deepEqual(after.feedback,{hit:right,pick:bin,fix:before.phase==='fix'});
  assert.equal(s.answer(bin,day),false);
  assert.ok(s.advance());
  if(!right)assert.equal(s.read().phase,'fix');
}
function finishPerfect(s,day=today){
  for(let i=0;i<10&&s.read().phase==='ask';i++)answer(s,true,day);
  assert.equal(s.read().phase,'done');
}

test('all lessons and challenges have unique keys, complete chapter pools and valid articles',()=>{
  assert.equal(stages.length,360);
  assert.equal(new Set(ids(stages)).size,360);
  assert.equal(lessons.length,252);
  assert.equal(words.length,2520);
  assert.equal(new Set(ids(words)).size,2520);
  assert.ok(words.every(w=>articles.includes(w.article)));
  assert.deepEqual(ids(daily.words),ids(words));
  for(let i=0;i<stages.length;i+=10){
    const chapter=stages.slice(i,i+10);
    assert.deepEqual(chapter.map(s=>s.kind),[...Array(7).fill('lesson'),'mix','weak','exam']);
    assert.ok(chapter.every(s=>s.level===chapter[0].level&&s.scene===chapter[0].scene));
    const units=chapter.slice(0,7);
    assert.ok(units.every(s=>s.words.length===10));
    const all=units.flatMap(s=>s.words);
    for(const challenge of chapter.slice(7))assert.deepEqual(challenge.words,all);
  }
});

test('360 perfect rounds in 36 chapters retain 3,600 points after reopening local saves',t=>{
  randomSeed(t);
  const c=client();
  for(const stage of stages){
    const s=c.open(stage);
    assert.ok(s.start());
    const order=c.state.rounds[stage.id].round.order;
    assert.equal(new Set(order).size,10);
    assert.equal(s.read().total,10);
    if(stage.kind==='lesson')assert.deepEqual(order,ids(stage.words));
    if(['mix','exam'].includes(stage.kind)){
      assert.equal(new Set(order.map(id=>Math.floor(ids(stage.words).indexOf(id)/10))).size,7);
    }
    finishPerfect(s);
    assert.equal(s.read().bestHits,10);
    assert.equal(s.read().best,10);
    assert.equal(s.totals().points,10);
    assert.equal(s.totals().rounds,1);
    assert.equal(s.advance(),false);
    assert.equal(s.answer(0),false);
  }
  assert.equal(c.memory.summary(today).seen,2520);
  assert.equal(c.memory.summary(today+1).due,2520);
  assert.equal(c.memory.summary(today).due,0);
  assert.equal(c.total(),3600);
});

test('all 252 lessons: gap of three primary questions, cap of three, late mistakes, skips and retries',t=>{
  randomSeed(t);
  for(const stage of lessons){
    const c=client(),s=c.open(stage);
    assert.ok(s.start());
    const order=ids(stage.words),checks=[];
    let main=0;
    for(let turn=0;turn<13;turn++){
      const {word,review,index}=s.read();
      if(review){
        checks.push([main,word.id]);
      }else{
        assert.equal(word.id,order[main++]);
        assert.equal(index,main);
      }
      answer(s,false);
      assert.equal(s.answer(pick(word,false)),false);
      if(review)assert.ok(s.advance());else answer(s);
    }
    assert.deepEqual(checks,[[4,order[0]],[5,order[1]],[6,order[2]]]);
    const done=s.read();
    assert.equal(done.phase,'done');
    assert.deepEqual(ids(done.pending),order);
    assert.deepEqual(ids(done.wrong),order);
    assert.equal(done.reviewed,3);
    assert.equal(done.corrections,10);
    assert.equal(done.score,10);
    for(const id of order){
      assert.equal(c.memory.info(id).count,1);
      assert.equal(c.memory.info(id).rate,0);
      assert.equal(c.memory.info(id).due,today+1);
    }
    assert.equal(c.total(),10);
    assert.ok(s.start('review'));
    finishPerfect(s);
    assert.equal(s.read().pending.length,0);
    assert.equal(s.totals().rounds,1);
    assert.equal(s.read().bestHits,0);
    assert.equal(c.memory.summary(today+1).due,10);
    assert.ok(s.start());
    assert.notDeepEqual(c.state.rounds[stage.id].round.order,order);
    finishPerfect(s);
    assert.equal(s.read().bestHits,10);
    assert.equal(s.totals().rounds,2);
    assert.equal(c.total(),30);
  }
});

test('mistake on #7 returns after #10 and interrupted feedback/fix/recall resumes exactly',()=>{
  const c=client();
  let s=c.open(first);
  function resume(){
    const before=s.read();
    s=c.open(first);
    assert.deepEqual(s.read(),before);
  }
  assert.ok(s.start());
  for(let i=1;i<=10;i++){
    resume();
    const hit=i!==7&&i!==10;
    assert.ok(s.answer(pick(s.read().word,hit)));
    resume();
    assert.ok(s.advance());
    if(!hit){
      resume();
      if(i===7)answer(s);else assert.ok(s.advance());
    }
  }
  resume();
  assert.equal(s.read().word.id,first.words[6].id);
  assert.equal(s.read().review,true);
  answer(s);
  resume();
  assert.equal(s.read().phase,'done');
  assert.deepEqual(ids(s.read().pending),[first.words[6].id,first.words[9].id]);
  assert.equal(s.read().score,10);
  assert.equal(s.read().bestHits,8);
  assert.equal(c.memory.info(first.words[6].id).count,1);
  assert.equal(c.total(),10);
});

test('weak and exam pools prioritize actual mistakes across all 36 chapters',t=>{
  randomSeed(t);
  for(const weak of stages.filter(s=>s.kind==='weak')){
    const memory=createMemory();
    const misses=weak.words.filter((_,i)=>i%10===4||i===0||i===1);
    for(const w of misses)memory.observe(w.id,false,today);
    const idsWeak=selectWords(weak,memory);
    const idsExam=selectWords({...weak,kind:'exam'},memory);
    for(const w of misses){
      assert.ok(idsWeak.includes(w.id));
      assert.ok(idsExam.includes(w.id));
    }
    assert.equal(new Set(idsWeak).size,10);
    assert.equal(new Set(idsExam).size,10);
  }
});

test('day 0/1/3/7/14/30, missed dates, same-day repeats, relapse and streaks',()=>{
  const data={},memory=createMemory(data);
  const id=first.words[0].id;
  for(const [day,tier,next] of [[0,2,1],[1,3,3],[3,3,7],[7,4,14],[14,4,30],[30,5,Infinity]]){
    memory.observe(id,true,today+day);
    memory.observe(id,true,today+day);
    assert.equal(memory.info(id).tier,tier);
    assert.equal(memory.info(id).due,today+next);
    assert.equal(memory.summary(today+day).mastered,Number(tier>=4));
  }
  memory.observe(id,false,today+31);
  memory.observe(id,false,today+31);
  memory.observe(id,true,today+31);
  assert.equal(memory.info(id).tier,3);
  assert.equal(memory.info(id).wrong,2);
  assert.equal(memory.info(id).due,today+32);
  assert.equal(memory.summary(today+31).streak,2);
  assert.equal(memory.summary(today+33).streak,0);
  memory.observe(id,true,today+39);
  assert.equal(memory.info(id).due,today+46);
  assert.equal(memory.summary(today+39).streak,1);
  memory.observe(id,true,today+40);
  assert.equal(memory.info(id).due,today+46);
  assert.equal(calendarDay(new Date(2028,2,1))-calendarDay(new Date(2028,1,28)),2);
});

test('daily groups have at most ten due words, strongest risk first, no same-day repeat',t=>{
  randomSeed(t);
  const initial={learning:{}},mem=createMemory(initial.learning);
  for(let i=0;i<22;i++)mem.observe(words[i].id,i!==21,today-1);
  mem.observe(words[22].id,true,today);
  const c=client(initial),s=c.open(daily);
  const unique=new Set();
  for(const count of [10,10,2]){
    assert.ok(s.start());
    assert.equal(s.read().total,count);
    if(!unique.size)assert.equal(s.read().word.id,words[21].id);
    for(let i=0;i<count;i++){
      const w=s.read().word;
      assert.ok(!unique.has(w.id));
      unique.add(w.id);
      answer(s,i!==0);
      if(!i)answer(s);
    }
    assert.equal(s.read().phase,'done');
  }
  assert.equal(s.start(),false);
  assert.equal(c.memory.summary(today).due,0);
  assert.equal(c.memory.summary(today+1).due,4);
  assert.equal(s.totals().points,22);
  assert.equal(c.total(),22);
});

test('a missed inserted recall breaks the displayed combo and does not change independent accuracy',()=>{
  const c=client(),s=c.open(first);
  assert.ok(s.start());
  answer(s,false);
  s.advance();
  for(let i=0;i<3;i++)answer(s);
  assert.equal(s.read().streak,3);
  assert.equal(s.read().review,true);
  answer(s,false);
  assert.equal(s.read().streak,0);
  answer(s);
  finishPerfect(s);
  assert.equal(s.read().best,6);
  assert.equal(c.memory.info(first.words[0].id).count,1);
  assert.equal(c.total(),10);
});

test('reject restarting an active game while still allowing an explicit switch to mistake practice',()=>{
  const c=client(),s=c.open(first);
  assert.ok(s.start());
  assert.equal(s.start(),false);
  answer(s,false);
  assert.equal(s.start(),false);
  assert.ok(s.start('review'));
  assert.equal(s.start('review'),false);
  assert.equal(s.start(),false);
  finishPerfect(s);
  assert.equal(c.total(),1);
});

test('invalid orders, missing chapter units and duplicate or out-of-range answers cannot earn points',()=>{
  const c=client(),s=c.open(first),order=ids(first.words);
  const correct=pick(first.words[0]);
  assert.equal(s.answer(correct),false);
  assert.equal(s.start('review'),false);
  for(const invalid of [order.slice(1),Array(10).fill(order[0]),['unknown',...order.slice(1)]]){
    assert.equal(s.start('level',invalid),false);
  }
  for(const index of [7,9])assert.equal(c.open(stages[index]).start('level',order),false);
  assert.ok(s.start());
  for(const invalid of [-1,3,'1',null,1.5])assert.equal(s.answer(invalid),false);
  assert.equal(c.total(),0);
  assert.ok(s.answer(correct));
  assert.equal(s.answer(correct),false);
  assert.equal(c.open(first).answer(correct),false);
  assert.equal(c.memory.info(order[0]).count,1);
  assert.equal(c.total(),1);
});

test('daily practice serves only due words and preserves a partial group across days',()=>{
  const c=client(),s=c.open(daily),pair=ids(first.words.slice(0,2));
  for(const id of pair)c.memory.observe(id,true,today);
  assert.equal(s.start('level',null,today),false);
  assert.equal(s.start('level',pair,today),false);
  assert.ok(s.start('level',pair,today+1));
  answer(s,true,today+1);
  const resumed=c.open(daily);
  assert.equal(resumed.read().word.id,pair[1]);
  assert.equal(resumed.read().index,2);
  assert.equal(resumed.start('level',null,today+2),false);
  answer(resumed,true,today+2);
  assert.equal(c.total(),2);
  assert.equal(c.memory.info(pair[0]).due,today+3);
  assert.equal(c.memory.info(pair[1]).due,today+4);
});

test('load legacy local saves without fabricating past responses, resume from actual local storage',t=>{
  const id=first.words[0].id,second=first.words[1].id;
  const data={high:800,collected:[second,second],queue:[{id,due:today,step:0}],
    stats:{rounds:2,hits:15,recalled:3,corrections:1}};
  let encoded=JSON.stringify(data);
  const before=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem(){return encoded},setItem(_,value){encoded=value}
  }});
  t.after(()=>before?Object.defineProperty(globalThis,'localStorage',before):delete globalThis.localStorage);
  const memory=createMemory();
  const restore=()=>createProgress(first.words,'qa',{memory});
  let s=restore();
  assert.equal(s.read().bestHits,8);
  assert.equal(memory.info(second).count,0);
  assert.equal(memory.info(second).rate,null);
  assert.equal(memory.info(id).tier,1);
  assert.equal(s.totals().points,19);
  assert.ok(s.start('review'));
  answer(s,false);
  s=restore();
  assert.equal(s.read().phase,'fix');
  answer(s);
  s=restore();
  assert.equal(s.totals().points,20);
  assert.equal(s.read().phase,'done');
  encoded='{bad JSON';
  assert.equal(restore().totals().saved,false);
  encoded=JSON.stringify({...data,round:{mode:'level',phase:'ask',order:[id],extra:null,at:0,main:[],checks:[]}});
  const damaged=restore();
  assert.equal(damaged.read().phase,'idle');
  assert.equal(damaged.totals().points,19);
});

test('malformed memory entry does not prevent displaying valid cards',()=>{
  const m=createMemory({cards:{known:{step:2,n:3,w:1,due:today},bad:null}});
  assert.equal(m.summary().seen,1);
  assert.equal(m.info('known').rate,67);
});

test('all 2,520 due cards are served exactly once over 252 batches, including saved restarts',t=>{
  randomSeed(t);
  const initial={learning:{}},mem=createMemory(initial.learning);
  for(const w of words)mem.observe(w.id,true,today-1);
  const c=client(initial),taken=new Set();
  for(let i=0;i<252;i++){
    const round=c.open(daily);
    assert.ok(round.start());
    for(let n=0;n<10;n++){
      const current=round.read().word;
      assert.ok(!taken.has(current.id));
      taken.add(current.id);
      answer(round);
    }
    assert.equal(round.totals().points,(i+1)*10);
  }
  assert.equal(taken.size,2520);
  assert.equal(c.open(daily).start(),false);
  assert.equal(c.memory.summary(today).next,today+2);
  assert.equal(c.total(),2520);
});

test('all 108 challenge rounds can resume, mix corrections and skips, with independent memory and no extras',t=>{
  randomSeed(t);
  const c=client();
  let rounds=0;
  for(const stage of stages.filter(s=>s.kind!=='lesson')){
    let s=c.open(stage);
    assert.ok(s.start());
    for(let i=0;i<10;i++){
      const {word,review}=s.read(),prior=c.memory.info(word.id).count;
      assert.equal(review,false);
      answer(s,i%3!==0);
      s=c.open(stage);
      if(i%3===0){
        if(i%2)answer(s);else assert.ok(s.advance());
      }
      assert.equal(c.memory.info(word.id).count,prior+1);
    }
    assert.equal(s.read().phase,'done');
    assert.equal(s.read().hits,6);
    assert.equal(s.read().score,8);
    assert.equal(s.read().pending.length,0);
    assert.equal(s.read().reviewed,0);
    assert.equal(s.start('review'),false);
    rounds++;
  }
  assert.equal(rounds,108);
  assert.equal(c.total(),864);
});

test('missed-day and cross-zone play use the calendar date of the player at the time of each action',()=>{
  const c=client(),s=c.open(first),old=today-4;
  assert.ok(s.start('level',null,old));
  finishPerfect(s,old);
  const review=c.open(daily);
  assert.ok(review.start('level',null,old+1));
  finishPerfect(review,old+1);
  assert.ok(review.start('level',null,today+1));
  finishPerfect(review,today+1);
  assert.equal(c.memory.info(first.words[0].id).due,today+5);
  assert.equal(c.total(),30);
});
