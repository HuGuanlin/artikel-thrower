import {
  BoxGeometry, Color, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute,
  Group, Mesh, MeshStandardMaterial, Shape, SphereGeometry, TorusGeometry, Vector3
} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeBag,makeJuice} from './special-items.js';

// Palm coordinates in millimetres. +Z faces the player. Build a single
// vertex-coloured mesh per miniature, including its small raised emblems.
const ink=0x202c38, glass=0x254557, steel=0x929fa3, snow=0xfff9e9, cream=0xf5dfaa;
const gold=0xf4b636, red=0xe24237, orange=0xf78e24, green=0x388152, lime=0x95bd44;
const sea=0x118581, sky=0x80c4d5, blue=0x245fac, brown=0x734127, oak=0xbe814b;
const sides=[-1,1], turn=2*Math.PI;
function node(g,x=0,y=0,z=0){
  const child=new Group();
  child.position.set(x,y,z);
  g.add(child);
  return child;
}
function part(g,color,geometry,x,y,z){
  const p=node(g,x,y,z);
  p.userData={geometry,color};
  return p;
}
function solid(root){
  root.updateMatrixWorld(true);
  const shapes=[];
  root.traverse(p=>{
    const {geometry,color}=p.userData;
    if(!geometry)return;
    const geo=geometry.index?geometry.toNonIndexed():geometry;
    geo.applyMatrix4(p.matrixWorld);
    geo.deleteAttribute('uv');
    const rgb=new Color(color);
    const colors=new Float32Array(geo.attributes.position.count*3);
    for(let i=0;i<colors.length;i+=3)rgb.toArray(colors,i);
    geo.setAttribute('color',new Float32BufferAttribute(colors,3));
    shapes.push(geo);
  });
  const result=new Mesh(mergeGeometries(shapes),new MeshStandardMaterial({
    vertexColors:true,roughness:.72,flatShading:true
  }));
  return result;
}
const block=(g,c,x,y,z,w,h,d)=>part(g,c,new BoxGeometry(w,h,d),x,y,z);
const cylinder=(g,c,x,y,z,r,h,t=r,n=16)=>part(g,c,new CylinderGeometry(t,r,h,n),x,y,z);
const ring=(g,c,x,y,z,r,t)=>part(g,c,new TorusGeometry(r,t,5,20),x,y,z);
function disc(g,c,x,y,z,r,d=2){
  const p=cylinder(g,c,x,y,z,r,d);
  p.rotation.x=Math.PI/2;
  return p;
}
function oval(g,c,x,y,z,w,h=w,d=w){
  const p=part(g,c,new SphereGeometry(1,10,7),x,y,z);
  p.scale.set(w/2,h/2,d/2);
  return p;
}
function rod(g,c,a,b,r){
  const v=new Vector3(...a),end=new Vector3(...b);
  const center=v.clone().lerp(end,.5);
  const p=cylinder(g,c,center.x,center.y,center.z,r,v.distanceTo(end),r,8);
  p.quaternion.setFromUnitVectors(new Vector3(0,1,0),end.sub(v).normalize());
  return p;
}
function panel(g,c,x,y,z,points,d){
  const shape=new Shape();
  for(const [i,[u,v]] of points.entries())i?shape.lineTo(u,v):shape.moveTo(u,v);
  shape.closePath();
  const geo=new ExtrudeGeometry(shape,{depth:d,bevelEnabled:false});
  geo.translate(0,0,-d/2);
  return part(g,c,geo,x,y,z);
}
function slab(g,c,x,y,z,w,h,d,r=3){
  const a=w/2,b=h/2;
  return panel(g,c,x,y,z,[[-a,-b+r],[-a+r,-b],[a-r,-b],[a,-b+r],
    [a,b-r],[a-r,b],[-a+r,b],[-a,b-r]],d);
}
function leaf(g,x,y,z,angle,c=green){
  oval(g,c,x,y,z,23,11,7).rotation.z=angle;
}
function fruit(g,name){
  if(name==='Stück'){
    const slice=[[-43,-10],[0,59],[43,-10],[21,-21],[0,-25],[-21,-21]];
    panel(g,green,0,0,0,slice,33);
    for(const s of sides){
      panel(g,cream,0,2,s*17,slice,1.3).scale.set(.93,.90,1);
      panel(g,red,0,6,s*18,slice,1.5).scale.set(.84,.84,1);
      for(const x of [-18,0,18])oval(g,ink,x,x?5:21,s*19,4,8,2);
    }
    return;
  }
  if(name==='Pfirsich'){
    for(const s of sides)oval(g,s<0?0xffb662:0xf8845e,11*s,10,0,57,71,68);
    rod(g,brown,[0,38,0],[4,53,0],3);
    leaf(g,13,51,0,.4);
    return;
  }
  g.rotation.x=.4;
  cylinder(g,name==='Obst'?oak:sea,0,-4,0,32,34,48);
  ring(g,cream,0,13,0,47,3).rotation.x=Math.PI/2;
  if(name==='Obst'){
    for(const [x,z,c] of [[-19,13,red],[17,14,lime],[0,-14,orange]]){
      oval(g,c,x,22,z,38);
      rod(g,brown,[x,36,z],[x+3,47,z],1.7);
      leaf(g,x+8,44,z,.32);
    }
  }else{
    for(let i=0;i<12;i++){
      const a=i*2.4,r=10+2*i;
      block(g,[orange,red,lime,cream][i%4],r*Math.cos(a),24-.66*i,r*Math.sin(a),20,20,20)
        .rotation.set(.3,a,.4);
    }
  }
}

