import {
  Group, Mesh, MeshStandardMaterial, BoxGeometry, CylinderGeometry, SphereGeometry,
  TorusGeometry, Shape, ExtrudeGeometry, LatheGeometry, Vector2, Vector3
} from 'three';

// Palm-sized miniatures. The origin is at the grip, +Z faces the player.
// All measurements below are in millimetres. Materials belong to one item.
const oak=0xb06a36,honey=0xe6a45e,walnut=0x66371f,cream=0xffefcb,white=0xf5f4e9;
const blue=0x2a70af,sky=0x8dd3ec,navy=0x203754,dark=0x20272a,steel=0x929fa5;
const mint=0x61bca3,green=0x236756,red=0xd94e39,coral=0xf2805b,gold=0xf5bb43;
const rose=0xd66a8f,violet=0x815eab,half=Math.PI/2,both=[-1,1];

function kit(parent){
  const paints=new Map();
  function part(geometry,color,x,y,z){
    if(!paints.has(color))paints.set(color,new MeshStandardMaterial({
      color,roughness:color===steel ? .36 : color===sky ? .4 : .76,
      metalness:color===steel ? .42 : 0
    }));
    const piece=new Mesh(geometry,paints.get(color));
    piece.position.set(x,y,z);
    parent.add(piece);
    return piece;
  }
  function block(c,x,y,z,w,h,d){
    return part(new BoxGeometry(w,h,d),c,x,y,z);
  }
  function profile(c,x,y,z,outline,d,bevel=0){
    const s=new Shape();
    outline.forEach(([a,b],i)=>i?s.lineTo(a,b):s.moveTo(a,b));
    s.closePath();
    const geo=new ExtrudeGeometry(s,{depth:d,bevelEnabled:bevel>0,bevelThickness:bevel,
      bevelSize:bevel,bevelSegments:1});
    geo.translate(0,0,-d/2);
    return part(geo,c,x,y,z);
  }
  function panel(c,x,y,z,w,h,d,r=3){
    const a=w/2,b=h/2;
    return profile(c,x,y,z,[[-a+r,-b],[a-r,-b],[a,-b+r],[a,b-r],[a-r,b],[-a+r,b],[-a,b-r],[-a,-b+r]],d);
  }
  function pillow(c,x,y,z,w,h,d){
    const a=w/2-2,b=h/2-2,t=Math.min(4,b*.5);
    return profile(c,x,y,z,[[-a+t,-b],[a-t,-b],[a,-b+t],[a,b-t],[a-t,b],[-a+t,b],[-a,b-t],[-a,-b+t]],d-4,2);
  }
  function tube(c,x,y,z,r,h,top=r,facets=16){
    return part(new CylinderGeometry(top,r,h,facets),c,x,y,z);
  }
  function disk(c,x,y,z,r,d=2){
    const m=tube(c,x,y,z,r,d);
    m.rotation.x=half;
    return m;
  }
  function oval(c,x,y,z,w,h=w,d=w){
    const m=part(new SphereGeometry(1,12,8),c,x,y,z);
    m.scale.set(w/2,h/2,d/2);
    return m;
  }
  function ring(c,x,y,z,r,t=1.5){
    return part(new TorusGeometry(r,t,6,24),c,x,y,z);
  }
  function turned(c,x,y,z,points){
    return part(new LatheGeometry(points.map(([r,a])=>new Vector2(r,a)),20),c,x,y,z);
  }
  function rod(c,a,b,r){
    const start=new Vector3(...a),end=new Vector3(...b);
    const p=start.clone().lerp(end,.5);
    const m=tube(c,p.x,p.y,p.z,r,start.distanceTo(end));
    m.quaternion.setFromUnitVectors(new Vector3(0,1,0),end.sub(start).normalize());
    return m;
  }
  return {block,profile,panel,pillow,tube,disk,oval,ring,turned,rod};
}

