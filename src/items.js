import {Box3,Group,Vector3,Mesh,MeshStandardMaterial,Shape,ShapeGeometry} from 'three';
import {makeBag,makeCheckout,makeJuice,makeWordCard} from './special-items.js';
import {makeTravelItem} from './travel-items.js';
import {makeStudyItem} from './study-items.js';
import {makeTripItem} from './trip-items.js';
import {makeMarketItem} from './market-items.js';
import {diningFood,makeDiningItem} from './dining-items.js';
import {makeCityItem} from './city-items.js';
import {makeNextItem} from './next-items.js';
import {makeExpertItem} from './expert-items.js';

// Local sizes and offsets in the palm coordinate system, in millimetres.
// Each model rotates about the grip while in the hand and during the throw.
const food={
  lemon:['lemon',[80,72,70],[.26,-.38,.26],7,.085],
  orange:['orange',[76,76,76],[.5,.4,-.17],7,.08],
  chocolate:['chocolate-wrapper',[55,20,110],[1.28,-.04,.23],18,.08],
  salad:['salad',[98,65,84],[.53,-.13,0],14,.17],
  bottle:['soda-bottle',[50,125,50],[.15,-.3,-.17],27,.05],
  water:['soda-glass',[55,92,55],[.23,-.25,-.1],20,.06],
  glass:['glass',[65,83,65],[.38,-.3,-.1],16,.1],
  cake:['cake',[98,61,83],[.4,.15,-.09],11,.16],
  coffee:['cup-coffee',[88,74,60],[.42,.3,-.09],14,.09],
  torte:['cake-birthday',[93,83,89],[.24,.39,.02],19,.16],
  fork:['utensil-fork',[30,10,135],[1.39,-.06,.12],26,.03],
  spoon:['utensil-spoon',[33,9,130],[1.36,-.09,.12],26,.03],
  plate:['plate',[112,17,112],[.87,-.08,.12],10,.12],
  pot:['pot-lid',[114,68,82],[.28,.13,-.04],13,.18],
  drink:['soda-can',[57,104,57],[.12,.04,-.11],19,.05],
  cup:['mug',[90,76,68],[.34,.32,-.06],17,.11],
  apple:  ['apple',     [76, 80,72], [ .25,-.28,-.09],  9,.08],
  tomato: ['tomato',    [79, 68,72], [ .45, .26, .05],  5,.08],
  bread:  ['loaf',      [110,69,60], [ .32, .43, .22], 14,.23],
  roll:   ['loaf-round',[82, 61,66], [ .59,-.34, .09],  7,.11],
  milk:   ['carton',    [53,114,52], [ .12,-.27,-.08], 25,.06],
  cheese: ['cheese-cut',[83, 40,68], [ .93,-.21, .08], 10,.16],
  egg:    ['egg',       [61, 85,61], [ .13,-.09,-.13], 11,.02],
};
const custom={bag:[makeBag,.22],checkout:[makeCheckout,.19],juice:[makeJuice,.05]};

// These Kenney meshes have different native axes (the banana runs along Z).
// Keying by noun keeps the pose stable when a lesson is reordered.
const produce={
  Banane:['banana',[30,44,130],[.23,1.31,.45],18,.08],
  Birne:['pear',[68,94,68],[.14,.2,-.08],16,.06],
  Erdbeere:['strawberry',[64,88,64],[.25,.25,-.08],14,.07],
  Kirsche:['cherries',[41,94,81],[.22,1.41,.03],19,.08],
  Kürbis:['pumpkin-basic',[102,76,92],[.42,.22,.07],12,.22],
  Karotte:['carrot',[60,136,60],[.17,-.16,-.28],30,.04],
  Brokkoli:['broccoli',[90,104,89],[.24,.4,.06],20,.11],
  Radieschen:['radish',[61,106,61],[.23,-.32,-.13],21,.07],
  Müsli:['bowl-cereal',[96,77,114],[.47,.64,.04],12,.2],
  Honig:['honey',[77,76,77],[.18,.16,.07],11,.1],
  Wurst:['sausage',[125,39,45],[.22,.14,.5],17,.06],
  Schinken:['whole-ham',[75,83,115],[.3,1.14,.25],12,.17],
  Sahne:['whipped-cream',[84,58,87],[.26,.41,.13],9,.15],
  Öl:['bottle-oil',[37,140,37],[.14,-.27,-.11],35,.04],
  Fleisch:['meat-raw',[83,17,100],[1.08,-.14,.25],11,.13],
  Limonade:['soda',[58,98,58],[.18,.29,.12],19,.08],
  Dose:['soda-can',[57,104,57],[.12,.04,-.11],19,.05],
  Trinkwasser:['soda-glass',[55,92,55],[.23,-.25,-.1],20,.06],
  Früchtetee:['cup-tea',[74,66,95],[.42,1.13,.06],13,.12],
};

