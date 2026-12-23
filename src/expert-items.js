import {
  Group, Mesh, MeshStandardMaterial, Shape, ExtrudeGeometry, CylinderGeometry,
  SphereGeometry, BoxGeometry, TorusGeometry, CatmullRomCurve3, TubeGeometry, Vector3
} from 'three';

// Palm-centred miniatures, dimensions in mm. Each item owns its paints so that
// the viewer can clip it at the rim and dispose of it after the throw.
const white=0xfffaeb,paper=0xf3deae,steel=0xa3b0bb,slate=0x485a6a,ink=0x1d2630;
const red=0xce4137,coral=0xf27c50,orange=0xe47421,yellow=0xffc442,gold=0xd39b39,berry=0x9a3356;
const blue=0x285e9a,navy=0x253d60,sky=0x8bcfe5,teal=0x228976,mint=0x7ccdb1;
const pine=0x276049,leaf=0x76a742,wood=0xb36a37,honey=0xe6a45a,brown=0x703f27;
const half=Math.PI/2,pair=[-1,1];

function tools(group){
  const paints=new Map();
  function add(c,x,y,z,geo){
    if(!paints.has(c))paints.set(c,new MeshStandardMaterial({
      color:c,roughness:c===steel||c===gold ? .37 : .77,
      metalness:c===steel||c===gold ? .36 : 0
    }));
    const part=new Mesh(geo,paints.get(c));
    part.position.set(x,y,z);
    group.add(part);
    return part;
  }
  function box(c,x,y,z,w,h,d){
    return add(c,x,y,z,new BoxGeometry(w,h,d));
  }
  function shape(c,x,y,z,points,d,b=0){
    const p=new Shape();
    points.forEach(([a,t],i)=>i?p.lineTo(a,t):p.moveTo(a,t));
    p.closePath();
    const geo=new ExtrudeGeometry(p,{bevelEnabled:b>0,depth:d,bevelSegments:1,
      bevelSize:b,bevelThickness:b});
    geo.translate(0,0,-d/2);
    return add(c,x,y,z,geo);
  }
  function pad(c,x,y,z,w,h,d,r=3){
    const b=Math.min(1.6,r*.4,d*.24),a=w/2-b,t=h/2-b,u=Math.min(a,t,r-b);
    return shape(c,x,y,z,[[-a,-t+u],[-a+u,-t],[a-u,-t],[a,-t+u],[a,t-u],[a-u,t],[-a+u,t],[-a,t-u]],d-2*b,b);
  }
  function tube(c,x,y,z,r,h,top=r,segments=16){
    return add(c,x,y,z,new CylinderGeometry(top,r,h,segments));
  }
  function disk(c,x,y,z,r,d){
    const m=tube(c,x,y,z,r,d);
    m.rotation.x=half;
    return m;
  }
  function oval(c,x,y,z,w,h=w,d=w){
    const m=add(c,x,y,z,new SphereGeometry(1,14,10));
    m.scale.set(w/2,h/2,d/2);
    return m;
  }
  function ring(c,x,y,z,r,t=1.5){
    return add(c,x,y,z,new TorusGeometry(r,t,6,24));
  }
  function rod(c,a,b,r){
    const from=new Vector3(...a),to=new Vector3(...b),mid=from.clone().lerp(to,.5);
    const m=tube(c,mid.x,mid.y,mid.z,r,from.distanceTo(to));
    m.quaternion.setFromUnitVectors(new Vector3(0,1,0),to.sub(from).normalize());
    return m;
  }
  function curve(c,p,r){
    const axis=new CatmullRomCurve3(p.map(v=>new Vector3(...v)));
    return add(c,0,0,0,new TubeGeometry(axis,p.length*3,r,6,false));
  }
  return {box,shape,pad,tube,disk,oval,ring,rod,curve};
}