function room(g,name,{block,profile,panel,pillow,tube,disk,oval,ring,rod}){
  g.rotation.set(.28,-.38,0);
  if(name==='Stuhl'){
    for(const s of both){
      for(const z of [-19,19])block(walnut,s*21,-5,z,6,46,6).rotation.z=s*.07;
      block(oak,s*22,39,-20,6,53,6).rotation.x=-.08;
      block(oak,0,45+12*s,-21,48,11,5);
    }
    block(oak,0,14,0,54,6,50);
    pillow(mint,0,19,1,51,9,46);
  }else if(name==='Sofa'||name==='Sessel'){
    const sofa=name==='Sofa',w=sofa?102:73;
    const fabric=sofa?0x337f80:0xc15238,light=sofa?0x55aaa4:0xf38b58;
    for(const s of both){
      for(const z of [-17,17])tube(walnut,s*(w/2-9),-19,z,3.8,13,5);
      pillow(fabric,s*(w/2-7),10,1,15,43,52);
    }
    pillow(fabric,0,-8,0,w,14,47);
    pillow(fabric,0,25,-20,w-13,53,15).rotation.x=-.12;
    const seats=sofa?2:1,span=(w-30)/seats;
    for(let i=0;i<seats;i++){
      const x=span*(i-(seats-1)/2);
      pillow(light,x,5,7,span-1,14,39);
      pillow(light,x,30,-10,span-1,35,12).rotation.x=-.18;
      disk(fabric,x,33,-3,2);
    }
    if(sofa)pillow(gold,21,24,7,22,22,9).rotation.z=-.29;
  }else if(name==='Schreibtisch'){
    block(oak,0,28,0,99,7,54);
    block(honey,0,31,0,100,2,55);
    for(const z of [-19,19])block(walnut,-41,1,z,6,54,6);
    block(walnut,0,13,-21,86,20,5);
    block(walnut,28,1,0,33,51,43);
    for(const y of [-12,3,18]){
      block(honey,28,y,22,30,13,2);
      block(steel,28,y+1,24,11,2,2);
    }
    block(white,-18,33,7,33,2,23).rotation.y=-.19;
    tube(blue,32,41,-11,7,18);
    for(let i=-1;i<2;i++)rod([gold,coral,cream][i+1],[32+i*3,45,-11],[32+i*7,63,-11+i*2],1.6);
  }else if(name==='Schrank'||name==='Regal'){
    const closed=name==='Schrank',depth=closed?42:25;
    block(walnut,0,18,-depth/2,75,90,4);
    for(const s of both){
      block(oak,36*s,18,0,5,90,depth);
      block(honey,0,18+s*44,0,81,5,depth+5);
    }
    if(closed){
      for(const s of both){
        block(oak,s*17,18,21,33,82,5);
        panel(honey,s*17,23,24,26,64,2);
        oval(gold,s*5,18,27,6);
      }
    }else{
      for(const y of [2,31])block(honey,0,y,0,68,4,depth);
      for(const [x,y,t,c] of [[-26,33,22,coral],[-18,33,17,gold],[-10,33,21,mint],[19,4,20,white],[27,4,19,blue]]){
        block(c,x,y+t/2,3,7,t,15);
        block(cream,x,y+t-5,11,6,2,1);
      }
      panel(sky,-16,13,0,28,17,20);
      block(white,-16,14,11,13,5,1);
      panel(red,5,-12,0,43,21,21);
    }
  }else if(name==='Schublade'){
    g.rotation.x=.55;
    block(walnut,0,-3,0,80,5,66);
    block(oak,0,11,-31,79,28,5);
    for(const s of both)block(honey,s*38,11,0,5,28,62);
    block(oak,0,10,32,88,37,6);
    for(const x of [-14,14])disk(steel,x,12,38,3,7);
    block(steel,0,12,42,33,4,4);
  }else if(name==='Lampe'){
    tube(walnut,0,-19,0,26,7,23);
    tube(honey,0,-14,0,16,5,9);
    tube(oak,0,10,0,4,51);
    oval(cream,0,35,0,20,23,20);
    tube(0xf5a337,0,49,0,38,34,22);
    for(const [y,r] of [[32,38],[66,22]])ring(cream,0,y,0,r,2.1).rotation.x=half;
    rod(walnut,[13,34,4],[13,13,4],.9);
    oval(gold,13,12,4,5);
  }else if(name==='Teppich'){
    g.rotation.set(.76,-.22,.13);
    panel(red,0,14,0,79,95,5,1);
    panel(cream,0,14,3,72,87,2,1);
    panel(navy,0,14,4,64,79,2,1);
    for(const [r,c,z] of [[29,gold,5],[21,red,6],[9,cream,7]])
      profile(c,0,14,z,[[-r,0],[0,r*1.17],[r,0],[0,-r*1.17]],1.3);
    for(const s of both)for(let i=-5;i<=5;i++)block(cream,i*7,14+s*51,0,3,8,2);
  }else if(name==='Vorhang'||name==='Fenster'){
    g.rotation.set(.05,-.27,0);
    block(oak,0,18,-5,80,87,8);
    block(sky,0,18,0,70,78,3);
    for(const x of [-18,18]){
      for(const y of [-2,39])block(0xd8f7ff,x,y,2,4,28,1).rotation.z=-.6;
    }
    block(white,0,18,4,5,79,5);
    block(white,0,18,4,70,5,6);
    block(cream,0,-26,1,90,6,17);
    if(name==='Vorhang'){
      rod(walnut,[-51,64,10],[51,64,10],2);
      for(const s of both){
        oval(gold,s*52,64,10,7);
        for(let i=0;i<4;i++)tube(i%2?red:coral,s*(18+i*8),18,10,6,91,5,8);
        block(gold,s*30,8,15,35,5,5);
      }
    }else block(steel,-6,9,8,3,13,4);
  }
}