function vegetable(g,name){
  if(name==='Kilogramm'){
    cylinder(g,ink,0,2,0,39,58,26);
    cylinder(g,steel,0,-24,0,39,6);
    ring(g,ink,0,42,0,15,6);
    block(g,gold,0,12,33,5,23,4).rotation.x=-.2;
    block(g,gold,-4,20,32,12,5,4).rotation.z=.62;
    return;
  }
  if(name==='Gurke'){
    g.rotation.z=-.42;
    oval(g,0x45833c,0,22,0,42,132,42);
    for(let i=0;i<9;i++)oval(g,0x80b153,i%2?7:-6,i*10-16,16,5,6,6);
    cylinder(g,green,0,88,0,4,9);
    return;
  }
  if(name==='Knoblauch'){
    for(let i=0;i<7;i++){
      const a=turn*i/7;
      oval(g,i%2?snow:0xeedcbb,20*Math.cos(a),7,20*Math.sin(a),34,59,34);
    }
    cylinder(g,cream,0,38,0,22,46,6);
    cylinder(g,oak,0,-20,0,14,4);
    return;
  }
  if(name==='Spinat'){
    for(let i=-2;i<=2;i++){
      const stalk=node(g,0,-24,i*5);
      stalk.rotation.z=i*.36;
      cylinder(stalk,lime,0,25,0,3,56);
      oval(stalk,i%2?green:0x5ca143,0,61,0,39,56,11);
      block(stalk,lime,0,53,6,2,37,2);
    }
    cylinder(g,red,0,-10,0,15,9);
    return;
  }
  if(name==='Erbse'){
    oval(g,green,0,14,-4,110,43,33);
    for(const x of [-34,-11,12,35])oval(g,lime,x,18,11,23);
    oval(g,0x4ca450,0,4,19,104,17,14);
    leaf(g,45,27,0,.4);
    return;
  }
  // Loose potatoes in a red mesh sack.
  for(const s of sides)for(const y of [-7,24])oval(g,oak,s*16,y,s*5,47,42,52);
  for(let i=0;i<9;i++){
    const a=turn*i/9;
    const p=[42*Math.sin(a),9,34*Math.cos(a)];
    rod(g,red,[0,-34,0],p,1.35);
    rod(g,red,p,[0,59,0],1.35);
  }
  for(const y of [-11,9,29]){
    const hoop=ring(g,red,0,y,0,y===9?42:36,1.5);
    hoop.rotation.x=Math.PI/2;hoop.scale.y=.82;
  }
  cylinder(g,green,0,54,0,11,8);
  cylinder(g,red,0,64,0,7,13,14);
}

function jar(g,name){
  const jam=name==='Marmelade',cheese=name==='Frischkäse',r=cheese?42:33;
  const c=jam?0xa72a42:cheese?snow:0xe4b858;
  const cap=jam?red:cheese?blue:green;
  cylinder(g,c,0,cheese?0:10,0,r-4,cheese?42:72,r);
  cylinder(g,cap,0,cheese?23:48,0,r+2,10);
  cylinder(g,cream,0,cheese?0:14,0,r+.25,32);
  for(const x of [-7,7])disc(g,cap,x,cheese?0:13,r+1,9);
  leaf(g,3,cheese?9:25,r+1,.3);
}

