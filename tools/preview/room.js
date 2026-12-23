// A small, low-resolution textured bedroom. The room stays fixed while the
// avatar rotates. All coordinates are in metres, with Y pointing upward.
import {
  BoxGeometry, CanvasTexture, CylinderGeometry, DirectionalLight, Group, HemisphereLight,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight,
  RepeatWrapping, SRGBColorSpace, SphereGeometry
} from 'three';

function texture(width,height,paint){
  const c=document.createElement('canvas');
  c.width=width;c.height=height;
  paint(c.getContext('2d'),width,height);
  const map=new CanvasTexture(c);
  map.colorSpace=SRGBColorSpace;
  map.wrapS=map.wrapT=RepeatWrapping;
  return map;
}

function surface(kind){
  let seed=684;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  return texture(256,256,(g,w,h)=>{
    const fill=(color,x,y,a,b)=>{g.fillStyle=color;g.fillRect(x,y,a,b)};
    if(kind==='wood'){
      fill('#a47753',0,0,w,h);
      for(let x=0;x<w;x++){
        const grain=Math.sin(x*.17)+Math.sin(x*.43);
        fill(grain>0?'#512c18':'#f6c184',x,0,1,h);
        g.globalAlpha=.12*random()+.055*Math.abs(grain);
        for(let i=0;i<5;i++){
          fill(random()<.5?'#441e14':'#f6c684',x,random()*h,1,random()*65);
        }
      }
      g.globalAlpha=1;
    }else if(kind==='floor'){
      for(let x=0;x<w;x+=32){
        fill(['#826049','#966b4c','#846049','#78563e'][Math.floor(random()*4)],x,0,32,h);
        fill('#301c17',x,0,1,h);
        fill('#ae845e',x+1,0,1,h);
        fill('#372119',x,Math.floor(random()*h),32,1);
        for(let i=0;i<130;i++){
          fill(random()<.5?'#ffd9a20f':'#260e0015',x+random()*32,random()*h,1,random()*100);
        }
      }
    }else if(kind==='wall'){
      const shade=g.createLinearGradient(0,0,0,h);
      shade.addColorStop(0,'#1b1b2a');shade.addColorStop(.4,'#414555');shade.addColorStop(1,'#141520');
      fill(shade,0,0,w,h);
      const lamp=g.createRadialGradient(105,158,1,105,158,66);
      lamp.addColorStop(0,'#ffb25cba');lamp.addColorStop(.38,'#f4934652');lamp.addColorStop(1,'#d36d2000');
      fill(lamp,0,0,w,h);
    }else{
      fill('#5e362b',0,0,w,h);
      for(const inset of [3,10,26,34]){
        g.strokeStyle=inset===10?'#ba8d57':'#2b1d1b';
        g.lineWidth=inset===10?8:3;
        g.strokeRect(inset,inset,w-inset*2,h-inset*2);
      }
      for(let k=0;k<256;k+=8) {
        fill('#2c1f1b',k,8,4,4);
        fill('#2c1f1b',k,244,4,4);
      }
      g.translate(128,128);g.rotate(Math.PI/4);
      for(let k=4;k<=66;k+=11){
        g.strokeStyle=k%2?'#312521':'#a97c4c';
        g.lineWidth=k%2?7:4;
        g.strokeRect(-k,-k,k*2,k*2);
      }
    }
    const pixels=g.getImageData(0,0,w,h);
    for(let i=0;i<pixels.data.length;i+=4){
      const noise=(random()-.5)*(kind==='wall'?9:24);
      for(let j=0;j<3;j++) pixels.data[i+j]+=noise;
    }
    g.putImageData(pixels,0,0);
  });
}

