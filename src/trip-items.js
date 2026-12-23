import {
  Group, Mesh, MeshStandardMaterial, Shape, ExtrudeGeometry, SphereGeometry,
  CylinderGeometry, BoxGeometry, TorusGeometry, TubeGeometry, CatmullRomCurve3,
  Vector3, IcosahedronGeometry, BufferGeometry, Float32BufferAttribute
} from 'three';

// Model in millimetres, facing the viewer (+Z). The fingers cover the bottom.
const ivory=0xfff8e0, ink=0x202534, navy=0x233d61, gold=0xffbc28, brass=0xd39842,
  red=0xd73635, pink=0xf0626d, blue=0x2768b7, sky=0x6bbce3, silver=0x9ca7b2,
  teal=0x188c91, green=0x438641, mint=0x68d8c6, tan=0xecc17b, wood=0x9c562e;
const pi=Math.PI;
function put(g,m,x,y,z){
  m.position.set(x,y,z);
  g.add(m);
  return m;
}
function group(g,x=0,y=0,z=0){return put(g,new Group(),x,y,z)}
function mesh(g,c,geo,x,y,z){
  const metal=c===silver||c===brass;
  return put(g,new Mesh(geo,new MeshStandardMaterial({
    color:c,roughness:metal ? .36 : .74,metalness:metal ? .36 : 0
  })),x,y,z);
}
function box(g,c,x,y,z,w,h,d){return mesh(g,c,new BoxGeometry(w,h,d),x,y,z)}
function oval(g,c,x,y,z,w,h=w,d=w){
  const m=mesh(g,c,new SphereGeometry(1,14,9),x,y,z);
  m.scale.set(w/2,h/2,d/2);
  return m;
}
function tube(g,c,x,y,z,r,h,top=r,n=16){
  return mesh(g,c,new CylinderGeometry(top,r,h,n),x,y,z);
}
function disc(g,c,x,y,z,r,d){
  const m=tube(g,c,x,y,z,r,d);
  m.rotation.x=pi/2;
  return m;
}
function ring(g,c,x,y,z,r,t){
  return mesh(g,c,new TorusGeometry(r,t,6,24),x,y,z);
}
function line(g,c,r,...coords){
  const curve=new CatmullRomCurve3(coords.map(p=>new Vector3(...p)));
  return mesh(g,c,new TubeGeometry(curve,(coords.length-1)*4,r,6,false),0,0,0);
}
function poly(g,c,x,y,z,points,d){
  const s=new Shape();
  for(const [i,[a,b]] of points.entries()) i?s.lineTo(a,b):s.moveTo(a,b);
  s.closePath();
  const geo=new ExtrudeGeometry(s,{depth:d,bevelEnabled:false});
  geo.translate(0,0,-d/2);
  return mesh(g,c,geo,x,y,z);
}
function slab(g,c,x,y,z,w,h,d,r=3){
  const a=w/2,b=h/2;
  return poly(g,c,x,y,z,[[-a,-b+r],[-a+r,-b],[a-r,-b],[a,-b+r],
    [a,b-r],[a-r,b],[-a+r,b],[-a,b-r]],d);
}

