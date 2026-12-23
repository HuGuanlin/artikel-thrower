import {Box3, Color, Group, PerspectiveCamera, Scene} from 'three';
import {bedroom} from './room.js';

const labels=['蓝色','深靛','湖蓝','灰蓝'];
const poloColors=['#4983ac','#233761','#2b8386','#5b6d84'];
const poloTint=[[1,1,1],[.28,.26,.54],[.38,1.1,.61],[.9,.75,.49]];
const defaultAvatarKey='wortwurf.avatar.v1';

// The palm is shared by all four shirts. Match the hand texture to the
// portrait once, irrespective of how often the player changes outfits.
function matchHand(hand){
  const tone=new Color(0xd69871),base=new Color(0x75462f);
  const ratio=new Color(tone.r/base.r,tone.g/base.g,tone.b/base.b);
  const tint=new Color(0xffffff).lerp(ratio,.72);
  const materials=new Set();
  hand.traverse(obj=>{if(obj.material)materials.add(obj.material)});
  for(const material of materials){
    if(material.name==='PlayerSkin')material.color.multiply(tint);
    if(material.name==='NaturalNails')material.color.lerp(new Color(0xf8cda3),.5);
  }
}

function wardrobe(body,draw,initialKey){
  const shirts=new Map();
  let head;
  body.traverse(obj=>{
    const m=obj.material;
    if(m?.name==='SkinHead')head=m.map?.image;
    if(m?.name==='StripePolo'&&!shirts.has(m))shirts.set(m,m.color.clone());
  });

  // Preserve the supplied head texture, its aspect ratio and original pixels.
  const reference=document.getElementById('head-reference');
  const dialog=document.getElementById('head-full');
  const preview=document.getElementById('head-preview');
  function showHead(button){
    const canvas=button.querySelector('canvas');
    canvas.width=head.width;
    canvas.height=head.height;
    canvas.getContext('2d').drawImage(head,0,0);
  }
  if(head){
    showHead(preview);
    reference.hidden=false;
    preview.onclick=()=>{
      showHead(dialog);
      dialog.showModal();
    };
    dialog.onclick=()=>dialog.close();
  }

  const group=document.querySelector('[data-opt="top"]');
  const note=document.getElementById('save-note');
  const outfits=new Map();
  let storageKey;
  function update(top){
    const tint=new Color(...poloTint[top]);
    for(const [m,original] of shirts)m.color.copy(original).multiply(tint);
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===top)));
    outfits.set(storageKey,top);
    try{
      localStorage.setItem(storageKey,JSON.stringify({top}));
      note.textContent='配色已保存在当前浏览器';
    }catch{note.textContent='本次有效，浏览器未允许保存'}
    draw();
  }
  const buttons=labels.map((name,i)=>{
    const button=document.createElement('button');
    button.type='button';
    button.title=name;
    const swatch=document.createElement('span');
    swatch.className='swatch';
    swatch.style.setProperty('--color',poloColors[i]);
    button.append(swatch,name);
    button.onclick=()=>update(i);
    return button;
  });
  group.replaceChildren(...buttons);
  function selectPlayer(key){
    if(storageKey===key)return;
    storageKey=key;
    let top=outfits.get(key);
    if(top===undefined){
      // In pre-migration saves only preset 1 used this polo palette.
      let saved;
      try{saved=JSON.parse(localStorage.getItem(key))}catch{}
      const compatible=saved?.preset==null||saved.preset===1;
      top=compatible&&Number.isInteger(saved?.top)&&labels[saved.top]?saved.top:0;
    }
    update(top);
  }
  selectPlayer(initialKey);
  return selectPlayer;
}

export function closetScene(body,hand,model,draw,avatarKey=defaultAvatarKey){
  const scene=new Scene(), camera=new PerspectiveCamera(30,1,.05,12);
  const actors=new Group();
  const h=new Box3().setFromObject(body).max.y;
  actors.add(body);
  scene.add(bedroom(),actors);
  matchHand(hand);
  let close=false;
  const refresh=()=>{fit(camera.aspect);draw()};
  const selectPlayer=wardrobe(body,refresh,avatarKey);
  const zoom=document.getElementById('zoom');
  zoom.onclick=()=>{
    close=!close;
    zoom.textContent=close?'全身':'近景';
    model.setAttribute('aria-label',(close?'面部近景':'全身模型')+'，可左右拖动旋转');
    refresh();
  };
  const turn=delta=>{actors.rotation.y+=delta;draw()};
  let drag=null;
  model.addEventListener('pointerdown',ev=>{
    if(!ev.isPrimary || ev.button!==0) return;
    model.setPointerCapture(ev.pointerId);
    drag=ev.clientX;
  });
  model.addEventListener('pointermove',ev=>{
    if(drag===null||!model.hasPointerCapture(ev.pointerId)) return;
    turn((ev.clientX-drag)*Math.PI*2/model.clientWidth);
    drag=ev.clientX;
  });
  model.addEventListener('lostpointercapture',()=>drag=null);
  document.getElementById('left').onclick=()=>turn(-Math.PI/4);
  document.getElementById('right').onclick=()=>turn(Math.PI/4);
  document.addEventListener('keydown',ev=>{
    if(model.closest('[hidden]')||document.getElementById('head-full').open||ev.metaKey||ev.altKey||ev.ctrlKey) return;
    if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){
      ev.preventDefault();
      turn((ev.key==='ArrowLeft'?-1:1)*Math.PI/8);
    }
  });
  function fit(aspect){
    const y=close ? h-.218 : h*.508;
    camera.position.set(0,y+(close ? .092 : .355),close ? 3.18 : 4*h/1.84);
    camera.lookAt(0,y,0);
    camera.aspect=aspect;
    camera.fov=Math.max(close ? 13 : 29,Math.atan((close ? .072 : .13)/aspect)*360/Math.PI);
    camera.updateProjectionMatrix();
  }
  return {scene,camera,fit,actors,selectPlayer};
}
