import {
  Group, Mesh, MeshStandardMaterial, BoxGeometry, CylinderGeometry, SphereGeometry,
  TorusGeometry, TubeGeometry, CatmullRomCurve3, Vector3, Shape, ExtrudeGeometry,
  Color, BufferAttribute
} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeMarketItem} from './market-items.js';
import {makeTripItem} from './trip-items.js';
import {makeTravelItem} from './travel-items.js';

// Dimensions and centre height in palm millimetres. Angles follow each GLB's
// original axes, preserving the silhouette from the player's point of view.
export const diningFood={
  Fisch:['fish',[35,58,118],[.02,1.34,.27],14,.1],
  Lauch:['leek',[47,139,47],[.16,-.26,-.32],32,.05],
  Pilz:['mushroom',[77,87,80],[.28,.25,.02],15,.1],
  Traube:['grapes',[71,105,66],[.12,.28,-.11],22,.1],
  Kohl:['cabbage',[87,70,88],[.57,.14,.08],12,.18],
  Frühstück:['croissant',[75,48,107],[.51,1.18,.19],11,.13],
  Mittagessen:['plate-dinner',[109,29,109],[.86,.19,.09],13,.18],
  Abendessen:['pan-stew',[103,31,116],[.78,-.13,.05],11,.16],
  Mahlzeit:['plate-sauerkraut',[107,27,107],[.91,.35,.08],12,.18],
  Pausenbrot:['sandwich',[87,57,87],[.43,.57,.09],10,.17],
  Suppe:['bowl-soup',[92,46,99],[.61,-.3,.09],12,.18],
  Pizza:['pizza',[110,16,110],[1,.07,.07],17,.14],
  Hamburger:['burger',[90,76,90],[.24,.39,.09],10,.17],
  Steak:['meat-cooked',[87,15,104],[1.07,-.09,.22],17,.14],
  Bratwurst:['meat-sausage',[45,23,116],[.15,1.18,.39],16,.1],
  Huhn:['turkey',[101,68,88],[.56,-.52,.11],11,.19],
  Rindfleisch:['meat-raw',[83,17,100],[1.08,-.14,.25],11,.13],
  Schweinefleisch:['meat-ribs',[107,16,76],[1,.12,.19],15,.14],
  Braten:['wholer-ham',[55,68,121],[.16,1.13,.38],17,.12],
  Pfeffer:['pepper-mill',[39,127,39],[.11,-.19,-.17],29,.04],
  Senf:['bottle-musterd',[47,121,50],[.12,.07,-.08],25,.05],
  Soße:['bottle-ketchup',[47,121,50],[.12,-.2,.01],25,.05],
  Gewürz:['shaker-salt',[51,102,51],[.23,.27,-.11],23,.07],
  Messer:['cooking-knife',[134,10,26],[1.27,.1,.76],21,.04],
  Schale:['bowl',[93,46,98],[.57,.23,.09],11,.2],
  Brett:['cutting-board-japanese',[72,12,116],[1.02,-.16,.33],18,.11],
  Tee:['cup-tea',[74,66,95],[.42,1.13,.06],13,.12],
  Wein:['glass-wine',[52,106,49],[.26,.14,-.06],25,.05],
  Rotwein:['wine-red',[39,134,37],[.14,.13,-.11],32,.05],
  Weißwein:['wine-white',[41,132,39],[.15,-.14,.04],32,.05],
  Keks:['cookie',[87,21,79],[1.13,.21,.23],13,.1],
  Nachtisch:['sundae',[46,125,49],[.24,.15,-.02],28,.05],
  Pudding:['pudding',[89,65,87],[.51,.24,.14],12,.13],
  Obstkuchen:['pie',[106,19,106],[.81,.22,.07],10,.15],
  Büchse:['can',[74,78,74],[.36,.21,.04],13,.1],
  Nachspeise:['pancakes',[95,56,95],[.57,.08,.2],11,.19],
};

