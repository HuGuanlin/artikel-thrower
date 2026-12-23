import * as THREE from 'three';

// Shapes are drawn in millimetres. Keep the public group's transform free for
// the palm, flight and tumble animations, even when they overwrite its scale.
function item(name){
  const root=new THREE.Group(), model=new THREE.Group();
  root.name=name;
  root.add(model);
  model.scale.setScalar(.001);
  return model;
}

function paint(color,options={}){
  return new THREE.MeshStandardMaterial({color,roughness:.78,...options});
}

function put(parent,geometry,finish,x=0,y=0,z=0){
  const mesh=new THREE.Mesh(geometry,finish);
  mesh.position.set(x,y,z);
  parent.add(mesh);
  return mesh;
}

function block(parent,mat,x,y,z,w,h,d){
  return put(parent,new THREE.BoxGeometry(w,h,d),mat,x,y,z);
}

function panel(parent,mat,x,y,z,w,h,d,r=1.5){
  const s=new THREE.Shape(),a=w/2,b=h/2;
  s.moveTo(-a+r,-b);
  s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);
  s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);
  s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);
  s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
  const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:2});
  g.translate(0,0,-d/2);
  return put(parent,g,mat,x,y,z);
}

function tube(parent,mat,points,radius){
  const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  return put(parent,new THREE.TubeGeometry(path,16,radius,6),mat);
}

function artwork(w,h,draw){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d'));
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  return paint(0xffffff,{map});
}

export function makeBag(){
  const bag=item('Tüte');
  const paper=paint(0xd99c50,{side:THREE.DoubleSide});
  const kraft=paint(0xb67538,{side:THREE.DoubleSide});
  const fold=paint(0x96602e,{side:THREE.DoubleSide});
  const rim=paint(0xe4b572), green=paint(0x23543b), cord=paint(0x724728);
  // The crease on each side pinches inwards at the open mouth.
  function face(mat,a,b,c,d){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...c,...d],3));
    g.setIndex([0,1,2,0,2,3]);
    g.computeVertexNormals();
    put(bag,g,mat);
  }
  block(bag,fold,0,-28,0,66,2,42);
  for(const s of [-1,1]){
    const z=21*s;
    face(paper,[-33*s,-29,z],[33*s,-29,z],[38*s,49,z],[-38*s,49,z]);
    face(kraft,[33*s,-29,-21],[33*s,-29,0],[28*s,49,0],[38*s,49,-21]);
    face(fold,[33*s,-29,0],[33*s,-29,21],[38*s,49,21],[28*s,49,0]);
    block(bag,rim,0,46,z,76,6,1.3);
    block(bag,green,0,-16,z,67.5,8,1);
    block(bag,green,0,-9,z,68,1.7,1);
    tube(bag,cord,[[-19,43,z],[-18,65,z],[-12,77,18*s],[0,81,17*s],
      [12,77,18*s],[18,65,z],[19,43,z]],2.45);
    for(const x of [-19,19]) panel(bag,kraft,x,44,z,7,9,2.2,1);
    // Both sides carry the same simple grocery-basket print.
    const logo=new THREE.Group();
    logo.position.set(0,21,21.6*s);
    if(s<0) logo.rotation.y=Math.PI;
    bag.add(logo);
    put(logo,new THREE.CircleGeometry(17.2,20),paint(0xffe6aa));
    panel(logo,green,0,-3,.46,22,12,.5,2);
    block(logo,green,0,3,.5,26,3,.6);
    for(const j of [-1,1]) block(logo,green,7*j,7,.55,2.7,11,.5).rotation.z=j*.57;
    for(const x of [-6,0,6]) block(logo,rim,x,-3,.85,2.3,7,.35);
  }
  return bag.parent;
}

export function makeCheckout(){
  const register=item('Kasse');
  const caseMat=paint(0xd4cbb0), edge=paint(0x9a998e), dark=paint(0x242b2c);
  const trim=paint(0x41494b), key=paint(0xfaf0d7), red=paint(0xc03c26), green=paint(0x358158);
  const glass=paint(0x0b2826,{roughness:.23});
  const led=paint(0xa6f6b9,{emissive:0x478f60});
  // A deep pull-out cash drawer, recessed handle and keyhole.
  panel(register,dark,0,-27,0,76,6,56,2);
  panel(register,caseMat,0,-16,0,78,20,58,3);
  panel(register,dark,0,-16,29.4,72,14,1.6);
  panel(register,edge,0,-16,30.4,68,11,1.1);
  panel(register,dark,-4,-15,31.4,32,5,1.5);
  block(register,trim,-4,-13,32.4,33,2,2);
  put(register,new THREE.CircleGeometry(2.4,8),dark,25,-16,31.2);
  // Solid wedge supporting the sloped keypad. The profile runs along Y/Z.
  const profile=new THREE.Shape();
  profile.moveTo(-27,-7);
  profile.lineTo(26,-7);profile.lineTo(26,37);
  profile.lineTo(-7,37);profile.lineTo(-27,0);profile.closePath();
  const casing=new THREE.ExtrudeGeometry(profile,{depth:68,bevelEnabled:false});
  casing.translate(0,0,-34);
  casing.rotateY(Math.PI/2);
  put(register,casing,caseMat);
  const keys=new THREE.Group();
  keys.position.set(0,18,18);
  keys.rotation.x=-Math.atan2(20,37);
  register.add(keys);
  panel(keys,trim,0,0,0,60,37,2,2);
  for(let row=0;row<3;row++){
    for(let col=0;col<3;col++){
      const x=-21+col*11.7,y=11.3-row*11.3;
      panel(keys,key,x,y,2.5,9.7,9.2,3,1.25);
      block(keys,trim,x,y,4.1,3.8,1.5,.4);
    }
  }
  panel(keys,red,18,11.3,2.5,16,9,3);
  panel(keys,green,18,-5.7,2.5,16,20,3);
  block(keys,key,16,-7,4.25,8,1.8,.65);
  block(keys,key,20,-4.5,4.25,1.8,6,.65);
  block(register,trim,0,43,-9,16,17,14);
  panel(register,dark,0,63,-7,74,30,16,3);
  panel(register,glass,0,63,1.4,66,23,1.4,1);
  // Four physical seven-segment digits remain readable without a font.
  const bars=[[0,8,8,2],[4.5,4,2,6],[4.5,-4,2,6],[0,-8,8,2],
    [-4.5,-4,2,6],[-4.5,4,2,6],[0,0,8,2]];
  ['12','01643','05623','012345'].forEach((segments,digit)=>{
    for(const i of segments){
      const [x,y,w,h]=bars[i];
      block(register,led,[-24,-10,8,22][digit]+x,63+y,2.35,w,h,.44);
    }
  });
  block(register,led,-1,55,2.35,2.4,2.4,.44);
  return register.parent;
}

