import {test} from 'node:test';
import assert from 'node:assert/strict';
import course from '../src/course.cjs';
import {createPlayer} from '../src/players.js';
import {calendarDay} from '../src/learning.js';

const {stages}=course;
const open=()=>createPlayer(stages);
const answer=session=>session.answer(['der','das','die'].indexOf(session.read().word.article));
function storage(t,initial={},blocked=false){
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const values=new Map(Object.entries(initial));
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem(key){
      if(blocked)throw Error('Storage disabled');
      return values.get(key)??null;
    },
    setItem(key,value){
      if(blocked)throw Error('Storage disabled');
      values.set(key,String(value));
    }
  }});
  t.after(()=>previous?Object.defineProperty(globalThis,'localStorage',previous):delete globalThis.localStorage);
  return values;
}

test('one local profile keeps its name, active stage, answer and score between loads',t=>{
  const values=storage(t);
  let player=open();
  assert.equal(player.name,'玩家');
  assert.equal(player.at,0);
  assert.equal(player.total,0);
  assert.ok(player.rename('练习者 01'));
  player.remember(1);
  let session=player.saves[1];
  assert.ok(session.start());
  assert.ok(answer(session));
  assert.equal(player.total,1);
  const first=session.read().word.id;
  player=open();
  assert.equal(player.name,'练习者 01');
  assert.equal(player.at,1);
  session=player.saves[player.at];
  assert.equal(session.read().phase,'feedback');
  assert.equal(session.read().word.id,first);
  assert.equal(answer(session),false);
  assert.equal(player.total,1);
  assert.ok(session.advance());
  assert.ok(player.rename('新昵称'));
  player=open();
  assert.equal(player.name,'新昵称');
  assert.equal(player.total,1);
  assert.equal(player.memory.info(first).count,1);
  assert.equal(player.saves[1].read().index,2);
  assert.equal(player.saves[1].read().word.id,stages[1].words[1].id);
  assert.equal(values.has('wortwurf.players.v1'),false);
  values.clear();
  player=open();
  assert.equal(player.name,'玩家');
  assert.equal(player.total,0);
  assert.equal(player.memory.summary().seen,0);
});

test('reviewing a due word awards one point and leaves the unfinished lesson intact',t=>{
  storage(t);
  const day=calendarDay(),old=day-1;
  const player=open(),lesson=player.saves[0];
  assert.ok(lesson.start('level',null,old));
  assert.ok(lesson.answer(0,old)); // der Apfel
  assert.ok(lesson.advance());
  const next=lesson.read().word.id;
  const resumed=open();
  assert.equal(resumed.memory.summary(day).due,1);
  assert.ok(resumed.daily.start('level',null,day));
  assert.equal(resumed.daily.read().word.id,stages[0].words[0].id);
  assert.ok(resumed.daily.answer(0,day));
  assert.ok(resumed.daily.advance());
  const done=open();
  assert.equal(done.total,2);
  assert.equal(done.memory.summary(day).due,0);
  assert.equal(done.memory.summary(day).next,day+2);
  assert.equal(done.saves[0].read().word.id,next);
  assert.equal(done.daily.start('level',null,day),false);
  assert.equal(open().total,2);
});

test('an existing offline save keeps its active nickname, outfit key and points on migration',t=>{
  const old=JSON.stringify({selected:'p17',players:[{id:'primary',name:'初始昵称'},{id:'p17',name:'原昵称'}]});
  const other=JSON.stringify({stats:{hits:40}});
  const values=storage(t,{
    'wortwurf.players.v1':old,'wortwurf.supermarket.v1':other,
    'wortwurf.supermarket.v1.player.p17':JSON.stringify({stats:{hits:7,corrections:1}}),
    'wortwurf.stage.v1.player.p17':stages[3].id
  });
  const player=open();
  assert.equal(player.name,'原昵称');
  assert.equal(player.total,8);
  assert.equal(player.at,3);
  assert.equal(player.avatarKey,'wortwurf.avatar.v1.player.p17');
  assert.ok(player.rename('本机昵称'));
  assert.equal(open().name,'本机昵称');
  assert.equal(open().total,8);
  assert.equal(values.get('wortwurf.players.v1'),old);
  assert.equal(values.get('wortwurf.supermarket.v1'),other);
});

test('storage denial allows play in memory and reports unsaved changes',t=>{
  storage(t,{},true);
  const player=open();
  assert.equal(player.saved,false);
  assert.equal(player.rename('临时昵称'),false);
  assert.equal(player.name,'临时昵称');
  const session=player.saves[0];
  assert.ok(session.start());
  assert.ok(answer(session));
  assert.ok(session.advance());
  assert.equal(player.total,1);
  assert.equal(session.read().saved,false);
  assert.equal(open().total,0);
});