// For original miniatures, colours are baked into a single geometry. No
// article, hint text or extra label is applied to an object's surface.
const white=0xfffaeb, cream=0xf5dfaa, tan=0xc49256, oak=0x87512c, dark=0x25303a;
const steel=0x9ca7a9, navy=0x264561, blue=0x2979bd, sky=0x88cada, teal=0x22867d;
const green=0x519048, yellow=0xf5c54c, orange=0xf29434, red=0xd04236, rose=0xe88e92;
const sides=[-1,1], half=Math.PI/2;
function kit(){
  const shapes=[];
  function put(color,geometry,x,y,z,rx=0,ry=0,rz=0){
    const geo=geometry.index?geometry.toNonIndexed():geometry;
    geo.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
    geo.deleteAttribute('uv');
    const rgb=new Color(color),colors=new Float32Array(geo.attributes.position.count*3);
    for(let i=0;i<colors.length;i+=3)rgb.toArray(colors,i);
    geo.setAttribute('color',new BufferAttribute(colors,3));
    shapes.push(geo);
  }
  const box=(c,x,y,z,w,h,d,...angles)=>put(c,new BoxGeometry(w,h,d),x,y,z,...angles);
  const cyl=(c,x,y,z,r,h,top=r,...angles)=>put(c,new CylinderGeometry(top,r,h,16),x,y,z,...angles);
  const oval=(c,x,y,z,w,h=w,d=w,...angles)=>put(c,new SphereGeometry(1,12,8).scale(w/2,h/2,d/2),x,y,z,...angles);
  const disk=(c,x,y,z,r,h=2)=>cyl(c,x,y,z,r,h,r,half);
  const ring=(c,x,y,z,r,t,...angles)=>put(c,new TorusGeometry(r,t,6,24),x,y,z,...angles);
  function stroke(c,r,...points){
    const curve=new CatmullRomCurve3(points.map(p=>new Vector3(...p)));
    put(c,new TubeGeometry(curve,Math.max(3,3*points.length),r,6),0,0,0);
  }
  function cut(c,d,z,...points){
    const shape=new Shape();
    for(const [i,[x,y]] of points.entries())i?shape.lineTo(x,y):shape.moveTo(x,y);
    shape.closePath();
    put(c,new ExtrudeGeometry(shape,{depth:d,bevelEnabled:false}),0,0,z-d/2);
  }
  function item(name,rx=.19,ry=-.26){
    const root=new Group();
    root.name=name;
    const model=new Mesh(mergeGeometries(shapes),new MeshStandardMaterial({
      vertexColors:true,roughness:.7,flatShading:true
    }));
    model.scale.setScalar(.001);
    model.rotation.set(rx,ry,.09);
    root.add(model);
    return root;
  }
  return {box,cyl,oval,disk,ring,stroke,cut,item};
}