function jet(g,c){
  const wing=[[0,26],[3,21],[4,6],[24,-5],[24,-10],[3,-5],[2,-17],[9,-22],[9,-25],[0,-23]];
  poly(g,c,0,0,0,wing.concat(wing.slice(1,-1).reverse().map(([x,y])=>[-x,y])),3);
}
function documents(g,n){
  g.rotation.z=.12;
  if(n==='Reisepass'){
    const wine=0x762031;
    for(const z of [-6,6])slab(g,wine,0,21,z,68,93,3,4);
    box(g,tan,1,21,0,62,89,10);
    tube(g,wine,-31,21,0,6,89);
    ring(g,gold,2,34,8,17,1.8);
    ring(g,gold,2,34,8,16,1.4).scale.x=.46;
    for(const y of [27,34,41])box(g,gold,2,y,8,31,2,1.3);
    box(g,gold,2,3,8,20,10,1);
    disc(g,wine,2,3,9,3,1);
    return;
  }
  if(n==='Visum'){
    slab(g,0xb6dcc1,0,20,0,88,64,5);
    box(g,teal,0,44,3,86,9,1);
    box(g,ivory,-23,18,3,29,33,1);
    disc(g,navy,-23,24,4,8,1);
    oval(g,navy,-23,9,4,23,14,2);
    for(let i=0;i<5;i++)box(g,navy,14,32-i*6,4,i%2?25:38,2,1);
    ring(g,red,23,10,5,15,2);
    ring(g,red,23,10,5,11,.8);
    box(g,red,23,10,5,24,4,1).rotation.z=.34;
    return;
  }
  const ticket=n==='Flugticket',color=ticket?red:blue;
  if(ticket)slab(g,0xebceb2,0,19,-4,102,53,4).rotation.z=.24;
  slab(g,ivory,0,24,0,102,53,5);
  box(g,color,0,44,3,100,10,1);
  const icon=group(g,-25,19,4);
  icon.scale.setScalar(.68);
  icon.rotation.z=-.88;
  jet(icon,color);
  for(let i=0;i<3;i++)box(g,navy,7,30-8*i,3,24-i*3,3,1);
  for(let i=0;i<5;i++)box(g,silver,25,4+8*i,3,1.5,4,1);
  for(let i=0;i<6;i++)box(g,ink,29+i*3.4,19,3,i%2?1:2.5,28,1);
}
function flights(g,n){
  if(n==='Handgepäck'){
    for(const x of [-15,15]){
      tube(g,silver,x,57,0,2.6,39);
      disc(g,ink,x,-18,0,6,10);
    }
    slab(g,ink,0,76,0,37,8,9);
    slab(g,0xe68827,0,14,0,64,64,35,8);
    slab(g,ink,0,14,1,65,65,5,8);
    for(let i=-2;i<=2;i++)slab(g,gold,i*11,14,18,6,50,5,2);
    slab(g,ivory,15,37,22,14,26,2,2).rotation.z=.45;
    line(g,navy,1.3,[10,61,0],[12,53,18],[11,47,24]);
    return;
  }
  if(n==='Flughafen'){
    g.rotation.y=-.36;
    tube(g,ivory,-19,20,0,14,79,9);
    tube(g,navy,-19,55,0,17,17,22,8);
    tube(g,red,-19,65,0,23,4,22,8);
    tube(g,silver,-19,75,0,1.6,20);
    oval(g,red,-19,85,0,5);
    for(let i=0;i<8;i++){
      const a=pi*i/4;
      line(g,silver,1.3,[-19+17*Math.sin(a),47,17*Math.cos(a)],[-19+22*Math.sin(a),64,22*Math.cos(a)]);
    }
    box(g,ivory,6,0,12,84,38,38);
    box(g,navy,6,5,12,85,17,39);
    for(let i=0;i<7;i++)box(g,sky,-29+11*i,6,32,8,12,2);
    box(g,blue,6,20,12,87,5,41);
    return;
  }
  if(n==='Grenze'||n==='Kontrolle'){
    box(g,ink,0,-16,0,85,8,46);
    box(g,blue,-25,9,0,28,47,32);
    box(g,navy,-25,20,0,29,18,33);
    box(g,ivory,-25,34,0,34,6,40);
    tube(g,silver,24,16,0,3.8,62);
    disc(g,red,24,52,0,20,7);
    box(g,ivory,24,52,4,29,7,2);
    const barrier=group(g,-31,5,20);
    barrier.rotation.z=n==='Grenze' ? .34 : .05;
    box(barrier,ivory,39,0,0,82,10,6);
    for(let x=6;x<77;x+=16)box(barrier,red,x,0,0,8,10,7);
    disc(g,ink,-31,5,24,6,4);
    return;
  }
  // Side view makes ascent and descent readable even at pocket scale.
  const plane=group(g,0,34,0);
  plane.rotation.z=n==='Abflug' ? .43 : n==='Landung' ? -.34 : .03;
  oval(plane,ivory,1,0,0,96,23,22);
  poly(plane,red,0,0,0,[[-42,1],[-51,27],[-39,27],[-23,3]],6);
  for(const s of [-1,1]){
    poly(plane,blue,0,0,s*7,[[-29,-22],[-17,-22],[17,-3],[-1,-3]],8).rotation.x=.64*s;
    for(let i=0;i<7;i++)disc(plane,navy,-21+i*7,3,s*10,2.3,2);
    box(plane,navy,35,3,s*7,12,5,2);
    oval(plane,red,-5,-14,s*17,23,11,11);
  }
  if(n==='Flug'){
    cloud(g,-17,0,0,.62,ivory);
  }else{
    box(g,ink,0,0,0,101,7,26);
    for(let x=-40;x<=40;x+=20)box(g,ivory,x,0,14,10,2,1);
  }
}

