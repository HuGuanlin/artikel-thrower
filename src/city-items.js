import {
  Group, Mesh, MeshStandardMaterial, Shape, ExtrudeGeometry, CylinderGeometry,
  SphereGeometry, BoxGeometry, TorusGeometry, CatmullRomCurve3, TubeGeometry, Vector3
} from 'three';
import {makeMarketItem} from './market-items.js';
import {makeStudyItem} from './study-items.js';
import {makeTravelItem} from './travel-items.js';
import {makeTripItem} from './trip-items.js';

const ink=0x202732,navy=0x223e5b,steel=0x94a2ac,white=0xf8f8ed,cream=0xffecc9,
  blue=0x2368ae,sky=0x74c9df,teal=0x16877b,mint=0x85d7b8,orange=0xe97028,
  red=0xd23e31,yellow=0xffc235,oak=0xb5713f,umber=0x70422d,green=0x589847;
const both=[-1,1],half=Math.PI/2;

// Coordinates in millimetres. Keep all moving parts attached to the grip.
function node(g,x=0,y=0,z=0){
  const child=new Group();
  child.position.set(x,y,z);
  g.add(child);
  return child;
}
function shape(g,c,geo,x,y,z){
  const m=new Mesh(geo,new MeshStandardMaterial({color:c,
    metalness:c===steel ? .46 : 0,roughness:c===steel ? .32 : .74}));
  m.position.set(x,y,z);
  g.add(m);
  return m;
}
function box(g,c,x,y,z,w,h,d){
  return shape(g,c,new BoxGeometry(w,h,d),x,y,z);
}
function slab(g,c,x,y,z,w,h,d,r=3){
  const a=w/2,b=h/2,t=Math.min(r,a,b);
  const s=new Shape();
  s.moveTo(-a+t,-b);
  for(const [u,v] of [[a-t,-b],[a,-b+t],[a,b-t],[a-t,b],[-a+t,b],[-a,b-t],[-a,-b+t]])s.lineTo(u,v);
  s.closePath();
  const geo=new ExtrudeGeometry(s,{depth:d,bevelEnabled:false});
  geo.translate(0,0,-d/2);
  return shape(g,c,geo,x,y,z);
}
function tube(g,c,x,y,z,r,h,top=r){
  return shape(g,c,new CylinderGeometry(top,r,h,16),x,y,z);
}
function disk(g,c,x,y,z,r,d=2){
  const m=tube(g,c,x,y,z,r,d);
  m.rotation.x=half;
  return m;
}
function ring(g,c,x,y,z,r,t){
  return shape(g,c,new TorusGeometry(r,t,8,24),x,y,z);
}
function oval(g,c,x,y,z,w,h=w,d=w){
  const m=shape(g,c,new SphereGeometry(1,14,9),x,y,z);
  m.scale.set(w/2,h/2,d/2);
  return m;
}
function bend(g,c,r,...points){
  const curve=new CatmullRomCurve3(points.map(p=>new Vector3(...p)));
  return shape(g,c,new TubeGeometry(curve,(points.length-1)*4,r,7,false),0,0,0);
}

