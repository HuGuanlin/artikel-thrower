import {
  Group, Mesh, MeshStandardMaterial, BoxGeometry, CylinderGeometry, SphereGeometry,
  TorusGeometry, Shape, ExtrudeGeometry, PlaneGeometry, CanvasTexture,
  SRGBColorSpace, Vector3
} from 'three';

// Miniatures in millimetres. The outer group stays at the grip, with +Z toward
// the viewer. Small parts are modelled on both sides where visible in flight.
const white=0xfff7dc, charcoal=0x20272f, glass=0x274359, steel=0x89949a;
const red=0xc9382e, yellow=0xf5b831, blue=0x286aab, teal=0x258573;
const brown=0x794025, wood=0xb6753f, gold=0xe6b656, navy=0x263953;
const tau=Math.PI*2;
const paints=new Map();
function group(parent,x=0,y=0,z=0){
  const g=new Group();
  g.position.set(x,y,z);
  parent.add(g);
  return g;
}
function mesh(g,color,geometry,x,y,z){
  if(!paints.has(color)) paints.set(color,new MeshStandardMaterial({
    color,roughness:color===glass ? .36 : .78,metalness:color===steel ? .22 : 0
  }));
  const m=new Mesh(geometry,paints.get(color));
  m.position.set(x,y,z);
  g.add(m);
  return m;
}
function box(g,c,x,y,z,w,h,d){
  return mesh(g,c,new BoxGeometry(w,h,d),x,y,z);
}
function oval(g,c,x,y,z,w,h=w,d=w){
  const m=mesh(g,c,new SphereGeometry(1,12,8),x,y,z);
  m.scale.set(w/2,h/2,d/2);
  return m;
}
function cyl(g,c,x,y,z,r,h,top=r){
  return mesh(g,c,new CylinderGeometry(top,r,h,16),x,y,z);
}
function disc(g,c,x,y,z,r,d=1){
  const m=cyl(g,c,x,y,z,r,d);
  m.rotation.x=Math.PI/2;
  return m;
}
function hoop(g,c,x,y,z,r,t){
  return mesh(g,c,new TorusGeometry(r,t,6,24),x,y,z);
}
function rod(g,c,a,b,r){
  const start=new Vector3(...a),end=new Vector3(...b);
  const center=start.clone().lerp(end,.5);
  const m=cyl(g,c,center.x,center.y,center.z,r,start.distanceTo(end));
  m.quaternion.setFromUnitVectors(new Vector3(0,1,0),end.sub(start).normalize());
  return m;
}
function polygon(g,c,x,y,z,points,d){
  const s=new Shape();
  points.forEach(([u,v],i)=>i?s.lineTo(u,v):s.moveTo(u,v));
  s.closePath();
  const geo=new ExtrudeGeometry(s,{depth:d,bevelEnabled:false});
  geo.translate(0,0,-d/2);
  return mesh(g,c,geo,x,y,z);
}
function slab(g,c,x,y,z,w,h,d,r=3){
  const a=w/2,b=h/2;
  return polygon(g,c,x,y,z,[[-a,-b+r],[-a+r,-b],[a-r,-b],[a,-b+r],
    [a,b-r],[a-r,b],[-a+r,b],[-a,b-r]],d);
}
// Printed detail is confined to the model surface, never to the game HUD.
function mark(g,x,y,z,w,h,label,background,ink){
  const canvas=document.createElement('canvas');
  canvas.width=192;canvas.height=Math.round(192*h/w);
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=background;ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle=ink;
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='900 '+Math.round(canvas.height*.94)+'px "Noto Sans SC","Noto Sans",sans-serif';
  ctx.fillText(label,96,canvas.height*.54,180);
  const map=new CanvasTexture(canvas);
  map.colorSpace=SRGBColorSpace;
  const m=new Mesh(new PlaneGeometry(w,h),new MeshStandardMaterial({map}));
  m.position.set(x,y,z);
  g.add(m);
}

function vehicle(g,name){
  const taxi=name==='Taxi', bus=name==='Bus', subway=name==='U-Bahn';
  const paint=taxi?0xffdd9b:bus?blue:subway?yellow:white;
  if(taxi||bus){
    // Longer profile, broadside windows and distinct wheel arches.
    g.rotation.y=-.44;
    g.position.y=8;
    slab(g,paint,0,3,0,99,26,43,5);
    slab(g,paint,taxi?3:0,taxi?22:31,0,taxi?63:97,taxi?27:46,41,taxi?11:6);
    for(const s of [-1,1]){
      for(const wheel of [-32,32]){
        disc(g,charcoal,wheel,-9,s*20,11,9);
        disc(g,steel,wheel,-9,s*25,6);
      }
      if(taxi){
        polygon(g,glass,0,0,s*21,[[-24,16],[-16,31],[0,31],[0,16]],1.6);
        polygon(g,glass,0,0,s*21,[[4,16],[4,31],[22,31],[30,16]],1.6);
        for(let i=0;i<13;i++) box(g,charcoal,-36+i*6,7+(i%2)*4,s*22,5,4,1);
      }else{
        for(let i=0;i<4;i++) slab(g,glass,-17+i*17,34,s*21.2,14,24,1.8,1.5);
        box(g,white,8,16,s*22,77,5,1.5);
        box(g,charcoal,-36,23,s*22,17,45,2);
        for(const x of [-40,-32]) box(g,glass,x,29,s*23.4,6,29,1.5);
      }
      box(g,taxi?white:yellow,-50,3,s*14,2,6,8);
    }
    box(g,glass,taxi?-24:-49,taxi?23:34,0,2,taxi?16:27,36).rotation.z=taxi?-.49:0;
    box(g,charcoal,-50,-5,0,3,4,42);
    if(taxi){
      slab(g,yellow,4,40,0,27,11,14,2);
      mark(g,4,40,7.3,25,9,'TAXI','#ffcc44','#0b1621');
    }else{
      box(g,white,8,56,0,45,5,27);
      mark(g,-3,50,21,22,8,'23','#162b34','#ffcf4d');
    }
    return;
  }
  g.rotation.y=-.48;
  slab(g,charcoal,0,-12,0,52,15,68,4);
  slab(g,paint,0,19,0,63,69,67,8);
  for(const s of [-1,1]){
    for(const z of [-19,20]) cyl(g,charcoal,s*24,-14,z,8,7).rotation.z=Math.PI/2;
    box(g,glass,s*31.7,27,-4,2,23,48);
    for(const z of [-20,0,14]) box(g,paint,s*33,27,z,1.5,24,3);
    box(g,subway?charcoal:red,s*32,7,0,2,7,68);
  }
  if(subway){
    slab(g,charcoal,0,26,34,56,42,3,6);
    for(const s of [-1,1]) slab(g,glass,14*s,23,36,23,26,2,2);
    mark(g,0,42,36,22,9,'U2','#1159a4','#fffef6');
    box(g,steel,0,55,0,38,5,46);
  }else{
    slab(g,white,0,6,39,61,34,20,7);
    slab(g,glass,0,30,39,54,30,4,6).rotation.x=-.36;
    box(g,red,0,7,49.5,61,8,2);
    for(const s of [-1,1]){
      rod(g,charcoal,[0,55,2],[s*14,63,2],1.5);
      rod(g,charcoal,[s*14,63,2],[0,71,2],1.5);
    }
    box(g,charcoal,0,71,2,32,2,3);
  }
  for(const s of [-1,1]) disc(g,white,s*20,subway?-2:6,subway?34:51,4,2);
}

