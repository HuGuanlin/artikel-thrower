import {WebGLRenderer} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {throwScene} from './throw.js';
import {closetScene} from './closet.js';

const el=id=>document.getElementById(id);
const loader=new GLTFLoader();
async function load(id){
  const data=el(id);
  const bytes=atob(data.textContent.trim());
  data.remove();
  const buffer=new Uint8Array(bytes.length);
  for(let i=0;i<bytes.length;i++) buffer[i]=bytes.charCodeAt(i);
  return (await loader.parseAsync(buffer.buffer,'')).scene;
}

async function boot(){
  const renderer=new WebGLRenderer({alpha:true,antialias:true});
  renderer.localClippingEnabled=true;
  const [hand,body]=await Promise.all([load('hand-data'),load('second-data')]);
  const canvas=renderer.domElement;
  canvas.setAttribute('aria-hidden','true');
  let view;
  const render=()=>{
    if(view) renderer.render(view.scene,view.camera);
  };
  const field=el('field'), model=el('model');
  const game=throwScene(hand,field,render);
  const closet=closetScene(body,hand,model,render);
  function resize(){
    const r=canvas.parentElement.getBoundingClientRect();
    if(!r.width || !r.height) return;
    const density=Math.min(window.devicePixelRatio || 1,2.5);
    renderer.setSize(Math.round(r.width*density),Math.round(r.height*density),false);
    view.fit?.(r.width/r.height);
    render();
  }
  function show(next){
    if(view===next) return;
    view=next;
    game.reset();
    const inGame=view===game;
    el('throw').hidden=!inGame;
    el('closet').hidden=inGame;
    el('throw-view').setAttribute('aria-pressed',String(inGame));
    el('closet-view').setAttribute('aria-pressed',String(!inGame));
    (inGame?field:model).append(canvas);
    resize();
  }
  el('status').hidden=true;
  el('throw-view').disabled=el('closet-view').disabled=false;
  el('throw-view').onclick=()=>show(game);
  el('closet-view').onclick=()=>show(closet);
  el('apply').onclick=()=>{
    show(game);
    el('throw-view').focus({preventScroll:true});
    if(field.getBoundingClientRect().top<0) window.scrollTo(0,0);
  };
  show(game);
  const observer=new ResizeObserver(resize);
  observer.observe(field);
  observer.observe(model);
  window.addEventListener('resize',resize);
  canvas.addEventListener('webglcontextrestored',resize);
}
boot().catch(error=>{
  console.error(error);
  const status=el('status');
  status.hidden=false;
  status.textContent='暂时无法显示 3D 模型，请使用支持 WebGL 2 的浏览器并开启硬件加速。';
});