function wheel(g,x,y,z,r){
  disk(g,ink,x,y,z,r,r*.75);
  for(const s of both){
    disk(g,steel,x,y,z+s*r*.38,r*.59,r*.09);
    disk(g,navy,x,y,z+s*r*.45,r*.23,r*.08);
  }
}
function car(g,c,police=false){
  slab(g,c,0,6,0,95,24,41,7);
  slab(g,c,5,21,0,58,29,39,12);
  for(const s of both){
    for(const x of [-30,30])wheel(g,x,-3,20*s,11);
    for(const x of [-6,17])slab(g,navy,x,25,20*s,20,14,2,3);
    if(police)box(g,blue,0,12,21*s,84,7,2);
    box(g,white,-47,10,14*s,3,7,9);
    box(g,red,47,10,14*s,3,7,9);
  }
  box(g,sky,-21,25,0,3,17,33).rotation.z=-.43;
  box(g,navy,-48,3,0,2,7,19);
  if(police){
    box(g,steel,4,36,0,10,3,28);
    for(const s of both)box(g,blue,4,41,10*s,10,7,8);
  }
}
function transport(g,n){
  g.rotation.set(.24,.43,0);
  g.position.y=8;
  if(n==='Auto'||n==='Polizei'){
    car(g,n==='Auto'?red:white,n==='Polizei');
  }else if(n==='Laster'||n==='Müllabfuhr'){
    const refuse=n==='Müllabfuhr';
    box(g,ink,0,0,0,95,12,37);
    slab(g,refuse?orange:red,-32,23,0,34,50,42,6);
    box(g,navy,-32,31,0,35,20,43);
    box(g,steel,-50,9,0,4,10,35);
    slab(g,refuse?green:cream,18,30,0,62,54,45,refuse?10:4);
    for(const s of both){
      for(const x of [-32,14,36])wheel(g,x,-6,20*s,10);
      box(g,white,-52,10,13*s,3,6,7);
      for(let x=-4;x<44;x+=10)box(g,refuse?teal:steel,x,31,s*23,3,41,2);
    }
    if(refuse){
      tube(g,yellow,-31,51,0,5,8);
      box(g,orange,49,12,0,10,20,41);
    }
  }else if(n==='Motor'){
    slab(g,steel,0,13,0,69,55,42,9);
    slab(g,ink,0,41,0,77,14,44);
    box(g,red,0,50,0,64,7,38);
    for(const x of [-24,-8,8,24]){
      bend(g,steel,4,[x,36,20],[x,34,32],[x,16,32],[x/2,8,29]);
      tube(g,navy,x,57,0,5,8);
    }
    for(const x of [-39,39])tube(g,ink,x,16,0,17,12).rotation.z=half;
    tube(g,steel,-46,16,0,9,4).rotation.z=half;
  }else if(n==='Reifen'){
    ring(g,ink,0,8,0,30,12);
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12;
      box(g,ink,40*Math.sin(a),8+40*Math.cos(a),0,7,5,19).rotation.z=-a;
    }
    for(const s of both)ring(g,navy,0,8,11*s,29,1.3);
  }else if(n==='Benzin'){
    slab(g,red,0,9,0,72,65,35,8);
    bend(g,red,5,[-10,38,0],[-5,52,0],[22,52,0],[29,36,0]);
    tube(g,ink,-24,44,0,10,11).rotation.z=.32;
    for(const s of both)box(g,0xad3121,0,7,18,5,63,4).rotation.z=.85*s;
    disk(g,yellow,0,7,20,10,2);
  }else if(n==='Tankstelle'){
    slab(g,red,-8,17,0,57,85,36,6);
    box(g,ink,-8,-22,0,65,7,41);
    slab(g,white,-8,38,19,48,32,4);
    box(g,navy,-8,43,22,39,13,2);
    for(const x of [-21,-9,3])box(g,teal,x,29,22,7,5,2);
    bend(g,ink,3.8,[17,46,0],[35,43,0],[42,8,0],[34,-10,0],[23,1,6],[24,22,10]);
    box(g,teal,25,23,10,10,24,11).rotation.z=-.23;
    bend(g,steel,2.4,[28,33,10],[28,42,10],[21,47,8]);
  }
}