function storefront(name,{box,cyl,oval,disk,ring,stroke,item}){
  const plaza=name==='Einkaufszentrum'||name==='Kaufhaus';
  const booth=['Flohmarkt','Kiosk','Markt','Imbiss'].includes(name);
  const pizza=name==='Pizzeria',coffee=name==='Café';
  const trim=pizza?green:coffee?oak:plaza?navy:name==='Kiosk'?blue:red;
  box(steel,0,-23,0,99,7,69);
  if(plaza){
    box(cream,0,11,-4,88,64,50);
    for(let j=0;j<3;j++){
      box(j%2?sky:blue,0,-9+22*j,22,83,17,3);
      box(navy,0,22*j,23,92,4,8);
      for(let x=-32;x<40;x+=16)box(steel,x,-8+22*j,24,2,17,3);
    }
    box(blue,0,-3,27,34,32,8);box(sky,0,-5,32,26,27,2);
    box(white,0,-5,33,2,27,2);box(trim,0,49,-2,93,7,55);
    if(name==='Einkaufszentrum'){
      box(steel,-31,9,-14,36,81,39);
      for(const y of [10,23,36,49,62])box(sky,-31,y,6,31,9,3);
    }
    return item(name,.18,-.46);
  }
  if(booth){
    for(const x of [-38,38])box(oak,x,11,0,5,66,6);
    box(tan,0,-8,0,86,26,47);box(cream,0,6,0,90,4,51);
    for(const x of [-28,0,28]){
      box(oak,x,12,0,26,9,40);
      if(name==='Kiosk'){
        box(x?sky:white,x,18,4,21,30,7,-.3);
        box(red,x,26,5,19,5,4,-.3);
      }else if(name==='Flohmarkt'){
        cyl(x?steel:blue,x,23,2,9,21,7);ring(yellow, x,32,0,6,1.8);
      }else{
        for(let i=0;i<4;i++)oval(name==='Imbiss'?tan:x===0?red:x<0?green:orange,x+i%2*11-6,19,Math.floor(i/2)*15-6,13);
      }
    }
  }else{
    box(cream,0,6,-3,87,56,47);
    box(navy,-24,0,22,25,42,5);box(sky,-24,7,25,19,21,2);
    box(sky,14,4,22,42,31,4);box(oak,14,-10,25,45,5,5);
    box(cream,0,41,0,90,16,45);
    if(pizza||coffee||name==='Restaurant'||name==='Lokal'){
      disk(trim,5,50,24,20,4);
      if(pizza){
        disk(yellow,5,50,27,15);
        for(const [x,y] of [[0,56],[11,53],[3,44]])disk(red,x,y,29,4);
      }else if(coffee){
        ring(white,13,51,28,5,2);box(white,4,50,28,17,13,2);
        box(white,4,41,28,22,2,2);
      }else{
        disk(white,5,50,27,9);box(white,-8,50,27,2,22,2);box(white,18,50,27,2,22,2);
      }
    }else if(name==='Bäckerei'){
      oval(tan,0,46,24,56,19,13,0,0,.2);
      for(let i=-1;i<=1;i++)box(cream,i*12,46+i*3,30,3,14,2,0,0,-.4);
    }else if(name==='Metzgerei'){
      stroke(red,5,[-19,51,23],[-12,39,23],[6,40,23],[15,52,23]);
    }
  }
  for(let i=-4;i<=4;i++){
    box(i%2?white:trim,i*10,booth?45:33,booth?0:24,10,5,booth?59:25,.27);
    box(i%2?white:trim,i*10,booth?34:27,booth?27:36,10,8,4);
  }
  return item(name);
}
function terrace(name,{box,cyl,oval,stroke,item}){
  box(0x9da169,0,-21,0,99,8,72);
  for(const z of [-19,19]){
    box(tan,0,-6,z,78,5,13);
    for(const x of [-28,28])box(oak,x,-13,z,6,14,8);
  }
  box(oak,0,-2,0,13,31,11);box(tan,0,11,0,84,5,21);
  cyl(steel,0,35,0,2,52);
  cyl(name==='Biergarten'?blue:red,0,55,0,46,23,4);
  cyl(cream,0,44,0,46,5);
  for(const x of [-29,24]){
    cyl(name==='Biergarten'?yellow:sky,x,22,0,6,17);
    cyl(white,x,30,0,6,3);
  }
  if(name==='Innenhof')for(const s of sides){
    cyl(oak,s*44,6,-27,3,44);oval(green,s*44,35,-27,29,39,27);
  }
  return item(name,.31,-.42);
}