function house(g,name,{block,profile,panel,tube,disk,rod}){
  g.rotation.set(.24,-.42,0);
  if(name==='Treppe'){
    for(let i=0;i<6;i++){
      block(oak,0,-19+i*6,39-i*15,61,12+i*12,15);
      block(honey,0,-12+i*12,39-i*15,65,3,16);
      if(i%2===0||i===5)tube(walnut,-28,3+i*12,39-i*15,1.9,30);
    }
    rod(walnut,[-28,17,40],[-28,79,-37],3);
    return;
  }
  if(name==='Wand'){
    for(let i=0;i<6;i++)for(let j=0;j<4;j++){
      block((i+j)%3?red:coral,(j-1.5)*22+(i%2?5:-5),i*13-18,0,21,12,23);
    }
    return;
  }
  const roof=name==='Dach';
  if(!roof){
    block(cream,0,3,0,73,55,57);
    block(walnut,0,-9,30,19,33,5);
    disk(gold,6,-10,33,2);
    for(const x of [-23,23]){
      block(blue,x,10,29,16,18,3);
      block(white,x,10,31,2,18,2);
      block(white,x,10,31,16,2,2);
    }
    for(const s of both)block(blue,s*37,9,-3,2,17,15);
  }else g.position.y=-.027;
  profile(red,0,30,0,[[-46,0],[0,38],[46,0]],68);
  for(const s of both){
    block(0x9e3b2a,s*23,49,0,62,4,71).rotation.z=-s*.69;
    for(let i=0;i<6;i++)rod(coral,[0,71,-30+12*i],[48*s,31,-30+12*i],1.4);
  }
  block(oak,25,57,-12,10,29,11);
  block(walnut,25,72,-12,14,4,15);
  if(!roof)disk(blue,0,44,35,6);
}