function beverage(g,name){
  const [drink,cap,fruitColor]={
    Apfelsaft:[0xe4a424,green,red],
    Mineralwasser:[sky,blue,snow],
    Apfelschorle:[0xeecf69,red,lime],
    Eistee:[0xb8601e,orange,0xffaf83],
    Kakao:[brown,0x367aa2,brown]
  }[name];
  cylinder(g,drink,0,10,0,24,76,25);
  cylinder(g,drink,0,56,0,25,16,12);
  cylinder(g,cap,0,70,0,13,13);
  cylinder(g,snow,0,17,0,25.6,42);
  cylinder(g,cap,0,36,0,26,4);
  cylinder(g,cap,0,-2,0,26,4);
  if(name==='Mineralwasser'){
    panel(g,blue,0,16,26,[[-15,-8],[-1,12],[4,5],[9,9],[17,-8]],1);
  }else if(name==='Kakao'){
    for(const x of [-6,6])oval(g,brown,x,17,26,10,20,3).rotation.z=-.48;
  }else{
    disc(g,fruitColor,0,15,26,12);
    leaf(g,6,26,27,.44);
    if(name==='Apfelschorle')for(const [x,y] of [[-14,24],[13,17],[-12,10]])ring(g,blue,x,y,27,3,1);
  }
}

function packageModel(g,name){
  if(name==='Karton'||name==='Verpackung'){
    block(g,oak,0,-22,0,80,4,53);
    for(const s of sides){
      block(g,oak,38*s,4,0,4,55,53);
      block(g,0xd5a066,0,4,25*s,80,55,4);
      block(g,0xe8b979,0,39,34*s,80,3,25).rotation.x=-s*.78;
      block(g,brown,0,19,s*27,18,5,1.5);
    }
    if(name==='Verpackung'){
      block(g,cream,0,10,0,58,63,38);
      block(g,sea,0,24,29,12,65,2);
    }
    return;
  }
  const coffee=name==='Kaffeepulver',flour=name==='Mehl',noodles=name==='Packung';
  const base=coffee?brown:flour?snow:noodles?gold:cream;
  const trim=coffee?gold:flour?blue:noodles?red:green;
  const height=name==='Päckchen'?59:88,y=height/2-24;
  slab(g,base,0,y,0,68,height,39,5);
  block(g,trim,0,y+height/2-2,0,68,8,36);
  block(g,trim,0,-17,0,68,8,41);
  if(noodles){
    block(g,orange,0,19,20,43,51,1.2);
    for(let i=-3;i<=3;i++)block(g,cream,i*6,19,21,3,47,1);
  }else{
    disc(g,trim,0,y+5,20,20);
    if(flour){
      block(g,gold,0,y+3,22,2,28,2);
      for(const s of sides)for(let i=0;i<3;i++)oval(g,gold,s*5,y+i*7,22,6,11,3).rotation.z=-s*.65;
    }else if(coffee){
      oval(g,brown,0,y+5,22,18,29,4).rotation.z=-.47;
      block(g,cream,0,y+5,24,1.5,23,1).rotation.z=-.47;
    }else leaf(g,0,y+5,22,.55,cream);
  }
}

function cart(g){
  g.rotation.y=-.44;
  for(const s of sides){
    for(const x of [-27,30])disc(g,ink,x,-18,18*s,8,6);
    rod(g,steel,[-26,-12,s*18],[35,-12,s*18],2.7);
    rod(g,steel,[-26,-12,s*18],[-35,44,s*23],3);
    for(let i=0;i<=6;i++)rod(g,steel,[-29+i*10,8,s*18],[-33+i*12,43,s*23],1.6);
    for(const y of [8,25,43])block(g,y===43?red:steel,2,y,s*(17+y*.13),70+y*.18,4,3);
  }
  for(const x of [-34,39])block(g,red,x,43,0,4,5,47);
  for(const y of [8,24])block(g,steel,30+y*.2,y,0,3,3,42);
  block(g,steel,0,8,0,66,4,37);
  block(g,red,-42,49,0,9,8,56);
  for(const s of sides)rod(g,steel,[-33,42,s*22],[-43,49,s*22],2);
  oval(g,lime,10,37,1,38);
  oval(g,red,-13,33,-7,31);
}

