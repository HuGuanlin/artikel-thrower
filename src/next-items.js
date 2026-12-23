import {
  Group, Mesh, MeshStandardMaterial, Shape, ExtrudeGeometry, CylinderGeometry,
  SphereGeometry, BoxGeometry, TorusGeometry, CatmullRomCurve3, TubeGeometry, Vector3
} from 'three';

// Grip-centred miniatures in millimetres. +Z points towards the player.
const white=0xfff9e9,ivory=0xf5dfb6,sky=0x8bcce7,blue=0x2965ae,navy=0x1e3554;
const steel=0x91a3b2,slate=0x405266,black=0x1d232d,yellow=0xffc638,orange=0xe67529;
const red=0xd14134,berry=0x973453,mint=0x6dc5ae,teal=0x158572,leaf=0x529338;
const brown=0x713625,amber=0xa35023,wood=0xb77942,honey=0xe3aa5b;
const half=Math.PI/2,pair=[-1,1];

function kit(g){
  const paint=new Map();
  function part(c,x,y,z,geo){
    if(!paint.has(c))paint.set(c,new MeshStandardMaterial({
      color:c,roughness:c===steel ? .32 : .73,metalness:c===steel ? .39 : 0
    }));
    const m=new Mesh(geo,paint.get(c));
    m.position.set(x,y,z);
    g.add(m);
    return m;
  }
  function box(c,x,y,z,w,h,d){
    return part(c,x,y,z,new BoxGeometry(w,h,d));
  }
  function shape(c,x,y,z,points,d,b=0){
    const path=new Shape();
    points.forEach(([a,t],i)=>i?path.lineTo(a,t):path.moveTo(a,t));
    path.closePath();
    const geometry=new ExtrudeGeometry(path,{depth:d,bevelEnabled:b>0,bevelSegments:1,
      bevelSize:b,bevelThickness:b});
    geometry.translate(0,0,-d/2);
    return part(c,x,y,z,geometry);
  }
  function pad(c,x,y,z,w,h,d,r=3){
    const b=Math.min(1.65,d*.2,r*.46),a=w/2-b,t=h/2-b,u=Math.min(a,t,r-b);
    return shape(c,x,y,z,[[-a,-t+u],[-a+u,-t],[a-u,-t],[a,-t+u],
      [a,t-u],[a-u,t],[-a+u,t],[-a,t-u]],d-2*b,b);
  }
  function cylinder(c,x,y,z,r,h,top=r){
    return part(c,x,y,z,new CylinderGeometry(top,r,h,20));
  }
  function disk(c,x,y,z,r,d){
    const m=cylinder(c,x,y,z,r,d);
    m.rotation.x=half;
    return m;
  }
  function oval(c,x,y,z,w,h=w,d=w){
    const m=part(c,x,y,z,new SphereGeometry(1,18,12));
    m.scale.set(w/2,h/2,d/2);
    return m;
  }
  function ring(c,x,y,z,r,t=1.6){
    return part(c,x,y,z,new TorusGeometry(r,t,6,30));
  }
  function rod(c,a,b,r){
    const one=new Vector3(...a),two=new Vector3(...b),mid=one.clone().lerp(two,.5);
    const piece=cylinder(c,mid.x,mid.y,mid.z,r,one.distanceTo(two));
    piece.quaternion.setFromUnitVectors(new Vector3(0,1,0),two.sub(one).normalize());
    return piece;
  }
  function bend(c,points,r){
    const path=new CatmullRomCurve3(points.map(p=>new Vector3(...p)));
    return part(c,0,0,0,new TubeGeometry(path,points.length*3,r,6,false));
  }
  function cross(c,x,y,z,w){
    box(c,x,y,z,w,w*.33,1.8);
    box(c,x,y,z+.08,w*.33,w,1.8);
  }
  return {box,shape,pad,cylinder,disk,oval,ring,rod,bend,cross};
}