function classroom(g,name,{block,panel,tube,disk,ring,rod,profile}){
  g.rotation.set(.16,-.21,.04);
  if(name==='Tafel'||name==='Klassenzimmer'){
    const scene=name==='Klassenzimmer';
    for(const s of both){
      block(walnut,s*39,8,-4,5,67,6);
      block(oak,s*39,-24,-4,10,5,29);
    }
    panel(honey,0,34,0,106,65,8);
    panel(0x23504b,0,34,4,97,56,2,1);
    block(oak,0,4,8,105,4,15);
    block(white,15,7,10,17,3,3);
    block(coral,36,9,10,15,6,6);
    ring(white,-26,40,5.4,12,1);
    const points=[[-6,25,5.4],[36,25,5.4],[22,52,5.4]];
    for(let i=0;i<3;i++)rod(cream,points[i],points[(i+1)%3],1);
    if(scene){
      for(const x of [-23,23]){
        block(honey,x,7,28,40,5,27);
        for(const s of both)block(navy,x+s*15,-8,28,4,28,6);
        block(blue,x,2,45,28,15,5);
        for(const s of both)block(blue,x+s*10,-12,45,4,24,4);
      }
    }
    return;
  }
  if(name==='Schule'){
    g.rotation.y=-.34;
    for(const s of both){
      block(0xf1c279,s*29,3,0,36,47,45);
      block(red,s*30,28,0,39,6,49);
      for(const y of [-7,14])for(const x of [23,38])block(blue,x*s,y,23,10,13,3);
    }
    block(cream,0,15,4,31,71,55);
    block(walnut,0,-6,32,21,30,4);
    block(gold,0,-6,35,2,28,2);
    profile(red,0,49,4,[[-21,0],[0,20],[21,0]],62);
    disk(navy,0,33,33,12,4);disk(white,0,33,35,10);
    rod(dark,[0,33,37],[0,41,37],1.2);
    rod(dark,[0,33,37],[6,33,37],1.2);
    return;
  }
  if(name==='Stundenplan'){
    panel(cream,0,20,0,92,85,6);
    block(blue,0,54,4,90,13,3);
    for(const x of [-26,26])ring(navy,x,61,3,6,2.4);
    for(let i=0;i<5;i++)for(let j=0;j<4;j++){
      const shades=[mint,gold,sky,coral,0xdbd6b8];
      block(shades[(i*3+j)%5],i*16-32,38-j*15,4,14,12,1.5);
    }
    return;
  }
  if(name==='Schultasche'||name==='Mäppchen'){
    if(name==='Schultasche'){
      ring(navy,0,54,0,11,3);
      for(const s of both)ring(navy,s*23,15,-18,14,4).scale.y=2;
      panel(navy,0,14,0,75,77,39,8);
      panel(blue,0,37,20,74,35,9,6);
      for(const x of [-17,17]){
        panel(sky,x,-3,21,28,32,10);
        block(gold,x,10,27,9,15,3);
      }
      block(white,0,27,25,63,4,2);
    }else{
      g.rotation.z=.21;
      panel(blue,0,10,0,99,42,38,10);
      panel(sky,0,13,17,94,31,9,7);
      block(navy,0,30,0,84,5,5);
      ring(gold,31,28,18,6,2);
      block(gold,31,31,9,4,4,18);
      for(let j=0;j<5;j++)disk(j%2?white:blue,j*14-28,12,22,3);
      for(const [x,c] of [[-25,red],[-8,gold],[10,green]]){
        tube(c,x,40,-4,4,25,4,6);
        tube(cream,x,57,-4,4,9,0,6);
      }
    }
    return;
  }
  if(name==='Brief'){
    panel(cream,0,14,0,100,66,8);
    profile(honey,0,45,5,[[-48,0],[0,-36],[48,0]],2);
    profile(white,0,46,6,[[-48,0],[0,-33],[48,0]],2);
    disk(red,0,13,8,10,4);
    ring(coral,0,13,10,7,1.4);
    return;
  }
  if(name==='Papier'){
    for(let i=0;i<3;i++)block([0xc3b99f,cream,white][i],0,18,i*2,69,92,1.7).rotation.z=(2-i)*.12;
    return;
  }
  const notebook=name==='Heft',dictionary=name==='Wörterbuch';
  const base=notebook?mint:dictionary?red:blue,d=notebook?7:dictionary?26:15;
  for(const s of both)panel(base,0,19,s*d/2,75,95,2,2);
  block(cream,0,19,0,69,89,d-1);
  block(base,-34,19,0,8,95,d+2);
  const z=d/2+2;
  if(notebook){
    for(let i=0;i<8;i++)ring(navy,-35,56-i*11,0,5.5,1.45).rotation.x=half;
    panel(white,4,36,z,46,25,2);
    for(const y of [31,40])block(steel,4,y,z+1,36,1.5,1);
  }else if(dictionary){
    for(let i=0;i<4;i++)block([blue,mint,gold,navy][i],35,49-18*i,0,6,14,19);
    for(const y of [53,-14])block(gold,-34,y,z,8,4,2);
    for(const s of both)panel(cream,2+12*s,26,z,23,30,2,2).rotation.z=s*.13;
    block(gold,2,23,z+2,2,32,2);
  }else{
    disk(sky,3,27,z,23);
    ring(white,3,27,z+1.2,22,1.6);
    ring(white,3,27,z+1.2,22,1.1).scale.x=.52;
    for(const y of [18,27,36])block(white,3,y,z+1.8,y===27?43:39,1.5,1);
    block(gold,18,-23,0,8,25,2);
  }
}