function roads(g,n){
  if(n==='Bahnhof'){
    box(g,oak,0,4,0,97,46,36);
    for(const x of [-39,-26,26,39])box(g,sky,x,8,19,9,23,2);
    box(g,red,0,28,0,101,6,42);
    slab(g,cream,0,16,0,37,75,47,6);
    slab(g,navy,0,-1,24,24,34,2,5);
    box(g,steel,0,-1,26,2,34,2);
    disk(g,ink,0,35,25,14,4);
    disk(g,white,0,35,28,12);
    bend(g,ink,1.4,[0,45,30],[0,35,30],[7,32,30]);
    box(g,red,0,54,0,43,7,53);
    return;
  }
  if(n==='Baustelle'){
    for(const x of [-32,32]){
      box(g,navy,x,-15,0,21,8,40);
      box(g,steel,x,13,0,7,52,8);
      tube(g,yellow,x,48,0,7,15);
    }
    for(const y of [6,31]){
      box(g,white,0,y,5,94,15,5);
      for(let x=-38;x<=38;x+=19)box(g,red,x,y,8,9,14,1.5).rotation.z=-.46;
    }
    tube(g,orange,-13,-2,19,11,30,2);
    tube(g,white,-13,0,19,7,6,5.5);
    return;
  }
  if(n==='Garage'||n==='Tunnel'){
    const tunnel=n==='Tunnel';
    g.rotation.y=-.35;
    slab(g,tunnel?steel:cream,0,12,0,90,68,55,tunnel?19:3);
    slab(g,ink,0,7,28,68,57,4,tunnel?18:2);
    if(tunnel){
      box(g,navy,0,-20,17,83,4,71);
      box(g,white,0,-17,41,3,1,16);
      for(const x of [-32,32])disk(g,yellow,x,34,31,4);
    }else{
      box(g,red,0,48,0,97,8,62);
      for(let i=0;i<4;i++)box(g,steel,0,38-i*7,32,69,6,4);
      const a=node(g,0,-7,31);
      a.scale.setScalar(.52);
      a.rotation.y=half;
      car(a,blue);
    }
    return;
  }
  const bridge=n==='Brücke';
  g.rotation.set(bridge ? .34 : .9,-.35,0);
  g.position.y=11;
  box(g,ink,0,0,0,105,8,bridge?36:78);
  for(const z of both)box(g,white,0,4.7,z*(bridge?15:35),102,1,2);
  for(let x=-40;x<=40;x+=20)box(g,yellow,x,4.7,0,10,1,2);
  if(bridge){
    for(const s of both){
      box(g,steel,s*30,-9,0,10,25,31);
      for(const z of [-17,17]){
        box(g,red,s*30,26,z,6,50,5);
        bend(g,red,1.8,[s*50,4,z],[s*30,48,z],[s*16,28,z],[0,22,z]);
      }
    }
  }else if(n==='Stau'){
    for(let i=0;i<6;i++){
      const a=node(g,(i%3-1)*33,11,i<3?-17:17);
      slab(a,[yellow,blue,red,white,teal,orange][i],0,1,0,29,8,15);
      slab(a,navy,1,7,0,16,6,14);
      for(const x of [-9,9])disk(a,ink,x,-3,0,3,17);
    }
  }else{
    for(let i=0;i<2;i++)box(g,steel,20,18,i?-31:31,3,30,3);
    box(g,blue,20,33,0,4,16,58);
  }
}