function health(n,g,{box,pad,cylinder,disk,oval,ring,rod,bend,cross,shape}){
  if(n==='Tablette'){
    g.rotation.set(.14,-.27,-.15);
    pad(steel,0,18,0,61,92,5,6);
    pad(sky,0,18,2,58,89,2,5);
    for(const x of [-14,14])for(const y of [-10,18,46]){
      disk(blue,x,y,3,12,2);
      disk(white,x,y,6,10.5,6);
      box(steel,x,y,9.25,17,1.3,1).rotation.z=.62;
    }
  }else if(n==='Hustensaft'||n==='Arznei'){
    const syrup=n==='Hustensaft',base=syrup?amber:white,label=syrup?ivory:mint;
    cylinder(base,0,6,0,28,61);
    cylinder(base,0,42,0,28,12,15);
    cylinder(base,0,51,0,14,9);
    cylinder(syrup?red:blue,0,61,0,18,14);
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8;
      cylinder(syrup?berry:navy,18*Math.sin(a),61,18*Math.cos(a),.9,11);
    }
    cylinder(label,0,7,0,28.5,44);
    cylinder(syrup?orange:teal,0,-11,0,29,6);
    if(syrup){
      for(const s of pair)oval(red,7*s,3,28,13,14,5);
      bend(brown,[[-7,6,28],[-1,21,28],[7,7,28]],1);
      oval(leaf,5,20,28,11,5,3).rotation.z=-.42;
    }else{
      disk(white,0,9,28,15,2);
      cross(teal,0,9,30,20);
    }
  }else if(n==='Salbe'||n==='Sonnencreme'){
    const sun=n==='Sonnencreme';
    g.rotation.z=.27;
    shape(sun?yellow:white,0,0,0,[[-15,-7],[15,-7],[28,62],[-28,62]],24,2);
    pad(sun?orange:mint,0,63,0,61,6,29,2);
    cylinder(sun?blue:teal,0,-18,0,17,18);
    cylinder(sun?sky:mint,0,-12,0,17.4,3);
    if(sun){
      disk(orange,0,31,15,11,2);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        rod(orange,[13*Math.sin(a),31+13*Math.cos(a),15],[18*Math.sin(a),31+18*Math.cos(a),15],1.6);
      }
    }else{
      cross(teal,0,34,15,26);
      box(blue,0,7,15,34,7,2);
    }
  }else if(n==='Creme'){
    g.rotation.x=.32;
    cylinder(white,0,1,0,32,41,36);
    cylinder(sky,0,18,0,36,5);
    cylinder(blue,0,30,0,38,19);
    ring(sky,0,40,0,31,1.5).rotation.x=half;
    for(const s of pair)oval(mint,s*6,1,35,10,20,3).rotation.z=-s*.6;
  }else if(n==='Fieberthermometer'){
    g.rotation.z=-.38;
    pad(white,0,31,0,32,78,19,10);
    pad(mint,0,35,10,24,36,2,4);
    for(const y of [28,42]){
      for(const dy of [-5,0,5])box(navy,0,y+dy,11.6,8,1.5,1.5);
      box(navy,4,y,11.6,1.5,11,1.5);
      box(navy,-4,y+2,11.6,1.5,5,1.5);
    }
    disk(blue,0,6,10,6,4);
    cylinder(mint,0,-11,0,6,12,12);
    cylinder(steel,0,-29,0,4,26);
    oval(steel,0,-41,0,8,10,8);
  }else if(n==='Verband'){
    g.rotation.x=.47;
    cylinder(ivory,-9,10,0,30,56);
    for(let i=0;i<4;i++)ring(white,-9,38,0,13+5*i,2).rotation.x=half;
    cylinder(brown,-9,39,0,11,2);
    pad(white,20,10,24,53,56,4,2).rotation.y=.19;
    for(const x of [25,31,37,43])box(ivory,x,10,28-(x-20)*.19,1,52,1);
    for(const y of [-12,32])box(amber,18,y,27,48,1.8,1).rotation.y=.19;
  }else if(n==='Kamillentee'){
    cylinder(ivory,0,7,0,26,51,34);
    cylinder(honey,0,33,0,32,2);
    ring(white,0,34,0,33,2).rotation.x=half;
    ring(ivory,32,9,0,15,5);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      oval(white,10*Math.sin(a),8+10*Math.cos(a),30,8,15,6).rotation.z=-a;
    }
    disk(yellow,0,8,34,7,4);
    bend(white,[[-11,34,8],[-22,36,24],[-30,13,24]],.9);
    pad(leaf,-30,10,24,13,16,2,2);
    for(const s of pair)bend(white,[[s*9,39,0],[s*14,49,0],[s*9,61,0]],1.3);
  }else if(n==='Knochen'){
    g.rotation.z=-.57;
    cylinder(ivory,0,18,0,10,73);
    for(const s of pair)for(const t of pair)oval(ivory,s*10,18+t*35,0,31,29,33);
  }else if(n==='Blut'){
    cylinder(red,0,25,0,22,44,1);
    oval(red,0,3,0,44);
    oval(0xff8172,-8,8,20,6,13,3).rotation.z=-.27;
  }else if(n==='Impfpass'){
    pad(orange,0,17,0,73,93,13);
    pad(ivory,2,17,0,71,87,9);
    pad(yellow,0,17,6,73,93,3);
    ring(navy,0,28,8,19,1.6);
    cross(navy,0,28,9,24);
    for(const y of [-3,-9])box(amber,0,y,8,41,2,1);
  }else{
    const rx=n==='Rezept',second=n==='Kopie';
    pad(second?steel:navy,0,15,-3,79,94,5,3).rotation.z=-.09;
    pad(rx?0xffd5cd:white,0,17,1,75,94,3,2);
    if(rx)cross(teal,-22,50,3,16);
    for(const y of [53,47])box(blue,10,y,3,36,2,1);
    for(const y of [30,19,8,-3])box(steel,-3,y,3,55,1.6,1);
    if(!second)ring(rx?red:blue,19,-7,4,12,1.3);
    bend(blue,[[-24,-16,4],[-14,-8,4],[-16,-19,4],[-4,-13,4],[8,-13,4]],1);
  }
}