function stationery(g,name,{block,profile,panel,tube,rod,disk}){
  g.position.y=.018;
  g.rotation.set(.18,-.21,-.57);
  if(name==='Lineal'){
    panel(gold,0,0,0,29,116,7,2);
    for(let i=0;i<21;i++){
      const len=i%5?7:14;
      block(walnut,14-len/2,50-i*5,4,len,1.3,1);
    }
    disk(cream,-7,44,4,4);
    return;
  }
  if(name==='Spitzer'){
    g.rotation.set(.74,-.45,.16);
    panel(red,0,0,0,61,43,69,8);
    disk(dark,0,0,35,14,3);
    panel(steel,0,21,0,28,55,4).rotation.x=half;
    tube(dark,0,25,-5,6,4);
    block(steel,0,27,-5,9,1,1.5).rotation.y=.4;
    block(cream,11,24,0,3,1,50);
    return;
  }
  if(name==='Kreide'){
    for(let i=-1;i<2;i++)tube([white,rose,gold][i+1],18*i,i*7,0,8,72).rotation.z=-i*.13;
    return;
  }
  if(name==='Bleistift'){
    tube(gold,0,-4,0,8,80,8,6);
    tube(honey,0,44,0,8,16,2,6);
    tube(dark,0,55,0,2,6,.1,6);
    tube(steel,0,-44,0,8,9);
    tube(rose,0,-53,0,7,9);
    for(const y of [-41,-47])tube(navy,0,y,0,8.2,1.2);
  }else if(name==='Füller'){
    tube(navy,0,-12,0,10,72,8);
    tube(dark,0,26,0,8,14,6);
    for(const y of [19,-32,-37])tube(gold,0,y,0,10,3);
    profile(gold,0,31,0,[[-5,0],[-10,9],[0,29],[10,9],[5,0]],5,1);
    disk(walnut,0,41,4,2.5);
    block(walnut,0,50,3.8,1,16,1);
  }else{
    tube(blue,0,-4,0,8,91);
    tube(steel,0,46,0,8,13,1.8);
    tube(dark,0,54,0,1.8,4);
    tube(steel,0,-51,0,5,7);
    tube(sky,0,26,0,8.4,22);
    rod(steel,[0,-43,7],[0,-39,12],2.2);
    rod(steel,[0,-39,12],[0,-11,11],2.2);
  }
}