function flight(g,n){
  if(n==='Kopfhörer'){
    const band=[[-34,10,0],[-36,39,0],[-24,59,0],[0,65,0],[24,59,0],[36,39,0],[34,10,0]];
    bend(g,ink,5,...band);
    bend(g,blue,6,...band.slice(2,5));
    for(const s of both){
      const cup=node(g,s*33,6,0);
      cup.rotation.z=-s*.18;
      oval(cup,ink,-s*5,0,0,20,45,38);
      tube(cup,blue,s*4,0,0,19,12).rotation.z=half;
      tube(cup,steel,s*11,0,0,11,3).rotation.z=half;
    }
    g.rotation.y=-.43;
  }else if(n==='Ladegerät'){
    slab(g,white,-9,16,0,42,49,35,5);
    for(const x of [-19,1])tube(g,steel,x,52,0,3,25);
    bend(g,navy,2.7,[-9,-6,0],[-5,-19,0],[24,-15,0],[32,0,0],[30,27,0]);
    slab(g,white,30,31,0,15,20,12);
    slab(g,steel,30,45,0,10,10,6,1);
  }else if(n==='Gepäckwagen'){
    g.rotation.y=-.48;
    box(g,steel,0,-6,0,83,6,41);
    for(const z of [-18,18]){
      for(const x of [-28,32])wheel(g,x,-14,z,8);
      bend(g,steel,2.6,[33,-5,z],[33,42,z],[45,61,z]);
    }
    disk(g,navy,45,61,0,4,43);
    for(const [x,y,w,h,c] of [[-6,9,63,23,blue],[-1,33,48,24,orange]]){
      slab(g,c,x,y,0,w,h,34);
      for(const s of both)box(g,cream,x+s*w*.27,y,0,4,h+.6,35);
      box(g,ink,x,y,18,16,5,4);
    }
  }else if(n==='Kulturbeutel'){
    slab(g,teal,0,7,0,79,51,39,9);
    box(g,navy,0,24,20,64,3,2);
    box(g,yellow,24,18,22,6,13,2);
    tube(g,white,-20,42,0,9,33);
    tube(g,blue,-20,60,0,7,5);
    tube(g,mint,2,43,0,8,30,11);
    box(g,orange,21,50,0,5,51,6).rotation.z=-.23;
    box(g,white,22,69,0,11,16,7).rotation.z=-.23;
  }else if(n==='Reisetasche'){
    g.rotation.y=-.38;
    for(const z of [-14,14])bend(g,umber,3,[-17,32,z],[-14,56,z],[0,61,z],[14,56,z],[17,32,z]);
    slab(g,oak,0,8,0,93,54,46,13);
    for(const x of [-18,18])box(g,umber,x,8,0,7,55,47);
    slab(g,umber,0,6,24,27,23,4);
    box(g,yellow,0,12,27,10,4,2);
  }else if(n==='Sicherheitsgurt'){
    g.rotation.z=.51;
    slab(g,navy,0,24,0,102,24,8);
    slab(g,steel,-15,24,0,32,34,13);
    box(g,ink,-16,24,7,16,14,2);
    slab(g,ink,14,24,0,37,42,20,6);
    slab(g,red,13,24,11,22,25,4,4);
  }else{
    g.rotation.y=-.49;
    if(n==='Fensterplatz'){
      slab(g,cream,29,26,0,6,97,72);
      oval(g,steel,25,45,7,4,41,28);
      oval(g,sky,23,45,7,3,32,20);
    }
    box(g,ink,0,-12,0,29,21,35);
    slab(g,blue,0,6,0,49,19,52,6);
    slab(g,navy,0,33,-22,51,75,14,7).rotation.x=-.14;
    slab(g,white,0,60,-16,38,19,7);
    for(const s of both)box(g,steel,s*25,22,0,7,8,44);
    for(const s of both)box(g,ink,s*11,16,4,24,3,7).rotation.y=s*.18;
    box(g,steel,0,18,6,10,3,8);
  }
}