function kitbag(n,g,{box,pad,cylinder,disk,oval,ring,rod,bend,shape}){
  if(n==='Sporttasche'){
    g.rotation.set(.26,-.32,0);
    pad(blue,0,9,0,92,54,49,11);
    pad(navy,0,-13,0,93,13,51,5);
    for(const s of pair){
      box(yellow,s*23,10,25,7,48,3);
      pad(navy,s*45,7,0,11,38,44,5);
      bend(navy,[[-23,29,s*22],[-15,56,s*10],[15,56,s*10],[23,29,s*22]],3);
    }
    pad(sky,0,10,25,38,23,6,3);
    box(white,0,16,29,30,1.8,1);
    box(steel,11,12,30,3,9,2);
  }else if(n==='Sportschuh'||n==='Schlittschuh'){
    const skate=n==='Schlittschuh';
    g.rotation.set(.21,-.19,.1);
    const heel=skate?53:31;
    shape(skate?white:blue,0,0,0,[[-42,-2],[42,-2],[42,heel],[11,heel],
      [5,29],[-14,15],[-38,11],[-45,6]],34,2);
    pad(skate?navy:white,0,-5,0,97,11,39,5);
    pad(skate?black:navy,27,heel,0,36,9,39,4);
    for(let i=0;i<4;i++){
      const x=-12+i*5,y=17+i*3.4;
      rod(skate?blue:ivory,[x,y,-18],[x,y,18],1.6);
      disk(steel,x,y-2,19,2,2);
    }
    if(skate){
      for(const x of [-25,25])box(steel,x,-17,0,11,15,8);
      bend(steel,[[-48,-17,0],[-38,-24,0],[0,-25,0],[44,-25,0]],3.1);
    }else{
      for(const x of [6,17,28])box(yellow,x,11,20,5,21,2).rotation.z=-.48;
      for(let x=-32;x<=36;x+=12)box(navy,x,-11,0,7,4,36);
    }
  }else if(n==='Trikot'){
    shape(red,0,0,0,[[-26,-26],[26,-26],[26,25],[40,14],[51,38],[26,56],
      [12,58],[0,49],[-12,58],[-26,56],[-51,38],[-40,14],[-26,25]],16,1.7);
    for(const s of pair){
      rod(white,[0,45,10],[s*14,57,10],2.7);
      rod(white,[s*40,16,10],[s*50,38,10],2.6);
    }
    disk(yellow,15,32,11,6,2);
    box(white,0,-20,10,53,4,2);
    for(const x of [-17,-3,11])box(berry,x,6,10,5,39,1);
  }else if(n==='Trainingshose'){
    shape(navy,0,0,0,[[-30,-30],[-7,-30],[0,17],[7,-30],[30,-30],
      [31,27],[26,64],[-26,64],[-31,27]],16,2);
    pad(blue,0,61,0,57,10,21);
    for(const s of pair){
      bend(white,[[s*23,55,11],[s*27,28,11],[s*25,-24,11]],2.2);
      pad(blue,s*18,-27,0,25,9,21);
      rod(ivory,[0,59,12],[s*6,42,12],1.4);
    }
  }else if(n==='Helm'){
    g.rotation.set(.39,-.56,.04);
    oval(orange,0,21,0,95,58,77);
    oval(black,0,11,0,96,39,77);
    pad(orange,0,12,28,75,7,55,3);
    for(let i=-1;i<=1;i++)oval(black,i*19,46-3*Math.abs(i),0,11,9,44);
    for(const s of pair)bend(navy,[[s*35,9,13],[s*29,-12,8],[s*15,-26,2],[0,-27,2]],3);
    pad(red,0,-26,2,17,9,9);
  }else if(n==='Schwimmbrille'){
    bend(navy,[[-43,16,8],[-46,20,-21],[0,21,-40],[46,20,-21],[43,16,8]],4);
    pad(navy,0,18,8,19,8,11);
    for(const s of pair){
      pad(mint,s*25,16,8,45,37,19,12);
      pad(blue,s*25,16,18,37,29,13,10);
      pad(sky,s*25,16,25,29,22,4,8);
      box(white,s*25-5,19,28,4,13,1).rotation.z=-.55;
    }
  }else if(n==='Seil'){
    g.rotation.z=.38;
    bend(red,[[-22,13,0],[-38,37,0],[-28,59,0],[23,59,0],[34,23,0],
      [0,14,0],[-26,32,7],[0,53,8],[32,40,9],[22,13,0]],3.4);
    for(const s of pair){
      cylinder(navy,22*s,-5,0,8,39,7);
      for(const y of [-23,11])cylinder(yellow,22*s,y,0,8.5,6);
    }
  }else if(n==='Gewicht'||n==='Sportgerät'){
    if(n==='Gewicht'){
      oval(black,0,4,0,72,61,60);
      cylinder(black,0,-21,0,22,10);
      bend(slate,[[-21,22,0],[-28,49,0],[-16,58,0],[16,58,0],[28,49,0],[21,22,0]],7);
      disk(yellow,0,7,29,13,3);
      ring(black,0,7,31,9,1.5);
    }else{
      g.rotation.z=.32;
      rod(steel,[-55,14,0],[55,14,0],6);
      for(const s of pair)for(const [x,r,c] of [[26,29,blue],[39,24,navy],[48,13,steel]])
        cylinder(c,s*x,14,0,r,12).rotation.z=half;
    }
  }
}