function bicycle(g){
  g.position.y=8;
  for(const x of [-32,32]){
    hoop(g,charcoal,x,-4,0,21,3.8);
    hoop(g,steel,x,-4,0,18,1.1);
    for(let i=0;i<5;i++){
      const u=Math.cos(i*tau/10)*18,v=Math.sin(i*tau/10)*18;
      rod(g,steel,[x-u,-4,0],[x+u,-4,0],.55);
    }
    disc(g,charcoal,x,-4,0,3,9);
  }
  for(const [a,b] of [[[-32,-4],[-12,26]],[[-32,-4],[0,-4]],[[0,-4],[-14,33]],
    [[0,-4],[21,25]],[[-12,26],[20,26]],[[32,-4],[18,33]]]){
    rod(g,red,[...a,3],[...b,3],2.65);
  }
  rod(g,steel,[18,33,3],[14,42,3],2);
  rod(g,charcoal,[14,42,3],[28,42,3],2.6);
  oval(g,charcoal,-15,35,3,21,7,10);
  hoop(g,steel,0,-4,7,6,2);
  rod(g,charcoal,[0,-4,7],[6,-13,7],1.7);
  box(g,charcoal,6,-13,9,10,3,6);
}

function clock(g){
  cyl(g,red,0,16,0,39,24).rotation.x=Math.PI/2;
  disc(g,white,0,16,12,34,3);
  hoop(g,gold,0,16,14,35,2);
  for(let i=0;i<12;i++){
    const a=tau*i/12;
    box(g,charcoal,28*Math.sin(a),16+28*Math.cos(a),14,2.4,6,1.5).rotation.z=-a;
  }
  rod(g,charcoal,[0,16,16],[-14,26,16],2.5);
  rod(g,charcoal,[0,16,16],[19,31,16],2);
  disc(g,red,0,16,18,4,2);
  for(const s of [-1,1]){
    rod(g,charcoal,[s*18,-13,0],[s*25,-28,0],3.1);
    rod(g,steel,[s*17,45,0],[s*24,56,0],2.6);
    oval(g,red,s*24,56,0,31,16,21).rotation.z=-s*.43;
  }
}

function rails(g,name){
  const platform=name==='Bahnsteig';
  g.rotation.x=platform ? .27 : .94;
  g.rotation.y=-.23;
  g.position.y=platform?-9:16;
  const base=group(g,platform?-18:0,0,0);
  if(platform) base.scale.x=.75;
  for(let i=-3;i<=3;i++) box(base,brown,0,0,i*15,69,7,9);
  for(const s of [-1,1]){
    box(base,charcoal,s*22,4,0,9,3,108);
    box(base,steel,s*22,8,0,6,7,108);
  }
  if(!platform) return;
  box(g,steel,26,10,0,36,20,104);
  box(g,white,26,21,0,39,3,104);
  box(g,yellow,11,23,0,4,1,104);
  for(const z of [-38,38]) box(g,navy,36,45,z,4,51,4);
  box(g,blue,24,72,0,47,5,108);
  box(g,navy,24,56,41,20,23,3);
  mark(g,24,56,43,19,20,'2','#263953','#ffffff');
  box(g,red,27,31,-6,16,5,33);
  for(const z of [-16,4]) box(g,steel,27,26,z,6,7,3);
}

function sign(g,name){
  const light=name==='Ampel';
  cyl(g,steel,0,1,0,4,54);
  cyl(g,charcoal,0,-24,0,21,7,17);
  if(light){
    slab(g,charcoal,0,40,1,32,72,20,5);
    for(const [i,c] of [red,yellow,0x39b16a].entries()){
      const y=62-i*22;
      disc(g,0x0f171c,0,y,12,11,4);
      disc(g,c,0,y,14,8.6,3);
      box(g,charcoal,0,y+10,14,21,3,9);
    }
  }else if(name==='Haltestelle'){
    disc(g,teal,0,45,0,32,8);
    disc(g,yellow,0,45,4,28,2);
    mark(g,0,45,5.1,29,34,'H','#f5b831','#176041');
    box(g,white,0,3,1,27,13,5);
    mark(g,0,3,4,23,10,'18','#fffbe9','#263953');
  }else{
    polygon(g,blue,0,40,0,[[-42,-18],[21,-18],[45,0],[21,18],[-42,18]],8);
    polygon(g,white,0,40,4,[[-32,-4],[6,-4],[6,-12],[24,0],[6,12],[6,4],[-32,4]],1);
  }
}

function landscape(g,x,y,z,w,h){
  const scene=group(g,x,y,z);
  scene.scale.set(w/60,h/40,1);
  box(scene,0x68b6db,0,0,0,60,40,.8);
  disc(scene,yellow,15,10,.5,6);
  polygon(scene,0x326455,0,0,1,[[-30,-20],[-30,-8],[-14,12],[9,-20]],1);
  polygon(scene,0x57965b,0,0,2,[[-15,-20],[7,4],[30,-15],[30,-20]],1);
}

function stationery(g,name){
  g.rotation.z=.09;
  switch(name){
    case 'Ausweis':
      slab(g,0x9bccbf,0,19,0,96,60,5,5);
      box(g,blue,0,42,3,95,9,1);
      box(g,white,-25,16,3,29,33,1);
      disc(g,navy,-25,22,4,8);
      oval(g,navy,-25,8,4,24,13,2);
      for(let i=0;i<4;i++) box(g,navy,14-i%2*4,29-7*i,3,43-i%2*8,2,1);
      box(g,gold,32,-3,3,13,9,1);
      return;
    case 'Fahrkarte':
      slab(g,white,0,19,0,100,58,5,4);
      box(g,teal,0,39,3,99,13,1);
      mark(g,-9,16,3,59,25,'A → B','#fff7dc','#13252e');
      for(let i=0;i<6;i++) box(g,red,23,42-i*9,3.8,1.8,5,1);
      for(let i=0;i<8;i++) box(g,charcoal,28+i*2.35,15,3.5,i%2?1:2,29,1);
      box(g,teal,-14,-4,3,63,3,1);
      return;
    case 'Einladung':
      polygon(g,0xd18c60,0,26,-2,[[-43,0],[0,41],[43,0]],4);
      slab(g,white,0,31,0,74,57,3);
      for(let i=0;i<3;i++) box(g,brown,0,49-7*i,2,40-i*7,2,1);
      slab(g,0xf2bc80,0,4,3,88,52,4);
      polygon(g,0xffdb9c,0,30,6,[[-44,0],[0,-30],[44,0]],2);
      disc(g,red,0,11,8,11,4);
      disc(g,0xff8152,0,11,10,7);
      return;
    case 'Foto':case 'Postkarte':{
      const photo=name==='Foto';
      slab(g,white,0,17,0,photo?79:99,photo?90:65,5,2);
      landscape(g,0,photo?24:17,3,photo?68:90,photo?64:56);
      if(!photo){
        box(g,white,32,31,6,20,21,2).rotation.z=-.1;
        disc(g,red,32,31,7.5,7);
        box(g,steel,0,17,-3,1,55,1);
        for(let i=0;i<3;i++) box(g,steel,-22,27-i*10,-3,31,1,1);
      }
      return;
    }
    case 'Zeitung':
      for(let i=0;i<3;i++) slab(g,i===2?white:0xbeb69d,i*2,16-i,i*3-3,73,93,3,1).rotation.z=(2-i)*.06;
      mark(g,4,50,5,67,13,'Morgenpost','#f9f1dc','#1c252b');
      box(g,charcoal,4,41,5,67,1,1);
      landscape(g,-12,28,5,31,20);
      for(let i=0;i<11;i++){
        box(g,steel,21,37-i*5,5,30-i%3*3,2,1);
        if(i>4) box(g,steel,-12,37-i*5,5,31-i%2*3,2,1);
      }
      return;
    case 'Plakat':
      box(g,navy,0,22,0,69,96,4);
      for(const s of [-1,1]) cyl(g,white,0,22+s*47,0,4,76).rotation.z=Math.PI/2;
      disc(g,red,0,29,3,28);
      mark(g,0,60,3,61,11,'LIVE','#263953','#fff7dc');
      for(let i=0;i<2;i++){
        oval(g,white,-13+i*19,16+i*4,5,14,10,2).rotation.z=.34;
        box(g,white,-7+i*19,30+i*4,5,4,27,2);
      }
      box(g,white,2,44,5,23,7,2).rotation.z=.21;
      return;
    case 'Stadtplan':{
      for(const i of [-1,0,1]){
        const page=group(g,i*31,19,i===1?10:0);
        page.rotation.y=i===0?-.32:.32;
        box(page,0xf1dfb3,0,0,0,33,78,2);
        box(page,i===1?0x5dabd3:0x9cba57,0,15*i,1.3,18,24,1);
        for(let j=0;j<4;j++) box(page,white,0,29-j*18,2,33,4,1).rotation.z=.16;
        box(page,yellow,4*i,0,2.4,5,75,1).rotation.z=.16*i;
        box(page,blue,0,-12,3,33,6,1);
      }
      polygon(g,red,4,29,12,[[-13,0],[13,0],[0,-24]],4);
      disc(g,red,4,29,12,13,4);disc(g,white,4,29,15,6);
      return;
    }
    case 'Fahrplan':
      slab(g,navy,0,21,0,76,94,5);
      box(g,white,0,17,3,69,77,2);
      mark(g,0,61,3,56,11,'08:35','#263953','#ffffff');
      for(let i=0;i<6;i++){
        box(g,[red,blue,teal][i%3],-25,48-12*i,4,13,7,1);
        box(g,charcoal,-3,48-12*i,4,20-i%2*6,3,1);
        box(g,steel,21,48-12*i,4,14,3,1);
      }
      return;
  }
  const pass=name==='Pass',guide=name==='Reiseführer',menu=name==='Speisekarte';
  const cover=pass?0x772032:guide?teal:menu?0x502e29:blue;
  const d=pass?6:menu?8:21;
  for(const s of [-1,1]) slab(g,cover,0,19,s*d/2,70,94,3,2);
  box(g,white,0,19,0,64,87,d-1);
  box(g,cover,-32,19,0,8,94,d+3);
  const z=d/2+2;
  if(pass){
    mark(g,0,52,z,46,9,'PASSPORT','#772032','#ffcd73');
    hoop(g,gold,0,26,z,16,1.5);
    hoop(g,gold,0,26,z,16,1.4).scale.x=.51;
    box(g,gold,0,26,z,31,2,2);
    box(g,gold,0,-12,z,19,9,1);disc(g,cover,0,-12,z+1,3);
  }else if(guide){
    landscape(g,1,23,z,57,45);
    mark(g,1,54,z,58,11,'BERLIN','#258573','#ffffff');
  }else if(menu){
    mark(g,1,52,z,53,14,'MENU','#502e29','#ffda86');
    disc(g,white,2,18,z,18,2);hoop(g,gold,2,18,z+1,14,1);
    for(const s of [-1,1]) box(g,gold,25*s,18,z,3,39,2);
    for(const x of [-28,-22]) box(g,gold,x,32,z,2,13,2);
  }else{
    for(const y of [55,-12]) box(g,gold,-32,y,z,8,4,2);
    box(g,white,3,32,z,44,26,2);
    for(const y of [36,29]) box(g,blue,3,y,z+1,30,3,1);
    box(g,red,17,-26,0,9,20,1);
  }
}