function apparel(name,{box,cyl,oval,disk,ring,stroke,cut,item}){
  switch(name){
    case 'Anzug':
      cut(navy,27,0,[-38,-23],[-40,47],[-14,61],[14,61],[40,47],[38,-23]);
      cut(white,2,14,[-17,59],[17,59],[0,4]);
      cut(red,2,16,[-5,58],[5,58],[2,51],[5,24],[0,18],[-5,24],[-2,51]);
      for(const s of sides){
        box(dark,29*s,10,13,3,59,3);
        box(blue,13*s,34,15,8,47,3,0,0,-s*.44);
      }
      for(const y of [6,-6])disk(yellow,0,y,16,2);
      break;
    case 'Rock':
      cyl(red,0,12,0,48,74,26);
      cyl(navy,0,49,0,27,9,25);
      for(let i=-2;i<=2;i++)stroke(rose,2,[10*i,44,Math.sqrt(26*26-i*i*100)],
        [17*i,-24,Math.sqrt(48*48-i*i*289)]);
      break;
    case 'Stiefel':
      cut(oak,34,0,[-37,-21],[48,-21],[47,-8],[13,9],[15,60],[-38,60]);
      box(dark,6,-22,0,88,8,37);box(tan,-11,53,0,59,14,38);
      box(dark,-12,6,18,51,8,3);box(yellow,3,6,21,12,11,3);
      break;
    case 'Gürtel':
      cyl(oak,0,9,0,43,33);cyl(cream,0,26,0,36,2);
      for(const s of sides){
        box(yellow,s*19,11,42,5,31,6);
        box(yellow,0,11+s*15,42,43,5,6);
      }
      box(yellow,8,11,45,23,3,3);
      return item(name,.41,-.09);
    case 'Baumwolle':
      stroke(oak,3,[4,-25,0],[-7,12,0],[11,40,0]);
      for(const s of sides)oval(green,s*21,5,2,23,44,9,0,0,-s*.68);
      for(const [x,y] of [[-21,35],[0,47],[23,33],[0,27]])oval(white,x,y,0,41);
      break;
    case 'Umkleidekabine':
      for(const s of sides)box(steel,s*34,17,-1,6,89,51);
      box(navy,0,-25,-1,73,4,51);box(navy,0,58,-1,74,8,51);
      for(let i=-3;i<=3;i++)cyl(i%2?rose:red,8*i,21,22,6,73);
      break;
    case 'Farbe':case 'Stoff':case 'Kleidung':
      for(let i=-2;i<=2;i++)box([red,orange,yellow,green,blue][i+2],i*8,18,i*4,
        name==='Farbe'?22:53,86,4,0,0,-i*.34);
      disk(steel,0,-15,11,5);
      break;
    case 'Ring':
      ring(yellow,0,11,0,31,6);
      cyl(0x72c9de,0,48,0,5,19,18);cyl(sky,0,61,0,18,7,11);
      break;
    case 'Kette':
      for(let i=0;i<26;i++){
        const a=i*Math.PI/13;
        oval(cream,39*Math.cos(a),24+43*Math.sin(a),0,10);
      }
      disk(yellow,0,-13,4,14,7);disk(blue,0,-13,8,9);
      break;
    case 'Brille':
      for(const s of sides){
        ring(oak,25*s,17,7,22,3.8);disk(sky,25*s,17,7,21);
        stroke(oak,2.4,[47*s,21,7],[45*s,23,-34],[37*s,12,-44]);
      }
      box(oak,0,21,7,11,5,5);break;
    case 'Lippenstift':case 'Kosmetik':
      cyl(navy,0,-2,0,18,50);cyl(yellow,0,23,0,19,7);
      cyl(steel,0,34,0,15,18);cyl(red,0,54,0,12,33);oval(red,0,70,0,24,13,24);
      if(name==='Kosmetik'){disk(rose,-21,6,24,25,9);disk(tan,-21,6,30,20,3);}
      break;
    case 'Taschentuch':case 'Serviette':
      cut(white,15,0,[-34,-21],[36,-21],[36,55],[-34,55]);
      cut(name==='Serviette'?red:sky,3,8,[-34,-21],[36,-21],[36,55]);
      break;
  }
  return item(name);
}