function wardrobe(g,n){
  if(n==='Sonnenbrille'){
    g.rotation.set(.37,-.13,.09);
    for(const s of [-1,1]){
      slab(g,ink,25*s,23,12,46,38,7,10);
      slab(g,navy,25*s,23,16,38,31,2,9);
      box(g,sky,25*s-5,25,17.4,4,23,1).rotation.z=-.49;
      box(g,sky,25*s+2,29,17.4,2,16,1).rotation.z=-.49;
      box(g,brass,s*45,35,16,5,4,3);
      line(g,ink,3,[s*45,35,13],[s*46,35,-38],[s*44,23,-48]);
    }
    line(g,ink,3,[-9,30,12],[0,33,12],[9,30,12]);
    return;
  }
  if(n==='Schuh'){
    g.rotation.set(.26,.26,.06);
    slab(g,ivory,0,3,0,97,16,39,6);
    box(g,ink,0,-4,0,88,5,40);
    poly(g,red,0,0,0,[[-46,7],[-42,49],[-26,40],[-8,45],[14,24],[39,20],[47,9]],37);
    oval(g,navy,-24,44,0,38,10,27);
    for(const s of [-1,1])poly(g,ivory,0,0,19*s,[[-38,16],[-24,32],[-16,32],[-25,17]],2);
    for(let i=0;i<4;i++)line(g,ivory,2,[-7+i*6,39-i*5,19],[-6+i*6,46-i*5,0],[-7+i*6,39-i*5,-19]);
    return;
  }
  if(n==='Socke'){
    g.rotation.z=-.19;
    slab(g,ivory,10,33,0,41,79,20,7);
    oval(g,ivory,-7,4,0,72,33,21).rotation.z=.22;
    for(const y of [55,64])box(g,red,10,y,0,42,5,21);
    oval(g,blue,-34,-2,0,25,32,22);
    oval(g,blue,21,5,0,24,28,21);
    return;
  }
  if(n==='Schal'){
    for(const s of [-1,1]){
      const end=group(g,s*14,s*7,s*7);
      end.rotation.z=s*.16;
      slab(end,red,0,24,0,35,71,12,4);
      for(const y of [0,8,36])box(end,tan,0,y,0,36,4,13);
      for(let x=-13;x<=13;x+=6.5)tube(end,red,x,-16,0,2,15);
    }
    for(const i of [0,1]){
      const fold=ring(g,i?0xbc2329:red,0,49+i*13,0,28,13);
      fold.rotation.set(pi/2,0,i ? .18 : -.17);
      fold.scale.y=.74;
    }
    return;
  }
  if(n==='Hose'||n==='Badehose'){
    const shorts=n==='Badehose',color=shorts?teal:blue,bottom=shorts?2:-23;
    g.rotation.z=-.09;
    poly(g,color,0,0,0,[[-30,68],[30,68],[35,bottom],[6,bottom],[0,38],[-6,bottom],[-35,bottom]],19);
    box(g,shorts?gold:navy,0,64,0,61,9,21);
    for(const s of [-1,1]){
      box(g,shorts?mint:navy,20*s,bottom+3,0,29,6,20);
      line(g,shorts?ivory:sky,1.3,[17*s,59,10],[22*s,51,10],[30*s,48,10]);
      line(g,shorts?ivory:navy,1.5,[0,62,12],[s*(shorts?7:2),shorts?44:49,12]);
    }
    disc(g,ivory,0,64,12,3,2);
    if(shorts)disc(g,gold,19,23,10,8,2);
    return;
  }
  if(n==='Badeanzug'){
    const side=[[0,47],[10,51],[15,73],[24,73],[22,54],[28,39],[21,18],[27,1],[9,-7],[6,-17]];
    poly(g,0x144b7b,0,0,0,side.concat(side.slice(1).reverse().map(([x,y])=>[-x,y])),14);
    for(const s of [-1,1]){
      poly(g,mint,0,0,8,[[s*27,40],[s*21,17],[s*26,3],[s*10,8],[s*6,22]],2);
      line(g,sky,1.7,[24*s,1,7],[9*s,-6,7],[6*s,-15,7]);
    }
    return;
  }
  const dress=n==='Kleid',blouse=n==='Bluse';
  const color=dress?pink:blouse?ivory:0x16877d;
  const edge=dress?[[0,49],[11,64],[22,61],[24,42],[17,25],[40,-18]]:
    [[0,52],[11,63],[26,58],[47,blouse?4:35],[blouse?36:32,blouse?0:26],[26,32],[28,-11]];
  poly(g,color,0,0,0,edge.concat(edge.slice(1).reverse().map(([x,y])=>[-x,y])),17);
  if(dress){
    box(g,ivory,0,24,0,37,8,18);
    for(let i=-2;i<=2;i++)box(g,0xc53358,i*11,0,9,2,37,1).rotation.z=.15*i;
    for(const s of [-1,1])poly(g,red,0,24,11,[[0,0],[s*11,6],[s*11,-6]],4);
  }else if(blouse){
    for(const s of [-1,1]){
      poly(g,sky,0,0,10,[[0,52],[10*s,65],[21*s,59],[12*s,38]],3);
      box(g,sky,41*s,4,0,13,9,19).rotation.z=s*.36;
    }
    for(let i=0;i<5;i++)disc(g,navy,0,41-10*i,10,2.1,2);
  }else{
    line(g,ivory,2,[-12,62,9],[0,52,9],[12,62,9]);
    for(const y of [18,28,38])box(g,y===28?gold:ivory,0,y,9,53,6,1.5);
  }
}