function electronics(g,name){
  const tablet=name==='Tablet', phone=name==='Handy';
  g.rotation.z=-.07;
  if(phone||tablet){
    const w=phone?49:78;
    slab(g,charcoal,0,23,0,w,101,12,7);
    slab(g,phone?0x8db69c:glass,0,phone?40:23,6,w-9,phone?38:81,1.3);
    box(g,steel,0,67,6,16,2,1);
    if(phone){
      mark(g,0,42,7,33,12,'12:45','#8db69c','#152821');
      for(let i=0;i<3;i++) for(let j=0;j<3;j++)
        slab(g,steel,(i-1)*13,3-j*10,6,10,7,3,1);
      for(const s of [-1,1]) box(g,s<0?teal:red,s*14,14,7,12,5,2);
      disc(g,white,0,14,7,5,2);
      cyl(g,charcoal,-16,79,0,3.5,14);
    }else{
      landscape(g,0,38,7,60,36);
      for(let i=0;i<4;i++) slab(g,[red,yellow,teal,blue][i],i*15-22,2,7,11,11,1,2);
      disc(g,steel,0,-22,6,3);
    }
    return;
  }
  if(name==='Kamera'){
    slab(g,charcoal,0,12,0,88,56,34,6);
    box(g,steel,0,34,0,86,10,34);
    slab(g,charcoal,5,43,0,27,11,24);
    box(g,white,5,44,12,18,6,1);
    cyl(g,red,-26,41,1,6,6);
    slab(g,0x13181f,-34,11,17,16,43,12);
    disc(g,steel,5,12,21,24,9);
    disc(g,charcoal,5,12,31,22,14);
    disc(g,glass,5,12,39,16,3);hoop(g,steel,5,12,40,17,1.3);
    disc(g,0x75b9c9,0,18,41,4);
    box(g,glass,0,12,-18,56,35,3);
    return;
  }
  slab(g,red,0,25,0,68,104,41,5);
  slab(g,steel,0,23,21,60,88,3);
  slab(g,glass,-5,42,23,43,31,2);
  mark(g,-5,42,24.5,34,16,'2,50 €','#274359','#ffffff');
  box(g,charcoal,23,45,23,4,16,2);
  for(const i of [-1,0,1]) box(g,[teal,yellow,red][i+1],i*15,16,24,11,6,3);
  box(g,charcoal,0,-2,23,43,8,4);
  box(g,white,0,-4,29,29,2,13).rotation.x=.26;
  box(g,white,0,71,20,38,5,2);
}

function luggage(g,name){
  if(name==='Geldbörse'){
    slab(g,brown,0,9,0,84,54,23,6);
    for(let i=0;i<3;i++) slab(g,[white,blue,teal][i],0,29-i*5,i*6-7,65,41,3,2).rotation.z=.08*i;
    slab(g,wood,0,6,13,84,46,6,5);
    panelStrap(g,26,10,17);
    return;
  }
  if(name==='Tasche'){
    for(const z of [-10,10]) hoop(g,brown,0,35,z,24,3.8).scale.y=1.35;
    polygon(g,0x923835,0,0,0,[[-42,-21],[-34,40],[34,40],[42,-21]],39);
    slab(g,0xc35741,0,27,21,71,26,5,5);
    panelStrap(g,0,19,24);
    return;
  }
  if(name==='Rucksack'){
    hoop(g,charcoal,0,53,0,12,3);
    for(const s of [-1,1])hoop(g,navy,s*19,14,-19,18,4).scale.y=1.8;
    slab(g,teal,0,15,0,67,86,40,13);
    slab(g,navy,0,-4,23,55,34,13,7);
    box(g,white,0,4,30,44,2,2);
    box(g,gold,13,1,32,3,8,2);
    slab(g,wood,0,33,21,16,16,3).rotation.z=Math.PI/4;
    return;
  }
  function roller(model,shade){
    for(const s of [-1,1]){
      box(model,steel,s*14,64,-6,4,29,5);
      disc(model,charcoal,s*23,-23,0,7,30);
    }
    slab(model,charcoal,0,79,-6,35,7,9,3);
    slab(model,shade,0,15,0,68,78,43,9);
    slab(model,charcoal,0,15,-3,70,80,5,9);
    for(let x=-22;x<=22;x+=11) slab(model,shade,x,15,22,6,60,5,2);
    box(model,white,16,39,26,18,11,2).rotation.z=-.3;
    box(model,red,16,39,27,13,3,1).rotation.z=-.3;
  }
  if(name==='Gepäck'){
    const big=group(g,-16,3,-7),small=group(g,18,-5,13);
    big.scale.setScalar(.91);small.scale.setScalar(.69);
    roller(big,blue);roller(small,yellow);
  }else roller(g,0xbd472b);
}
function panelStrap(g,x,y,z){
  slab(g,brown,x,y,z,16,24,4);
  disc(g,gold,x,y-4,z+3,4,2);
}

function plane(g){
  g.position.y=20;
  g.rotation.set(.26,-.27,-.53);
  oval(g,white,0,0,0,21,117,21);
  for(const s of [-1,1]){
    const wing=polygon(g,white,0,0,0,[[s*6,20],[s*56,-9],[s*53,-19],[s*6,-7]],4);
    wing.rotation.y=-s*.12;
    polygon(g,red,0,0,0,[[s*4,-32],[s*23,-48],[s*24,-55],[s*4,-50]],4);
    cyl(g,blue,24*s,0,8,6,22);
    cyl(g,steel,24*s,10,8,6.3,4);
    box(g,red,53*s,-13,7,4,11,4);
    for(let i=0;i<8;i++) disc(g,navy,s*6,27-6*i,8,1.3,2);
  }
  oval(g,navy,0,41,7,15,7,3);
  polygon(g,red,0,-39,6,[[-2,-16],[-2,10],[2,10],[2,-16]],14);
}