function shopping(n,g,{box,pad,tube,disk,oval,rod,curve}){
  if(n==='Warenkorb'){
    g.rotation.set(.28,-.35,0);
    for(const z of [-17,17]){
      for(const x of [-23,26]){
        disk(ink,x,-16,z,9,6);
        disk(steel,x,-16,z+3,4,2);
      }
      rod(steel,[-26,-7,z],[31,-7,z],2.7);
      rod(steel,[28,-7,z],[44,56,z],3);
      rod(steel,[-38,39,z],[39,39,z],2);
      rod(steel,[-35,24,z],[35,24,z],1.6);
      for(let x=-31;x<=30;x+=12)rod(steel,[x,9,z],[x*1.2,39,z],1.5);
    }
    box(blue,0,9,0,65,4,38);
    for(const s of pair)rod(steel,[s*38,39,-17],[s*38,39,17],2);
    rod(red,[44,56,-23],[44,56,23],4);
    pad(yellow,-9,24,0,28,26,21);
    tube(teal,14,27,0,9,33);
    tube(mint,14,46,0,6,6);
  }else if(n==='Netzteil'){
    pad(navy,-8,16,0,57,51,37,8);
    for(const x of [-21,5])tube(steel,x,52,0,3.8,24);
    curve(ink,[[-9,-10,0],[-8,-24,0],[32,-23,0],[42,12,0],[36,25,0]],3.6);
    pad(ink,36,29,0,15,17,14);
    box(steel,36,41,0,11,11,7);
    box(sky,-22,7,19,10,3,1);
  }else if(n==='Werbegeschenk'){
    pad(paper,0,6,0,77,65,23,5);
    for(const s of pair)curve(teal,[[-23,34,s*11],[-18,60,s*7],[18,60,s*7],[23,34,s*11]],3);
    disk(teal,0,7,12,20,2);
    for(const s of pair)oval(mint,s*7,8,14,10,22,4).rotation.z=-s*.62;
  }else if(n==='Warenprobe'){
    pad(mint,0,14,0,59,86,17,6);
    for(const y of [-25,53])box(teal,0,y,0,63,8,18);
    disk(white,0,17,9,19,2);
    for(let i=0;i<5;i++){
      const a=i*Math.PI*.4;
      oval(coral,9*Math.sin(a),17+9*Math.cos(a),11,9,15,2).rotation.z=-a;
    }
    disk(yellow,0,17,13,6,2);
  }else if(n==='Gehäuse'){
    g.rotation.set(.25,-.53,0);
    pad(slate,0,15,0,60,83,56);
    pad(ink,0,15,29,54,76,4);
    for(let i=0;i<6;i++)box(steel,0,-13+i*5,32,41,2,2);
    for(const y of [26,39])pad(navy,0,y,32,44,9,2,1);
    disk(mint,13,16,33,3,1);
  }else if(n==='Kundenkarte'||n==='Zeitkarte'||n==='Aufenthaltstitel'||n==='Zahlungsmittel'){
    g.rotation.z=.31;
    const card=n==='Zahlungsmittel',photo=n==='Aufenthaltstitel';
    pad(card?navy:photo?sky:teal,0,14,0,98,63,6,6);
    box(card?ink:blue,0,31,-3,98,11,1);
    if(card){
      pad(gold,-25,19,4,18,14,2);
      for(const x of [-28,-22])box(wood,x,19,5,1,14,1);
      disk(red,20,0,4,9,1);
      disk(yellow,31,0,5,9,1);
    }else{
      if(photo){
        pad(white,-26,14,4,27,34,2,1);
        disk(slate,-26,19,6,7,2);
        oval(slate,-26,5,6,22,12,2);
      }else{
        disk(white,-25,24,4,10,2);
        disk(yellow,-20,20,5,8,2);
      }
      box(white,17,8,4,47,19,2);
      for(let i=0;i<12;i++)box(ink,-3+i*3.5,8,5.5,1+i%3*.63,15,1);
    }
  }else if(n==='Fremdwährung'){
    for(let i=0;i<5;i++)pad(i%2?mint:teal,0,13,i*2,96,55,2,3).rotation.z=.62-i*.1;
    disk(paper,0,13,10,17,2);
    disk(leaf,0,13,11,12,1);
    for(const [x,y] of [[-25,10],[25,-1],[28,24]]){
      disk(gold,x,y,15,13,5);
      disk(yellow,x,y,18,10,2);
    }
  }else{
    g.rotation.set(.34,-.32,0);
    const boxColor=n==='Gefahrgut'?yellow:n==='Frachtgut'?slate:wood;
    pad(boxColor,0,13,0,79,66,63);
    for(const x of [-25,25]){
      box(paper,x,13,0,8,67,65);
      box(honey,x,47,0,8,1,65);
    }
    if(n==='Gefahrgut'){
      box(red,0,13,33,29,29,2).rotation.z=.785;
      box(white,0,13,34,23,23,1).rotation.z=.785;
      oval(ink,0,12,35,13,19,3);
      oval(white,1,8,37,6,8,2);
    }else{
      pad(white,0,16,33,39,26,2,1);
      for(let i=0;i<8;i++)box(ink,-13+3.4*i,15,35,i%3+1,15,1);
    }
  }
}