function cloud(g,x,y,z,scale,c){
  const a=group(g,x,y,z);
  a.scale.setScalar(scale);
  for(const [u,v,r] of [[-26,1,39],[0,13,55],[26,1,39],[0,-3,40]]){
    oval(a,c,u,v,0,r,r*.86,r*.93);
  }
}
function sun(g,x,y,z,scale){
  const a=group(g,x,y,z);
  a.scale.setScalar(scale);
  oval(a,gold,0,0,0,57,57,37);
  for(let i=0;i<12;i++){
    const ray=group(a);
    ray.rotation.z=i*pi/6;
    tube(ray,i%2?0xf08b20:gold,0,37,0,6,i%2?16:21,.9,5);
  }
}
function parasol(g,beach){
  tube(g,beach?wood:silver,0,27,0,2.6,100);
  if(!beach)line(g,wood,3.8,[0,-17,0],[-4,-25,0],[-14,-24,0],[-17,-15,0]);
  // Alternating cloth panels on a pitched canopy.
  for(let i=0;i<10;i++){
    const panel=group(g);
    panel.rotation.y=i*pi/5;
    const c=i%2?(beach?ivory:pink):red;
    const skin=poly(panel,c,0,73,0,[[0,0],[-16,55],[16,55]],3);
    skin.rotation.x=2.03;
    oval(panel,c,0,49,49,32,11,5);
  }
  oval(g,brass,0,76,0,8);
}
function weather(g,n){
  if(n==='Regenschirm'){
    g.rotation.set(.24,.09,.16);
    parasol(g,false);
  }else if(n==='Sonne')sun(g,0,26,0,1);
  else if(n==='Wolke')cloud(g,0,24,0,1.04,ivory);
  else if(n==='Sonnenschein'||n==='Himmel'){
    if(n==='Himmel')disc(g,sky,0,22,-11,47,10);
    sun(g,-12,43,0,.73);
    cloud(g,13,10,6,.83,ivory);
  }else if(n==='Wind'){
    tube(g,silver,-33,20,0,2.7,91);
    oval(g,brass,-33,67,0,8);
    const sock=group(g,-27,46,0);
    sock.rotation.z=-1.87;
    for(let i=0;i<5;i++)tube(sock,i%2?ivory:red,0,7+i*15,0,18-2*i,15,16-2*i,12);
    disc(g,ink,-33,-17,0,10,18);
  }else if(n==='Temperatur'){
    slab(g,ivory,0,24,0,36,99,13,11);
    tube(g,silver,-6,33,7,5.5,70);
    tube(g,red,-6,18,8,4,52);
    oval(g,red,-6,-5,9,24,24,16);
    for(let i=0;i<10;i++)box(g,ink,9,6+6.6*i,7,i%3?7:13,2,1.4);
    g.rotation.z=-.22;
  }else if(n==='Schnee'){
    const flake=group(g,0,25,0);
    for(let i=0;i<6;i++){
      const arm=group(flake);
      arm.rotation.z=pi*i/3;
      tube(arm,0xc5efff,0,23,0,3,47,3,6);
      for(const s of [-1,1])line(arm,ivory,2.7,[0,21,0],[s*13,34,0]);
      oval(arm,ivory,0,46,0,8);
    }
    disc(flake,ivory,0,0,0,10,9);
  }else{
    const storm=n==='Sturm';
    cloud(g,0,39,0,1,storm?0x637789:0xb9cddd);
    for(let i=0;i<5;i++){
      const x=-30+16*i,y=12-i%2*10;
      if(storm)line(g,sky,2.8,[x,y,4],[x-13,y-17,4]);
      else{
        oval(g,blue,x,y-11,4,9,12,9);
        tube(g,blue,x,y-4,4,4.5,12,0,8);
      }
    }
    if(storm)poly(g,gold,0,0,12,[[2,28],[20,28],[7,10],[20,10],[-13,-24],[-6,-1],[-19,-1]],6);
  }
}