function play(n,g,{box,pad,cylinder,disk,oval,ring,rod,bend,shape}){
  if(n==='Schläger'||n==='Tennis'){
    g.rotation.z=.39;
    const rim=ring(blue,0,37,0,25,3);
    rim.scale.y=1.18;
    for(let i=-3;i<=3;i++){
      const p=6.5*i,d=Math.sqrt(25**2-p**2);
      box(ivory,p,37,0,1.3,2.36*d,1.4);
      box(ivory,0,37+p*1.18,0,2*d,1.3,1.4);
    }
    for(const s of pair)rod(blue,[s*15,14,0],[0,-9,0],2.7);
    cylinder(navy,0,-21,0,6,31);
    for(const y of [-33,-25,-17,-9])cylinder(white,0,y,0,6.2,2);
    if(n==='Tennis'){
      oval(0xcbe637,20,17,13,26);
      bend(ivory,[[9,22,18],[15,18,25],[20,12,25],[26,10,23],[31,14,19]],1);
    }
  }else if(n==='Tischtennis'){
    g.rotation.z=-.42;
    disk(honey,0,30,0,32,11);
    disk(red,0,30,6,31,3);
    disk(black,0,30,-6,31,3);
    pad(wood,0,-11,0,22,44,19,5);
    box(honey,0,-12,10,7,36,2);
    oval(white,20,23,19,24);
  }else if(n==='Badminton'){
    g.rotation.z=-.46;
    oval(white,0,-7,0,36);
    cylinder(navy,0,3,0,18,8);
    for(let i=0;i<12;i++){
      const t=i*Math.PI/6,dx=Math.sin(t),dz=Math.cos(t);
      rod(ivory,[13*dx,5,13*dz],[32*dx,52,32*dz],1.5);
      const feather=oval(white,27*dx,44,27*dz,14,40,6);
      feather.rotation.order='YXZ';
      feather.rotation.set(.39,t,0);
    }
    ring(mint,0,18,0,19,2).rotation.x=half;
  }else if(n==='Ski'){
    for(const s of pair){
      const x=17*s;
      pad(s===1?red:blue,x,18,0,22,111,8,7);
      pad(yellow,x,64,5,21,17,7,6).rotation.x=.29;
      for(const y of [-13,42])box(ivory,x,y,5,20,5,1);
      for(const y of [5,29]){
        pad(black,x,y,9,19,13,13,3);
        pad(steel,x,y,15,12,8,5,2);
      }
    }
  }else if(n==='Rad'){
    for(const x of [-32,32]){
      ring(black,x,3,0,21,3.3);
      ring(steel,x,3,0,18,1.3);
      for(let i=0;i<5;i++){
        const a=i*Math.PI/5,u=18*Math.sin(a),v=18*Math.cos(a);
        rod(steel,[x-u,3-v,0],[x+u,3+v,0],.7);
      }
      disk(slate,x,3,0,4,8);
    }
    const axle=[-4,2,2],fork=[19,31,2],seat=[-13,30,2],back=[-32,3,2];
    for(const [a,b] of [[axle,back],[axle,fork],[seat,back],[seat,fork],[seat,axle],[fork,[32,3,2]]])
      rod(red,a,b,2.4);
    rod(steel,seat,[-16,40,2],2);
    pad(black,-16,41,2,20,6,12);
    rod(steel,fork,[16,44,2],2);
    bend(navy,[[13,47,-11],[16,44,1],[12,47,14]],2.6);
    disk(steel,-4,2,5,7,4);
    rod(black,[-4,2,7],[1,-6,7],1.6);
    box(black,1,-6,10,7,3,7);
  }else if(n==='Boxen'){
    pad(berry,0,-12,0,47,30,39,6);
    pad(white,0,-10,0,50,12,41,3);
    oval(red,1,29,0,63,74,55);
    oval(red,-25,14,13,31,45,30).rotation.z=.62;
    bend(berry,[[-11,14,25],[-3,23,28],[11,24,27],[25,24,19]],2);
  }else{
    const basket=n==='Basketball',volley=n==='Volleyball';
    oval(basket?orange:volley?white:yellow,0,14,0,82);
    if(basket){
      ring(black,0,14,0,41,1.2).rotation.y=half;
      ring(black,0,14,0,41,1.4).rotation.x=half;
      for(const s of pair){
        const path=[];
        for(let i=0;i<=24;i++){
          const a=Math.PI*i/12,x=(14+17*Math.sin(a)**2)*s,r=Math.sqrt(41**2-x*x);
          path.push([x,14+r*Math.cos(a),r*Math.sin(a)]);
        }
        bend(black,path,1.3);
      }
    }else if(volley){
      for(let i=0;i<3;i++){
        for(const [offset,c,w] of [[0,blue,4],[.35,yellow,4]]){
          const p=[];
          for(let j=0;j<=16;j++){
            const a=j*Math.PI/16,b=i*2*Math.PI/3+a*.65+offset;
            p.push([39*Math.sin(a)*Math.cos(b),14+39*Math.sin(a)*Math.sin(b),39*Math.cos(a)]);
          }
          bend(c,p,w);
        }
      }
    }else{
      for(const a of [-.54,.54])ring(red,0,14,0,41,4.2).rotation.y=half+a;
      ring(red,0,14,0,41,4).rotation.x=half;
    }
  }
}