function kitchen(n,g,{box,pad,tube,disk,oval,ring,rod,curve}){
  if(n==='Schneebesen'){
    g.rotation.z=.53;
    tube(navy,0,-10,0,8,57);
    tube(steel,0,15,0,9,9);
    for(let i=0;i<5;i++){
      const a=i*Math.PI/5,x=25*Math.cos(a),z=25*Math.sin(a);
      curve(steel,[[0,18,0],[x,55,z],[x*.65,75,z*.65],[0,80,0],[-x*.65,75,-z*.65],[-x,55,-z],[0,18,0]],1.5);
    }
  }else if(n==='Schneidebrett'){
    g.rotation.z=.53;
    pad(wood,0,5,0,72,83,17,9);
    for(let i=-2;i<=2;i++)box(i%2?honey:wood,i*13,5,9,13,81,1);
    pad(wood,0,56,0,28,35,16,7);
    disk(brown,0,62,8,6,2);
  }else if(n==='Nudelholz'){
    g.rotation.z=1.09;
    tube(honey,0,20,0,20,73);
    for(const s of pair){
      tube(wood,0,20+48*s,0,9,23);
      oval(brown,0,20+59*s,0,18,8,18);
      tube(gold,0,20+34*s,0,20.4,4);
    }
  }else if(n==='Backblech'){
    g.rotation.set(.74,-.29,0);
    box(navy,0,10,0,98,5,67);
    for(const s of pair){
      box(slate,0,16,s*32,98,12,4);
      box(slate,s*47,16,0,4,12,67);
      box(steel,s*49,22,0,9,2,66);
    }
  }else if(n==='Getreide'){
    for(const s of [-1,0,1]){
      rod(wood,[0,-26,0],[s*23,62,0],2);
      for(let i=0;i<4;i++)for(const t of pair)
        oval(s===1?honey:yellow,s*(14+i*2.7)+t*5,23+i*11,0,9,17,10).rotation.z=-.49*t;
      oval(gold,24*s,65,0,10,15,10);
    }
    tube(brown,0,-3,0,10,9);
  }else if(n==='Hülsenfrucht'){
    g.rotation.z=.67;
    oval(pine,0,17,-6,38,103,27);
    oval(leaf,0,17,0,34,95,25);
    for(let i=-2;i<=2;i++)oval(0xb9db50,0,17+i*17,10,17);
    curve(pine,[[0,67,0],[5,76,0],[14,78,0]],2);
  }else if(n==='Teig'){
    oval(paper,0,12,0,89,61,73);
    for(let i=-1;i<=1;i++)oval(honey,18*i,25,30-5*Math.abs(i),5,27,5).rotation.z=-.57;
  }else if(n==='Konserve'){
    g.rotation.x=.32;
    tube(steel,0,14,0,32,76);
    tube(white,0,14,0,32.4,54);
    for(const y of [-22,50])tube(slate,0,y,0,33,3);
    ring(slate,0,53,-9,9,2).rotation.x=half;
    oval(red,0,13,32,33,30,6);
    for(const s of pair)oval(leaf,6*s,27,32,15,7,4).rotation.z=s*.5;
  }else if(n==='Fertiggericht'||n==='Tiefkühlkost'){
    const frozen=n==='Tiefkühlkost';
    g.rotation.x=.62;
    pad(frozen?blue:ink,0,10,0,91,21,63,7);
    box(white,0,21,0,83,3,54);
    for(let i=0;i<5;i++)oval(frozen?mint:leaf,-23+7*(i%2),25,-18+i*9,24,13,13);
    oval(frozen?coral:brown,15,25,0,38,16,40);
    if(frozen)for(let i=0;i<3;i++)box(white,15,35,0,33,2,3).rotation.y=i*Math.PI/3;
  }else{
    const three=n==='Fingerfood'||n==='Häppchen'||n==='Amuse-Gueule';
    g.rotation.x=.38;
    tube(white,0,-3,0,30,10,47);
    ring(navy,0,2,0,42,1).rotation.x=half;
    if(three){
      for(const [x,z] of [[-19,9],[17,12],[0,-19]]){
        tube(honey,x,7,z,15,9);
        oval(mint,x,13,z,30,6,21);
        oval(coral,x,18,z,22,7,20);
        oval(leaf,x,26,z,11);
        tube(wood,x,30,z,1.3,25);
      }
    }else{
      const terrine=n==='Terrine';
      for(const x of [-19,0,19]){
        pad(terrine?coral:brown,x,13,0,19,21,42,4).rotation.z=-.18;
        if(terrine)for(const y of [9,17])disk(white,x,y,21,2.4,2);
      }
      for(const x of [-17,0,17])oval(leaf,x,6,22,19,6,11);
    }
  }
}

function papers(n,g,{box,pad,disk,ring,rod,curve}){
  if(n==='Wahlurne'){
    g.rotation.set(.48,-.41,0);
    pad(blue,0,2,0,77,52,61);
    pad(sky,0,29,0,81,8,66);
    box(ink,0,34,0,50,1,7);
    pad(white,0,47,0,36,37,2,1).rotation.z=.22;
    disk(red,0,17,31,9,3);
    for(const s of pair)rod(gold,[s*6,12,32],[s*8,1,32],2);
  }else if(['Erstausgabe','Anthologie','Katalog','Abschlussarbeit','Vorlesungsverzeichnis','Haushaltsbuch','Adressbuch'].includes(n)){
    const cover={Erstausgabe:brown,Anthologie:berry,Katalog:teal,Abschlussarbeit:navy,
      Vorlesungsverzeichnis:blue,Haushaltsbuch:pine,Adressbuch:wood}[n];
    g.rotation.set(.26,-.37,.1);
    pad(cover,0,17,0,77,95,25);
    box(paper,3,17,0,72,89,17);
    pad(cover,0,17,13,77,95,4);
    for(const y of [-20,53])box(gold,0,y,16,61,2,1);
    if(n==='Katalog'){
      pad(white,0,19,16,49,53,1,1);
      disk(yellow,-8,26,17,13,2);
      box(red,8,10,19,20,20,2).rotation.z=.33;
    }else if(n==='Adressbuch'){
      for(let i=0;i<4;i++)pad([red,yellow,teal,sky][i],40,46-i*18,3,10,15,4);
      ring(paper,0,19,16,16,2);
      disk(paper,0,24,16,6,2);
      pad(paper,0,12,16,21,10,2,4);
    }else{
      ring(gold,0,21,16,14,1.8);
      box(gold,0,21,16,12,12,1).rotation.z=.785;
      box(red,20,-28,3,8,18,3);
    }
  }else if(n==='Leserbrief'||n==='Anschreiben'||n==='Kündigung'||n==='Gegendarstellung'){
    g.rotation.z=.33;
    pad(paper,0,12,0,92,59,9,3);
    for(const s of pair)rod(wood,[0,3,5],[s*44,40,5],1.2);
    disk(red,0,4,6,9,3);
    ring(berry,0,4,8,6,1);
  }else{
    const ballot=n==='Stimmzettel'||n==='Fragebogen';
    const article=['Titelseite','Sonderausgabe','Aufmacher','Kolumne','Leitartikel','Schlagzeile'].includes(n);
    const file=['Dossier','Patientenakte','Nachlass','Anhang'].includes(n);
    const seal=['Zertifikat','Wertpapier','Arbeitszeugnis','Schiedsspruch','Police','Abkommen','Vollmacht','Zulassung'].includes(n);
    const chart=['Diagramm','Kontoauszug','Lohnabrechnung','Haushaltsplan','Steuerbescheid'].includes(n);
    if(file){
      pad(wood,0,16,-7,84,95,11,4);
      pad(honey,-24,63,-7,36,11,11);
    }
    if(n==='Manuskript'||article||file)for(let i=1;i<=3;i++)
      pad(paper,0,17,-2*i,73,90,3,1).rotation.z=i*.04;
    pad(seal?paper:white,0,17,0,73,93,4,2);
    if(ballot){
      box(navy,0,53,3,52,4,2);
      for(let i=0;i<4;i++){
        ring(blue,-22,35-i*16,3,5,1.1);
        box(slate,9,35-i*16,3,33,2,1);
      }
    }else if(article){
      box(navy,0,50,3,59,9,1);
      box(sky,-13,23,3,33,31,1);
      disk(yellow,-20,29,4,6,1);
      box(teal,-12,13,4,31,10,1);
      for(let i=0;i<9;i++){
        box(slate,18,37-i*7,3,20,2,1);
        if(i>4)box(slate,-12,37-i*7,3,33,2,1);
      }
    }else if(chart){
      for(let i=0;i<4;i++){
        const h=[19,36,27,51][i];
        box([blue,mint,red,teal][i],i*14-21,h/2+1,3,10,h,2);
      }
      box(slate,0,0,3,61,2,2);
      for(const y of [-10,-16])box(steel,-3,y,3,55,2,1);
    }else{
      if(seal)for(const s of pair){
        box(gold,0,17+s*40,3,62,2,1);
        box(gold,30*s,17,3,2,80,1);
      }
      if(n==='Patientenakte'||n==='Verschreibung'||n==='Überweisung'){
        for(const a of [0,half])box(teal,0,45,3,20,6,1).rotation.z=a;
      }else box(navy,0,44,3,33,4,1);
      for(let i=0;i<5;i++)box(steel,-2,31-i*6,3,i===4?30:47,2,1);
      if(seal){
        disk(red,13,-8,5,11,4);
        ring(yellow,13,-8,8,7.5,1);
        for(const s of pair)box(berry,13+s*6,-20,4,7,17,1).rotation.z=s*.3;
      }else curve(blue,[[-23,-13,4],[-12,-5,4],[-14,-16,4],[0,-8,4],[12,-12,4]],1);
      if(file)pad(honey,0,-13,6,84,33,4,3);
    }
  }
}

