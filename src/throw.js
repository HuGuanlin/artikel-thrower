import {DirectionalLight, HemisphereLight, OrthographicCamera, Plane, Vector3} from 'three';
import {binMechanism, bins} from './lids.js';

const height=.458, width=height*1000/666;
const rest=[.51,.855,.159];
const clamp=x=>Math.min(1,Math.max(0,x));
const lerp=(a,b,u)=>a+(b-a)*u;
function ease(t,a,b){
  const u=clamp((t-a)/(b-a));
  return u*u*(3-2*u);
}
function place(obj,x,y,roll){
  obj.position.set((x-.5)*width,(.5-y)*height,0);
  obj.rotation.set(0,0,roll);
}

export function throwScene(scene, field, draw, prop){
  const camera=new OrthographicCamera(-width/2,width/2,height/2,-height/2,.01,4);
  camera.position.z=1;
  const key=new DirectionalLight(0xffebce,2.11);
  key.position.set(-.5,.75,.7);
  scene.add(key,new HemisphereLight(0xfff9f2,0xecc5a9,1.42));
  const hand=scene.getObjectByName('RightHand');
  // The field keeps the original bin coordinates. Extend the lower edge
  // of the camera so the arm can exit the viewport behind the HUD.
  function fit(aspect){
    camera.bottom=camera.top-width/aspect;
    camera.updateProjectionMatrix();
  }
  // The first two 14-vertex rings are at the elbow, outside the old frame.
  // Extend the forearm beyond the lower-right corner.
  const arm=hand.getObjectByName('Forearm_Palm').geometry;
  const positions=arm.attributes.position;
  for(let i=0;i<28;i++){
    const scale=i<14?1:.35;
    positions.setX(i,positions.getX(i)+.115*scale);
    positions.setY(i,positions.getY(i)-.185*scale);
  }
  positions.needsUpdate=true;
  arm.computeVertexNormals();
  arm.computeBoundingSphere();
  scene.add(prop);
  const fingers=[];
  hand.traverse(mesh=>{
    const index=mesh.morphTargetDictionary?.Release;
    if(index!==undefined)fingers.push(value=>{mesh.morphTargetInfluences[index]=value});
  });
  const lip=new Plane(new Vector3(0,1,0),1);
  const clipping=[lip];
  function clipItem(){prop.traverse(node=>{
    if(!node.isMesh)return;
    const materials=Array.isArray(node.material)?node.material:[node.material];
    for(const material of materials){
      material.clippingPlanes=clipping;
      material.needsUpdate=true;
    }
  })}
  const lids=binMechanism(field);
  let active=null,grip=0;

  function setGrip(openness){
    if(openness===undefined)return;
    clipItem();
    grip=Number.isFinite(openness)?clamp(openness):0;
    if(!active)fingers.forEach(set=>set(grip));
  }

  function reset(){
    if(active)cancelAnimationFrame(active.id);
    active=null;
    lids.clear();
    place(hand,...rest);
    place(prop,...rest);
    prop.visible=true;
    prop.scale.setScalar(1);
    lip.constant=1;
    fingers.forEach(set=>set(grip));
    field.removeAttribute('aria-busy');
  }
  reset();

  function toss(index,{hit=true,combo=0,reduce=false,onLand,onEnd}={}){
    if(active||!bins[index])return false;
    const target=bins[index],side=index-1;
    const release=.098,flight=.16;
    const impact=reduce ? .055 : release+flight;
    const caught=impact+.184;
    const duration=reduce ? .166 : (hit ? .494 : .526);
    const launchX=.502+side*.081,launchY=.667,launchAngle=-.209+side*.054;
    const targetX=target.x/1000,targetY=(target.hinge+(hit?19:3))/666;
    const start=performance.now();
    const shot={id:0,landed:false};
    active=shot;
    field.setAttribute('aria-busy','true');
    lids.prepare(index,hit,combo,reduce);

    function move(t,rim){
      const coil=ease(t,0,.037);
      const thrust=clamp((t-.037)/(release-.037));
      const push=thrust*thrust*(1.64-.64*thrust);
      const follow=ease(t,release,release+.04);
      const down=ease(t,release+.029,.264);
      const back=ease(t,hit ? .318 : .304,hit ? duration : caught);
      const kick=t<caught||hit?0:Math.sin(Math.PI*clamp((t-caught)/(duration-caught)));
      const hx=lerp(lerp(rest[0]+coil*.017,launchX,push)-follow*.037+down*.109,rest[0],back)+kick*.006;
      const hy=lerp(lerp(rest[1]+coil*.034,launchY,push)-follow*.059+down*.622,rest[1],back)+kick*.025;
      const roll=lerp(lerp(rest[2]+coil*.071,launchAngle,push)-follow*.10+down*.295,rest[2],back)+kick*.033;
      place(hand,hx,hy,roll);
      const open=ease(t,release-.017,release+.026)*(1-ease(t,hit ? .329 : caught-.036,hit ? duration : caught+.021));
      fingers.forEach(set=>set(lerp(grip,1,open)));
      lip.constant=1;
      // On a hit the outgoing object stays inside the bin. Only a rebound
      // puts that same object back in the palm before the next question.
      prop.visible=!hit||t<impact+.073;
      if(!prop.visible)return;
      if(t<release || (!hit&&t>=caught)){
        place(prop,hx,hy,roll);
        prop.scale.setScalar(1);
        return;
      }

      // Resample the arc in a short time window while retaining its apex
      // and the change in apparent scale as the object crosses the yard.
      const near=.42,far=1.48;
      const returning=!hit && t>=impact;
      const seconds=returning?caught-impact:flight;
      const u=(t-(returning?impact:release))/seconds;
      const distance=returning?lerp(far,near,u):lerp(near,far,u);
      const weight=returning?u*near/distance:u*far/distance;
      const arcSeconds=returning ? .389 : .425;
      const grav=4.905*arcSeconds*arcSeconds*near/(height*distance);
      const x=returning?lerp(targetX,rest[0],weight):lerp(launchX,targetX,weight);
      const y=(returning?lerp(targetY,rest[1],weight):lerp(launchY,targetY,weight))-grav*u*(1-u);
      const tumble=returning?1-u:u;
      const spin=returning?lerp(launchAngle+1.57,rest[2],u):launchAngle+1.57*u;
      place(prop,x,y,spin);
      prop.rotation.x=-2.56*tumble;
      prop.rotation.y=(.82+side*.28)*tumble;
      prop.scale.setScalar(near/distance);
      if(hit&&u>.82){
        lip.constant=(rim/666-.5)*height;
      }
    }

    function frame(now){
      if(active!==shot)return;
      const t=Math.max(0,(now-start)/1000);
      const rim=lids.paint(t-impact);
      if(reduce)prop.visible=!hit||t<impact;
      else move(t,rim);
      draw();
      if(!shot.landed&&t>=impact){
        shot.landed=true;
        onLand?.();
        if(active!==shot)return;
      }
      if(t>=duration){
        reset();
        onEnd?.();
        draw();
      }else shot.id=requestAnimationFrame(frame);
    }
    shot.id=requestAnimationFrame(frame);
    return true;
  }
  return {scene,camera,reset,toss,setGrip,fit};
}