export function makeJuice(){
  const bottle=item('Saft');
  const juice=paint(0xf39713,{roughness:.32});
  const amber=paint(0xe77c0c,{roughness:.29});
  const cap=paint(0x21633a), ridge=paint(0x48804a);
  function cylinder(mat,y,r,h,segments=24){
    return put(bottle,new THREE.CylinderGeometry(r,r,h,segments),mat,0,y,0);
  }
  // One closed opaque silhouette with a raised shoulder and glossy facets.
  // Nested transparent shells would show the fingers through the drink.
  const profile=[[0,-30],[23,-30],[27,-27],[29,-22],[29,-16],[27,-12],
    [27,38],[29,41],[29,46],[27,51],[21,56],[14,60],[13,63],[13,70],[0,70]];
  put(bottle,new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),24),juice);
  cylinder(amber,-19,29.6,2);
  cylinder(amber,43,29.6,2);
  cylinder(cap,65,15,3);
  cylinder(cap,74,16,13);
  for(let i=0;i<16;i++){
    const angle=Math.PI*i/8;
    block(bottle,ridge,16*Math.sin(angle),74,16*Math.cos(angle),1.6,10,1).rotation.y=angle;
  }
  const wrapper=artwork(1024,268,g=>{
    g.fillStyle='#ffedb3';g.fillRect(0,0,1024,268);
    g.fillStyle='#25633d';g.fillRect(0,0,1024,12);g.fillRect(0,256,1024,12);
    for(const x of [256,768]){
      g.fillStyle='#30803b';
      g.beginPath();g.ellipse(x+58,47,63,22,-.43,0,Math.PI*2);g.fill();
      for(const [r,color] of [[103,'#d96009'],[94,'#fffae1']]){
        g.fillStyle=color;g.beginPath();g.arc(x,142,r,0,Math.PI*2);g.fill();
      }
      for(let i=0;i<8;i++){
        const angle=i*Math.PI/4;
        g.fillStyle=i%2?'#ff8b09':'#ffb20e';
        g.beginPath();g.arc(x,142,84,angle+.045,angle+Math.PI/4-.045);
        g.arc(x,142,10,angle+Math.PI/4-.045,angle+.045,true);g.closePath();g.fill();
      }
    }
  });
  const label=new THREE.CylinderGeometry(27.5,27.5,44,24,1,true);
  put(bottle,label,wrapper,0,14,0).rotation.y=Math.PI/2;
  return bottle.parent;
}

export function makeWordCard(word){
  const card=item('Wortkarte');
  const frame=paint(0x144e57), lip=paint(0x347880), pin=paint(0xd8b063,{metalness:.3});
  panel(card,frame,0,14,0,82,86,9,6);
  panel(card,lip,0,14,0,79,83,10,5);
  const text=artwork(1000,510,g=>{
    g.fillStyle='#fff0cc';g.fillRect(0,0,1000,510);
    g.textAlign='center';g.textBaseline='middle';
    const label=word.word;
    const font='px "Noto Sans SC","Noto Sans",sans-serif';
    g.font='bold 220'+font;
    const size=Math.floor(220*Math.min(1,930/Math.max(1,g.measureText(label).width)));
    g.font='bold '+size+font;
    g.fillStyle='#17353d';g.fillText(label,500,260);
    g.fillStyle='#bc8033';g.fillRect(350,425,300,10);
  });
  for(const s of [-1,1]){
    const face=new THREE.Group();
    if(s<0) face.rotation.y=Math.PI;
    card.add(face);
    panel(face,frame,0,25,5.25,76,41,1.4,2);
    put(face,new THREE.PlaneGeometry(72,36.72),text,0,25,6.1);
    for(const x of [-31,31]) put(face,new THREE.CircleGeometry(2.25,10),pin,x,50,5.3);
    block(face,frame,0,-14,5.35,34,2,1.25);
  }
  return card.parent;
}