function clothes(g,name){
  if(name==='Mütze'||name==='Hut'){
    const beanie=name==='Mütze',tone=beanie?red:0x493128;
    oval(g,tone,0,17,0,beanie?72:62,beanie?72:58,63);
    cyl(g,beanie?0xad2727:brown,0,9,0,35,15,34);
    if(beanie){
      for(let i=0;i<20;i++) cyl(g,red,35*Math.cos(tau*i/20),9,35*Math.sin(tau*i/20),2,16);
      oval(g,white,0,54,0,20);
    }else{
      cyl(g,tone,0,-1,0,53,7).scale.z=.8;
      box(g,gold,0,9,35,16,9,2);
    }
    return;
  }
  if(name==='Handtuch'||name==='Decke'){
    const picnic=name==='Decke';
    const c=picnic?red:0x4393bc;
    for(let i=0;i<3;i++) slab(g,i===1?white:c,0,-9+12*i,0,78,14,47,5);
    slab(g,c,8,25,0,64,61,44,7);
    for(const y of [6,12,48]) box(g,white,8,y,22.5,60,3,2);
    if(picnic){
      for(const x of [-14,3,20,33]) box(g,white,x,26,23,5,56,1);
      for(const y of [24,36]) box(g,white,8,y,23,62,5,2);
    }else for(let i=0;i<10;i++) box(g,white,i*6-19,-7,23,2,8,2);
    return;
  }
  const coat=name==='Mantel', knit=name==='Pullover',shirt=name==='Hemd',costume=name==='Kostüm';
  const fabric=coat?0xb58d5d:shirt?0x86bed6:knit?red:costume?0x76287a:navy;
  if(costume) polygon(g,red,0,0,-11,[[-26,48],[26,48],[48,-26],[-48,-26]],4);
  polygon(g,fabric,0,0,0,[[-14,58],[-32,51],[-49,5],[-36,0],[-24,26],[-(coat?34:27),-26],
    [coat?34:27,-26],[24,26],[36,0],[49,5],[32,51],[14,58],[0,49]],17);
  if(knit){
    for(const s of [-1,1]) box(g,white,s*8,54,8.7,20,6,2).rotation.z=s*.48;
    for(const y of [14,29]) box(g,white,0,y,9,50,5,1.7);
    for(let i=-1;i<=1;i++) box(g,yellow,i*14,21,10,7,7,1).rotation.z=.78;
  }else{
    const trim=shirt?white:coat?brown:costume?yellow:steel;
    box(g,trim,0,10,8.8,2,73,2);
    for(const s of [-1,1]){
      polygon(g,trim,0,0,10,[[0,49],[s*14,59],[s*21,48],[s*10,33]],3);
      if(!shirt) box(g,trim,s*16,6,9,15,4,2).rotation.z=s*.28;
    }
    for(let i=0;i<6;i++)disc(g,shirt?blue:gold,coat?-4:0,38-i*11,11,1.9);
    if(coat)box(g,brown,0,10,11,55,5,3);
    if(costume){
      for(const s of [-1,1]){
        oval(g,yellow,14*s,60,14,33,21,4).rotation.z=s*.3;
        oval(g,charcoal,14*s,60,17,16,9,2);
      }
    }
  }
}

function pharmacy(g,name){
  if(name==='Parfüm'){
    slab(g,0xca715f,0,7,0,64,56,36,9);
    slab(g,0xe89c83,0,7,19,54,48,3,8);
    cyl(g,gold,0,40,0,12,11);
    cyl(g,0x83aeb7,0,53,0,16,14,22);
    slab(g,white,0,9,21,36,26,2);
    for(let i=0;i<4;i++)oval(g,red,Math.sin(i*1.57)*5,10+Math.cos(i*1.57)*5,23,8,8,2);
    disc(g,gold,0,10,24,3);
  }else{
    cyl(g,0xbb5422,0,12,0,29,66);
    cyl(g,white,0,15,0,29.4,42);
    cyl(g,white,0,51,0,31,13);
    for(let i=0;i<18;i++) cyl(g,0xdbd6c6,31*Math.sin(tau*i/18),51,31*Math.cos(tau*i/18),1.2,12);
    box(g,red,0,16,30,24,8,2);
    box(g,red,0,16,30,8,24,2);
  }
}

function party(g,name){
  if(name==='Geschenk'||name==='Paket'){
    const gift=name==='Geschenk',ribbon=gift?yellow:0xe9b872;
    box(g,gift?red:0xb87840,0,9,0,70,63,51);
    if(gift)box(g,0xe84941,0,36,0,75,13,55);
    box(g,ribbon,0,10,0,11,67,56);
    box(g,ribbon,0,10,0,76,67,9);
    if(gift)for(const s of [-1,1]){
      const loop=hoop(g,yellow,s*12,52,1,13,3.4);
      loop.rotation.z=s*.46;loop.scale.y=.57;
    }else{
      box(g,white,-18,14,26,25,18,2).rotation.z=.12;
      for(let i=0;i<6;i++)box(g,charcoal,-26+i*3,14,27,i%2?1:2,8,1);
    }
  }else if(name==='Blume'){
    cyl(g,teal,0,9,0,3.6,67);
    for(const s of [-1,1])oval(g,0x499243,15*s,7-s*7,1,37,14,8).rotation.z=.56*s;
    for(let i=0;i<8;i++){
      const a=i*tau/8;
      oval(g,i%2?0xf65142:0xf28d37,Math.sin(a)*22,46+Math.cos(a)*22,1,20,35,13).rotation.z=-a;
    }
    oval(g,yellow,0,46,7,30,30,17);
  }else if(name==='Tisch'){
    g.rotation.x=.39;g.rotation.y=-.36;
    box(g,wood,0,32,0,88,9,60);
    box(g,brown,0,25,0,75,7,52);
    for(const x of [-33,33])for(const z of [-21,21])box(g,wood,x,2,z,8,53,8);
  }else if(name==='Tür'){
    for(const s of [-1,1]) box(g,brown,s*33,22,-4,6,99,13);
    box(g,brown,0,73,-4,72,6,13);
    const leaf=group(g,-30,21,0);leaf.rotation.y=-.51;
    box(leaf,wood,29,0,0,58,95,6);
    for(const y of [-20,21]){
      box(leaf,brown,29,y,3,45,34,2);
      box(leaf,0xcd9358,29,y,4,40,29,2);
    }
    oval(leaf,gold,51,1,8,9);
  }
}