function accommodation(g,n){
  if(n==='Rezeption'){
    tube(g,wood,0,-8,0,42,12,39);
    tube(g,ink,0,0,0,38,7,37);
    oval(g,brass,0,7,0,68,67,68);
    tube(g,gold,0,10,0,36,7,34);
    tube(g,brass,0,42,0,3.8,14);
    oval(g,gold,0,51,0,23,10,23);
    g.rotation.x=.33;
    return;
  }
  if(n==='Hotel'||n==='Jugendherberge'){
    const lodge=n==='Jugendherberge';
    g.rotation.y=-.45;
    box(g,tan,0,18,0,74,78,43);
    if(lodge)poly(g,red,0,0,0,[[-45,53],[0,81],[45,53]],49);
    else{
      box(g,red,0,57,0,80,7,49);
      box(g,navy,0,67,0,63,18,6);
      for(const x of [-18,0,18]){
        const star=Array.from({length:10},(_,i)=>{
          const a=i*pi/5,r=i%2?3:7;
          return [Math.sin(a)*r,Math.cos(a)*r];
        });
        poly(g,gold,x,67,4,star,2);
      }
    }
    for(let i=0;i<3;i++){
      for(const x of [-25,-8,8,25])box(g,navy,x,44-17*i,22,10,12,2);
      for(const z of [-8,8])box(g,navy,37,44-17*i,z,2,12,10);
    }
    for(const x of [-7,7])box(g,teal,x,-10,22,13,22,2);
    box(g,red,0,1,29,39,4,17);
    return;
  }
  const single=n==='Einzelzimmer',w=single?49:79;
  g.rotation.set(.61,-.32,0);
  g.position.y=13;
  box(g,wood,0,-8,0,w,10,84);
  slab(g,wood,0,10,-43,w+4,52,6,6);
  slab(g,ivory,0,2,0,w,13,82);
  box(g,teal,0,8,13,w+1,13,57);
  box(g,mint,0,13,-8,w+2,5,11);
  for(const x of single?[0]:[-19,19])oval(g,ivory,x,15,-26,37,17,26);
  for(const s of [-1,1])for(const z of [-36,36])box(g,wood,s*(w/2-5),-17,z,7,15,7);
}
function palm(g){
  line(g,wood,4.2,[0,-3,0],[2,22,0],[-8,51,0]);
  for(let i=0;i<7;i++){
    const a=group(g,-8,50);
    a.rotation.y=i*2*pi/7;
    poly(a,i%2?0x64ab45:green,0,0,0,[[0,0],[12,12],[23,11],[37,-3],[21,1],[11,-4]],10);
  }
  for(const x of [-13,-5])oval(g,wood,x,45,7,10);
}
function mountains(g){
  for(const [x,y,z,r,h] of [[-18,0,-6,32,74],[20,0,7,30,51]]){
    tube(g,x<0?0x687c80:0x56745b,x,y+h/2,z,r,h,0,7);
    tube(g,ivory,x,y+.83*h,z,r*.36,h*.35,0,7);
  }
}
function coast(g,n){
  g.position.y=4;
  g.rotation.set(.32,-.22,0);
  if(n==='Berg'||n==='Wanderung'||n==='Campingplatz'){
    const camp=n==='Campingplatz';
    oval(g,0x679343,0,-6,0,104,23,78);
    if(camp){
      poly(g,gold,0,0,0,[[-35,0],[0,52],[35,0]],50);
      poly(g,navy,0,0,26,[[-23,0],[0,42],[23,0]],2);
      line(g,wood,2,[0,0,29],[0,57,29]);
      line(g,red,2,[0,53,-30],[0,53,30]);
    }else mountains(g);
    if(n!=='Berg'){
      const x=camp?-31:28;
      tube(g,wood,x,14,-21,4,35);
      for(let i=0;i<3;i++)tube(g,i%2?green:0x23674c,x,24+14*i,-21,19-i*3,32,0,7);
      if(!camp){
        tube(g,wood,-21,17,25,2.4,48);
        poly(g,gold,-21,36,27,[[-8,-5],[18,-5],[23,0],[18,5],[-8,5]],4);
      }
    }
    return;
  }
  if(n==='Sand'){
    oval(g,tan,0,-1,0,98,28,69);
    for(const x of [-22,22]){
      tube(g,tan,x,20,1,16,36,12,10);
      for(const a of [0,pi/2,pi,pi*1.5])box(g,tan,x+8*Math.cos(a),41,1+8*Math.sin(a),7,8,7);
    }
    box(g,tan,0,19,1,34,26,16);
    slab(g,wood,0,18,10,12,18,2,5);
    tube(g,wood,22,55,0,1.3,36);
    poly(g,red,22,72,0,[[0,0],[20,-6],[0,-13]],2);
    return;
  }
  oval(g,0x258dbb,0,-5,0,106,25,76);
  if(n==='Welle'){
    const curve=[[-44,0],[-28,17],[-12,43],[3,52],[23,52],[37,44],[44,28],[29,34],[13,28],[12,15],[24,4],[43,-2]];
    poly(g,teal,0,0,0,curve,35);
    for(const [x,y] of curve.slice(2,8))oval(g,ivory,x,y,0,20,16,42);
    for(const x of [25,33,40])oval(g,ivory,x,4+x%9,8,9);
    return;
  }
  if(n==='Meer'){
    // A little sailboat gives the open water a sense of scale.
    poly(g,red,0,7,0,[[-31,10],[31,10],[19,-5],[-19,-5]],22);
    tube(g,wood,0,41,0,1.8,60);
    poly(g,ivory,0,20,0,[[-30,0],[-3,0],[-3,48]],4);
    poly(g,gold,0,20,0,[[3,0],[30,0],[3,38]],4);
  }else{
    const island=n==='Insel',beach=n==='Strand'||n==='Urlaub';
    oval(g,tan,0,4,-5,island?69:97,24,island?51:62);
    if(beach){
      const shade=group(g,-4,12,0);
      shade.scale.setScalar(n==='Urlaub' ? .62 : .78);
      shade.rotation.z=.31;
      parasol(shade,true);
      if(n==='Urlaub')sun(g,23,55,-16,.53);
      oval(g,red,23,21,10,19);
      oval(g,ivory,23,21,10,20,20,9).rotation.y=-pi/2;
    }else if(island)palm(group(g,4,13,0));
    else{
      tube(g,ivory,0,37,-9,16,57,10);
      for(let i=0;i<2;i++)tube(g,red,0,29+i*22,-9,15-i*2.35,11,14-i*2.35);
      tube(g,navy,0,64,-9,15,5);
      tube(g,gold,0,71,-9,10,12);
      tube(g,red,0,81,-9,15,11,0,8);
    }
  }
  for(const [x,z] of [[-26,21],[14,26],[1,32]])oval(g,mint,x,5,z,21,3,5);
}