function coin(g,x,y,z,r,metal=gold){
  const c=node(g,x,y,z);
  c.scale.setScalar(r/30);
  disc(c,metal,0,0,0,30,7);
  for(const s of sides){
    disc(c,0xe6e1d4,0,0,s*4,22);
    ring(c,metal,0,0,s*4,26,1);
    block(c,metal,0,0,6*s,5,27,2);
    block(c,metal,-4,9,6*s,11,5,2).rotation.z=.62;
    block(c,metal,0,-12,6*s,15,4,2);
  }
}
function banknote(g,x,y,z,angle,c){
  const bill=node(g,x,y,z);
  bill.rotation.z=angle;
  block(bill,c,0,0,0,93,51,2.4);
  for(const s of sides){
    block(bill,cream,-5,0,s*1.6,72,43,1);
    disc(bill,c,-16,0,s*2.6,15);
    block(bill,c,18,0,s*2.6,12,42,1.5);
    for(let i=0;i<3;i++) block(bill,c,-14+i*10,-13,3*s,5,9,2);
    block(bill,cream,38,12,2*s,7,9,1);
  }
}
function payment(g,name){
  if(name==='Münze'){coin(g,0,15,0,37);return;}
  if(name==='Kleingeld'||name==='Wechselgeld'){
    if(name==='Wechselgeld')banknote(g,0,30,-15,.08,sea);
    coin(g,-18,13,0,26,0xcc814a);
    coin(g,20,21,6,24);
    coin(g,1,-1,14,18,0xc58244);
    return;
  }
  if(name==='Geld'||name==='Geldschein'){
    if(name==='Geld'){
      banknote(g,4,26,-9,.29,green);
      banknote(g,1,24,-4,.09,red);
    }
    banknote(g,0,17,0,-.08,blue);
    if(name==='Geld')coin(g,18,4,10,19);
    return;
  }
  if(name==='Kreditkarte'){
    slab(g,blue,0,17,0,96,59,5,5);
    block(g,ink,0,30,-3,95,11,1);
    slab(g,gold,-26,25,3,18,14,1.5,2);
    for(const i of [-1,0,1])block(g,brown,-26,25+i*4,4,16,1,.6);
    for(const s of sides)block(g,brown,-26+s*4,25,4,1,13,.6);
    for(let i=0;i<4;i++)block(g,snow,i*19-28,10,3,15,3,1);
    disc(g,orange,33,0,3,7);disc(g,red,23,0,4,7);
    return;
  }
  if(name==='Rechnung'||name==='Einkaufsliste'){
    const list=name==='Einkaufsliste';
    slab(g,list?sea:ink,0,18,0,67,92,6);
    block(g,snow,0,18,4,60,83,2);
    slab(g,steel,0,57,6,32,12,3);
    for(let i=0;i<5;i++){
      const y=43-i*11;
      block(g,ink,list?4:-6,y,6,29+i%3*5,2,1.5);
      if(list){
        block(g,green,-22,y,6,7,7,1);
        block(g,snow,-22,y,7,4,4,1);
      }else block(g,steel,20,y,6,10,3,1.5);
    }
    if(!list)block(g,red,0,-8,6,52,3,1);
    return;
  }
  const discount=name==='Rabatt',color=discount?red:name==='Preis'?gold:sea;
  ring(g,oak,0,53,0,16,2.3);
  panel(g,color,0,0,0,[[-34,-22],[-34,33],[-10,55],[10,55],[34,33],[34,-22]],7);
  disc(g,ink,0,44,4,4);
  if(name==='Preis'){
    ring(g,ink,5,12,4,15,3);
    block(g,color,22,12,6,15,20,3);
    for(const y of [8,16])block(g,ink,-4,y,8,29,4,1);
  }else{
    block(g,snow,0,11,5,5,47,3).rotation.z=-.66;
    for(const s of sides)ring(g,snow,-13*s,11+10*s,5,6,2.5);
  }
}

function ticket(g,name){
  const day=name==='Tageskarte',line=name==='Linie'||name==='Fahrt'||name==='Strecke';
  const trim=day?orange:name==='Einzelticket'?sea:blue;
  slab(g,snow,0,21,0,102,61,6,5);
  for(const s of sides){
    block(g,trim,0,44,3*s,100,10,2);
    block(g,trim,0,-3,3*s,94,4,2);
  }
  if(line){
    rod(g,red,[-40,9,5],[-10,9,5],2.7);
    rod(g,red,[-10,9,5],[11,29,5],2.7);
    rod(g,red,[11,29,5],[40,29,5],2.7);
    for(const [x,y] of [[-38,9],[-10,9],[11,29],[38,29]]){
      disc(g,ink,x,y,6,5);disc(g,snow,x,y,8,3);
    }
    return;
  }
  for(let i=0;i<8;i++)block(g,ink,20+i*3.1,19,4,i%2?1:2,30,1);
  for(let i=0;i<6;i++)block(g,red,13,45-i*10,5,2,6,1);
  if(day){
    disc(g,gold,-16,20,4,10);
    for(let i=0;i<8;i++){
      const a=i*turn/8;
      block(g,orange,-16+Math.sin(a)*15,20+Math.cos(a)*15,4,2.8,6,1).rotation.z=-a;
    }
  }else if(name==='Fahrpreis')coin(g,-14,18,9,19);
  else{
    panel(g,trim,-14,19,4,[[-23,-4],[2,-4],[2,-13],[21,0],[2,13],[2,4],[-23,4]],2);
    if(name==='Ticket')block(g,steel,-18,7,4,31,2,1);
  }
}