function hotel(g,n){
  if(n==='Schlüsselkarte'){
    g.rotation.z=.16;
    slab(g,navy,0,20,0,85,56,4);
    box(g,teal,0,2,3,85,11,2);
    ring(g,yellow,-13,28,4,9,3);
    box(g,yellow,8,28,4,26,5,3);
    for(const x of [13,20])box(g,yellow,x,24,4,4,9,3);
    box(g,ink,0,35,-3,84,12,2);
  }else if(n==='Steckdose'){
    slab(g,white,0,18,0,73,73,16,7);
    disk(g,steel,0,18,9,28);
    disk(g,cream,0,18,11,23);
    ring(g,white,0,18,12,26,4);
    for(const s of both){
      disk(g,ink,s*13,18,13,4);
      box(g,steel,0,18+22*s,14,7,8,6);
    }
  }else if(n==='Fernbedienung'){
    g.rotation.z=-.24;
    slab(g,ink,0,24,0,39,95,16,8);
    disk(g,red,-10,61,9,4);
    for(let i=0;i<9;i++)disk(g,white,(i%3-1)*10,49-Math.floor(i/3)*10,9,3);
    ring(g,steel,0,12,9,10,3);
    disk(g,teal,0,12,9,5);
    for(const s of both)box(g,steel,s*8,-10,9,8,10,2);
  }else if(n==='Klimaanlage'){
    slab(g,white,0,33,0,101,43,35,6);
    slab(g,navy,0,22,18,90,12,3);
    for(const y of [20,25])box(g,steel,0,y,22,89,2,8).rotation.x=.4;
    slab(g,ink,30,40,18,22,9,2,1);
    disk(g,mint,35,40,20,2);
    for(const x of [-25,0,25])bend(g,sky,2,[x,16,20],[x-3,3,23],[x+2,-10,28]);
  }else if(n==='Schlafsack'){
    g.rotation.z=-.23;
    oval(g,teal,0,26,0,58,108,38);
    oval(g,ink,0,57,9,40,32,20);
    for(let i=0;i<5;i++)oval(g,i%2?teal:green,0,35-i*12,4,57-i*2,22,38);
    bend(g,yellow,1.8,[0,45,19],[0,24,24],[0,-14,22]);
    box(g,steel,0,36,24,5,9,4);
  }else{
    g.rotation.y=-.46;
    for(let i=0;i<7;i++)box(g,i%2?oak:umber,0,-15+i*8,0,78,8,58);
    for(const s of both){
      box(g,red,s*23,48,0,58,8,69).rotation.z=-s*.61;
      box(g,sky,s*24,15,30,17,18,2);
      box(g,cream,s*24,15,32,2,18,2);
    }
    for(let i=0;i<4;i++)box(g,oak,0,41+i*6,0,64-i*16,6,57);
    box(g,navy,0,1,31,19,37,4);
    box(g,steel,27,59,-12,10,39,10);
  }
}