function football(g){
  // Truncate each icosahedron edge at thirds. The dark core shows between
  // adjacent ivory hexagons and at all twelve pentagonal patches.
  const ico=new IcosahedronGeometry(46,0),pos=ico.getAttribute('position');
  const panels=[];
  for(let i=0;i<pos.count;i+=3){
    const tri=[0,1,2].map(j=>new Vector3().fromBufferAttribute(pos,i+j));
    const middle=tri[0].clone().add(tri[1]).add(tri[2]).divideScalar(3);
    const hex=[];
    for(let k=0;k<3;k++){
      const a=tri[k],b=tri[(k+1)%3];
      for(const t of [1/3,2/3])hex.push(a.clone().lerp(b,t).lerp(middle,.037));
    }
    for(let k=0;k<6;k++){
      for(const p of [middle,hex[k],hex[(k+1)%6]])panels.push(p.x,p.y,p.z);
    }
  }
  ico.dispose();
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(panels,3));
  geo.computeVertexNormals();
  mesh(g,ink,new SphereGeometry(36.4,28,18),0,17,0);
  mesh(g,ivory,geo,0,17,0);
  g.rotation.set(.16,-.33,.16);
}
function calendar(g,n){
  if(n==='Nacht'||n==='Abend'){
    const arc=[];
    for(let i=0;i<=24;i++){
      const a=pi*(.38+1.24*i/24);
      arc.push([41*Math.cos(a),41*Math.sin(a)]);
    }
    for(let i=0;i<=20;i++){
      const a=pi*(1.46-.92*i/20);
      arc.push([19+37*Math.cos(a),37*Math.sin(a)]);
    }
    poly(g,gold,0,23,0,arc,15);
    for(const [x,y,r] of [[16,38,12],[32,58,8],[35,14,9]])poly(g,ivory,x,y,0,
      [[0,r],[.3*r,.3*r],[r,0],[.3*r,-.3*r],[0,-r],[-.3*r,-.3*r],[-r,0],[-.3*r,.3*r]],6);
  }else if(n==='Zeit'||n==='Minute'||n==='Stunde'){
    for(const s of [-1,1]){
      tube(g,wood,0,22+s*43,0,29,8);
      tube(g,silver,24*s,22,0,2.4,83);
      const half=group(g,0,22);
      if(s<0)half.rotation.z=pi;
      tube(half,0x93d5ea,0,19,0,3,40,22);
      poly(half,tan,0,0,4,[[-3,0],[-13,24],[13,24],[3,0]],5).rotation.x=.42;
    }
  }else{
    slab(g,navy,0,20,0,80,74,14);
    slab(g,ivory,0,20,6,78,71,7);
    box(g,red,0,47,10,78,18,3);
    for(const x of [-24,24])ring(g,ink,x,55,0,11,2.5).rotation.y=pi/2;
    for(let i=0;i<21;i++){
      const marked=n==='Wochenende'?i%7>=5:n==='Woche'?i>=7&&i<14:i===10;
      box(g,marked?red:silver,-30+10*(i%7),29-13*Math.floor(i/7),10,7,9,2);
    }
    if(n==='Datum'||n==='Feiertag')ring(g,red,0,16,12,8,1.3);
  }
}
function festivities(g,n){
  if(n==='Hochzeit'||n==='Brautpaar'){
    for(const s of [-1,1])ring(g,brass,s*17,20,0,26,5).rotation.x=s*.38;
    tube(g,gold,17,49,0,5,8,11,6);
    tube(g,sky,17,57,0,12,9,7,6);
    return;
  }
  if(n==='Geburtstag'){
    g.rotation.x=.24;
    tube(g,ivory,0,-12,0,43,6);
    tube(g,tan,0,6,0,37,35);
    tube(g,pink,0,5,0,38,7);
    tube(g,ivory,0,24,0,39,9);
    for(let i=0;i<12;i++){
      const a=i*pi/6;
      oval(g,i%2?red:pink,32*Math.cos(a),27,32*Math.sin(a),12);
    }
    for(const x of [-16,0,16]){
      const h=x?27:36;
      tube(g,x?blue:red,x,28+h/2,0,3.8,h);
      oval(g,gold,x,35+h,0,8,14,8);
    }
    return;
  }
  if(n==='Karneval'){
    g.rotation.z=.12;
    for(const s of [-1,1]){
      const side=group(g);
      side.scale.x=s;
      poly(side,0x783c92,0,0,0,[[0,30],[20,42],[48,44],[44,23],[32,2],[13,-2],[0,9]],11);
      oval(side,gold,22,18,6,35,19,4).rotation.z=.22;
      oval(side,ink,22,18,8,27,13,3).rotation.z=.22;
      for(let i=0;i<3;i++)oval(side,[teal,pink,gold][i],18+10*i,51+i*3,-3,13,42,8).rotation.z=-i*.4;
    }
    disc(g,gold,0,26,6,8,4);
    return;
  }
  for(const [x,y,z,c] of [[-25,35,-6,red],[20,40,-9,blue],[0,54,10,gold]]){
    line(g,ivory,1,[0,-22,0],[x*.65,3,z*.55],[x,y-24,z]);
    tube(g,c,x,y-27,z,5,7,1);
    oval(g,c,x,y,z,42,53,42);
    oval(g,ivory,x-8,y+12,z+16,7,13,3).rotation.z=-.49;
  }
}