function venues(n,g,{box,pad,cylinder,disk,oval,ring,rod,bend}){
  if(n==='Eintrittskarte'){
    g.rotation.z=.47;
    pad(yellow,0,15,0,106,52,5,5);
    pad(orange,36,15,3,28,48,1,1);
    for(let y=-6;y<=37;y+=7)box(navy,20,y,3,1.8,4,1);
    for(let i=0;i<6;i++)box(navy,26+i*4,15,4,1+i%3,28,1);
    ring(navy,-19,15,3,18,2);
    for(const s of pair){
      rod(navy,[-32,15,5],[-6,15,5],2);
      box(navy,-19+10*s,15,5,5,15,2);
    }
  }else if(n==='Schließfach'){
    pad(slate,0,17,0,73,93,36);
    for(const s of pair){
      pad(s===1?blue:mint,s*18,17,20,34,90,7);
      for(const y of [43,49,55,-16,-10])box(navy,s*18,y,24,20,2,2);
      pad(steel,s*18-9,16,25,9,18,5);
      disk(black,s*18-9,13,28,2.5,2);
    }
    bend(steel,[[-31,12,30],[-31,22,32],[-22,22,32],[-22,12,32]],1.6);
    pad(yellow,-26,8,33,16,13,7);
  }else if(n==='Handtuchhalter'){
    for(const s of pair){
      disk(steel,43*s,43,-10,8,7);
      rod(steel,[43*s,43,-10],[43*s,43,9],3);
    }
    rod(steel,[-43,43,9],[43,43,9],3.7);
    pad(mint,-5,14,9,54,70,17);
    for(const y of [-12,-6])box(white,-5,y,18,54,3,1);
    for(const x of [-24,-14,0,10])oval(teal,x,14,18,2,63,2);
  }else{
    const pool=['Schwimmbad','Hallenbad','Freibad','Becken'].includes(n);
    g.rotation.set(.77,-.32,0);
    pad(pool?white:leaf,0,10,0,102,12,67,5);
    if(pool){
      box(blue,0,16,0,92,3,59);
      for(const z of [-17,0,17])rod(sky,[-45,18,z],[45,18,z],1.1);
      for(const z of [-9,9]){
        rod(white,[-45,19,z],[45,19,z],1);
        for(let x=-37;x<=37;x+=24)rod(red,[x,19,z],[x+9,19,z],1.5);
      }
      for(const x of [-31,-18])bend(steel,[[x,18,22],[x,36,22],[x,36,30],[x,16,31]],1.9);
      rod(steel,[-31,27,22],[-18,27,22],1.6);
      if(n==='Hallenbad'){
        for(const x of [-45,45])box(navy,x,39,-30,4,45,5);
        box(sky,0,58,-26,98,6,20);
      }else if(n==='Freibad'){
        cylinder(wood,33,30,-25,2,34);
        cylinder(orange,33,48,-25,16,9,2);
      }
    }else{
      ring(white,0,17,0,11,1).rotation.x=half;
      box(white,0,17,0,2,2,53);
      for(const s of pair){
        box(white,42*s,17,0,2,2,54);
        box(white,0,17,26*s,84,2,2);
        for(const z of [-10,10])box(white,42*s,24,z,2,16,2);
        box(white,42*s,32,0,2,2,22);
      }
      if(n!=='Spielfeld'){
        for(let i=0;i<3;i++)box(i===1?sky:navy,0,20+i*6,-31-i*4,93,8,6);
        if(n==='Stadion')for(const s of pair){
          rod(steel,[s*40,35,-34],[s*40,60,-34],2);
          pad(yellow,s*40,61,-34,19,9,5);
        }
      }
    }
  }
}

