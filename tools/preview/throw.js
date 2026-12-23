import {DirectionalLight, HemisphereLight, OrthographicCamera, Plane, Vector3} from 'three';
import {setupPractice} from './practice.js';

const height=.458, width=height*1000/666;
const rest=[.552,.853,.159];
// Each bin has a separate mouth height in the supplied front view.
const bins=[
  {x:.215, y:.231, left:.07, right:.35},
  {x:.487, y:.244, left:.35, right:.622},
  {x:.751, y:.247, left:.622, right:.886},
];
const mix = (a,b,u)=>a+(b-a)*u;
function ease(t,a,b){
  const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return u*u*(3-2*u);
}
function place(obj,x,y,angle){
  obj.position.set((x-.5)*width,(.5-y)*height,0);
  obj.rotation.set(0,0,angle);
}

export function throwScene(scene, field, draw){
  const practice=setupPractice();
  const camera = new OrthographicCamera(-width/2,width/2,height/2,-height/2,.01,4);
  camera.position.z=1;
  const key=new DirectionalLight(0xffebce,2.11);
  key.position.set(-.5,.75,.7);
  scene.add(key,new HemisphereLight(0xfff9f2,0xecc5a9,1.42));
  const hand=scene.getObjectByName('RightHand');
  const paper=scene.getObjectByName('PaperBall');
  const fingers=[];
  hand.traverse(mesh=>{
    const index=mesh.morphTargetDictionary?.Release;
    if(index!==undefined) fingers.push(open=>mesh.morphTargetInfluences[index]=open);
  });
  const rim=new Plane(new Vector3(0,1,0),1);
  paper.material.clippingPlanes=[rim];
  const feedback=document.getElementById('feedback');
  let animation=0;
  function reset(completed=false){
    if(animation&&!completed)practice.cancel();
    cancelAnimationFrame(animation);
    animation=0;
    place(hand,...rest);
    place(paper,...rest);
    paper.visible=true;
    paper.scale.setScalar(1);
    rim.constant=1;
    fingers.forEach(set=>set(0));
    field.removeAttribute('aria-busy');
  }
  reset();
  function toss(index){
    if(animation || field.closest('[hidden]')) return;
    const verdict=practice.begin(index);
    if(verdict===false)return;
    const miss=verdict==='miss';
    const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let landed=false;
    const bin=bins[index];
    const start=performance.now(), release=.278, duration=.439;
    const fromX=.516+(index-1)*.063, fromY=.669, fromAngle=-.235+(index-1)*.05;
    field.setAttribute('aria-busy','true');
    feedback.textContent='';
    function frame(now){
      const t=Math.max(0,(now-start)/1000);
      if(!landed && t>=(still ? .08 : release+duration)){
        landed=true;
        practice.land();
      }
      if(t>=(still ? .24 : 1.14)){
        practice.end();
        reset(true);
        feedback.textContent='已投向'+['左边绿桶','中间红桶','右边黄桶'][index];
        draw();
        return;
      }
      if(still){animation=requestAnimationFrame(frame);return}
      const ready=ease(t,0,.115);
      // Accelerate through the release, then ease into the follow-through.
      const push=Math.pow(Math.max(0,Math.min(1,(t-.115)/(release-.115))),1.7);
      const follow=ease(t,release,release+.09);
      const drop=ease(t,release+.092,.704);
      const home=miss?ease(t,.673,1.038):ease(t,.83,1.14);
      const x=mix(mix(rest[0]+ready*.024,fromX,push)-follow*.036+drop*.11,rest[0],home);
      const y=mix(mix(rest[1]+ready*.045,fromY,push)-follow*.059+drop*.655,rest[1],home);
      const a=mix(mix(rest[2]+ready*.08,fromAngle,push)-follow*.085+drop*.26,rest[2],home);
      place(hand,x,y,a);
      const open=ease(t,release-.046,release+.068)*(1-ease(t,miss ? .996 : .71,miss ? 1.14 : .83));
      fingers.forEach(set=>set(open));
      if(miss&&t>=release+duration){
        const u=(t-release-duration)/(1.14-release-duration);
        const d=mix(1.48,.39,u);
        const s=(u*.39)/d;
        const px=mix(bin.x,rest[0],s);
        const py=mix(bin.y,rest[1],s)-.233*u*(1-u)/d;
        paper.visible=true;
        paper.scale.setScalar(.39/d);
        place(paper,px,py,mix(fromAngle+5.7,rest[2],u));
        paper.rotation.x=-4.3*(1-u);
        rim.constant=1;
      }else if(t<release || t>=.83){
        rim.constant=1;
        paper.visible=true;
        paper.scale.setScalar(1);
        place(paper,x,y,a);
      }else{
        // Project a free-flight path onto the still background. Horizontal speed
        // and depth speed are constant, and vertical acceleration is -9.81 m/s².
        const u=(t-release)/duration;
        const d0=.39, d1=1.48, d=mix(d0,d1,u);
        const gravity=4.905*duration*duration*d0/height;
        const px=.5+mix((fromX-.5)*d0,(bin.x-.5)*d1,u)/d;
        const py=.5+(mix((fromY-.5)*d0,(bin.y+(miss?0:.036)-.5)*d1,u)-gravity*u*(1-u))/d;
        rim.constant=!miss&&u>.7 ? (bin.y-.5)*height : 1;
        paper.visible=u<1;
        paper.scale.setScalar(d0/d);
        place(paper,px,py,fromAngle+u*5.7);
        paper.rotation.x=-4.3*u;
      }
      draw();
      animation=requestAnimationFrame(frame);
    }
    animation=requestAnimationFrame(frame);
  }
  function binAt(event){
    const r=field.getBoundingClientRect();
    const x=(event.clientX-r.left)/r.width,y=(event.clientY-r.top)/r.height;
    if(y<.197 || y>.931) return -1;
    return bins.findIndex(b=>x>=b.left && x<b.right);
  }
  field.addEventListener('pointermove',ev=>{
    field.style.cursor=binAt(ev)>=0?'pointer':'default';
  });
  field.addEventListener('click',ev=>{
    const i=binAt(ev);
    if(i>=0) toss(i);
  });
  document.querySelectorAll('[data-bin]').forEach(button=>{
    button.addEventListener('click',()=>toss(+button.dataset.bin));
  });
  document.addEventListener('keydown',ev=>{
    if(!ev.repeat&&!ev.altKey&&!ev.ctrlKey&&!ev.metaKey&&/^[123]$/.test(ev.key)) toss(+ev.key-1);
  });
  return {scene,camera,reset};
}