function arts(g,n){
  if(n==='Musik'||n==='Lied'){
    g.rotation.z=.14;
    for(const s of [-1,1]){
      oval(g,navy,s*22-6,5,0,30,22,19).rotation.z=.34;
      tube(g,navy,s*22+5,35,0,4,62);
    }
    box(g,navy,5,59,0,51,15,9);
    if(n==='Musik')box(g,navy,5,41,0,51,7,9);
    return;
  }
  if(n==='Konzert'){
    g.rotation.z=-.43;
    tube(g,ink,0,10,0,9,68,15);
    tube(g,brass,0,39,0,16,8);
    oval(g,silver,0,57,0,45,47,45);
    tube(g,ink,0,56,0,23,4);
    box(g,red,0,17,13,8,13,3);
    return;
  }
  if(n==='Film'){
    slab(g,ink,0,15,0,88,58,11);
    for(const angle of [0,.45]){
      const strip=group(g,-43,39,5);
      strip.rotation.z=angle;
      box(strip,ink,43,0,0,87,13,8);
      for(let x=10;x<87;x+=17)box(strip,ivory,x,0,0,9,13,9).rotation.z=-.48;
    }
    disc(g,silver,-40,40,11,4,3);
    for(const y of [26,16,5])box(g,ivory,0,y,6,76,1.5,1);
    for(const x of [-14,14])box(g,ivory,x,10,6,1.5,31,1);
    return;
  }
  if(n==='Spiel'){
    g.rotation.set(.45,-.58,.08);
    box(g,red,0,16,0,57,57,57);
    disc(g,ivory,0,16,29,7,2);
    for(const s of [-1,1]){
      tube(g,ivory,s*14,45,s*14,5,2);
      for(const t of [-1,1])disc(g,ivory,s*14,16+t*14,-29,5,2);
    }
    for(const [y,z] of [[0,0],[15,15],[-15,-15],[15,-15],[-15,15]]){
      tube(g,ivory,29,16+y,z,5,2).rotation.z=pi/2;
    }
    return;
  }
  // Cinema screen and theatre curtains share a proscenium.
  const cinema=n==='Kino';
  slab(g,ink,0,23,0,96,72,17);
  box(g,cinema?ivory:navy,0,26,9,86,52,2);
  for(const x of [-40,40])for(let i=-1;i<=1;i++)tube(g,i?red:0x9e252c,x+6*i,25,11,5,64);
  for(let x=-35;x<=35;x+=14)oval(g,red,x,53,13,22,19,13);
  box(g,wood,0,-7,8,96,9,36);
  if(cinema){
    for(let i=-2;i<=2;i++)slab(g,red,16*i,0,26,14,19,7,4);
  }else for(const s of [-1,1])tube(g,gold,s*39,19,11,12,6);
}