function household(g,n){
  if(n==='Hammer'){
    g.rotation.z=.33;
    tube(g,oak,0,17,0,7,90,5);
    slab(g,steel,-9,54,0,48,21,19,4);
    tube(g,steel,-32,54,0,14,9).rotation.z=half;
    for(const z of [-5,5])bend(g,steel,4,[9,59,z],[24,54,z],[36,43,z]);
  }else if(n==='Zange'){
    for(const s of both){
      bend(g,red,6,[21*s,-17,0],[17*s,13,0],[8*s,29,0]);
      bend(g,steel,6,[10*s,28,0],[0,38,0],[-13*s,57,0],[-6*s,66,0]);
    }
    disk(g,navy,0,38,0,11,15);
    disk(g,steel,0,38,8,6);
  }else if(n==='Nagel'){
    g.rotation.z=-.42;
    tube(g,steel,0,31,0,5,71);
    tube(g,steel,0,-13,0,.2,18,5);
    tube(g,steel,0,68,0,16,6);
  }else if(n==='Werkzeug'){
    slab(g,red,0,8,0,89,51,43,6);
    box(g,ink,0,18,0,90,4,44);
    bend(g,ink,4,[-16,32,0],[-14,45,0],[14,45,0],[16,32,0]);
    for(const s of both)box(g,steel,s*25,17,23,11,19,4);
    const wrench=node(g,0,5,24);
    wrench.rotation.z=.27;
    ring(wrench,white,-13,0,0,5,2);
    box(wrench,white,0,0,0,20,4,2);
    for(const s of both)box(wrench,white,12,s*3,0,9,3,2).rotation.z=.62*s;
  }else if(n==='Wasserhahn'){
    g.rotation.y=-.43;
    tube(g,steel,-15,3,0,16,35);
    bend(g,steel,8,[-15,12,0],[-15,49,0],[-2,62,0],[22,56,0],[27,35,0]);
    tube(g,ink,27,34,0,9,6);
    disk(g,blue,-15,5,14,9,19);
    box(g,steel,-15,11,24,9,31,4).rotation.z=-.43;
    oval(g,sky,27,15,0,10,14,10);
    tube(g,sky,27,23,0,5,10,.5);
  }else if(n==='Wasserzähler'){
    tube(g,steel,0,17,0,13,99).rotation.z=half;
    disk(g,blue,0,17,0,36,32);
    disk(g,white,0,17,17,30,3);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      box(g,ink,25*Math.sin(a),17+25*Math.cos(a),19,2,6,1).rotation.z=-a;
    }
    box(g,ink,0,28,19,31,9,2);
    for(let i=0;i<5;i++)box(g,i<4?white:red,i*6-12,28,21,3,6,1);
    disk(g,red,0,10,20,4);
    box(g,red,6,14,21,17,2,2).rotation.z=.53;
  }else if(n==='Klingel'){
    slab(g,steel,0,22,0,54,84,20,6);
    for(let i=0;i<4;i++)box(g,ink,0,54-i*5,11,34,2,3);
    box(g,cream,0,27,11,41,12,3);
    disk(g,navy,0,4,12,14,4);
    disk(g,yellow,0,4,16,10,4);
  }else if(n==='Abfalleimer'){
    g.rotation.x=.37;
    tube(g,teal,0,13,0,24,65,35);
    tube(g,navy,0,46,0,33,1);
    ring(g,mint,0,46,0,35,3).rotation.x=half;
    for(const x of [-14,3,17])oval(g,white,x,45,x===3?-8:7,22,24,25);
  }else{
    const postal=n==='Schachtel';
    g.rotation.set(.41,-.39,.03);
    box(g,postal?0xcd9358:oak,0,15,0,75,60,54);
    if(postal){
      box(g,cream,0,15,0,16,61,55);
      box(g,white,15,23,28,32,18,1);
      for(let i=0;i<7;i++)box(g,ink,5+i*3,23,29,i%2?1:2,13,1);
    }else{
      for(const s of both){
        for(const y of [-10,40])box(g,umber,0,y,s*28,79,8,5);
        for(const x of [-34,34])box(g,umber,x,15,s*28,8,58,5);
        box(g,umber,0,15,28*s,73,9,5).rotation.z=.57;
      }
      for(const z of [-22,22])box(g,umber,0,46,z,79,5,8);
    }
  }
}

