// The file embedded for the in-game download and the offline book are identical.
const fs=require('node:fs'),path=require('node:path');
const sources=require('../data/sources.json');
const {stages,lessons,focus}=require('./course.cjs');
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const short={'vhs-a1':'vhs A1','goethe-a1':'歌德 A1','goethe-a2':'歌德 A2','goethe-b1':'歌德 B1',gn:'German Nouns'};
module.exports=function book(){
  const folder=path.resolve(__dirname,'../build');
  fs.mkdirSync(folder,{recursive:true});
  const all=lessons.flatMap(stage=>stage.words);
  const title='Artikel thrower · 词库与来源';
  const head='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+'</title>';
  const styles=`<style>${require("./fonts.cjs")()}
  *{box-sizing:border-box}body{max-width:980px;margin:auto;background:#fffaf0;color:#142522;font:16px/1.6 var(--ui);padding:16px}
  header{background:#162e2b;color:#fff4ce;padding:22px;border-bottom:6px solid #e4a247}h1{font-size:clamp(23px,5vw,36px);margin:0}h2{font-size:20px;margin-top:30px}
  p,li{font-size:14px}a{color:#1b6453}nav{display:flex;gap:8px;flex-wrap:wrap;position:sticky;top:0;background:#fffaf0ed;padding:12px 0}
  input,select,button{padding:9px 10px;color:inherit;background:#f3ecdb;border:1px solid #d5c6ab;font:inherit;min-width:0}input{flex:auto}
  section{margin-bottom:26px}section h2{padding:8px 12px;color:#fffaf0;background:#1f4336;margin-bottom:0}
  article{display:grid;grid-template-columns:30% 48% 22%;gap:0;align-items:center;padding:11px 6px;border-bottom:1px solid #dccfb8;overflow-wrap:anywhere;break-inside:avoid}
  article>div{padding-inline:6px}article b{font:700 19px/1.15 var(--ui)}article small{display:block;color:#546258;font-size:14px}
  article a{font-size:13px;justify-self:end}[hidden]{display:none!important}
  @media(max-width:680px){article{grid-template-columns:60% 40%}article>div+div{grid-row:2;grid-column:1/-1;margin-top:6px}article a{font-size:12px}input{width:100%}body{padding:10px}}
  @media print{body{padding:0;font:11pt/1.2 var(--ui);background:white}nav{display:none}header,section h2{color:black}section{break-before:page}article{grid-template-columns:30% 48% 22%}}
  </style>`;
  const sourceRows=Object.values(sources).map(src=>'<li><a href="'+esc(src.url)+'" target="_blank" rel="noopener">'+esc(src.name)+'</a></li>').join('');
  const header='<header><h1>'+title+'</h1>A1 – C2　/　'+stages.length+' 关　/　'+all.length+' 个名词</header>'+
    '<h2>怎样查词</h2><p>按场景练习单数第一格。每级有 6 个场景、42 个新词关和 18 个动态巩固关，共 420 个不同名词。巩固关和每日复习从新词中抽题，不重复列出。PDF 页码按原文件计算。German Nouns 标注 CSV 行号，计入标题行。点击每词右侧可查看原词表或对应词条。例句和中文为游戏编写，等级表示本游戏的练习难度，不能用作官方考试分级依据。</p>'+
    '<details><summary>各等级的选词和例句</summary><ul>'+Object.entries(focus).map(([grade,description])=>'<li><b>'+grade+'</b>　'+description+'</li>').join('')+
    '</ul><p>日常词参考歌德学院与 vhs 的词表。高阶词按语境和语体选取，参考<a href="https://rm.coe.int/cefr-companion-volume-with-new-descriptors-2020/16809ea0d4#page=131">欧洲语言共同参考框架的词汇范围说明</a>。名词数据用于确认所选义项的冠词。</p></details>'+
    '<ol>'+sourceRows+'</ol><p>上方链接可查看原始资料。名词数据由 gambolputty 整理自 <a href="https://de.wiktionary.org/">德语 Wiktionary</a>。其中的名词数据及本册的对应摘选遵循 <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>，游戏仅摘选词目与词性，为其添加中文、例句和分组。其余词表保留各自的署名与许可。</p>';
  const controls='<nav><input type="search" placeholder="查德语、中文、场景或例句" aria-label="查词"><select aria-label="等级"><option value="">全部等级</option>'+
    [...new Set(stages.map(s=>s.level))].map(l=>'<option>'+l+'</option>').join('')+'</select><select id="scene" aria-label="场景"><option value="">全部场景</option>'+
    [...new Set(lessons.map(s=>s.name))].map(n=>'<option>'+esc(n)+'</option>').join('')+'</select><button onclick="print()">打印 / 保存 PDF</button></nav><output></output>';
  const pages=lessons.map(s=>'<section data-grade="'+s.level+'" data-scene="'+esc(s.name)+'"><h2>'+String(stages.indexOf(s)+1).padStart(2,'0')+'　'+s.level+' · '+esc(s.name)+' / '+esc(s.title)+'</h2>'+
    s.words.map(w=>{
      const source=sources[w.source];
      const url=w.source==='gn'?'https://de.wiktionary.org/wiki/'+encodeURIComponent(w.word):source.url+'#page='+w.page;
      const ref=short[w.source]+' · 第 '+w.page+(w.source==='gn'?' 行':' 页');
      return '<article><div><b lang="de">'+esc(w.article+' '+w.word)+'</b><small>'+esc(w.zh)+'</small></div><div><span lang="de">'+esc(w.example)+'</span><small>'+esc(w.meaning)+'</small></div><a target="_blank" rel="noopener" href="'+esc(url)+'">'+esc(ref)+'</a></article>';
    }).join('')+'</section>').join('');
  const script=`<script>
   ${require('./license.cjs')()}
   const query=document.querySelector('input'),grade=document.querySelector('select');
   const scene=document.getElementById('scene');
   grade.onchange=()=>{
     const scenes=new Set(Array.from(document.querySelectorAll('section')).filter(n=>!grade.value||n.dataset.grade===grade.value).map(n=>n.dataset.scene));
     scene.replaceChildren(new Option('全部场景',''),...Array.from(scenes,n=>new Option(n,n)));
     query.oninput();
   };
   query.oninput=scene.onchange=()=>{
     const needle=query.value.trim().toLowerCase();let count=0;
     for(const area of document.querySelectorAll('section')){
       const match=(!grade.value||grade.value===area.dataset.grade)&&(!scene.value||scene.value===area.dataset.scene);
       const relevant=area.querySelector('h2').textContent.toLowerCase().includes(needle);
       const before=count;
       for(const entry of area.querySelectorAll('article')){
         entry.hidden=!match||!(relevant||entry.textContent.toLowerCase().includes(needle));
         if(!entry.hidden)count++;
       }
       area.hidden=count===before;
     }
     document.querySelector('output').textContent='找到 '+count+' 个词';
   }
  </script></html>`;
  const content=head+styles+header+controls+pages+script;
  fs.writeFileSync(path.join(folder,'vocabulary.html'),content);
  return Buffer.from(content).toString('base64');
};