function food(g,name){
  if(name==='Kartoffel'){
    oval(g,0xb47c43,0,9,0,86,67,62).rotation.z=.34;
    for(const [x,y,z] of [[-26,15,20],[-7,26,25],[16,8,28],[33,19,19],[-14,-3,27]])
      oval(g,0x775332,x,y,z,6,4,3);
  }else if(name==='Salz'){
    cyl(g,white,0,5,0,26,56,22);
    cyl(g,steel,0,38,0,23,11);
    oval(g,steel,0,44,0,46,16,46);
    for(let i=0;i<6;i++) disc(g,charcoal,14*Math.cos(i*tau/6),44+4*Math.sin(i*tau/6),17,2,4);
    mark(g,0,11,26,26,22,'S','#fff7dc','#265690');
  }else if(name==='Zucker'){
    // A stack of irregular sugar cubes in a folded blue carton.
    slab(g,0x4788c5,0,7,0,69,55,47,3);
    for(let j=0;j<2;j++)for(let i=-1;i<=1;i++)for(const z of [-10,10]){
      if(j&&i===1&&z<0)continue;
      box(g,j?white:0xe9e9e3,i*20+j*3,40+j*19,z,19,19,19).rotation.y=(i+j)*.11;
    }
    mark(g,0,15,24,61,17,'ZUCKER','#427dc1','#fffdf0');
  }else if(name==='Eis'){
    cyl(g,0xc88942,0,-1,0,4,62,24);
    for(let i=0;i<4;i++) cyl(g,0xe4ac61,0,3+i*8,0,7+i*2.8+10,2.4);
    oval(g,0xdeb887,-9,34,0,46);
    oval(g,0xe88886,13,38,0,40);
    oval(g,white,-1,57,0,43);
    oval(g,red,4,78,0,15);
  }else if(name==='Gemüse'){
    cyl(g,wood,0,-4,0,30,38,40);
    cyl(g,brown,0,14,0,42,6);
    cyl(g,0xe87c29,-17,30,0,6,46,12).rotation.z=.34;
    oval(g,teal,-27,59,0,14,21,10);
    for(let i=0;i<3;i++)oval(g,i%2?0x74a038:0x478b46,15+i*4,40,0,21,58,18).rotation.z=-i*.29;
    oval(g,red,1,25,20,36,32,31);
    oval(g,0x90b343,-20,25,14,28,21,21);
  }else{
    g.rotation.x=.40;
    cyl(g,white,0,-4,0,34,15,51);cyl(g,blue,0,4,0,51,3);
    cyl(g,white,0,6,0,48,3);
    if(name==='Reis'){
      cyl(g,blue,0,-3,0,21,31,42);
      oval(g,white,0,14,0,78,45,77);
      for(let i=0;i<18;i++){
        const x=27*Math.cos(i*2.36),z=25*Math.sin(i*2.36);
        oval(g,0xede8cf,x,29,z,8,5,4).rotation.y=i;
      }
      for(const s of [-1,1])rod(g,brown,[s*4,17,-6],[s*7+25,68,-13],2);
    }else if(name==='Hähnchen'){
      oval(g,0xb35a24,0,23,-8,73,53,56);
      for(const s of [-1,1]){
        oval(g,0xd37826,21*s,20,16,29,25,34);
        rod(g,white,[23*s,19,23],[37*s,26,38],3.7);
        for(const y of [23,29])oval(g,white,38*s,y,38,10);
      }
    }else{
      oval(g,0xa0562d,-12,16,1,51,21,43);
      for(let j=-1;j<=1;j++) box(g,brown,-13+j*10,26,0,3,1,21).rotation.y=.52;
      for(const p of [[17,15,-18],[29,14,-1],[17,15,16]])oval(g,0xe2be64,...p,22,18,23);
      for(let i=0;i<5;i++)oval(g,0x5d9237,-26+i*10,15,-25,19,21,14);
    }
  }
}

function concert(g,name){
  if(name==='Kerze'){
    cyl(g,gold,0,-19,0,34,9,25);
    cyl(g,0xffe6a4,0,13,0,19,61);
    cyl(g,charcoal,0,47,0,1.8,11);
    oval(g,0xff7d1b,0,58,0,17,25,17);
    cyl(g,0xff9222,2,69,0,8,20,0).rotation.z=-.23;
    oval(g,white,0,57,7,8,15,6);
  }else if(name==='Gitarre'){
    g.rotation.z=-.42;
    oval(g,wood,0,-4,0,61,48,22);
    oval(g,wood,0,22,0,47,40,22);
    disc(g,brown,0,17,11,12);disc(g,charcoal,0,17,12,10);
    box(g,brown,0,55,4,13,52,10);
    box(g,brown,0,-10,11,25,5,2);
    slab(g,wood,0,83,4,17,19,9);
    for(let x=-4;x<=4;x+=4) box(g,white,x,33,13,.75,87,1);
    for(let i=0;i<3;i++)box(g,steel,0,78+i*5,4,25,2,3);
  }else if(name==='Klavier'){
    slab(g,charcoal,0,22,-9,91,69,30,4);
    box(g,brown,0,55,-9,94,5,35);
    box(g,wood,0,18,14,93,9,34);
    for(const s of [-1,1])box(g,charcoal,s*40,-7,7,8,44,15);
    const keys=group(g,0,23,17);
    keys.rotation.x=.58;
    for(let i=0;i<14;i++){
      box(keys,white,-39+i*6,0,0,5.6,6,24);
      if(![2,6].includes(i%7))box(keys,charcoal,-36+i*6,5,-4,3,6,15);
    }
  }else if(name==='Lautsprecher'){
    slab(g,charcoal,0,20,0,63,94,47,5);
    for(const [y,r] of [[-1,24],[41,14]]){
      disc(g,0x454954,0,y,24,r,4);
      hoop(g,steel,0,y,27,r-2,1.4);
      disc(g,charcoal,0,y,27,r*.78,3);
      oval(g,steel,0,y,28,r*.68,r*.68,9);
    }
  }else if(name==='Stecker'||name==='Kabel'){
    if(name==='Kabel'){
      for(let j=0;j<4;j++)hoop(g,charcoal,0,18,j*6-10,32-j*1.6,4);
      for(const s of [-1,1]){
        rod(g,charcoal,[s*30,14,0],[s*32,55,0],4);
        cyl(g,red,s*32,57,0,6,17);
        cyl(g,steel,s*32,71,0,3,13);
      }
    }else{
      g.rotation.z=-.32;
      cyl(g,charcoal,0,-9,0,6,37);
      cyl(g,white,0,19,0,14,26,28);
      cyl(g,white,0,39,0,28,16);
      for(const s of [-1,1])cyl(g,steel,13*s,62,0,3.8,32);
    }
  }else if(name==='Schmuck'){
    slab(g,0x75314d,0,18,0,76,80,28,7);
    for(let i=0;i<17;i++)oval(g,gold,Math.cos(i*Math.PI/16)*30,47-42*Math.sin(i*Math.PI/16),16,6.6);
    disc(g,gold,0,0,20,11,5);oval(g,0x45b2ae,0,0,23,15,17,10);
  }else{
    box(g,wood,0,-10,0,97,17,63);
    box(g,navy,0,31,-29,96,72,6);
    for(const s of [-1,1])for(let i=0;i<3;i++)
      cyl(g,i%2?0x992238:red,s*(25+i*9),31,-10,7,72);
    box(g,charcoal,0,69,-4,99,9,16);
    for(const x of [-35,0,35])disc(g,yellow,x,68,6,5,5);
    cyl(g,steel,0,19,12,1.8,46);oval(g,charcoal,0,43,12,12,9,10);
  }
}