function office(g,n){
  if(n==='Monitor'||n==='Rechner'){
    box(g,steel,0,-14,0,48,6,32);
    box(g,ink,0,1,0,11,32,11);
    slab(g,ink,0,32,0,94,58,10);
    box(g,blue,0,33,6,84,46,2);
    box(g,white,2,34,8,58,35,1);
    box(g,sky,2,47,9,58,8,1);
    for(let i=0;i<3;i++)box(g,steel,0,37-i*7,9,38-i*5,2,1);
    if(n==='Rechner'){
      const kb=node(g,0,-5,24);
      kb.rotation.x=.62;
      box(kb,ink,0,0,0,74,20,3);
      for(let i=0;i<3;i++)box(kb,white,0,6-i*6,2,64,3,1);
    }
  }else if(n==='Festplatte'||n==='Laufwerk'){
    slab(g,steel,0,23,0,68,88,17);
    slab(g,ink,0,23,9,63,82,2);
    disk(g,steel,0,33,11,28);
    disk(g,sky,0,33,13,23);
    disk(g,navy,0,33,15,8);
    disk(g,white,0,33,16,4);
    disk(g,steel,-19,0,16,9,4);
    box(g,cream,-16,15,17,5,32,3).rotation.z=-.25;
    for(let i=0;i<9;i++)box(g,yellow,1+i*3,-16,11,2,6,2);
  }else if(n==='Kopierer'){
    g.rotation.set(.26,-.34,0);
    slab(g,cream,0,11,0,70,64,52);
    for(const y of [-11,3]){
      box(g,steel,0,y,27,63,12,3);
      box(g,ink,0,y+3,29,21,3,3);
    }
    box(g,navy,0,24,27,60,19,3);
    box(g,white,0,18,33,47,3,21);
    box(g,ink,0,44,0,77,6,57);
    slab(g,white,0,53,-2,76,15,54);
    box(g,steel,0,43,32,66,16,9);
    box(g,navy,-13,43,37,29,10,2);
    disk(g,teal,20,43,37,5);
  }else if(n==='Taste'){
    g.rotation.set(.61,-.3,0);
    slab(g,ink,0,11,0,79,50,45,8);
    slab(g,navy,0,33,0,71,22,39,7);
    box(g,white,2,45,5,31,2,4);
    box(g,white,16,45,-3,4,2,17);
    for(const s of both)box(g,white,-11,45,5+s*4,15,2,3).rotation.y=s*.67;
  }else if(n==='Mappe'){
    slab(g,orange,0,19,-6,89,61,6);
    slab(g,orange,-23,48,-6,39,16,6);
    for(const i of [0,1])slab(g,i?white:cream,0,24,i*4,81,56,4).rotation.z=i ? .09 : -.04;
    slab(g,yellow,0,12,11,90,50,5).rotation.x=-.19;
  }else{
    const chart=n==='Präsentation';
    if(chart){
      for(const s of both)box(g,ink,11*s,1,0,5,49,5).rotation.z=.34*s;
      box(g,ink,0,64,0,96,6,8);
    }
    slab(g,chart?cream:navy,0,chart?36:20,0,93,chart?56:75,5);
    box(g,white,0,chart?36:20,3,86,chart?52:69,2);
    if(chart){
      for(let i=0;i<4;i++)box(g,[blue,mint,red,yellow][i],-27+18*i,22+i*5,5,12,10+i*10,3);
    }else{
      box(g,teal,0,45,5,85,11,1);
      for(let i=0;i<5;i++){
        box(g,steel,0,36-i*11,5,84,1,1);
        box(g,steel,-40+i*20,13,5,1,48,1);
      }
    }
  }
}

function civic(g,n){
  if(n==='SIM-Karte'){
    slab(g,white,0,20,0,65,84,7,5);
    slab(g,yellow,0,17,5,50,59,3,7);
    for(const s of both){
      box(g,umber,s*9,17,7,1.8,58,1);
      box(g,umber,0,17+s*10,7,49,1.8,1);
    }
    box(g,blue,-12,54,4,29,6,2);
  }else if(n==='Briefkasten'){
    slab(g,yellow,0,19,0,71,75,38,7);
    box(g,ink,0,36,20,55,7,3);
    box(g,orange,0,42,23,60,6,11);
    box(g,white,0,14,20,33,20,2);
    for(const s of both)box(g,navy,s*8,19,22,18,2,2).rotation.z=.56*s;
    disk(g,steel,23,0,20,4);
    box(g,ink,23,0,22,2,5,1);
  }else if(n==='Urkunde'||n==='Diplom'){
    g.rotation.z=.09;
    slab(g,cream,0,22,0,68,87,6);
    for(const s of both){
      box(g,oak,s*29,22,4,1.6,78,1);
      box(g,oak,0,22+s*38,4,59,1.6,1);
      box(g,red,13+s*6,-1,6,7,24,2).rotation.z=s*.32;
    }
    for(let i=0;i<5;i++)box(g,navy,0,50-i*7,4,i?44-i*2:23,i?2:4,1);
    disk(g,red,13,10,8,11,3);
    ring(g,yellow,13,10,10,8,1.4);
  }else if(n==='Briefmarke'){
    slab(g,cream,0,23,0,64,76,6);
    for(const s of both){
      for(let x=-28;x<=28;x+=8)disk(g,cream,x,23+s*37,0,3.8,6);
      for(let y=-9;y<=55;y+=8)disk(g,cream,s*31,y,0,3.8,6);
    }
    box(g,sky,0,23,4,53,64,2);
    disk(g,yellow,11,42,6,8);
    box(g,teal,0,1,6,52,15,2);
    tube(g,white,-7,22,8,9,38,5);
    tube(g,red,-7,27,8,7.8,7);
    tube(g,red,-7,42,8,10,10,0);
  }else if(n==='Hörer'){
    g.rotation.z=-.42;
    bend(g,navy,8,[11,-18,0],[-4,-13,0],[-9,24,0],[-4,53,0],[11,59,0]);
    for(const y of [-15,57])tube(g,ink,10,y,0,14,22).rotation.z=half;
    for(const y of [-15,57])tube(g,steel,22,y,0,10,3).rotation.z=half;
  }else{
    g.rotation.z=.12;
    slab(g,cream,0,21,0,97,62,7);
    for(const s of both)box(g,oak,22*s,33,4,53,2,2).rotation.z=.58*s;
    disk(g,red,0,19,6,9,3);
    box(g,blue,34,40,-4,14,17,2);
    for(let i=0;i<3;i++)box(g,navy,0,24-i*7,-4,43-i*4,2,1.5);
  }
}