const builders=new Map();
function register(build,words){
  for(const word of words.split(' '))builders.set(word,build);
}
register(documents,'Reisepass Visum Flugticket Bordkarte');
register(flights,'Handgepäck Flughafen Grenze Kontrolle Flug Abflug Landung');
register(wardrobe,'Hose Kleid Schal Bluse Schuh Socke T-Shirt Badeanzug Sonnenbrille Badehose');
register(weather,'Sonne Himmel Wolke Wind Regen Temperatur Regenschirm Schnee Sturm Sonnenschein');
register(accommodation,'Hotel Jugendherberge Rezeption Einzelzimmer Doppelzimmer Hotelzimmer');
register(coast,'Urlaub Meer Insel Strand Welle Sand Küste Campingplatz Wanderung Berg');
register(calendar,'Datum Zeit Woche Wochenende Abend Stunde Minute Nacht Feiertag');
register(festivities,'Geburtstag Party Fest Hochzeit Brautpaar Feier Karneval');
register(arts,'Musik Film Lied Kino Konzert Theater Spiel');
register(football,'Fußball');

export function makeTripItem(word){
  const build=builders.get(word.word);
  if(!build)return null;
  const root=new Group();
  root.name=word.word;
  const g=group(root);
  root.scale.setScalar(.001);
  g.rotation.set(.115,-.16,0);
  build(g,word.word);
  return root;
}
