import assert from 'node:assert/strict';
import test from 'node:test';
import {createAudio} from '../src/audio.js';

function device(t,navigator){
  const original=Object.getOwnPropertyDescriptor(globalThis,'navigator');
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:navigator});
  t.after(()=>{
    if(original)Object.defineProperty(globalThis,'navigator',original);
    else delete globalThis.navigator;
  });
  return createAudio();
}

function recorder(t){
  const calls=[];
  const audio=device(t,{vibrate(pattern){calls.push(pattern);return true}});
  return {audio,calls};
}

test('every hit gives a single light pulse, including reviews and full combos',t=>{
  const {audio,calls}=recorder(t);
  for(let combo=0;combo<=10;combo++)audio.land(true,combo);
  assert.deepEqual(calls,Array(11).fill(12));
});

test('a miss gives two stronger pulses separated by a pause',t=>{
  const {audio,calls}=recorder(t);
  audio.land(false,0);
  assert.deepEqual(calls,[[30,55,30]]);
});

test('fast advancement keeps the second vibration intact',t=>{
  const {audio,calls}=recorder(t);
  audio.land(false,0);
  audio.stop({keepVibration:true});
  assert.deepEqual(calls,[[30,55,30]]);
  audio.stop();
  assert.deepEqual(calls,[[30,55,30],0]);
});

test('muting sound leaves haptics available and enabling sound cannot re-enable haptics',t=>{
  const {audio,calls}=recorder(t);
  audio.configure({sound:false});
  audio.land(true,3);
  audio.land(false,0);
  assert.deepEqual(calls,[12,[30,55,30]]);
  audio.configure({haptic:false});
  audio.configure({sound:true});
  audio.land(false,0);
  audio.land(true,10);
  assert.deepEqual(calls,[12,[30,55,30],0]);
});

test('stopping or switching off during a pattern cancels it once',t=>{
  const {audio,calls}=recorder(t);
  audio.land(false,0);
  audio.stop();
  audio.stop();
  audio.land(false,0);
  audio.configure({haptic:false});
  audio.stop();
  audio.configure({haptic:true});
  audio.land(true,5);
  assert.deepEqual(calls,[[30,55,30],0,[30,55,30],0,12]);
});

test('missing, declined or throwing vibration support does not interrupt gameplay',t=>{
  const navigator={};
  const audio=device(t,navigator);
  for(const vibrate of [undefined,()=>false,()=>{throw new Error('unavailable')}]){
    navigator.vibrate=vibrate;
    assert.doesNotThrow(()=>{
      audio.land(true,1);
      audio.land(false,0);
      audio.stop();
    });
  }
});