function appliances(name,{box,cyl,oval,disk,ring,stroke,item}){
  if(name==='Batterie'){
    cyl(dark,0,15,0,28,86);cyl(orange,0,52,0,28,19);
    cyl(steel,0,64,0,12,6);cyl(steel,0,-27,0,28,4);
    box(white,0,24,28,23,5,2);box(white,0,24,28,5,23,2);
  }else if(name==='Glühbirne'){
    cyl(steel,0,-7,0,21,34,23);
    for(let i=0;i<4;i++)cyl(dark,0,-19+i*7,0,23,3);
    cyl(cream,0,17,0,21,24,31);oval(0xffdf77,0,43,0,76,71,76);
  }else if(name==='Fernseher'||name==='Gerät'){
    box(dark,0,20,0,107,67,16);box(navy,0,20,9,97,57,3);
    for(let i=-2;i<=2;i++)box([sky,green,yellow,red,blue][i+2],18*i,25,11,18,42,1);
    box(steel,0,-18,0,11,16,10);box(dark,0,-26,0,55,6,32);
    disk(red,45,-10,10,2);
  }else if(name==='Kaffeemaschine'){
    box(dark,0,21,-15,66,80,32);
    box(steel,0,51,2,70,30,61);
    disk(red,-22,54,34,5);box(navy,8,54,34,29,9,2);
    cyl(steel,0,30,15,9,16);box(steel,0,-17,0,70,11,70);
    cyl(white,0,0,16,15,25,18);cyl(oak,0,13,16,16,2);
    ring(white,17,0,16,9,3);
  }else if(name==='Wasserkocher'||name==='Kanne'){
    const c=name==='Kanne'?teal:steel;
    cyl(c,0,10,0,34,65,25);
    ring(dark,31,17,0,22,6);
    stroke(c,10,[-24,4,0],[-41,14,0],[-52,36,0]);
    cyl(dark,0,42,0,27,6);cyl(dark,0,49,0,7,9);
    if(name==='Wasserkocher'){cyl(dark,0,-22,0,36,9);box(sky,0,11,31,11,30,3,.14);}
  }else{
    box(steel,0,19,0,75,90,54);
    box(white,0,10,28,71,66,4);box(navy,0,53,28,71,15,4);
    for(let x=0;x<=2;x++)disk(x?white:red,25-14*x,54,31,4);
    if(name==='Spülmaschine')box(steel,0,35,32,49,6,6);
    else{disk(dark,0,9,32,27,6);disk(sky,0,9,36,19,3);}
  }
  return item(name);
}

function groceries(name,{box,cyl,oval,disk,ring,stroke,item}){
  switch(name){
    case 'Butter':case 'Margarine':
      box(steel,0,0,0,96,10,61);
      box(0xffdf74,0,21,0,78,32,51);
      for(const s of sides)box(s<0?white:blue,38*s,12,2,18,9,52,0,0,s*.65);
      return item(name,.55,-.47);
    case 'Aprikose':case 'Pflaume':
      oval(name==='Aprikose'?orange:0x684480,0,11,0,73,name==='Aprikose'?75:88,72);
      stroke(oak,3,[0,41,0],[1,54,0],[7,62,0]);
      oval(green,13,56,0,33,13,13,0,0,.37);
      break;
    case 'Nudel':
      cyl(white,0,-3,0,26,34,47);
      for(let i=0;i<7;i++)ring(i%2?yellow:cream,0,13+2*i,0,37-3*i,4,half,.13*i);
      stroke(yellow,3,[-14,24,10],[4,21,15],[11,35,5],[14,52,0],[29,55,1]);
      return item(name,.51,-.14);
    case 'Bier':
      ring(steel,32,20,0,22,6);
      cyl(steel,0,14,0,30,82);cyl(0xe69725,0,17,0,31,67);
      for(let i=-1;i<=1;i++)box(0xffc350,i*16,18,i?26:31,5,55,3);
      for(let i=-1;i<=1;i++)oval(white,20*i,55,1,29,26,54);
      break;
    case 'Essig':
      cyl(0x743821,0,5,0,23,65);cyl(oak,0,46,0,23,18,10);
      cyl(oak,0,61,0,10,16);cyl(red,0,73,0,12,10);
      cyl(cream,0,12,0,24,33);
      for(const x of [-7,6])disk(0x802557,x,13,24,7);
      disk(0x802557,0,5,24,6);oval(green,4,22,25,15,6,4,0,0,.5);break;
    case 'Schnitzel':
      cyl(white,0,0,0,41,9,55);
      oval(orange,-5,9,1,83,16,67);
      for(let i=0;i<13;i++)oval(tan,29*Math.sin(i*1.21),15,21*Math.cos(i*.91),6,4,6);
      oval(yellow,30,17,21,26,17,16);return item(name,.87,-.25);
    case 'Grill':
      for(const s of sides)box(dark,s*24,-6,0,6,47,6,0,0,s*.31);
      cyl(red,0,19,0,22,31,49);
      cyl(dark,0,35,0,49,3);
      for(let i=-4;i<=4;i++)box(steel,i*10,38,0,3,3,Math.sqrt(47*47-100*i*i)*2);
      for(let i=-1;i<=1;i++)oval(oak,i*16,44,0,12,12,58);
      return item(name,.41,-.22);
    case 'Besteck':
      for(const s of sides)box(steel,14*s,12,0,7,85,6);
      box(steel,-14,43,0,27,11,6);
      for(let i=-1;i<=1;i++)box(steel,-14+i*10,57,0,5,23,5);
      oval(steel,14,49,0,29,44,12);
      break;
    case 'Schachtel':
      box(cream,0,8,0,82,57,59);box(blue,0,39,0,87,13,64);
      box(orange,0,11,30,21,63,4);box(orange,0,46,0,21,3,65);break;
    case 'Korb':case 'Picknick':case 'Nahrungsmittel':
      for(const s of sides)stroke(oak,3,[-34,15,15*s],[-30,55,13*s],[0,71,12*s],[31,55,13*s],[34,15,15*s]);
      for(let i=0;i<7;i++)box(i%2?tan:oak,0,i*7-20,0,69+i*4,7,40+i*3);
      for(const s of sides)for(let i=-3;i<=3;i++)box(tan,12*i,0,s*25,4,49,4,s*.21);
      if(name!=='Korb'){
        oval(red,-18,31,9,36);oval(green,14,30,9,37);
        oval(tan,20,41,-9,24,68,22,0,0,-.55);
        box(cream,0,8,32,25,38,5);
        for(let i=-1;i<=1;i++)box(red,0,10*i+8,35,25,4,1);
      }
      break;
    case 'Tischdecke':
      box(cream,0,24,0,90,6,69);
      for(const s of sides){
        box(white,44*s,0,0,5,49,68);
        box(white,0,0,s*34,91,49,4);
      }
      for(let i=-3;i<=3;i++){
        box(red,i*13,28,0,5,1,71);
        box(red,i*13,0,37,5,49,1);
        box(red,0,i*7,38,89,3,1);
      }
      return item(name,.43,-.44);
  }
  return item(name);
}