function transport(n,g,{box,pad,tube,disk,oval,ring,rod,curve}){
  if(n==='Kontrollturm'){
    g.rotation.set(.22,-.38,0);
    tube(slate,0,-21,0,33,8,30);
    tube(white,0,5,0,15,48,13);
    tube(slate,0,31,0,15,11,32,8);
    tube(blue,0,45,0,29,18,35,8);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,x=Math.sin(a),z=Math.cos(a);
      rod(white,[29*x,36,29*z],[35*x,54,35*z],1.4);
    }
    tube(slate,0,56,0,40,5,39,8);
    tube(steel,0,65,0,2,15);
    oval(red,0,74,0,6);
  }else if(n==='Triebwerk'){
    g.rotation.set(.21,-.5,0);
    disk(blue,0,16,0,36,65);
    disk(slate,0,16,-35,31,9);
    disk(ink,0,16,33,35,3);
    ring(steel,0,16,35,35,3.8);
    for(let i=0;i<14;i++){
      const a=i*Math.PI/7;
      box(steel,18*Math.sin(a),16+18*Math.cos(a),35,5,26,2).rotation.z=.15-a;
    }
    oval(slate,0,16,35,21,21,22);
    disk(white,0,16,46,3,1);
  }else if(n==='Fahrwerk'){
    box(slate,0,55,0,55,9,28);
    tube(steel,0,29,0,9,54);
    rod(slate,[0,9,0],[29,55,0],4);
    rod(steel,[-26,0,0],[26,0,0],7);
    for(const s of pair){
      ring(ink,s*20,0,0,17,9).rotation.y=half;
      tube(steel,s*20,0,0,11,16).rotation.z=half;
    }
    g.rotation.y=-.58;
  }else if(n==='Schwimmweste'){
    pad(orange,0,20,-11,75,73,14,8);
    for(const s of pair){
      pad(yellow,s*20,21,4,34,81,21,8).rotation.z=-s*.07;
      box(white,s*22,42,15,17,12,2);
      box(ink,0,s*10+8,15,76,6,4);
      pad(steel,0,s*10+8,17,11,9,5,1);
    }
  }else if(n==='Sauerstoffmaske'){
    curve(slate,[[-22,25,0],[-34,40,-15],[0,56,-23],[34,40,-15],[22,25,0]],3);
    tube(yellow,0,21,0,30,37,12);
    ring(white,0,3,0,30,3).rotation.x=half;
    tube(blue,0,43,0,8,10);
    curve(white,[[0,48,0],[18,62,0],[41,41,0],[38,6,0],[27,-19,0]],3);
  }else if(n==='Frachtflugzeug'||n==='Billigflieger'){
    g.rotation.set(.86,-.42,.25);
    const c=n==='Frachtflugzeug'?yellow:sky;
    oval(white,0,9,0,32,30,112);
    box(c,0,7,5,116,6,21);
    box(c,0,10,-40,48,6,15);
    pad(c,0,21,-40,7,33,13).rotation.x=-.3;
    for(const s of pair)disk(slate,32*s,0,9,9,23);
    oval(navy,0,17,45,21,9,12);
  }else if(n==='Oberleitung'||n==='Schienennetz'||n==='Bahnsteigkante'){
    g.rotation.set(.46,-.33,0);
    for(let i=0;i<8;i++)box(wood,i*12-42,-8,0,7,6,43);
    for(const s of pair)box(steel,0,-3,s*13,100,6,5);
    if(n==='Oberleitung'){
      for(const s of pair){
        box(slate,s*32,23,-19,5,68,6);
        box(slate,s*32,51,-8,5,4,32);
        tube(mint,s*32,46,0,4,10);
      }
      rod(ink,[-50,41,0],[50,41,0],1.6);
    }else if(n==='Bahnsteigkante'){
      box(slate,0,1,-37,100,23,28);
      box(yellow,0,13,-28,100,2,5);
    }else for(const s of pair)curve(steel,[[-48,-2,s*13],[-5,-2,s*13],[42,-2,s*13+34]],2.6);
  }else{
    g.rotation.set(.65,-.42,0);
    const ramp=n==='Rampe';
    pad(slate,0,6,0,102,12,61);
    if(ramp){
      box(steel,0,18,0,101,5,51).rotation.z=.2;
      for(const z of [-24,24]){
        rod(ink,[-46,28,z],[46,46,z],2);
        for(const x of [-45,45])rod(ink,[x,16+x*.2,z],[x,37+x*.2,z],1.6);
      }
    }else{
      for(let x=-42;x<=42;x+=21)box(white,x,13,0,13,1.5,3);
      for(const z of [-25,25])box(white,0,13,z,102,1.5,2);
      if(n==='Landebahn'||n==='Fahrbahnmarkierung'){
        for(let i=0;i<7;i++)box(white,-30,14,i*6-18,15,1,3);
        if(n==='Landebahn')for(let i=-2;i<=2;i++)for(const s of pair)oval(yellow,i*21,14,s*28,4);
      }else if(n==='Verkehrsinsel'){
        pad(steel,0,16,0,53,6,15,5);
        tube(steel,0,28,0,2,19);
        disk(blue,0,44,0,11,3);
        box(white,0,44,2,3,14,1).rotation.z=.58;
      }else if(n==='Überführung'||n==='Unterführung'){
        for(const s of pair)box(steel,0,25,s*22,42,25,8);
        box(ink,0,42,0,42,9,79);
        box(white,0,47,0,2,1,79);
      }else if(n==='Leitplanke'||n==='Lärmschutzwand'){
        const wall=n==='Lärmschutzwand';
        for(let i=-2;i<=2;i++)box(steel,i*23,wall?33:22,-25,4,wall?46:20,6);
        if(wall)for(let j=0;j<4;j++)box(j%2?mint:teal,0,18+j*11,-25,101,10,4);
        else box(steel,0,29,-23,102,10,4);
      }
    }
  }
}