function park(g,name){
  if(name==='Blatt'){
    g.rotation.z=-.49;
    for(const s of [-1,1]){
      const side=group(g);
      side.rotation.y=s*.31;
      polygon(side,s<0?teal:0x78a434,0,0,0,[[0,-11],[s*24,3],[s*31,25],[s*22,51],[0,77]],3);
      for(let i=0;i<3;i++)rod(side,0xb6ca57,[0,i*17,2],[s*(23-i*2),i*17+15,2],1.2);
    }
    cyl(g,0xb6ca57,0,16,2,2,91,1);
    return;
  }
  if(name==='Stein'){
    const stone=mesh(g,0x89908d,new SphereGeometry(1,7,5),0,3,0);
    stone.scale.set(43,31,34);stone.rotation.z=.35;
    stone.material=new MeshStandardMaterial({color:0x90918a,roughness:1,flatShading:true});
    return;
  }
  if(name==='Baum'){
    cyl(g,brown,0,3,0,9,65,5);
    for(const x of [-23,21]){
      rod(g,brown,[0,3,0],[x,31,0],4);
      oval(g,x<0?0x477f41:0x649b39,x,35,0,46,50,53);
    }
    oval(g,0x73a744,0,53,-5,59,62,60);
    return;
  }
  if(name==='Bank'){
    for(const s of [-1,1]){
      box(g,charcoal,32*s,28,-14,5,49,6).rotation.x=-.14;
      for(const z of [-10,13])box(g,charcoal,32*s,-7,z,6,40,6);
      box(g,charcoal,32*s,9,0,6,5,41);
    }
    for(let i=0;i<3;i++){
      box(g,wood,0,13,i*12-10,93,4,10);
      box(g,wood,0,25+i*11,-11-i*2,93,9,4);
    }
    g.rotation.x=.29;
    return;
  }
  if(name==='Tor'){
    for(const s of [-1,1]){
      box(g,steel,s*41,13,0,14,77,18);
      box(g,white,s*41,52,0,17,5,22);
      oval(g,steel,s*41,60,0,12);
      for(const y of [-12,34])box(g,navy,s*18,y,0,34,4,6);
      for(let j=0;j<4;j++){
        const x=s*(4+9*j);
        cyl(g,charcoal,x,13,0,2,70);
        cyl(g,gold,x,52,0,4,9,0);
      }
    }
    return;
  }
  if(name==='Denkmal'){
    for(let j=0;j<3;j++) box(g,steel,0,j*7-22,0,73-12*j,7,62-10*j);
    box(g,0xb4b1a2,0,9,0,38,28,33);
    box(g,gold,0,10,17,22,12,2);
    box(g,steel,0,25,0,45,5,39);
    oval(g,0x3d695b,0,38,0,50,24,29);
    cyl(g,0x3d695b,0,51,0,8,15);
    oval(g,0x3d695b,0,63,0,29,34,27);
    oval(g,0x3d695b,0,62,14,6,10,7);
    return;
  }
  if(name==='Spielplatz'){
    box(g,teal,0,-19,0,101,6,57);
    for(const s of [-1,1]){
      for(const x of [6,33])box(g,yellow,x,19,s*15,4,74,4);
      rod(g,red,[6,37,15*s],[-44,-10,15*s],3.7);
    }
    box(g,blue,20,30,0,32,5,34);
    box(g,yellow,-20,7,0,69,4,29).rotation.z=.76;
    cyl(g,red,20,60,0,28,25,0);
    return;
  }
  const flowers=name==='Wiese';
  g.rotation.x=flowers ? .33 : .58;
  box(g,brown,0,-3,0,90,16,66);
  for(let i=0;i<6;i++) box(g,i%2?0x74a13c:0x50923b,i*15-37,8,0,15,7,66);
  for(let i=0;i<7;i++){
    const x=i*12-36, z=i%2?17:-9;
    const h=flowers?29+(i%3)*9:13;
    cyl(g,teal,x,10+h/2,z,1.8,h,flowers?1:0);
    if(flowers){
      for(let j=0;j<5;j++) oval(g,i%2?white:yellow,x+5*Math.sin(j*tau/5),10+h+5*Math.cos(j*tau/5),z,8);
      oval(g,red,x,10+h,z+4,6);
    }
  }
}

function hotel(g,name){
  if(name==='Schlüssel'){
    g.rotation.z=.48;
    hoop(g,gold,0,48,0,18,6);
    box(g,gold,0,4,0,9,59,8);
    for(const y of [-20,-5]) box(g,gold,8,y,0,15,8,8);
  }else if(name==='Spiegel'){
    slab(g,gold,0,17,0,67,93,9,10);
    slab(g,0xa9d2dc,0,17,5,57,83,2,8);
    for(const x of [-11,5])box(g,0xe7fbff,x,18,6.5,x<0?7:3,61,1).rotation.z=-.46;
  }else if(name==='Bett'){
    g.rotation.set(.47,-.5,0);
    box(g,wood,0,0,0,68,13,96);
    box(g,brown,0,22,-46,72,48,5);
    slab(g,white,0,12,0,67,14,92);
    oval(g,white,0,22,-27,52,17,28);
    slab(g,blue,0,18,18,70,12,57);
    box(g,0x8bc4d1,0,24,0,70,3,10);
    for(const x of [-29,29])for(const z of [-39,39])box(g,brown,x,-12,z,6,16,6);
  }else if(name==='Kissen'){
    g.rotation.z=.19;
    slab(g,0x9dc6d5,0,12,0,84,66,14,8);
    oval(g,white,0,12,0,90,70,43);
    for(const x of [-36,36])for(const y of [-14,38])oval(g,white,x,y,0,19,18,17);
  }else if(name==='Telefon'){
    slab(g,red,0,5,0,82,57,49,8);
    disc(g,charcoal,0,6,25,23,4);
    disc(g,white,0,6,27.5,10);
    for(let i=0;i<10;i++)disc(g,white,17*Math.cos(i*tau/10),6+17*Math.sin(i*tau/10),28,3);
    for(const s of [-1,1]){
      cyl(g,red,33*s,41,0,14,15,10);
      rod(g,red,[33*s,45,0],[24*s,55,0],8);
    }
    box(g,red,0,55,0,51,13,14);
    for(let i=0;i<7;i++)hoop(g,charcoal,42,30-i*5,0,5,1.6);
  }else if(name==='Heizung'){
    for(const y of [-7,36]) cyl(g,steel,0,y,0,4,95).rotation.z=1.57;
    for(let i=0;i<7;i++)slab(g,white,12*i-36,14,0,10,70,25,4);
    cyl(g,red,46,46,0,5,12);
    box(g,steel,-45,-16,0,6,26,6);
  }else if(name==='Badewanne'){
    g.rotation.x=.39;
    for(const s of [-1,1]) {
      oval(g,steel,34*s,-16,8,12,16,13);
      box(g,white,0,7,s*22,92,37,6);
      box(g,white,s*44,7,0,7,35,44);
    }
    box(g,0x80c7dc,0,17,0,82,4,42);
    for(const s of [-1,1]) {
      box(g,0xe5eff2,0,25,s*22,101,6,8);
      box(g,0xe5eff2,s*46,25,0,8,6,50);
    }
    cyl(g,steel,-43,37,-9,3,25);
    box(g,steel,-35,49,-9,21,6,6);
    for(let i=0;i<5;i++)oval(g,white,Math.sin(i*2)*28,19+i,i%2?7:-11,12+i*2);
  }else if(name==='Seife'){
    g.rotation.z=.19;
    slab(g,0xefa9aa,0,7,0,79,47,37,11);
    slab(g,0xffc7ba,0,7,18,69,36,5,9);
    for(let i=0;i<4;i++)hoop(g,0xbae5f6,i*16-27,36+(i%2)*14,4,7+i,2);
  }else if(name==='Bürste'){
    g.rotation.z=-.29;
    cyl(g,wood,0,-2,0,9,49,6);
    oval(g,wood,0,43,0,49,70,22);
    oval(g,charcoal,0,43,9,43,63,9);
    for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
      const x=j*13,y=43+i*11;
      rod(g,charcoal,[x,y,10],[x*1.1,y,29],1.6);
      oval(g,red,x*1.1,y,29,4);
    }
  }
}