function roadVehicle(g,name){
  const boxVan=name==='Lastwagen'||name==='Krankenwagen';
  const ambulance=name==='Krankenwagen',ev=name==='Elektroauto';
  const c=ambulance?snow:ev?sea:boxVan?blue:red;
  g.position.y=8;g.rotation.y=.42;
  slab(g,c,0,8,0,102,29,44,6);
  slab(g,c,boxVan?-31:-1,28,0,boxVan?39:69,37,43,8);
  if(boxVan)block(g,snow,20,29,0,60,50,45);
  for(const s of sides){
    for(const x of [-32,32]){
      disc(g,ink,x,-7,s*22,12,8);disc(g,steel,x,-7,s*26,6);
    }
    if(boxVan){
      slab(g,glass,-31,31,22*s,30,20,2,2);
      if(ambulance){
        block(g,red,21,29,23*s,29,8,2);
        block(g,red,21,29,23*s,8,29,2);
        block(g,red,2,8,23*s,94,5,2);
        cylinder(g,blue,-31,50,s*12,6,9);
      }else for(let i=0;i<5;i++)block(g,steel,1+i*10,29,s*23,2,42,1.2);
    }else{
      for(const x of [-17,14])slab(g,glass,x,31,s*22,27,21,1.7);
      if(ev)panel(g,gold,1,7,23*s,[[-12,-1],[-1,-1],[-4,-11],[13,3],[2,3],[5,11]],2);
    }
    block(g,snow,-51,9,15*s,2,8,10);
    block(g,red,51,9,15*s,2,8,10);
  }
  block(g,glass,boxVan?-51:-35,31,0,2,20,37);
  block(g,ink,-51,0,0,3,5,41);
}

function tram(g,name){
  const rail=name==='S-Bahn',bus=name==='Verkehrsmittel';
  const c=rail?red:bus?blue:gold;
  g.rotation.y=.47;
  slab(g,c,0,15,0,108,58,43,6);
  block(g,glass,-54,23,0,2,29,37);
  for(const s of sides){
    for(const x of [-33,33]){
      disc(g,ink,x,-13,s*19,bus?11:8,7);
      disc(g,steel,x,-13,s*23,4);
    }
    block(g,rail?gold:snow,0,4,22*s,106,5,2);
    for(let i=0;i<5;i++)slab(g,glass,i*19-38,24,22*s,16,22,2,2);
    for(const x of [-19,19])block(g,ink,x,4,s*22,2,33,2);
    block(g,snow,-54,1,s*14,2,6,9);
  }
  block(g,steel,10,46,0,44,5,30);
  if(!bus){
    rod(g,ink,[-14,45,0],[3,56,0],1.6);
    rod(g,ink,[3,56,0],[-15,69,0],1.6);
    block(g,ink,-15,69,0,4,3,37);
  }
}
function scooter(g,name){
  const small=name==='Roller',c=small?sky:name==='Moped'?red:orange;
  const r=small?10:15;
  for(const x of [-34,34]){
    disc(g,ink,x,-7,0,r,13);
    for(const s of sides)disc(g,steel,x,-7,7*s,r*.58);
  }
  rod(g,steel,[34,-7,0],[22,40,0],3);
  block(g,ink,22,40,0,7,5,36);
  oval(g,snow,28,32,0,11,11,15);
  rod(g,c,[-34,-5,0],[30,-5,0],4);
  if(small){
    oval(g,c,-21,5,0,48,29,21);
    slab(g,ink,-22,19,0,42,9,20);
    rod(g,c,[20,-1,0],[28,26,0],6);
  }else{
    rod(g,c,[0,-3,0],[24,27,0],4);
    rod(g,c,[-34,-6,0],[-11,21,0],4);
    slab(g,ink,-17,22,0,47,10,22);
    oval(g,c,11,22,0,33,21,27);
    slab(g,steel,-5,6,0,27,19,24);
    block(g,steel,-18,-6,13,44,6,6).rotation.z=-.18;
  }
  g.position.y=12;
}
function boat(g,name){
  g.rotation.y=-.32;
  panel(g,blue,0,0,0,[[-55,7],[57,7],[36,-19],[-40,-19]],41);
  block(g,red,0,5,0,108,6,43);
  const ferry=name==='Fähre';
  slab(g,snow,ferry?-19:0,23,0,ferry?51:81,32,38);
  for(const s of sides)for(let i=0;i<(ferry?3:5);i++)
    block(g,glass,-31+i*15,27,19.5*s,11,10,2);
  cylinder(g,ink,-20,47,0,7,21);
  cylinder(g,red,-20,50,0,7.3,7);
  if(ferry){
    const car=node(g,26,15,0);roadVehicle(car,'Fahrzeug');car.position.y=16;car.scale.setScalar(.39);
  }else{
    block(g,snow,12,47,0,39,16,28);
    block(g,glass,12,48,15,34,8,2);
  }
}

