import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import course from '../src/course.cjs';

const sources=JSON.parse(readFileSync(new URL('../data/sources.json',import.meta.url),'utf8'));
const {words,lessons}=course;

test('each level contains six scenes of seven lessons and 420 nouns',()=>{
  assert.deepEqual([...new Set(lessons.map(l=>l.level))],['A1','A2','B1','B2','C1','C2']);
  for(const level of ['A1','A2','B1','B2','C1','C2']){
    const units=lessons.filter(l=>l.level===level);
    const scenes=new Set(units.map(l=>l.scene));
    assert.equal(scenes.size,6,level);
    for(const scene of scenes){
      const chapters=units.filter(l=>l.scene===scene);
      assert.equal(chapters.length,7,level+' '+scene);
      assert.equal(chapters.flatMap(l=>l.words).length,70,level+' '+scene);
    }
    assert.equal(units.flatMap(l=>l.words).length,420,level);
  }
});

test('unique nouns, examples and translations have complete source locations',()=>{
  for(const source of Object.values(sources)){
    assert.ok(source.name.trim());
    assert.equal(new URL(source.url).protocol,'https:');
  }
  const index={id:new Set(),word:new Set(),example:new Set(),meaning:new Set()};
  for(const w of words){
    for(const key of ['id','word','example','zh','meaning']){
      const text=w[key];
      assert.ok(typeof text==='string'&&text.length,w.id+' missing '+key);
      assert.equal(text,text.trim().normalize('NFC'),w.id+' '+key);
      if(index[key]){
        const value=key==='word'?text.toLowerCase().replaceAll('ß','ss'):text;
        assert.ok(!index[key].has(value),w.id+' duplicate '+key+': '+value);
        index[key].add(value);
      }
    }
    assert.ok(['der','das','die'].includes(w.article),w.id);
    assert.ok(Object.hasOwn(sources,w.source),w.id+' unknown reference');
    assert.ok(Number.isInteger(w.page)&&w.page>0,w.id+' missing source page/line');
    assert.match(w.zh,/\p{Script=Han}/u,w.id);
    assert.match(w.meaning,/\p{Script=Han}/u,w.id);
    assert.doesNotMatch(w.example,/\p{Script=Han}/u,w.id);
    assert.match(w.example,/[.!?“»]$/u,w.id);
    assert.match(w.meaning,/[。！？”」]$/u,w.id);
  }
  for(const values of Object.values(index))assert.equal(values.size,2520);
});

test('examples include the headword or a reviewed genitive form',()=>{
  const genitives=new Map([
    ['Gemeinsinn','Gemeinsinns'],['Anstoß','Anstoßes'],['Mandat','Mandats'],
    ['Sachverhalt','Sachverhalts'],['Manuskript','Manuskripts']
  ]);
  for(const {word,example,id} of words){
    const forms=[word,genitives.get(word)].filter(Boolean);
    const alternatives=forms.map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|');
    const pattern=new RegExp('(?<![\\p{L}\\p{N}_-])(?:'+alternatives+')(?![\\p{L}\\p{N}_-])','u');
    assert.match(example,pattern,id+' '+word);
  }
});
