import course from './course.cjs';
import references from '../data/sources.json';
export const {stages,lessons,words,daily}=course;
export const lessonOf=new Map(lessons.flatMap(s=>s.words.map(w=>[w.id,s])));
const sheets=[['market','metro','airport','party'],['restaurant','park','hotel','office'],['home','school','kitchen','campus'],
  ['pharmacy','gym','rent','civic'],['bank','university','hospital','news'],['library','gallery','court','council']];
const el=id=>document.getElementById(id);
export function describe(i){
  const s=stages[i];
  return '第 '+(i+1)+' 关 · '+s.level+' '+s.name+' · '+s.title;
}
function place(target,scene){
  const sheet=sheets.findIndex(group=>group.includes(scene)),index=sheets[sheet].indexOf(scene);
  target.dataset.sheet=String(sheet+1);
  target.style.setProperty('--px',index%2?'99.65%':'.35%');
  target.style.setProperty('--py',index>1?'99.6%':'.4%');
}
export function showBackground(stage){
  place(el('location'),stage.plate??stage.scene);
  el('scenery').dataset.scene=stage.scene;
}
function element(tag,text){
  const n=document.createElement(tag);
  if(text)n.textContent=text;
  return n;
}
export function buildMenu(getSaves,current,showPanel,go){
  const grades=Object.keys(course.focus);
  const routes=new Map();
  stages.forEach((stage,i)=>{
    if(!routes.has(stage.level))routes.set(stage.level,new Map());
    const scenes=routes.get(stage.level);
    if(!scenes.has(stage.scene))scenes.set(stage.scene,[]);
    scenes.get(stage.scene).push(i);
  });
  const selected=new Map();

  function selectGrade(grade){
    const scenes=routes.get(grade),saves=getSaves();
    const chapter=selected.get(grade)??scenes.keys().next().value;
    for(const button of el('grades').children)button.setAttribute('aria-pressed',String(button.textContent===grade));
    const area=el('chapters');
    area.replaceChildren();
    let completed=0,all=0,countWords=0;
    for(const [scene,indices] of scenes){
      const first=stages[indices[0]],button=element('button');
      const count=indices.filter(i=>saves[i].totals().rounds>0).length;
      completed+=count;
      all+=indices.length;
      countWords+=indices.reduce((n,i)=>n+(stages[i].kind==='lesson'?stages[i].words.length:0),0);
      const pic=element('i');
      place(pic,first.plate);
      button.append(pic,element('b',first.name),element('small',count+'/'+indices.length));
      button.setAttribute('aria-pressed',String(scene===chapter));
      button.onclick=()=>{
        selected.set(grade,scene);
        selectGrade(grade);
        area.querySelector('[aria-pressed=true]').focus({preventScroll:true});
      };
      area.append(button);
    }
    el('route-meta').textContent=grade+'　已完成 '+completed+' / '+all+' 关　·　'+countWords+' 个名词';
    el('route-focus').textContent=course.focus[grade];
    el('stages').replaceChildren();
    const detail={mix:'从七组新词中随机抽取',weak:'优先错词，再补薄弱词',exam:'覆盖七组 · 隐藏中文'};
    for(const i of scenes.get(chapter)){
      const s=stages[i],snapshot=saves[i].read(),entry=element('button');
      if(i===current())entry.setAttribute('aria-current','step');
      const picture=element('em',String(i+1).padStart(2,'0'));
      entry.dataset.kind=s.kind;
      const desc=element('span');
      desc.append(element('b',s.title),element('small',s.kind==='lesson'?'新词 · 10 个名词':detail[s.kind]));
      const active=!['idle','done'].includes(snapshot.phase);
      const label=active?(snapshot.mode==='review'?'复习 ':'继续 ')+snapshot.index+'/'+snapshot.total:snapshot.rounds?'最佳 '+snapshot.bestHits+'/10':'开始';
      entry.append(picture,desc,element('strong',label));
      entry.onclick=()=>go(i);
      el('stages').append(entry);
    }
  }
  for(const grade of grades){
    const button=element('button',grade);
    button.onclick=()=>selectGrade(grade);
    el('grades').append(button);
  }
  function menu(){
    const here=stages[current()];
    selected.set(here.level,here.scene);
    selectGrade(here.level);
    showPanel('journey','选择关卡');
  }
  for(const {name,url} of Object.values(references)){
    const row=element('a',name);
    row.href=url;
    row.target='_blank';
    row.rel='noopener noreferrer';
    el('references').append(row);
  }
  el('sources').onclick=()=>{
    // Both actions use the same local edition. A real link keeps the
    // tap inside the modal and supports the browser's own save menu.
    if(!el('download').hasAttribute('href')){
      const bytes=Uint8Array.from(atob(el('vocabulary-file').textContent),c=>c.charCodeAt(0));
      const url=URL.createObjectURL(new Blob([bytes],{type:'text/html;charset=utf-8'}));
      el('open-book').href=el('download').href=url;
    }
    showPanel('bibliography','词库与来源');
  };
  el('back-stages').onclick=menu;
  return menu;
}