const alias={
  Schirm:[makeTripItem,'Regenschirm'],Portemonnaie:[makeTravelItem,'Geldbörse'],
  Haarbürste:[makeTravelItem,'Bürste'],Anleitung:[makeTravelItem,'Buch'],
  Zettel:[makeMarketItem,'Einkaufsliste'],Kassenbon:[makeMarketItem,'Rechnung'],
  Cent:[makeMarketItem,'Münze'],Taschengeld:[makeMarketItem,'Kleingeld'],
  Bargeld:[makeMarketItem,'Geld'],Karte:[makeMarketItem,'Kreditkarte'],
  Trinkgeld:[makeMarketItem,'Wechselgeld'],Bestellung:[makeMarketItem,'Einkaufsliste'],
  Bohne:[makeMarketItem,'Erbse'],Konfitüre:[makeMarketItem,'Marmelade'],
  Essen:[makeTravelItem,'Gericht'],Portion:[makeTravelItem,'Beilage'],
  Öffnungszeit:[makeTravelItem,'Uhr']
};
const builders=new Map();
function use(build,nouns){
  for(const name of nouns.split(' '))builders.set(name,build);
}
use(storefront,'Einkaufszentrum Markt Kaufhaus Laden Bäckerei Metzgerei Kiosk Flohmarkt Restaurant Lokal Café Imbiss Pizzeria');
use(terrace,'Biergarten Terrasse Innenhof');
use(apparel,'Anzug Rock Stiefel Gürtel Baumwolle Umkleidekabine Farbe Stoff Kleidung Ring Kette Brille Lippenstift Kosmetik Taschentuch Serviette');
use(appliances,'Batterie Glühbirne Fernseher Gerät Kaffeemaschine Wasserkocher Kanne Spülmaschine Maschine');
use(groceries,'Butter Margarine Aprikose Pflaume Nudel Bier Essig Schnitzel Grill Besteck Schachtel Korb Picknick Nahrungsmittel Tischdecke');

export function makeDiningItem({word}){
  const reuse=alias[word];
  if(reuse){
    const [create,source]=reuse;
    const root=create({word:source});
    if(root)root.name=word;
    return root;
  }
  const build=builders.get(word);
  return build?build(word,kit()):null;
}