function fieldwork(n,g,{box,pad,tube,disk,oval,ring,rod,curve}){
  if(n==='Wurzelwerk'||n==='Mangrove'||n==='Keimung'){
    const mangrove=n==='Mangrove',seed=n==='Keimung';
    tube(seed?pine:brown,0,24,0,seed?3:9,40,seed?2:6);
    if(seed){
      oval(honey,0,4,0,20,14,15);
      for(const s of pair)oval(leaf,15*s,44,0,36,14,21).rotation.z=s*.48;
    }else{
      for(const s of pair){
        rod(wood,[0,20,0],[22*s,44,0],4);
        oval(leaf,21*s,45,0,40,29,39);
      }
      oval(pine,0,56,0,44,31,43);
    }
    if(mangrove)tube(blue,0,-20,0,43,9);
    for(let i=0;i<7;i++){
      const a=i*Math.PI*2/7,x=Math.cos(a),z=Math.sin(a);
      curve(seed?paper:wood,[[0,mangrove?21:8,0],[x*21,mangrove?9:-6,z*19],
        [x*30,-18,z*28],[x*35,-23,z*31]],seed?1.6:3);
    }
  }else if(n==='Deich'||n==='Rückhaltebecken'||n==='Bewässerung'){
    g.rotation.set(.56,-.41,0);
    box(wood,0,0,0,97,15,67);
    box(leaf,0,8,0,97,4,67);
    if(n==='Deich'){
      box(blue,0,11,12,97,5,43);
      for(let i=0;i<5;i++)box(leaf,0,11+4*i,-11,97,5,40-i*7);
    }else if(n==='Rückhaltebecken'){
      tube(blue,0,11,0,26,4).scale.x=1.6;
      ring(steel,0,13,0,26,2).scale.x=1.6;
      g.children[g.children.length-1].rotation.x=half;
    }else{
      tube(slate,0,20,0,4,21);
      tube(blue,0,32,0,8,5);
      for(let i=0;i<7;i++){
        const x=Math.cos(i*.9),z=Math.sin(i*.9);
        curve(sky,[[0,33,0],[x*18,45,z*15],[x*36,12,z*24]],1.8);
      }
    }
  }else if(n==='Tresor'){
    g.rotation.set(.21,-.35,0);
    pad(slate,0,14,0,78,79,56);
    pad(ink,0,14,29,70,69,4);
    pad(steel,0,14,32,65,64,5);
    disk(navy,-8,17,36,16,5);
    disk(slate,-8,17,40,10,6);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      box(white,-8+13*Math.sin(a),17+13*Math.cos(a),39,2,4,1).rotation.z=-a;
    }
    pad(ink,18,16,37,8,31,9);
    for(const y of [-6,34])tube(ink,-31,y,35,4,12);
  }else if(n==='Belüftung'){
    pad(steel,0,13,0,82,82,23);
    disk(navy,0,13,12,37,3);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      oval(sky,20*Math.sin(a),13+20*Math.cos(a),17,19,32,6).rotation.z=.62-a;
    }
    disk(white,0,13,20,8,4);
    ring(slate,0,13,18,36,3);
  }else if(n==='Sondermüll'||n==='Wertstoff'){
    const special=n==='Sondermüll';
    tube(special?yellow:mint,0,12,0,30,70);
    for(const y of [-20,-5,25,46])tube(slate,0,y,0,32,4);
    tube(steel,12,50,0,6,6);
    if(special){
      box(white,0,11,30,21,21,2).rotation.z=.785;
      disk(ink,0,11,32,7,1);
    }
  }else{
    const villa=n==='Gästehaus'||n==='Ferienwohnung'||n==='Eigenheim';
    g.rotation.set(.24,-.27,0);
    pad(white,0,8,0,85,57,51);
    for(const x of [-30,-10,10,30])for(const y of [-4,20])
      pad(blue,x,y,27,13,16,2,1);
    box(wood,0,-6,28,21,30,5);
    box(gold,6,-6,31,3,3,1);
    if(villa){
      for(const s of pair)box(red,23*s,47,0,55,7,64).rotation.z=-s*.48;
      box(brown,24,58,0,9,19,11);
    }else{
      for(const x of [-37,-15,15,37]){
        tube(paper,x,9,33,4,57);
        tube(gold,x,35,33,6,5);
      }
      box(slate,0,39,2,99,8,75);
      tube(slate,0,49,0,38,16,0,4).scale.z=.74;
      box(slate,0,-19,30,98,7,29);
    }
  }
}

