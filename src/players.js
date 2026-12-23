import course from './course.cjs';
import {createMemory} from './learning.js';
import {createProgress} from './progress.js';

const profileKey='wortwurf.profile.v1';

// The former offline edition could have more than one local save. Continue
// its selected slot in place, leaving all other browser data untouched.
function legacyProfile(){
  const old=JSON.parse(localStorage.getItem('wortwurf.players.v1'));
  if(!Array.isArray(old?.players))return;
  const entry=old.players.find(p=>p?.id===old.selected)??old.players.find(p=>p?.id==='primary');
  if(typeof entry?.name==='string')return {name:entry.name,slot:entry.id};
}

export function createPlayer(stages){
  let stored=true,profile;
  try{
    profile=JSON.parse(localStorage.getItem(profileKey));
    if(!profile){
      profile=legacyProfile();
      if(profile)localStorage.setItem(profileKey,JSON.stringify(profile));
    }
  }catch{stored=false}
  const slot=typeof profile?.slot==='string'&&/^p[0-9a-z]+$/.test(profile.slot)?profile.slot:'primary';
  const key=base=>slot==='primary'?base:base+'.player.'+slot;
  const stageKey=key('wortwurf.stage.v1'),memoryKey=key('wortwurf.memory.v1');
  function put(key,text){
    try{localStorage.setItem(key,text);return true}
    catch{stored=false;return false}
  }
  let at=0,data;
  try{
    const current=localStorage.getItem(stageKey);
    at=Math.max(0,stages.findIndex(stage=>stage.id===current));
    data=JSON.parse(localStorage.getItem(memoryKey));
  }catch{stored=false}
  const memory=createMemory(data?.cards?data:{},snapshot=>put(memoryKey,JSON.stringify(snapshot)));
  const saves=stages.map((s,i)=>createProgress(s.words,
    key(i?'wortwurf.stage.'+s.id+'.v1':'wortwurf.supermarket.v1'),{kind:s.kind,memory}));
  const daily=createProgress(course.daily.words,key('wortwurf.daily.v1'),{kind:'daily',memory});
  const player={
    name:typeof profile?.name==='string'&&profile.name?profile.name:'玩家',
    at,saves,daily,memory,avatarKey:key('wortwurf.avatar.v1'),
    get saved(){return stored},
    get total(){return saves.reduce((sum,s)=>sum+s.totals().points,daily.totals().points)},
    rename(name){
      player.name=name;
      return put(profileKey,JSON.stringify({name,slot}));
    },
    remember(index){
      player.at=index;
      put(stageKey,stages[index].id);
    }
  };
  return player;
}