function celebration(n,g,{box,pad,cylinder,disk,oval,ring,rod,bend,shape}){
  if(n==='Flöte'){
    g.rotation.z=.67;
    cylinder(honey,0,13,0,9,113,11);
    for(const y of [-38,45,51])cylinder(brown,0,y,0,12,5);
    cylinder(honey,0,70,0,11,17,7);
    for(const y of [-27,-17,-7,3,15,25,35])disk(brown,0,y,10,3.1,2);
    box(brown,0,61,11,11,7,3);
  }else if(n==='Feuerzeug'){
    pad(red,0,6,0,46,74,31,9);
    pad(steel,-6,49,0,36,22,32,4);
    disk(black,10,56,0,10,28);
    disk(steel,10,56,14,6,3);
    pad(navy,18,46,0,15,10,27);
    for(const x of [-18,-11,-4])box(slate,x,51,17,3,9,2);
  }else if(n==='Streichholz'){
    pad(wood,-10,10,0,53,71,26,2);
    pad(white,-10,4,0,57,67,31);
    pad(berry,-10,4,16,49,56,1,1);
    shape(yellow,-10,0,17,[[-13,-11],[-16,0],[-10,9],[-8,2],[5,26],[4,14],[12,4],[12,-9],[4,-16]],1);
    box(honey,21,14,3,7,84,7).rotation.z=-.18;
    oval(red,29,55,3,13,20,13).rotation.z=-.18;
  }else if(n==='Gebäck'||n==='Nachspeise'){
    g.rotation.x=.44;
    cylinder(white,0,-4,0,30,9,46);
    ring(sky,0,1,0,45,2).rotation.x=half;
    if(n==='Gebäck'){
      for(const [x,z,c] of [[-16,9,honey],[15,11,brown],[0,-17,wood]]){
        cylinder(c,x,7,z,16,11);
        for(const [u,v] of [[0,0],[7,4],[-7,6],[-4,-7]])oval(c===brown?ivory:brown,x+u,13,z+v,5);
      }
    }else{
      cylinder(honey,0,14,0,29,27,20);
      cylinder(brown,0,29,0,21,4);
      oval(white,0,34,0,19,11,21);
      oval(red,4,42,0,12);
    }
  }else if(n==='Feuer'){
    for(const s of pair)rod(wood,[-33,-7,s*16],[33,-7,-s*16],9);
    shape(orange,0,0,0,[[-32,20],[-23,42],[-14,24],[6,66],[12,39],[22,44],[31,14],[17,-3],[-13,-6]],19,2);
    shape(yellow,0,0,12,[[-14,10],[2,34],[15,8],[6,0],[-6,0]],6,2);
  }else if(n==='Träne'){
    cylinder(sky,0,33,0,25,49,1);
    oval(sky,0,8,0,50);
    oval(white,-8,13,24,6,17,2).rotation.z=-.26;
  }else{
    for(const x of [-41,41]){
      box(wood,x,14,0,7,82,8);
      box(brown,x,-23,0,9,7,35);
    }
    rod(wood,[-44,52,0],[44,52,0],4);
    for(const [x,c] of [[-21,blue],[0,yellow],[21,red]]){
      ring(steel,x,48,1,6,1.7);
      pad(c,x,15,3,24,56,19,5);
      box(white,x,35,13,17,3,2);
    }
  }
}

