import {LoadingManager,WebGLRenderer,Scene,OrthographicCamera,DirectionalLight,HemisphereLight,Box3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {closetScene} from '../tools/preview/closet.js';
import {throwScene} from './throw.js';
import {makeItems} from './items.js';
import {flatScene} from './flat.js';

const el=id=>document.getElementById(id);
const manager=new LoadingManager();
const loader=new GLTFLoader(manager);
async function decode(encoded){
  const binary=atob(encoded);
  const buffer=new Uint8Array(binary.length);
  for(let i=0;i<binary.length;i++) buffer[i]=binary.charCodeAt(i);
  return (await loader.parseAsync(buffer.buffer,'')).scene;
}
async function load(id){
  const data=el(id);
  data.remove();
  if(data.dataset.src){
    const response=await fetch(data.dataset.src);
    if(!response.ok)throw Error('Missing model: '+id);
    return (await loader.parseAsync(await response.arrayBuffer(),'')).scene;
  }
  return decode(data.textContent.trim());
}

// Share the dressed model but keep wardrobe zoom out of the home portrait.
function makePortrait(body){
  const scene=new Scene(),camera=new OrthographicCamera(-1,1,1,-1,.05,12);
  const key=new DirectionalLight(0xffefd6,1.58);
  key.position.set(-2,3,3);
  const rim=new DirectionalLight(0xffd697,1.85);
  rim.position.set(1,1.4,-2);
  scene.add(key,rim,new HemisphereLight(0xfffaf0,0xe4c7b5,2.1));
  const height=new Box3().setFromObject(body).max.y;
  function fit(aspect){
    const frame=Math.max(height*1.08,1.02/aspect);
    camera.position.set(0,height*.5,4);
    camera.top=frame/2;
    camera.bottom=-camera.top;
    camera.right=camera.top*aspect;
    camera.left=-camera.right;
    camera.updateProjectionMatrix();
  }
  return {scene,camera,fit};
}

export async function makeViews(avatarKey){
  const field=el('field'), model=el('model');
  let renderer,hand,body,items;
  try{
    const palette='data:image/png;base64,'+el('palette').textContent.trim();
    el('palette').remove();
    manager.setURLModifier(url=>url.endsWith('Textures/colormap.png')?palette:url);
    renderer=new WebGLRenderer({alpha:true,antialias:true});
    renderer.localClippingEnabled=true;
    [hand,body,items]=await Promise.all([load('hand-data'),load('second-data'),makeItems(decode),el('street').decode()]);
  }catch(error){
    console.warn('3D unavailable',error);
    renderer?.dispose();
    el('wardrobe').hidden=true;
    return flatScene(field);
  }
  let view;
  // Some WebKit compositors clear an otherwise valid WebGL layer on
  // orientation change. Present each rendered frame to a regular canvas
  // there. Keep direct GPU presentation on other engines.
  const source=renderer.domElement;
  const webkit=/AppleWebKit/.test(navigator.userAgent)&&!/Chrome|Chromium|Edg\//.test(navigator.userAgent);
  const surface=webkit?document.createElement('canvas').getContext('2d'):null;
  const canvas=surface?.canvas??source;
  const draw=()=>{
    if(!view)return;
    renderer.render(view.scene,view.camera);
    if(surface){
      surface.globalCompositeOperation='copy';
      surface.drawImage(source,0,0);
    }
  };
  const game=throwScene(hand,field,draw,items.group);
  const closet=closetScene(body,hand,model,draw,avatarKey);
  const portrait=makePortrait(body);
  canvas.className='renderer';
  canvas.setAttribute('aria-hidden','true');
  function resize(){
    const r=canvas.getBoundingClientRect();
    if(!r?.width||!r.height)return;
    const ratio=Math.min(2.5,window.devicePixelRatio||1,Math.sqrt((surface?2000000:4000000)/(r.width*r.height)));
    const width=Math.round(r.width*ratio),height=Math.round(r.height*ratio);
    if(source.width!==width||source.height!==height||canvas.width!==width||canvas.height!==height){
      renderer.setSize(width,height,false);
      if(surface){canvas.width=width;canvas.height=height}
    }
    view.fit?.(r.width/r.height);
    draw();
  }
  function show(screen){
    view=screen==='closet'?closet:screen==='home'?portrait:game;
    if(view!==game){
      view.scene.add(closet.actors);
      closet.actors.rotation.y=view===portrait?-.25:0;
    }
    (view===closet?model:view===portrait?el('home-model'):field).append(canvas);
    resize();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  observer.observe(field);
  observer.observe(model);
  window.addEventListener('resize',resize);
  source.addEventListener('webglcontextrestored',resize);
  function hold(word){
    game.setGrip(items.select(word));
    draw();
  }
  return {show,hold,toss:game.toss,selectPlayer:closet.selectPlayer,static:false};
}