function medicine(n,g,{box,pad,tube,disk,oval,ring,rod,curve}){
  if(n==='Injektion'){
    g.rotation.z=.63;
    tube(steel,0,-24,0,1.3,36);
    tube(blue,0,-9,0,6,10);
    tube(sky,0,15,0,13,42);
    tube(white,0,41,0,13,13);
    tube(slate,0,32,0,13.4,6);
    box(white,0,47,0,44,5,27);
    tube(steel,0,59,0,6,24);
    tube(blue,0,73,0,15,6);
    for(let i=0;i<5;i++)box(navy,-3,3+i*6,13,i%2?7:13,2,1);
  }else if(n==='Infusion'||n==='Bluttransfusion'){
    pad(white,-8,30,0,56,59,21,8);
    pad(n==='Infusion'?sky:berry,-8,23,11,49,37,3,6);
    ring(steel,-8,61,0,7,2.4);
    tube(slate,-8,-4,0,6,11);
    curve(n==='Infusion'?blue:red,[[-8,-7,0],[-4,-23,0],[33,-15,0],[35,14,0]],2.5);
    tube(steel,35,15,0,4,11);
  }else if(n==='Röntgenaufnahme'){
    pad(ink,0,16,0,76,93,4,2);
    for(let i=0;i<12;i++)pad(steel,0,52-6*i,3,10,5,2,2);
    for(const s of pair)for(let i=0;i<6;i++){
      const y=49-i*9,x=(22+Math.min(i*3,7))*s;
      curve(sky,[[s*3,y,4],[x*.69,y+2,4],[x,y-6,4],[x*.86,y-14,4]],1.8);
    }
  }else if(n==='Implantat'){
    g.rotation.z=.38;
    tube(steel,0,1,0,6,53,13);
    for(let i=0;i<7;i++)tube(steel,0,-19+6*i,0,10+i,3,7+i).rotation.z=.11;
    pad(white,0,39,0,45,37,38,13);
    for(const s of pair)oval(white,s*11,51,0,25,23,37);
  }else if(n==='Gewebeprobe'||n==='Stichprobe'||n==='Experiment'){
    const sample=n!=='Experiment';
    g.rotation.z=.25;
    if(sample){
      tube(sky,0,15,0,17,74);
      oval(sky,0,-21,0,34,19,34);
      tube(n==='Gewebeprobe'?berry:teal,0,-4,0,17.4,35);
      tube(n==='Gewebeprobe'?red:mint,0,58,0,20,17);
      for(let i=0;i<5;i++)box(white,0,1+i*8,18,10,2,2);
    }else{
      tube(mint,0,-3,0,35,43,18);
      tube(sky,0,24,0,18,13,10);
      tube(sky,0,44,0,10,31);
      tube(white,0,59,0,14,5);
      for(const [x,y,z] of [[0,12,22],[-13,-11,27],[7,-9,31]])oval(white,x,y,z,8);
    }
  }else if(n==='Arzneimittel'){
    for(const s of pair){
      const x=17*s;
      tube(s===1?red:blue,x,2,0,14,30);
      oval(s===1?red:blue,x,-13,0,28);
      tube(white,x,32,0,14,30);
      oval(white,x,47,0,28);
    }
    g.rotation.z=.41;
  }else if(n==='Hilfsmittel'){
    for(const x of [-17,17]){
      for(const s of pair)rod(steel,[x+s*14,58,0],[x,-6,0],2.7);
      rod(ink,[x-15,58,0],[x+15,58,0],5);
      rod(slate,[x-10,32,0],[x+10,32,0],3);
      tube(steel,x,-14,0,3.8,31);
      tube(navy,x,-29,0,5,8);
    }
  }else{
    pad(white,0,13,0,75,78,35,9);
    pad(navy,0,14,18,67,61,3,5);
    for(const [x,y] of [[-13,18],[17,11],[-5,4]])oval(steel,x,y,21,29,21,3);
    ring(white,0,17,22,22,2);
    for(const x of [-18,0,18])disk(steel,x,-21,20,4,2);
  }
}