function office(g,name){
  if(name==='Drucker'){
    slab(g,charcoal,0,-4,0,84,39,58,8);
    slab(g,0xd3d5ce,0,17,0,85,28,57,6);
    box(g,navy,0,43,-17,63,36,7).rotation.x=-.21;
    box(g,white,0,48,-10,50,51,2).rotation.x=-.21;
    box(g,charcoal,0,14,29,64,7,2);
    box(g,white,0,12,39,52,2,25).rotation.x=.20;
    disc(g,teal,34,24,29,3.2);
  }else if(name==='Bildschirm'){
    slab(g,charcoal,0,32,0,101,64,12,4);
    box(g,glass,0,33,7,92,52,2);
    box(g,blue,-12,36,8,57,32,1);
    for(let y=20;y<50;y+=8)box(g,white,-15,y+4,9,40,2,1);
    box(g,steel,0,-10,0,15,21,11);
    box(g,charcoal,0,-21,0,55,6,31);
  }else if(name==='Tastatur'){
    g.rotation.set(.36,-.14,.16);
    slab(g,charcoal,0,13,0,111,59,11);
    for(let j=0;j<4;j++)for(let i=0;i<10;i++)
      box(g,i||j?0xb7bdbe:red,10.5*i-47,35-j*11,7,9,9,4);
    box(g,white,-4,-9,7,54,8,4);
  }else if(name==='Schere'){
    for(const s of [-1,1]){
      hoop(g,red,s*15,-8,0,12,4).scale.y=1.2;
      rod(g,red,[s*10,3,0],[0,20,0],4);
      polygon(g,steel,0,20,s*2,[[-6,0],[s*23,56],[6,0]],4);
    }
    disc(g,charcoal,0,20,5,4);
  }else if(name==='Stempel'){
    slab(g,wood,0,-6,0,68,19,43);
    box(g,red,0,-18,0,64,6,38);
    cyl(g,brown,0,18,0,20,34,10);
    oval(g,brown,0,47,0,44,40,39);
  }else if(name==='Ordner'){
    for(const z of [-15,15])slab(g,blue,0,17,z,68,93,3);
    box(g,blue,-33,17,0,4,92,32);
    box(g,white,3,17,0,60,87,25);
    box(g,white,0,38,17,44,27,2);
    for(const y of [34,42])box(g,navy,0,y,18,30,2,1);
    disc(g,steel,0,-3,18,9);
    disc(g,charcoal,0,-3,19,6);
  }else if(name==='Visitenkarte'){
    for(let i=0;i<3;i++)slab(g,i===2?white:steel,0,18,i*4,93,54,3,2).rotation.z=(2-i)*.12;
    box(g,navy,-30,18,10,30,52,2);
    disc(g,gold,-30,21,11,10);
    mark(g,14,29,11,51,10,'M. Weber','#fff7dc','#263953');
    for(let i=0;i<3;i++)box(g,steel,13-i*4,17-6*i,11,45-i*8,2,1);
  }else{
    const form=name==='Formular';
    slab(g,form?wood:steel,0,19,0,76,96,7);
    box(g,white,0,19,4,66,88,2);
    if(form)slab(g,steel,0,63,6,28,14,4);
    box(g,navy,0,51,6,52,5,1);
    for(let i=0;i<5;i++){
      const y=38-i*11;
      if(form) box(g,i<3?teal:steel,-23,y,7,7,7,2);
      box(g,steel,form?6:0,y,6,form?38:52-i%2*8,2,1);
    }
    if(!form) {
      disc(g,red,18,-9,7,10);
      hoop(g,gold,18,-9,8,7,1);
    }
  }
}

function shopDetail(g,name){
  if(name==='Gütesiegel'){
    for(const s of [-1,1]){
      polygon(g,red,0,10,0,[[s*6,7],[s*4,-38],[s*17,-28],[s*31,-35],[s*21,7]],5);
    }
    const edge=[];
    for(let i=0;i<32;i++){
      const r=i%2?34:39;
      edge.push([r*Math.sin(tau*i/32),r*Math.cos(tau*i/32)]);
    }
    polygon(g,gold,0,34,2,edge,8);
    disc(g,teal,0,34,7,30,3);hoop(g,white,0,34,9,25,1.3);
    polygon(g,white,0,33,10,[[-18,1],[-12,6],[-4,-3],[13,13],[18,8],[-4,-13]],2);
  }else if(name==='Preisschild'){
    g.rotation.z=.27;
    hoop(g,brown,0,62,0,14,2.4);
    polygon(g,yellow,0,0,0,[[-34,-20],[-34,41],[-12,59],[12,59],[34,41],[34,-20]],6);
    disc(g,brown,0,49,3,6,2);hoop(g,white,0,49,5,5,1.3);
    mark(g,0,21,3.2,62,24,'3,49 €','#f5b831','#1c252b');
    box(g,red,0,-8,3,68,8,2);
  }else if(name==='Strichcode'){
    slab(g,white,0,19,0,94,64,5,3);
    // Sample print, without relying on an external barcode image.
    let x=-41;
    for(const w of [1,2,1,1,3,1,2,4,1,1,2,1,1,3,2,1,3,1,2,1,4,2,1]){
      box(g,charcoal,x+w/2,24,3,w,40,1);
      x+=w+1.75;
    }
    mark(g,0,-4,3.5,77,11,'4 013592 008204','#fff7dc','#22252b');
  }else{
    g.rotation.z=.14;
    for(const y of [-7,49])box(g,gold,0,y,0,99,5,5);
    slab(g,teal,0,21,0,99,58,4,5);
    for(const x of [-39,-20,-1,18,37]) box(g,white,x,21,3,2,5,1);
    mark(g,-9,21,4,65,28,'10 €','#258573','#fff4da');
    for(let i=0;i<8;i++)box(g,white,25,1+i*6,3,1.7,3,1);
    box(g,red,-30,21,4.6,6,53,2);
    for(const s of [-1,1])hoop(g,red,-30+s*7,33,6,7,2.4).scale.y=.67;
  }
}

function dining(g,name){
  if(name==='Hauptgericht'){
    food(g,'Gericht');
    return;
  }
  g.rotation.set(.88,-.08,0);
  g.position.y=15;
  if(name==='Gedeck'){
    box(g,0x985139,0,0,0,105,4,77);
    cyl(g,white,0,6,0,29,6,32);
    hoop(g,blue,0,9,0,26,1.25).rotation.x=Math.PI/2;
    const napkin=group(g,0,11,0);
    napkin.rotation.y=.35;
    box(napkin,teal,0,0,0,21,3,38);
    box(napkin,gold,0,2,5,21,2,5);
    for(const x of [-41,40])box(g,steel,x,5,12,4,4,36);
    box(g,steel,-41,5,-10,11,3,9);
    for(const x of [-45,-41,-37])box(g,steel,x,5,-21,2,3,17);
    box(g,steel,38,5,-15,8,3,27);
  }else if(name==='Beilage'){
    cyl(g,white,0,0,0,24,33,40);
    cyl(g,yellow,0,15,0,35,3);
    for(let i=0;i<10;i++){
      const fry=box(g,i%2?yellow:0xffdc70,Math.sin(i*2.4)*21,22,Math.cos(i*2.4)*20,8,43+i%3*5,9);
      fry.rotation.set(Math.sin(i)*.56,0,Math.cos(i)*.56);
    }
    g.rotation.x=.36;
  }else{
    box(g,wood,0,0,0,106,5,84);
    const main=group(g,-16,5,11);
    food(main,'Gericht');
    main.rotation.x=0;main.scale.setScalar(.52);
    for(const [x,z,r,c] of [[-31,-24,14,0x79a546],[26,18,16,0xbd6e49]]){
      cyl(g,white,x,6,z,r,7,r+1);
      oval(g,c,x,11,z,r*1.63,10,r*1.59);
    }
    cyl(g,0x83aabc,30,21,-24,11,36,13);
    cyl(g,0xe8892f,30,39,-24,10,2);
    rod(g,red,[30,33,-24],[35,54,-22],1.2);
  }
}

function planning(g,name){
  const land=name==='Bebauungsplan', minutes=name==='Protokoll', agenda=name==='Tagesordnung';
  g.rotation.z=-.12;
  slab(g,land?blue:brown,0,19,0,82,94,6,4);
  box(g,white,0,18,4,73,84,2);
  if(land){
    for(let i=0;i<6;i++)box(g,0xb5cdd1,0,-18+i*14,5,70,1,1);
    for(let i=0;i<5;i++)box(g,0xb5cdd1,-30+i*15,18,5,1,80,1);
    for(const x of [-23,21]){
      for(const y of [-3,20,43])box(g,y===20&&x<0?teal:blue,x,y,6,19,15,2);
    }
    box(g,steel,0,19,6,7,78,2);
    for(const x of [-36,36])cyl(g,white,x,18,6,5,90);
    return;
  }
  slab(g,steel,0,61,6,30,14,3);
  if(agenda){
    for(let i=0;i<4;i++){
      const y=43-i*16;
      mark(g,-21,y,6,23,11,['09:00','09:15','09:25','09:40'][i],'#fff7dc','#214352');
      box(g,i===1?red:teal,12,y,6,32-i%2*9,4,1);
    }
  }else if(minutes){
    for(let i=0;i<7;i++)box(g,charcoal,-4+i%2*3,45-i*8,6,51-i%3*9,2,1);
    const pen=group(g,26,11,8);
    pen.rotation.z=-.32;
    cyl(pen,blue,0,0,0,3.5,59);cyl(pen,gold,0,-33,0,0,9,3.5);
    cyl(pen,steel,0,26,0,4,4);
  }else{
    for(let i=0;i<6;i++)box(g,steel,-30+i*12,18,5,1,68,1);
    for(let i=0;i<4;i++)box(g,[blue,teal,red,yellow][i],-17+i*11,41-i*14,6,24,8,2);
  }
}