function groceries(model,[,dimensions,angles,rise],id){
  const bounds=new Box3().setFromObject(model);
  const center=bounds.getCenter(new Vector3());
  const size=bounds.getSize(new Vector3());
  model.position.sub(center);
  const pivot=new Group();
  pivot.add(model);
  pivot.scale.set(dimensions[0]*.001/size.x,dimensions[1]*.001/size.y,dimensions[2]*.001/size.z);
  const holder=new Group();
  holder.add(pivot);
  holder.position.y=rise*.001;
  holder.rotation.set(...angles);
  if(id==='milk'){
    // Milk droplet on the front of the carton, above the fingers.
    const shape=new Shape();
    shape.moveTo(0,.039);
    shape.bezierCurveTo(-.002,.033,-.012,.025,-.012,.019);
    shape.bezierCurveTo(-.012,.003,.012,.003,.012,.019);
    shape.bezierCurveTo(.012,.025,.002,.033,0,.039);
    const logo=new Mesh(new ShapeGeometry(shape),new MeshStandardMaterial({color:0x2883bd}));
    logo.position.z=.0267;
    holder.add(logo);
  }
  return holder;
}

export async function makeItems(load){
  const props=document.getElementById('props');
  props.remove();
  const catalog=props.dataset.src?await (await fetch(props.dataset.src)).json():JSON.parse(props.textContent);
  const group=new Group(),models=new Map();
  const names=new Set([...Object.values(food),...Object.values(produce),...Object.values(diningFood)].map(([name])=>name));
  await Promise.all([...names].map(async name=>{
    if(!catalog[name])return;
    try{models.set(name,await load(catalog[name]))}
    catch(error){console.warn('Missing item',name,error)}
  }));
  // Only instantiate the prop in the player's hand. Free transient card
  // textures when it changes, keeping shared GLB models and materials alive.
  let current=null,remove;
  return {group,select(word){
    if(current===word)return;
    current=word;
    remove?.();
    const spec=food[word.id]||produce[word.word]||diningFood[word.word];
    let mesh,grip=.15,reusable=false;
    if(spec&&models.has(spec[0])){
      const model=models.get(spec[0]);
      mesh=groceries(model.clone(),spec,word.id);
      reusable=true;
      grip=spec[4];
    }else if(custom[word.id]){
      const [build,opening]=custom[word.id];
      mesh=build();
      grip=opening;
    }else{
      mesh=makeTravelItem(word)||makeStudyItem(word)||makeTripItem(word)
        ||makeMarketItem(word)||makeCityItem(word)||makeDiningItem(word)
        ||makeNextItem(word)||makeExpertItem(word)||makeWordCard(word);
    }
    const holder=new Group();
    holder.name=word.id;
    holder.rotation.z=-.159;
    holder.add(mesh);
    group.add(holder);
    remove=()=>{
      group.remove(holder);
      holder.traverse(n=>{
        if(!n.isMesh||reusable&&n.parent!==mesh)return;
        n.geometry.dispose();
        for(const m of [n.material].flat()){m.map?.dispose();m.dispose()}
      });
    };
    return grip;
  }};
}