function station(g,name){
  if(name==='Schiene'){
    g.rotation.set(.91,-.22,.08);g.position.y=15;
    for(let i=-2;i<=2;i++)block(g,brown,0,0,i*21,73,7,10);
    for(const s of sides){
      block(g,ink,22*s,5,0,10,5,107);
      block(g,steel,22*s,11,0,6,9,107);
    }
  }else if(name==='Rolltreppe'){
    g.rotation.y=-.59;
    for(let i=0;i<9;i++)block(g,steel,i*10-40,i*8-15,0,10,8,36);
    for(const s of sides){
      rod(g,ink,[-45,3,18*s],[45,75,18*s],3.2);
      block(g,sky,0,23,18*s,114,24,3).rotation.z=.675;
    }
  }else if(name==='Aufzug'){
    block(g,steel,0,22,0,75,94,38);
    block(g,ink,0,17,20,61,79,3);
    for(const s of sides){
      block(g,0xbcc4c2,s*14,17,23,25,74,3);
      panel(g,s<0?lime:red,s*7,62,20,[[-5,-4],[0,4],[5,-4]],2).rotation.z=s>0?Math.PI:0;
    }
    block(g,ink,34,21,20,5,14,3);disc(g,gold,34,24,22,2);
  }else if(name==='Sitzplatz'){
    g.rotation.y=-.47;
    block(g,steel,0,-12,0,18,24,18);
    block(g,ink,0,-22,0,52,5,38);
    slab(g,blue,0,6,0,65,16,56);
    slab(g,blue,0,34,-23,64,61,13,9).rotation.x=-.14;
    slab(g,sky,0,54,-17,50,12,8);
    for(const s of sides)block(g,ink,s*33,17,-6,6,7,43);
  }else if(name==='Fahrradschloss'){
    ring(g,steel,0,42,0,23,5);
    for(const s of sides)block(g,steel,s*23,22,0,10,44,10);
    slab(g,ink,0,2,0,69,32,27,6);
    disc(g,gold,0,3,14,11);block(g,ink,0,3,16,4,13,2);
  }else if(name==='Station'||name==='U-Bahnhof'){
    block(g,steel,0,-16,0,96,12,63);
    for(const x of [-39,39])block(g,ink,x,17,-15,6,57,6);
    block(g,blue,0,48,0,99,8,61);
    block(g,glass,0,18,-20,80,54,4);
    block(g,red,0,2,0,60,7,20);
    for(const x of [-25,25])block(g,steel,x,-6,0,7,12,13);
    if(name==='U-Bahnhof'){
      slab(g,blue,0,48,33,38,38,4);
      for(const s of sides)block(g,snow,s*9,51,36,6,20,2);
      block(g,snow,0,40,36,24,5,2);
    }
  }else{
    block(g,ink,0,15,0,72,84,38);
    block(g,steel,0,-17,21,80,16,19);
    slab(g,name==='Eingang'?blue:green,0,47,20,75,29,4);
    const arrow=panel(g,snow,0,47,23,[[-20,-3],[3,-3],[3,-10],[18,0],[3,10],[3,3],[-20,3]],2);
    arrow.rotation.z=name==='Eingang'?Math.PI:0;
    if(name==='Fundbüro'){
      block(g,oak,0,1,18,82,18,28);
      ring(g,cream,0,29,9,7,2);
      slab(g,red,0,17,13,37,19,17);
    }else{
      for(const s of sides)block(g,sky,s*25,11,19,16,42,3);
    }
  }
}