function railControl(g,name){
  if(name==='Gleisbett'){
    rails(g,'Gleis');
    box(g,0x766c62,0,-7,0,79,10,110);
    for(let i=0;i<6;i++)for(let j=0;j<7;j++){
      const x=-35+j*11+Math.sin(i+j)*2;
      oval(g,(i+j)%2?steel:0x9d8b7b,x,-1,i*15-37,11,6,9);
    }
    return;
  }
  if(name==='Stellwerk'){
    g.rotation.y=-.43;
    box(g,0xab6443,0,-1,0,54,49,40);
    box(g,brown,9,-7,21,15,35,3);
    box(g,steel,0,24,0,73,6,56);
    box(g,glass,0,40,0,69,28,52);
    for(const s of [-1,1]){
      for(const x of [-33,-17,0,17,33])box(g,white,x,40,26*s,3,27,3);
      for(const z of [-18,0,18])box(g,white,34*s,40,z,3,27,3);
    }
    box(g,navy,0,56,0,78,6,61);
    for(const s of [-1,1])box(g,red,18*s,66,0,43,5,60).rotation.z=-s*.39;
    cyl(g,steel,22,79,0,1.5,28);
    return;
  }
  if(name==='Sperrung'){
    for(const x of [-31,31]){
      box(g,steel,x,3,0,5,55,5);box(g,charcoal,x,-24,0,21,6,35);
      cyl(g,yellow,x,39,0,6,11);
    }
    for(const y of [6,26]){
      box(g,white,0,y,4,99,14,4);
      for(let x=-42;x<=36;x+=19)box(g,red,x,y,6,10,13,2).rotation.z=-.32;
    }
    disc(g,red,0,49,4,20,5);box(g,white,0,49,7,30,8,1);
  }else{
    cyl(g,steel,0,0,0,4,52);cyl(g,charcoal,0,-23,0,17,6);
    const arrow=[[-46,-19],[23,-19],[47,0],[23,19],[-46,19]];
    polygon(g,charcoal,0,39,0,arrow,7);
    polygon(g,yellow,0,39,4,arrow,2).scale.set(.93,.88,1);
    mark(g,-10,39,5.5,56,22,'U 14','#f5b831','#1b2122');
  }
}

function airfield(g,name){
  if(name==='Gepäckstück'){
    luggage(g,'Koffer');
    slab(g,white,22,56,26,15,30,2,1).rotation.z=-.41;
    rod(g,white,[16,73,0],[19,66,26],1.4);
  }else if(name==='Gewitter'||name==='Sturmtief'){
    for(const [x,y,r] of [[-28,42,37],[0,55,52],[28,43,40],[5,38,50]])oval(g,0x6a7987,x,y,0,r);
    polygon(g,yellow,0,0,15,[[1,37],[-20,4],[-5,4],[-14,-26],[21,12],[4,12],[17,37]],7);
    for(const x of [-35,-24,25,36])rod(g,0x50abd7,[x,16,0],[x-6,-6,0],2.6);
  }else{
    g.rotation.x=.84;g.position.y=8;
    box(g,0x4c5356,0,0,0,94,8,93);
    for(const x of [-35,35])box(g,white,x,5,0,2,1,89);
    box(g,yellow,0,5,0,3,1,90);
    for(const x of [-30,-24,-18,18,24,30])box(g,white,x,5,35,3,1,16);
    const jet=group(g,0,13,-8);
    plane(jet);jet.position.y=13;jet.scale.setScalar(.52);jet.rotation.set(-Math.PI/2,0,0);
  }
}

function nature(g,name){
  if(name==='Nistplatz'){
    cyl(g,brown,0,-2,0,8,46,6);
    for(const s of [-1,1]){
      rod(g,brown,[0,-6,0],[s*39,30,0],6);
      oval(g,teal,s*39,37,0,23,12,9).rotation.z=s*.62;
    }
    g.rotation.x=.29;
    for(let i=0;i<4;i++)hoop(g,i%2?wood:brown,0,14+i*6,0,16+i*5,5).rotation.x=Math.PI/2;
    for(const x of [-14,0,14])oval(g,0xbbe3e1,x,35,x?5:-9,17,26,17);
    return;
  }
  if(name==='Gewässer'){
    g.rotation.x=.49;
    oval(g,0x75a14f,0,-3,0,104,28,83);
    oval(g,0x3c9cbe,0,6,0,95,20,74);
    for(let i=0;i<4;i++)box(g,0xb9f0e2,i%2?16:-19,15.2,i*10-16,16,1.2,2);
    for(let i=0;i<5;i++){
      const y=22+6*(i%3);
      cyl(g,teal,-34+6*i,y/2+8,-21,1.4,y);
      oval(g,brown,-34+6*i,y+9,-21,5,12,5);
    }
    return;
  }
  if(name==='Baumbestand'){
    oval(g,0x7d9952,0,-15,0,103,16,68);
    for(const x of [-29,0,29]){
      const tree=group(g,x,4,x?7:-12);
      park(tree,'Baum');tree.scale.setScalar(x ? .59 : .88);
    }
  }else{
    for(let i=0;i<6;i++){
      const x=i*15-38;
      rod(g,brown,[x*.48,-22,0],[x,26,0],2.3);
      for(let j=0;j<3;j++)oval(g,[0x54863b,0x7fa440,0x336d44][(i+j)%3],
        x*(.6+j*.19),j*16+(i%2)*8,9-j*7,30,32,28);
    }
  }
}

const builders=new Map();
function register(builder,nouns){
  for(const name of nouns.split(' ')) builders.set(name,builder);
}
register(vehicle,'Zug U-Bahn Bus Taxi');
register(bicycle,'Fahrrad');
register(clock,'Uhr Wecker');
register(rails,'Bahnsteig Gleis');
register(sign,'Schild Haltestelle Ampel');
register(stationery,'Fahrkarte Zeitung Pass Ausweis Buch Foto Einladung Stadtplan Fahrplan Plakat Reiseführer Postkarte Speisekarte');
register(electronics,'Handy Tablet Kamera Automat');
register(luggage,'Koffer Gepäck Tasche Rucksack Geldbörse');
register(plane,'Flugzeug');
register(clothes,'Jacke Mantel Pullover Hemd Mütze Handtuch Hut Kostüm Decke');
register(pharmacy,'Parfüm Medikament');
register(party,'Geschenk Blume Tisch Tür Paket');
register(food,'Kartoffel Reis Zucker Salz Hähnchen Gemüse Eis Gericht');
register(concert,'Kerze Gitarre Bühne Stecker Lautsprecher Schmuck Kabel Klavier');
register(park,'Wiese Bank Stein Rasen Spielplatz Baum Tor Denkmal Blatt');
register(hotel,'Schlüssel Spiegel Kissen Bett Telefon Heizung Badewanne Seife Bürste');
register(office,'Drucker Bildschirm Stempel Ordner Tastatur Schere Visitenkarte Formular Dokument');
register(shopDetail,'Preisschild Strichcode Gutschein Gütesiegel');
register(dining,'Gedeck Beilage Hauptgericht Menü');
register(planning,'Tagesordnung Zeitplan Protokoll Bebauungsplan');
register(railControl,'Stellwerk Gleisbett Sperrung Umleitung');
register(airfield,'Gewitter Sturmtief Rollfeld Gepäckstück');
register(nature,'Gewässer Baumbestand Unterholz Nistplatz');

export function makeTravelItem(word){
  const build=builders.get(word.word);
  if(!build) return null;
  const root=new Group();
  root.name=word.word;
  const model=group(root);
  // Builders position the model as well as its children in millimetres.
  root.scale.setScalar(.001);
  model.rotation.set(.115,-.16,0);
  build(model,word.word);
  return root;
}