function washing(g,name,{block,panel,profile,tube,disk,oval,ring,rod,pillow,turned}){
  if(name==='Zahnbürste'){
    g.rotation.set(.16,-.4,-.46);
    panel(blue,0,9,0,16,75,15,6);
    panel(mint,0,12,8,11,45,2,4);
    block(white,0,45,0,10,31,9);
    panel(blue,0,64,0,16,31,10,5);
    for(let i=0;i<5;i++)block(i%2?white:sky,0,53+i*5,12,13,4,19+i%2*4);
  }else if(name==='Zahnpasta'){
    g.rotation.z=.23;
    tube(blue,0,-18,0,12,18);
    tube(white,0,-4,0,13,12,21);
    profile(white,0,0,0,[[-20,0],[-24,69],[24,69],[20,0]],22,2);
    block(sky,0,68,0,52,6,24);
    for(const [y,c] of [[16,blue],[25,mint],[34,blue]])block(c,0,y,14,40,9,1).rotation.z=.28;
  }else if(name==='Shampoo'||name==='Waschmittel'||name==='Putzmittel'){
    const soap=name==='Shampoo',spray=name==='Putzmittel';
    const color=soap?mint:spray?sky:coral;
    pillow(color,0,10,0,soap?53:64,spray?65:75,38);
    if(soap){
      oval(color,0,46,0,51,19,37);
      tube(cream,0,56,0,13,13);
      tube(blue,0,63,0,14,4);
    }else if(spray){
      tube(sky,2,47,0,18,21,10);
      tube(white,2,58,0,11,8);
      panel(blue,0,68,0,46,14,18);
      block(red,-24,68,0,7,10,15);
      block(blue,-12,56,0,6,17,7).rotation.z=-.42;
    }else{
      ring(coral,26,34,0,19,5).scale.y=1.28;
      tube(red,-9,55,0,14,18);
      tube(cream,-9,49,0,15,4);
    }
    disk(white,0,14,20,20);
    if(soap){
      for(const s of both)oval(green,6*s,16,22,10,20,3).rotation.z=-s*.51;
    }else{
      for(const [x,y,r] of [[-5,10,8],[6,22,5],[-8,24,3]])ring(blue,x,y,22,r,1.5);
    }
  }else if(name==='Kamm'){
    g.rotation.z=.36;
    panel(0xae542d,0,29,0,111,17,9,6);
    for(let i=0;i<15;i++)tube(oak,-49+7*i,5,0,1.7,34,2.7,8);
  }else if(name==='Föhn'){
    g.rotation.set(.24,.56,-.11);
    panel(red,5,5,0,19,59,23,4).rotation.z=-.14;
    block(dark,-5,9,0,5,11,17);
    tube(red,8,42,0,17,60,26).rotation.z=-half;
    tube(dark,-33,42,0,13,24,18).rotation.z=-half;
    tube(steel,38,42,0,25,5).rotation.z=half;
    tube(dark,-46,42,0,11,1).rotation.z=half;
    rod(dark,[0,-22,0],[4,-33,1],2);
  }else if(name==='Badetuch'||name==='Wäsche'){
    const towels=name==='Badetuch';
    for(let i=0;i<3;i++){
      const tone=towels?[sky,white,blue][i]:[red,mint,gold][i];
      pillow(tone,0,-13+i*19,0,85,19,52);
      if(towels){
        for(const x of [-25,-19])block(i===1?sky:white,x,-13+i*19,26,3,14,1);
      }else block(cream,26,-13+i*19,26,10,5,1.3);
    }
    if(!towels){
      g.rotation.x=.44;
      ring(cream,0,36,-13,10,2).rotation.x=half;
    }
  }else if(name==='Waschmaschine'){
    g.rotation.y=-.36;
    panel(white,0,20,0,79,91,61,4);
    block(steel,0,52,31,75,19,2);
    block(cream,-21,52,32,28,13,2);
    disk(navy,1,52,34,6,4);
    block(dark,21,52,33,19,9,2);
    block(mint,18,52,34,8,3,1);
    disk(steel,0,9,32,30,7);
    disk(navy,0,9,36,24,5);
    disk(0x446a81,0,9,39,19);
    oval(sky,-7,16,41,20,6,1).rotation.z=.58;
    block(white,26,9,36,6,16,7);
  }else if(name==='Besen'){
    g.rotation.z=-.39;
    tube(honey,0,32,0,4,90);
    tube(red,0,65,0,5,24);
    panel(red,0,-10,0,62,13,22);
    for(let i=-5;i<=5;i++)block(i%2?gold:oak,i*5.5,-25,0,5,18,20).rotation.z=i*.033;
  }else if(name==='Schwamm'){
    g.rotation.set(.42,-.33,.16);
    pillow(gold,0,10,0,85,38,52);
    pillow(green,0,32,0,85,11,52);
    for(let i=-3;i<=3;i++)disk(oak,i*10,12+(i%2)*6,26,1.8+(i%2)*.6,1);
    for(const [x,y,r] of [[-24,45,8],[0,55,12],[25,44,6]])ring(sky,x,y,0,r,2);
  }else if(name==='Mülltonne'||name==='Müll'){
    if(name==='Müll'){
      oval(0x303f40,0,9,0,78,78,63);
      tube(dark,0,43,0,24,19,8,9);
      tube(gold,0,54,0,10,6);
      tube(0x303f40,0,61,0,7,12,18,9);
      for(const s of both)rod(steel,[s*9,45,10],[s*18,29,24],1.2);
    }else{
      panel(0x375944,0,12,0,64,79,49,5);
      block(green,0,52,0,74,10,58);
      block(mint,0,59,0,65,5,46);
      block(green,0,64,-17,30,7,8);
      for(const s of both){
        tube(dark,s*33,-21,-8,10,8).rotation.z=half;
        block(green,s*21,39,26,4,14,4);
      }
    }
  }else if(name==='Bügeleisen'){
    g.rotation.set(.25,-.36,0);
    profile(steel,0,-12,0,[[-53,-3],[42,-3],[42,4],[-44,4]],39);
    profile(white,0,-7,0,[[-45,0],[42,0],[40,31],[-18,23]],35,1);
    profile(blue,0,0,18,[[-33,-1],[36,-1],[36,19],[-14,12]],2);
    rod(white,[-15,15,0],[-5,43,0],6);
    rod(white,[33,19,0],[33,43,0],6);
    rod(blue,[-6,43,0],[33,43,0],6);
    tube(red,11,24,0,9,7);
  }else if(name==='Dusche'){
    rod(steel,[-26,-24,0],[-26,62,0],3.7);
    rod(steel,[-26,62,0],[12,62,0],3.7);
    tube(steel,12,53,0,21,15,5);
    tube(blue,12,45,0,21,3);
    for(let i=-2;i<=2;i++)for(let j=0;j<3;j++)
      oval(sky,12+i*(8+j*1.7),32-j*17-(i%2)*5,1,4,10,4);
    disk(blue,-26,-4,4,7,9);
  }else if(name==='Waschbecken'||name==='Spüle'){
    const basin=name==='Waschbecken';
    g.rotation.x=.46;
    if(basin){
      tube(cream,0,-5,0,12,37,9);
      turned(white,0,12,0,[[0,-7],[17,-7],[35,9],[39,18],[34,18],[30,11],[14,0],[0,0]]).scale.z=.77;
    }else{
      block(steel,0,2,0,89,6,53);
      for(const s of both){
        block(steel,0,13,s*24,89,22,5);
        block(steel,s*42,13,0,5,22,50);
      }
    }
    tube(steel,0,basin?13:6,0,6,2);
    tube(steel,0,36,-22,4,30);
    rod(steel,[0,51,-22],[0,51,3],4);
    tube(steel,0,46,3,4,11);
    for(const s of both)tube(s===1?red:blue,s*15,29,-20,5,10);
  }else if(name==='Pflaster'){
    g.rotation.z=-.48;
    panel(0xe4ac76,0,16,0,43,105,6,11);
    panel(cream,0,16,4,33,33,3);
    for(const s of both)for(const y of [26,35])for(const x of [-10,0,10])disk(oak,x,16+s*y,3,1.6,1);
  }
}