function waymark(g,name){
  cylinder(g,ink,0,-22,0,22,7);
  cylinder(g,steel,0,8,0,4,58);
  if(name==='Signal'){
    slab(g,ink,0,37,0,37,63,18);
    for(const s of sides){
      disc(g,s<0?0x54dc74:0x922720,0,37+s*14,10,11);
      block(g,ink,0,49+s*14,10,26,3,13);
    }
  }else if(name==='Parkplatz'){
    slab(g,blue,0,38,0,64,60,6);
    block(g,snow,-10,38,4,7,40,2);
    ring(g,snow,1,46,5,11,3.8);
  }else if(name==='Ziel'){
    panel(g,red,0,0,0,[[-34,41],[34,41],[0,0]],8);
    disc(g,red,0,41,0,34,8);disc(g,snow,0,41,5,15);
  }else if(name==='Wegweiser'){
    for(const s of sides){
      const shape=panel(g,s<0?gold:cream,0,42+12*s,4,[[-37,-10],[24,-10],[38,0],[24,10],[-37,10]],5);
      shape.rotation.z=s<0?0:Math.PI;
      block(g,ink,0,42+12*s,7,31,4,1);
    }
  }else{
    disc(g,blue,0,37,0,33,7);
    panel(g,snow,0,37,5,[[-24,-5],[2,-5],[2,-16],[24,0],[2,16],[2,5],[-24,5]],2)
      .rotation.z=name==='Richtung'?Math.PI/2:0;
  }
}
function streets(g,name){
  g.rotation.set(.86,-.25,.04);g.position.y=12;
  block(g,0x80975c,0,-3,0,94,7,99);
  const road=0x50565c;
  if(name==='Kurve'){
    for(let i=0;i<=10;i++){
      const a=i*Math.PI/20;
      const x=-45+55*Math.cos(a),z=45-55*Math.sin(a);
      block(g,road,x,i*.15,z,44,14,14).rotation.y=a;
      if(i%2)block(g,snow,x,9,z,3,1,9).rotation.y=a;
    }
    return;
  }
  block(g,name==='Weg'?oak:road,0,2,0,54,5,99);
  if(name==='Kreuzung'||name==='Ecke')block(g,road,name==='Ecke'?23:0,3,0,name==='Ecke'?48:94,5,48);
  if(name==='Gehweg'||name==='Seite')for(let i=-2;i<=2;i++)block(g,cream,-34,5,i*19,25,8,18);
  if(name==='Zebrastreifen'){
    for(let i=-2;i<=2;i++)block(g,snow,i*11,5,0,6,1.5,35);
  }else if(name==='Ende'){
    block(g,red,0,18,-16,68,16,5);
    for(const i of [-2,-1,0,1,2])block(g,snow,i*14,18,-13,7,15,1).rotation.z=-.42;
  }else if(name!=='Weg'){
    for(let i=-2;i<=2;i++)block(g,snow,0,6,i*20,3,1,13);
  }
  if(name==='Weg'||name==='Ecke'||name==='Seite'){
    cylinder(g,brown,35,12,-29,3,30);
    oval(g,lime,35,33,-29,26,35,26);
  }
}