const builders=new Map();
function register(build,list){
  for(const name of list.split(' '))builders.set(name,build);
}
register(transport,'Auto Polizei Laster Müllabfuhr Motor Reifen Benzin Tankstelle');
register(roads,'Bahnhof Baustelle Garage Tunnel Brücke Autobahn Stau');
register(flight,'Kopfhörer Ladegerät Gepäckwagen Kulturbeutel Reisetasche Sicherheitsgurt Sitz Fensterplatz');
register(hotel,'Schlüsselkarte Steckdose Fernbedienung Klimaanlage Schlafsack Hütte');
register(household,'Hammer Zange Nagel Werkzeug Wasserhahn Wasserzähler Klingel Abfalleimer Schachtel Kiste');
register(office,'Monitor Rechner Festplatte Laufwerk Kopierer Taste Mappe Präsentation Tabelle');
register(civic,'SIM-Karte Briefkasten Urkunde Diplom Briefmarke Hörer Briefumschlag Einschreiben');

function reuse(build,names){
  for(const [name,target] of Object.entries(names)){
    builders.set(name,g=>{
      // Other builders already return metre-sized models at their own grip.
      const item=build({word:target});
      if(item){
        g.parent.scale.setScalar(1);
        g.rotation.set(0,0,0);
        g.add(item);
      }
    });
  }
}
reuse(makeMarketItem,{Motorroller:'Roller',Lift:'Aufzug',Haltepunkt:'Station'});
reuse(makeTravelItem,{Bahn:'Zug',Reisebus:'Bus',Fotoapparat:'Kamera',Mobiltelefon:'Handy',
  Kopfkissen:'Kissen',Personalausweis:'Ausweis',Führerschein:'Ausweis',Broschüre:'Reiseführer',
  Regenjacke:'Jacke',Krimi:'Buch',Passbild:'Foto'});
reuse(makeTripItem,{Kalender:'Datum',Terminkalender:'Datum',Doppelbett:'Doppelzimmer',
  Pension:'Hotel',Zeltplatz:'Campingplatz',Gebirge:'Berg'});
reuse(makeStudyItem,{Treppenhaus:'Treppe',Stufe:'Treppe',Ausdruck:'Papier',Möbelstück:'Sessel',Ferienhaus:'Haus'});

export function makeCityItem(word){
  const build=builders.get(word.word);
  if(!build)return null;
  const root=new Group();
  root.name=word.word;
  const g=node(root);
  // Scale the parent so grip offsets are converted from millimetres too.
  root.scale.setScalar(.001);
  g.rotation.set(.16,-.21,.04);
  build(g,word.word);
  return g.children.length?root:null;
}