function appliances(g,name,{block,profile,panel,pillow,tube,disk,oval,ring,turned,rod}){
  g.rotation.set(.24,-.34,0);
  if(name==='Kühlschrank'){
    pillow(green,0,20,-2,56,96,44);
    pillow(mint,0,5,21,56,63,10);
    pillow(mint,0,53,21,56,29,10);
    for(const y of [26,48]){
      for(const x of [-21,-7])disk(steel,x,y,27,2,4);
      rod(white,[-21,y,29],[-7,y,29],2);
    }
    panel(gold,11,52,27,10,12,2,1).rotation.z=.21;
    disk(red,11,56,28,2,2);
  }else if(name==='Ofen'||name==='Herd'||name==='Mikrowelle'){
    const stove=name==='Herd',small=name==='Mikrowelle';
    const w=small?96:72,h=small?52:72,y=small?14:18;
    g.rotation.x=stove ? .51 : .19;
    pillow(small?steel:white,0,y,0,w,h,50);
    const cx=small?-10:0,cy=small?14:11;
    panel(dark,cx,cy,26,w-(small?28:10),h-(small?7:20),3);
    panel(navy,cx,cy-3,28,small?56:51,small?33:35,2);
    if(small){
      for(const dy of [-11,7])disk(dark,36,y+dy,27,6,6);
      panel(green,36,32,26,15,7,3,1);
      rod(white,[20,-1,31],[20,29,31],3);
    }else{
      for(const x of [-25,-13,13,25])disk(steel,x,45,27,4,5);
      panel(green,0,45,26,14,7,3,1);
      rod(steel,[-26,31,31],[26,31,31],2.7);
      if(stove){
        block(dark,0,54,0,70,3,48);
        for(const x of [-17,17])for(const z of [-11,11])
          ring(x<0&&z>0?red:steel,x,56,z,8,1).rotation.x=half;
      }else{
        for(const dy of [0,11])block(steel,0,dy,29,50,1,1);
        oval(honey,0,17,30,31,11,4);
      }
    }
  }else if(name==='Schüssel'||name==='Pfanne'||name==='Geschirr'){
    g.rotation.x=.55;
    if(name==='Pfanne'){
      turned(dark,-16,10,0,[[0,-9],[29,-9],[35,9],[32,9],[27,-5],[0,-5]]);
      ring(steel,-16,19,0,34,1.3).rotation.x=half;
      rod(steel,[15,13,0],[32,17,0],4);
      rod(coral,[28,16,0],[64,25,0],5);
      oval(coral,64,25,0,10);
    }else if(name==='Schüssel'){
      turned(blue,0,6,0,[[0,-12],[21,-12],[35,2],[42,26],[38,26],[32,4],[19,-8],[0,-8]]);
      ring(cream,0,32,0,40,2.4).rotation.x=half;
      ring(sky,0,25,0,40,1.8).rotation.x=half;
    }else{
      for(const y of [-12,-6,0,6]){
        turned(cream,0,y,0,[[0,0],[24,0],[39,7],[39,9],[24,4],[0,4]]);
        ring(blue,0,y+8,0,39,1).rotation.x=half;
      }
      turned(cream,0,10,0,[[0,0],[13,0],[17,28],[14,28],[11,4],[0,4]]);
      ring(blue,0,37,0,16,1.5).rotation.x=half;
      ring(cream,19,25,0,9,2.5);
    }
  }else if(name==='Schürze'){
    ring(blue,0,52,0,16,3);
    for(const s of both)rod(blue,[s*23,18,0],[s*48,10,-8],3);
    profile(blue,0,0,0,[[-34,-26],[34,-26],[28,18],[18,30],[15,50],[-15,50],[-18,30],[-28,18]],7);
    block(white,0,18,4,55,5,2);
    panel(sky,0,-1,5,34,22,3);
    block(white,0,8,7,34,3,1);
  }else if(name==='Toilette'){
    g.rotation.set(.36,-.56,0);
    pillow(white,0,34,-27,50,42,19);
    panel(cream,0,55,-27,54,5,22,2);
    tube(steel,0,58,-27,4,2);
    tube(white,0,-10,0,20,26,14);
    turned(white,0,1,6,[[0,-7],[12,-7],[22,9],[23,21],[16,21],[14,9],[0,4]]).scale.z=1.28;
    const seat=ring(mint,0,24,6,20,3.8);
    seat.rotation.x=half;
    seat.scale.y=1.28;
  }else if(name==='Staubsauger'){
    pillow(red,-18,-2,-3,51,32,43);
    for(const s of both){
      disk(dark,-27,-9,s*22-3,14,6);
      disk(steel,-27,-9,s*25-3,7,2);
    }
    const path=[[-7,12,2],[-7,34,1],[-3,44,0],[9,49,0],[20,46,0],[29,36,0]];
    for(let i=1;i<path.length;i++){
      rod(dark,path[i-1],path[i],4);
      oval(dark,...path[i],8);
    }
    rod(steel,[29,36,0],[34,-13,16],3);
    pillow(dark,34,-15,16,39,10,18);
    panel(red,34,-14,25,29,4,2,1);
  }
}

const builders=new Map();
function register(build,names){
  for(const name of names.split(' '))builders.set(name,build);
}
register(room,'Stuhl Sofa Sessel Schrank Lampe Regal Teppich Schreibtisch Vorhang Schublade Fenster');
register(house,'Haus Treppe Wand Dach');
register(classroom,'Tafel Klassenzimmer Schule Stundenplan Schultasche Mäppchen Brief Papier Heft Wörterbuch Schulbuch');
register(stationery,'Füller Bleistift Kugelschreiber Lineal Spitzer Kreide');
register(washing,'Zahnbürste Zahnpasta Shampoo Waschmittel Putzmittel Kamm Föhn Badetuch Wäsche Waschmaschine Besen Schwamm Müll Mülltonne Bügeleisen Dusche Waschbecken Spüle Pflaster');
register(appliances,'Herd Kühlschrank Ofen Pfanne Geschirr Schüssel Mikrowelle Schürze Toilette Staubsauger');

export function makeStudyItem(word){
  const build=builders.get(word.word);
  if(!build)return null;
  const root=new Group(),model=new Group();
  root.name=word.word;
  model.scale.setScalar(.001);
  model.rotation.set(.115,-.16,0);
  root.add(model);
  build(model,word.word,kit(model));
  return root;
}