function picnic(n,g,{box,pad,cylinder,disk,oval,ring,rod,bend}){
  if(n==='Korb'||n==='Picknick'){
    g.rotation.set(.27,-.32,0);
    for(let i=0;i<5;i++){
      const tone=i%2?honey:wood;
      pad(tone,0,-13+8*i,0,66+i*6,10,39+i*5,6);
      for(const s of pair)box(i%2?wood:honey,21*s,-13+i*8,20+i*2.5,6,9,3);
    }
    pad(brown,0,24,0,86,3,55,5);
    bend(wood,[[-40,23,0],[-32,51,0],[0,62,0],[32,51,0],[40,23,0]],4.6);
    if(n==='Picknick'){
      pad(red,7,10,31,34,36,3);
      for(const y of [2,17])box(white,7,y,33,34,4,1);
      for(const x of [1,15])box(white,x,10,33,4,36,1);
      oval(honey,-22,35,4,26,51,27).rotation.z=.38;
      for(let i=0;i<3;i++)oval(white,-27+i*3,50-i*7,16,13,3,2).rotation.z=-.29;
      for(const x of [3,20])oval(red,x,30,9,21,19,21);
    }
  }else if(n==='Büchse'||n==='Konfitüre'){
    const jam=n==='Konfitüre';
    g.rotation.x=.29;
    cylinder(jam?berry:steel,0,12,0,30,69);
    cylinder(jam?ivory:mint,0,11,0,30.5,44);
    cylinder(jam?red:steel,0,47,0,32,8);
    ring(jam?white:slate,0,51,0,26,1.3).rotation.x=half;
    if(jam){
      for(const s of pair){
        oval(red,s*6,9,30,18,19,5);
        oval(leaf,s*7,19,30,16,6,4).rotation.z=s*.52;
      }
    }else{
      ring(slate,0,52,-9,8,2).rotation.x=half;
      for(const y of [16,8])box(white,0,y,31,22,3,1);
      for(const y of [-20,39])cylinder(slate,0,y,0,31,3);
    }
  }else if(n==='Schachtel'||n==='Margarine'){
    g.rotation.set(.33,-.33,0);
    const butter=n==='Margarine';
    pad(butter?white:wood,0,5,0,80,43,54,4);
    pad(butter?yellow:honey,0,29,0,86,14,59);
    if(butter){
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        oval(yellow,10*Math.sin(a),6+10*Math.cos(a),28,8,16,3).rotation.z=-a;
      }
      disk(brown,0,6,30,7,2);
      for(const s of pair)oval(leaf,s*22,2,28,21,9,3).rotation.z=s*.54;
    }else{
      pad(black,0,13,28,22,7,2,3);
      box(brown,0,36,0,8,1,58);
    }
  }else if(n==='Aprikose'||n==='Pflaume'){
    const plum=n==='Pflaume',c=plum?0x663887:0xf2a343;
    const y=15;
    for(const s of pair)oval(c,s*7,y,0,plum?44:57,plum?76:65,plum?54:64);
    bend(plum?0x462968:amber,[[0,y-27,14],[0,y,plum?26:31],[0,y+25,20],[0,y+32,2]],1);
    rod(wood,[0,43,0],[6,64,0],2.2);
    oval(leaf,17,56,0,35,16,11).rotation.z=.37;
  }else if(n==='Holz'){
    g.rotation.set(.31,-.6,.33);
    for(const [x,y] of [[-17,-2],[17,-2],[0,27]]){
      disk(brown,x,y,0,17,73);
      disk(honey,x,y,37,15,2);
      for(const r of [6,11])ring(wood,x,y,38,r,.85);
    }
  }else if(n==='Sack'){
    oval(honey,0,7,0,68,64,56);
    cylinder(honey,0,35,0,28,23,12);
    cylinder(wood,0,52,0,12,16,25);
    cylinder(brown,0,60,0,21,2);
    for(const y of [43,47])ring(ivory,0,y,0,14,2).rotation.x=half;
    for(const s of pair)rod(ivory,[0,45,14],[s*10,26,23],1.7);
  }else if(n==='Käfig'){
    g.rotation.x=.24;
    cylinder(blue,0,-14,0,34,12,36);
    for(let i=0;i<14;i++){
      const t=i*Math.PI/7,x=32*Math.cos(t),z=32*Math.sin(t);
      bend(steel,[[x,-10,z],[x,25,z],[x*.65,43,z*.65],[0,51,0]],1.3);
    }
    for(const y of [25,0])ring(steel,0,y,0,32,1.6).rotation.x=half;
    ring(blue,0,59,0,8,2);
    rod(wood,[-32,8,0],[32,8,0],3);
  }else{
    g.rotation.set(.29,-.47,0);
    cylinder(leaf,0,-5,0,34,14,41);
    for(let i=0;i<14;i++){
      const t=i*Math.PI/7,x=25*Math.cos(t),z=25*Math.sin(t);
      bend(i%2?0x377f3f:0x8db949,[[x*.6,0,z*.6],[x,23,z],[x*1.6,32+i%4*6,z*1.6]],2.5);
    }
  }
}