function tasting(n,g,{box,pad,tube,disk,oval,ring,rod,curve}){
  if(n==='Barrique'){
    g.rotation.set(.29,-.25,.25);
    for(const s of pair){
      tube(wood,0,15+20*s,0,s===1?35:28,40,s===1?28:35);
      for(const y of [16,36])tube(slate,0,15+s*y,0,y===16?34:31,5);
    }
    tube(honey,0,56,0,27,2);
    for(const z of [-14,0,14])box(wood,0,57,z,2*Math.sqrt(27**2-z**2),1,1);
    disk(brown,0,17,35,6,3);
  }else if(n==='Tafelsilber'){
    for(const x of [-26,0,26]){
      pad(steel,x,-2,0,11,56,8,4);
      pad(white,x,-16,5,4,16,1,1);
    }
    oval(steel,0,43,0,27,44,10);
    pad(steel,30,39,0,16,46,5,4);
    pad(steel,-26,27,0,22,12,6);
    for(const x of [-35,-29,-23,-17])tube(steel,x,46,0,1.9,31,1.2);
  }else if(n==='Platzkarte'){
    for(const s of pair)pad(white,0,11,s*14,94,59,3).rotation.x=-s*.51;
    for(const s of pair)oval(gold,s*32,15,14,9,16,4).rotation.z=s*.48;
    curve(steel,[[-22,10,17],[-14,17,14],[-9,9,18],[1,14,15],[9,9,18],[21,11,17]],1.2);
  }else if(n==='Festtafel'){
    g.rotation.set(.5,-.35,0);
    box(white,0,9,0,97,11,54);
    for(const s of pair)for(const x of [-36,0,36]){
      tube(steel,x,16,s*14,10,3);
      tube(white,x,18,s*14,8,2);
      if(x)box(brown,x,-9,s*18,6,36,6);
    }
    for(const x of [-18,18]){
      tube(gold,x,28,0,3,28);
      tube(white,x,46,0,3,12);
      oval(yellow,x,56,0,4,10,5);
    }
  }else{
    const sweet=['Sorbet','Dessert','Parfait'].includes(n),brandy=n==='Digestif';
    const c=sweet?white:sky;
    tube(c,0,-18,0,25,5,22);
    tube(c,0,-3,0,4,29);
    tube(c,0,19,0,8,24,sweet?35:26);
    if(sweet){
      for(const [x,y,z] of [[-13,35,3],[13,35,4],[0,42,-8]])
        oval(n==='Sorbet'?mint:coral,x,y,z,30);
      rod(steel,[18,33,-7],[36,65,-10],2);
      oval(leaf,-11,53,1,29,11,11).rotation.z=-.42;
    }else{
      tube(brandy?wood:n==='Aperitif'?orange:berry,0,32,0,27,17,26);
      tube(sky,0,49,0,26,17,brandy?19:24);
      ring(white,0,58,0,brandy?19:24).rotation.x=half;
      if(n==='Aperitif'){
        disk(yellow,-20,55,7,17,6);
        disk(orange,-20,55,11,14,2);
      }
    }
  }
}