function building(g,name){
  g.rotation.y=-.31;
  if(['Stadt','Stadtteil','Stadtrand','Zentrum','Platz'].includes(name)){
    block(g,0x87a663,0,-18,0,97,9,70);
    block(g,steel,0,-13,5,91,3,40);
    for(let i=-1;i<=1;i++){
      const h=name==='Stadtrand'?26:name==='Zentrum'&&!i?95:50+i*15;
      block(g,[oak,cream,0x88afc6][i+1],i*29,h/2-13,-15,26,h,25);
      for(let j=0;j<h-9;j+=15)for(const x of [-6,6])block(g,glass,i*29+x,j-3,-2,7,9,2);
    }
    if(name==='Platz'){
      cylinder(g,steel,0,-6,13,19,12);cylinder(g,sky,0,1,13,17,4);cylinder(g,sky,0,12,13,4,20);
    }else for(const x of [-32,30]){cylinder(g,brown,x,-2,16,3,19);oval(g,green,x,15,16,22);}
    return;
  }
  if(name==='Turm'||name==='Kirche'){
    if(name==='Kirche'){
      block(g,cream,12,-1,-10,75,44,43);
      panel(g,red,13,21,-10,[[-44,0],[0,28],[44,0]],49);
      block(g,brown,19,-6,13,17,32,3);
    }
    const x=name==='Kirche'?-21:0;
    block(g,oak,x,12,4,34,70,37);
    cylinder(g,0x414c5b,x,65,4,32,39,0,4).rotation.y=.78;
    disc(g,snow,x,29,23,12);block(g,ink,x,33,25,2,9,1);
    block(g,ink,x+4,29,25,8,2,1);
    if(name==='Kirche'){block(g,ink,x,87,4,3,16,3);block(g,ink,x,90,4,11,3,3);}
    return;
  }
  const shop=name==='Supermarkt'||name==='Geschäft';
  const trim=name==='Apotheke'?green:name==='Postamt'?gold:name==='Krankenhaus'?blue:red;
  block(g,cream,0,10,0,86,66,51);
  block(g,trim,0,42,0,93,9,56);
  block(g,glass,0,-5,26,20,36,3);
  for(const s of sides){
    block(g,glass,27*s,0,26,22,25,4);
    block(g,glass,43*s,7,0,2,26,30);
  }
  if(shop){
    for(let i=-4;i<=4;i++)block(g,i%2?snow:red,i*10,29,34,10,6,25).rotation.x=.4;
    if(name==='Supermarkt')block(g,blue,0,52,0,75,13,27);
  }else if(name==='Rathaus'){
    panel(g,oak,0,45,0,[[-49,0],[0,26],[49,0]],54);
    for(const x of [-36,-15,15,36])cylinder(g,snow,x,8,31,4,61);
    disc(g,snow,0,55,28,8);
  }else if(name==='Apotheke'||name==='Krankenhaus'){
    const c=name==='Apotheke'?green:blue;
    slab(g,snow,0,44,22,39,38,15);
    block(g,c,0,44,31,31,10,3);block(g,c,0,44,31,10,31,3);
  }else if(name==='Postamt'){
    block(g,gold,0,36,32,55,33,8);
    panel(g,ink,0,42,37,[[-18,4],[18,4],[0,-9]],1);
    panel(g,gold,0,44,38,[[-15,4],[15,4],[0,-6]],1);
  }else if(name==='Parkhaus'){
    for(let i=0;i<3;i++)block(g,ink,0,9+i*13,28,80,8,3);
    const sign=node(g,23,21,29);sign.scale.setScalar(.54);waymark(sign,'Parkplatz');
  }else{
    for(const x of [-26,0,26])block(g,glass,x,26,27,18,14,2);
  }
}

const builders=new Map();
function use(build,nouns){
  for(const name of nouns.split(' '))builders.set(name,build);
}
use(fruit,'Obst Pfirsich Obstsalat Stück');
use(vegetable,'Gurke Netz Spinat Erbse Knoblauch Kilogramm');
use(jar,'Apfelmus Marmelade Frischkäse');
use(beverage,'Apfelsaft Mineralwasser Eistee Kakao Apfelschorle');
use(packageModel,'Mehl Kaffeepulver Packung Verpackung Produkt Karton Päckchen');
use(cart,'Einkaufswagen');
use(payment,'Einkaufsliste Preis Münze Geld Angebot Geldschein Kreditkarte Kleingeld Rabatt Rechnung Wechselgeld');
use(ticket,'Ticket Linie Fahrpreis Einzelticket Tageskarte Fahrt Strecke');
use(tram,'S-Bahn Straßenbahn Verkehrsmittel');
use(roadVehicle,'Fahrzeug Lastwagen Elektroauto Krankenwagen');
use(scooter,'Motorrad Roller Moped');
use(boat,'Fähre Schiff');
use(station,'U-Bahnhof Station Eingang Rolltreppe Aufzug Schiene Fundbüro Ausgang Sitzplatz Fahrradschloss');
use(waymark,'Signal Verkehrszeichen Parkplatz Richtung Ziel Wegweiser');
use(streets,'Straße Gehweg Kreuzung Zebrastreifen Ecke Kurve Weg Seite Ende');
use(building,'Geschäft Supermarkt Parkhaus Stadt Zentrum Stadtteil Rathaus Apotheke Turm Kirche Postamt Stadtrand Krankenhaus Gebäude Platz');

export function makeMarketItem({word}){
  if(word==='Einkaufstasche')return makeBag();
  if(word==='Orangensaft')return makeJuice();
  // People and abstract terms without an unambiguous silhouette use the
  // standard word card. Never infer artwork or colours from the article.
  const build=builders.get(word);
  if(!build)return null;
  const model=new Group();
  model.rotation.set(.16,-.16,.06);
  build(model,word);
  const root=new Group();
  root.name=word;
  const shape=solid(model);
  root.scale.setScalar(.001);
  root.add(shape);
  return root;
}