function outside(n,g,{box,pad,shape,cylinder,disk,oval,ring,rod,bend}){
  if(n==='Stern'){
    const points=[];
    for(let i=0;i<10;i++){
      const t=i*Math.PI/5,r=i%2?21:43;
      points.push([r*Math.sin(t),r*Math.cos(t)]);
    }
    shape(yellow,0,15,0,points,14,3);
  }else if(n==='Mond'){
    const points=[];
    for(let i=0;i<=22;i++){
      const t=(.35+1.3*i/22)*Math.PI;
      points.push([10+42*Math.cos(t),42*Math.sin(t)]);
    }
    for(let i=1;i<17;i++){
      const t=(1.5-i/17)*Math.PI;
      points.push([29+37*Math.cos(t),37*Math.sin(t)]);
    }
    shape(ivory,0,17,0,points,15,2);
  }else if(n==='Regenbogen'){
    const tones=[red,orange,yellow,leaf,blue,0x714b94];
    tones.forEach((c,i)=>{
      const path=[];
      for(let j=0;j<=16;j++){
        const a=j*Math.PI/16,r=48-5*i;
        path.push([r*Math.cos(a),r*Math.sin(a),0]);
      }
      bend(c,path,3.8);
    });
    for(const s of pair)for(const x of [-10,0,10])oval(white,35*s+x,x?0:5,3,24,18,22);
  }else if(n==='Blitz'){
    shape(yellow,0,0,0,[[-3,62],[26,62],[6,28],[29,28],[-22,-31],[-6,13],[-29,13]],15,2);
  }else if(n==='Ente'){
    g.rotation.set(.26,.65,0);
    oval(honey,0,5,0,74,45,48);
    oval(wood,6,9,18,48,24,19).rotation.z=.22;
    oval(leaf,-23,34,0,41,40,41);
    oval(orange,-42,29,0,33,10,25);
    for(const s of pair)oval(black,-30,37,s*19,6);
    for(const z of [-8,8])oval(brown,30,17,z,32,13,11).rotation.z=.46;
  }else if(n==='Insekt'){
    oval(red,0,10,0,69,67,49);
    oval(black,0,40,0,46,34,34);
    for(const s of pair){
      disk(white,8*s,42,16,5.5,3);
      disk(black,8*s,41,18,2.7,2);
      rod(black,[s*10,50,0],[s*22,65,0],1.7);
      oval(black,s*22,65,0,7);
      for(let i=-1;i<=1;i++){
        oval(black,s*(i?13:22),10+15*i,18,12);
        rod(black,[s*19,10+11*i,0],[s*42,10+20*i,0],2);
      }
    }
    bend(black,[[0,30,20],[0,11,25],[0,-19,13]],1.8);
  }
}

const builders=new Map();
function register(fn,names){
  for(const name of names.split(' '))builders.set(name,fn);
}
register(health,'Tablette Hustensaft Arznei Salbe Sonnencreme Creme Fieberthermometer Verband Kamillentee Knochen Blut Impfpass Rezept Kopie Bescheinigung Bescheid');
register(kitbag,'Sporttasche Sportschuh Schlittschuh Trikot Trainingshose Helm Schwimmbrille Seil Gewicht Sportgerät');
register(play,'Schläger Tennis Tischtennis Badminton Ski Rad Boxen Basketball Volleyball Ball');
register(venues,'Eintrittskarte Schließfach Handtuchhalter Sportplatz Spielfeld Stadion Schwimmbad Becken Hallenbad Freibad');
register(celebration,'Flöte Feuerzeug Streichholz Gebäck Nachspeise Feuer Träne Garderobe');
register(picnic,'Korb Picknick Büchse Konfitüre Schachtel Margarine Aprikose Pflaume Holz Sack Käfig Gras');
register(outside,'Stern Mond Regenbogen Blitz Ente Insekt');

export function makeNextItem(word){
  const build=builders.get(word.word);
  if(!build)return null;
  const root=new Group(),g=new Group();
  root.name=word.word;
  root.add(g);
  g.scale.setScalar(.001);
  g.rotation.set(.115,-.16,0);
  build(word.word,g,kit(g));
  return root;
}