function art(n,g,{box,pad,tube,disk,oval,ring,rod,curve}){
  if(n==='Palette'){
    oval(wood,0,13,0,99,75,13);
    disk(brown,22,0,6,9,2);
    for(const [x,y,c] of [[-31,0,red],[-24,22,yellow],[-5,36,mint],[20,33,blue],[33,19,white]])
      oval(c,x,y,6,16,16,8);
    rod(honey,[-23,-24,18],[15,39,16],3);
    rod(steel,[15,39,16],[21,48,16],4);
    oval(brown,24,55,16,10,19,10).rotation.z=-.52;
  }else if(n==='Meißel'){
    g.rotation.z=.4;
    tube(wood,0,39,0,13,46,16);
    tube(gold,0,16,0,14,8);
    tube(steel,0,2,0,6,24);
    pad(steel,0,-18,0,24,24,7,2);
    box(white,0,-29,3,24,4,3);
  }else if(n==='Vitrine'||n==='Exponat'){
    g.rotation.set(.23,-.33,0);
    pad(navy,0,-12,0,81,26,55);
    box(sky,0,33,-24,78,67,4);
    for(const x of [-37,37])for(const z of [-24,24])box(gold,x,33,z,4,67,4);
    pad(slate,0,66,0,81,5,56);
    tube(brown,0,6,0,13,13,16);
    oval(wood,0,23,0,39,35,37);
    tube(wood,0,41,0,9,16,11);
    tube(gold,0,49,0,13,4);
    for(const s of pair)ring(wood,s*14,34,0,9,2.4);
  }else if(n==='Marmor'||n==='Sockel'||n==='Inschrift'||n==='Relief'){
    const pedestal=n==='Sockel';
    g.rotation.set(.23,-.38,0);
    pad(paper,0,14,0,pedestal?56:81,pedestal?69:56,43);
    if(pedestal)for(const y of [-20,49])pad(white,0,y,0,77,11,58);
    if(n==='Marmor')for(let i=-1;i<=1;i++)
      curve(steel,[[-38,i*14+16,22],[-10,9+i*14,22],[12,17+i*14,22],[38,6+i*14,22]],.85);
    if(n==='Inschrift')for(let i=0;i<5;i++)box(wood,0,30-8*i,22,51-i*4,2,1);
    if(n==='Relief'){
      ring(white,0,14,22,23,2);
      oval(white,0,18,24,23,29,9);
      oval(white,0,4,24,32,13,9);
    }
  }else if(['Büste','Torso','Skulptur','Bronze','Statuette'].includes(n)){
    const c=n==='Bronze'?0x77734e:paper,full=n==='Statuette'||n==='Skulptur';
    g.rotation.set(.19,-.4,0);
    pad(slate,0,-19,0,58,12,38);
    if(full){
      for(const s of pair)rod(c,[s*10,-14,0],[s*7,16,0],6);
      oval(c,0,30,0,32,42,21);
      for(const s of pair)rod(c,[s*13,42,0],[s*21,14,0],4.7);
    }else{
      tube(c,0,-4,0,18,22,12);
      oval(c,0,13,0,56,38,33);
      oval(c,0,21,0,68,24,32);
    }
    tube(c,0,full?48:32,0,full?6:11,16);
    if(n!=='Torso'){
      const y=full?60:49,s=full ? .6 : 1;
      oval(c,0,y,0,35*s,41*s,36*s);
      oval(c,0,y+8*s,-2*s,37*s,30*s,36*s);
      oval(c,0,y-3*s,17*s,7*s,11*s,9*s);
      for(const t of pair)oval(c,t*17*s,y,0,6*s,12*s,9*s);
    }
  }else{
    const three=n==='Triptychon',blank=n==='Leinwand';
    for(const i of three?[-1,0,1]:[0]){
      const x=34*i,w=three?32:90;
      pad(blank?wood:gold,x,16,0,w,78,10,2);
      box(blank?paper:sky,x,16,6,w-6,70,2);
      if(blank)continue;
      if(n==='Stillleben'){
        box(wood,x,0,8,w-6,31,1);
        oval(red,-11,11,10,27,28,3);
        oval(leaf,10,16,10,22,35,3);
        oval(white,0,-3,11,55,12,3);
      }else if(n==='Selbstporträt'){
        oval(brown,0,24,10,46,54,4);
        oval(honey,0,22,13,33,37,2);
        oval(navy,0,-5,13,64,27,2);
      }else if(n==='Collage'){
        for(const [u,y,c] of [[-14,21,red],[11,4,yellow],[19,30,blue]])
          box(c,u,y,9+u*.06,32,31,1).rotation.z=u*.04;
      }else{
        disk(yellow,x,34,8,three?6:11,2);
        box(pine,x,5,8,w-6,25+i*6,2);
        box(teal,x,-10,9,w-6,12,2);
      }
    }
  }
}

const builders=new Map();
function register(build,words){
  for(const name of words.split(' '))builders.set(name,build);
}
register(shopping,'Warenkorb Netzteil Werbegeschenk Warenprobe Gehäuse Kundenkarte Zeitkarte Aufenthaltstitel Zahlungsmittel Fremdwährung Retoure Frachtgut Gefahrgut');
register(kitchen,'Schneebesen Schneidebrett Nudelholz Backblech Getreide Hülsenfrucht Teig Konserve Fertiggericht Tiefkühlkost Fingerfood Häppchen Amuse-Gueule Terrine Hauptgang');
register(papers,'Wahlurne Erstausgabe Anthologie Katalog Abschlussarbeit Vorlesungsverzeichnis Haushaltsbuch Adressbuch Leserbrief Anschreiben Kündigung Stimmzettel Fragebogen Titelseite Sonderausgabe Aufmacher Kolumne Leitartikel Schlagzeile Dossier Patientenakte Nachlass Anhang Zertifikat Wertpapier Arbeitszeugnis Schiedsspruch Police Abkommen Vollmacht Zulassung Diagramm Kontoauszug Lohnabrechnung Haushaltsplan Steuerbescheid Manuskript Verschreibung Überweisung Petition Vorvertrag Frachtbrief Reisedokument Packungsbeilage');
register(transport,'Kontrollturm Triebwerk Fahrwerk Schwimmweste Sauerstoffmaske Frachtflugzeug Billigflieger Oberleitung Schienennetz Bahnsteigkante Rampe Landebahn Fahrbahnmarkierung Verkehrsinsel Überführung Unterführung Leitplanke Lärmschutzwand Fahrbahn');
register(fieldwork,'Wurzelwerk Mangrove Keimung Deich Rückhaltebecken Bewässerung Tresor Belüftung Sondermüll Wertstoff Gästehaus Ferienwohnung Eigenheim Kreditinstitut Finanzamt Institut Fakultät');
register(medicine,'Injektion Infusion Bluttransfusion Röntgenaufnahme Implantat Gewebeprobe Stichprobe Experiment Arzneimittel Hilfsmittel Ultraschall');
register(tasting,'Barrique Tafelsilber Platzkarte Festtafel Sorbet Dessert Parfait Digestif Aperitif Weinprobe Jahrgang');
register(art,'Palette Meißel Vitrine Exponat Marmor Sockel Inschrift Relief Büste Torso Skulptur Bronze Statuette Triptychon Leinwand Stillleben Selbstporträt Collage Aquarell');

export function makeExpertItem(word){
  const build=builders.get(word.word);
  if(!build)return null;
  const root=new Group(),g=new Group();
  root.name=word.word;
  g.scale.setScalar(.001);
  g.rotation.set(.16,-.19,0);
  root.add(g);
  build(word.word,g,tools(g));
  return root;
}