export function bedroom(){
  const room=new Group();
  const wood=surface('wood'), floor=surface('floor'), rug=surface('rug');
  floor.repeat.set(4,3);
  function add(shape,x,y,z,color,map,unlit=false){
    const options={color,map:map||null};
    const mat=unlit ? new MeshBasicMaterial(options) : new MeshStandardMaterial({...options,roughness:.89});
    const mesh=new Mesh(shape,mat);
    mesh.position.set(x,y,z);
    room.add(mesh);
    return mesh;
  }
  const block=(x,y,z,w,h,d,...args)=>add(new BoxGeometry(w,h,d),x,y,z,...args);
  const cyl=(x,y,z,top,bottom,h,...args)=>add(new CylinderGeometry(top,bottom,h,12),x,y,z,...args);
  const dark=0x5e4d44, brass=0xb9975b;
  // Plaster wall, floorboards, skirting and rug.
  block(0,1.5,-1.15,7,3,.08,0xffffff,surface('wall'),true);
  block(0,-.055,1,7,.1,5,0xffffff,floor);
  block(0,.068,-1.07,7,.14,.08,0x927759,wood);
  block(0,.15,-1.05,7,.02,.08,0xc0ad96,wood);
  block(0,-.004,0,1.41,.006,.98,0xffffff,rug);
  // Wardrobe frame with paired louvred doors and brass pulls.
  block(1.005,1.05,-.804,1.2,2.1,.56,0x81685a,wood);
  block(1.005,2.12,-.805,1.27,.063,.63,0xac9379,wood);
  block(1.005,.087,-.805,1.24,.099,.6,0x856952,wood);
  for(const s of [-1,1]){
    const x=1.005+s*.293;
    block(x,1.106,-.505,.57,1.936,.054,0xb09d89,wood);
    block(x,1.106,-.473,.457,1.823,.025,dark,wood);
    block(x,.567,-.452,.39,.825,.025,0xa18975,wood);
    block(x,1.062,-.453,.54,.092,.03,0xb09d89,wood);
    for(let i=0;i<18;i++) block(x,1.132+i*.049,-.452,.447,.048,.036,0x957c69,wood).rotation.x=.42;
    add(new SphereGeometry(.025,9,6),1.005+s*.057,1.06,-.411,brass);
  }
  // Chest of drawers, lamp and window.
  const desk=-.893;
  block(desk,.403,-.656,.94,.778,.537,0x785f4a,wood);
  block(desk,.806,-.656,.994,.044,.6,0xd1aa86,wood);
  block(desk,.083,-.656,.984,.089,.581,dark,wood);
  for(let i=0;i<3;i++){
    const y=.244+i*.218;
    block(desk,y,-.379,.881,.209,.035,0xa28a79,wood);
    for(const s of [-1,1])block(desk+s*.221,y,-.34,.113,.017,.041,brass);
  }
  const x=-.644;
  cyl(x,.856,-.62,.077,.102,.049,brass);
  cyl(x,1.04,-.62,.019,.022,.34,brass);
  cyl(x,1.217,-.62,.105,.177,.23,0xffdb94,null,true);
  for(let i=0;i<12;i++){
    const a=2*Math.PI*i/12;
    const strip=block(x+Math.cos(a)*.143,1.217,-.62+Math.sin(a)*.143,.004,.237,.004,0xeabf76,null,true);
    strip.rotation.order='YXZ';strip.rotation.y=-a;strip.rotation.z=.285;
  }
  cyl(x,1.336,-.62,.106,.107,.008,0xb08050,null,true);
  cyl(x,1.098,-.62,.178,.179,.01,0xd4a060,null,true);
  const lamp=new PointLight(0xffbb60,.18,1.47,1.6);
  lamp.position.set(x,1.1,-.61);
  room.add(lamp);
  block(-1.35,1.562,-1.061,1.356,1.286,.065,0xb59c85,wood);
  block(-1.35,1.562,-1.017,1.27,1.201,.035,0xf4c990,null,true);
  for(let i=0;i<20;i++) block(-1.35,1.006+i*.059,-.967,1.285,.051,.056,0xa17e60,wood).rotation.x=.29;
  for(const offset of [-.47,.47]) block(-1.35+offset,1.562,-.928,.014,1.201,.008,dark);
  block(-1.35,.95,-.971,1.408,.049,.21,0xc6aa8a,wood);

  const mask=texture(128,128,(g,w,h)=>{
    const fade=g.createRadialGradient(64,64,0,64,64,64);
    fade.addColorStop(0,'#150c09d6');fade.addColorStop(.55,'#1b0e0ab2');fade.addColorStop(1,'#10070300');
    g.fillStyle=fade;g.fillRect(0,0,w,h);
  });
  const contact=add(new PlaneGeometry(.94,.58),.036,.001,-.017,0xffffff,mask,true);
  contact.rotation.x=-Math.PI/2;
  contact.material.transparent=true;
  contact.material.depthWrite=false;
  const key=new DirectionalLight(0xfff0d7,1.22);
  key.position.set(-2,3.8,3);
  const rim=new DirectionalLight(0xf6d4ae,1.4);
  rim.position.set(1,1.2,-2.5);
  room.add(key,rim,new HemisphereLight(0xfff9f4,0xe6d4c3,2.45));
  return room;
}
