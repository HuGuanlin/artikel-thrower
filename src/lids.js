// Bin geometry is registered to the photograph's 1000 x 666 design space.
// The hinge is at the back edge. The lip is the near clipping edge.
export const bins=[
  {x:211,half:140,hinge:149,lip:187,skew:2,foot:605,tab:-.37,
   paint:['#11160d','#272d17','#363f20','#49542a','#69733c'],
   shell:[[70,169],[95,143],[139,144],[157,133],[286,140],[296,150],[328,152],[351,177],[351,199],[337,207],[82,206],[70,197]]},
  {x:486,half:138,hinge:160,lip:197,skew:1,foot:600,tab:-.24,
   paint:['#420f08','#712216','#982619','#c93920','#ed6740'],
   shell:[[351,177],[379,158],[415,155],[426,150],[440,150],[448,137],[470,137],[465,150],[540,152],[556,160],[600,161],[624,183],[624,202],[606,215],[359,213],[348,204]]},
  {x:750,half:136,hinge:164,lip:200,skew:1.5,foot:596,tab:-.46,
   paint:['#432709','#774608','#a86b0c','#dc9212','#ffbe38'],
   shell:[[620,175],[651,161],[685,157],[697,142],[720,142],[714,154],[797,155],[821,164],[860,164],[886,185],[886,207],[867,218],[626,215],[610,203],[624,199],[624,184]]}
];
const clamp=x=>Math.min(1,Math.max(0,x));
const sweep=(t,start,end)=>{
  const u=clamp((t-start)/(end-start));
  return u*u*(3-2*u);
};
function path(g,points){
  g.beginPath();
  g.moveTo(...points[0]);
  for(let i=1;i<points.length;i++)g.lineTo(...points[i]);
  g.closePath();
}
function polygon(g,color,points){
  path(g,points);
  g.fillStyle=color;
  g.fill();
}
function outline(g,color,points,weight){
  path(g,points);
  g.strokeStyle=color;
  g.lineWidth=weight;
  g.stroke();
}
const bevel=[[-.84,0],[.84,0],[1,.105],[1,.89],[.86,1],[-.86,1],[-1,.89],[-1,.105]];

function lid(g,b,angle){
  const colors=b.paint;
  const c=Math.cos(angle),s=Math.sin(angle),depth=151;
  function project(x,u,h){
    const z=u*c-h*s/depth;
    const scale=1/(1+.115*(1-z));
    const up=u*depth*s+h*c;
    return [b.x+x*b.half*scale,b.hinge+((b.lip-b.hinge)*z-up*.968+x*b.skew)*scale];
  }
  const rim=(size,h)=>bevel.map(([x,z])=>project(x*size,.5+(z-.5)*size,h));
  const bottom=rim(1,0),top=rim(.985,16),deck=rim(.91,21);
  // The thumb grip and upper facet disappear behind the plate as it pivots.
  const tab=b.tab;
  polygon(g,colors[1],[project(tab,.16,18),project(tab+.18,.16,18),project(tab+.2,.09,32),project(tab+.04,.09,32)]);
  polygon(g,colors[3],top);
  polygon(g,colors[4],deck);
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    if(i>1&&i<7)polygon(g,colors[i===4?3:2],[bottom[i],bottom[j],top[j],top[i]]);
  }
  if(angle<.27)return;
  // Raised underside border, two nested recesses, and tapered reinforcing ribs.
  polygon(g,colors[1],bottom);
  outline(g,colors[3],rim(.982,0),2.3);
  polygon(g,colors[0],rim(.925,0));
  polygon(g,colors[1],rim(.875,2));
  outline(g,colors[2],rim(.867,3),2);
  for(const x of [-.61,-.22,.22,.61]){
    polygon(g,colors[0],[project(x-.033,.095,2),project(x+.038,.095,2),project(x+.02,.90,2),project(x-.012,.90,2)]);
    polygon(g,colors[2],[project(x-.022,.095,2),project(x-.004,.095,2),project(x+.006,.90,2),project(x-.013,.90,2)]);
  }
  const shade=g.createLinearGradient(0,b.hinge-126,0,b.hinge+5);
  shade.addColorStop(0,'rgba(255,230,167,.09)');
  shade.addColorStop(.5,'rgba(0,0,0,.03)');
  shade.addColorStop(1,'rgba(0,0,0,.53)');
  polygon(g,shade,bottom);
}

function mouth(g,b){
  const {paint:c,lip:y,hinge:h,x,half:w}=b;
  // The inner walls remain visible between the dark throat and the front rim.
  const shape=(inset,offset=0)=>bevel.map(([px,u])=>[
    x+px*(w-inset)*(.87+.13*u),
    h+(y-h)*u+px*b.skew+offset+inset*.19*(1-2*u)
  ]);
  polygon(g,c[1],shape(0,14));
  polygon(g,c[3],shape(0));
  polygon(g,c[0],shape(8));
  polygon(g,'#0c0b09',shape(13,3));
  const opening=g.createLinearGradient(0,h,0,y);
  opening.addColorStop(0,'rgba(0,0,0,.12)');
  opening.addColorStop(1,'rgba(0,0,0,.98)');
  polygon(g,opening,shape(12));
  for(let i=2;i<=5;i++){
    const head=shape(0),base=shape(0,13);
    polygon(g,c[i===4?3:2],[head[i],head[i+1],base[i+1],base[i]]);
  }
  const line=shape(1);
  polygon(g,c[4],[line[4],line[5],[line[5][0],line[5][1]+1.65],[line[4][0],line[4][1]+1.65]]);
}

function sparks(combo){
  const tier=combo>=10?3:combo>=5?2:combo>=3?1:0;
  const count=[12,21,30,44][tier];
  const stars=[1,3,5,10][tier];
  const inks=['#ffcf49','#b7ff82','#f8f2d5','#77ffbe','#fff08a'];
  return Array.from({length:count},(_,i)=>{
    const star=i<stars;
    const spread=star?(i+.5)/stars:Math.random();
    return {
      star,color:star?'#ffde66':inks[i%inks.length],
      dx:(spread-.5)*(star?107:165),vx:(spread-.5)*(390+tier*54),
      vy:(star?480:294)+Math.random()*152+tier*33,
      size:star?10+3*Math.random():3+Math.random()*3,
      delay:i===0?0:Math.random()*.024,
      angle:Math.random()*6.28,turn:(Math.random()-.5)*(star?15:55),
      life:(tier===3 ? .198 : .174)+Math.random()*.014
    };
  });
}
function spray(g,b,pieces,t){
  for(const p of pieces){
    const u=t-p.delay;
    if(u<0||u>=p.life)continue;
    const spread=u*2.67;
    const x=b.x+p.dx+p.vx*spread;
    const y=b.lip-12-p.vy*spread+945*spread*spread;
    if(y>219)continue;
    g.save();
    g.translate(x,y);
    g.rotate((p.star?0:p.angle)+p.turn*u);
    g.globalAlpha=(1-sweep(u,p.life*.65,p.life))*(1-sweep(y,196,219));
    const size=p.size*(.4+.6*sweep(u,0,.026));
    if(p.star){
      const points=Array.from({length:10},(_,i)=>{
        const a=i*Math.PI/5-Math.PI/2,r=size*(i%2?.46:1);
        return [r*Math.cos(a),r*Math.sin(a)];
      });
      outline(g,'#78400b',points,2.1);
      polygon(g,p.color,points);
      polygon(g,'#fff9c6',[[0,0],points[8],points[9],points[0]]);
    }else{
      g.scale(.22+.78*Math.abs(Math.cos(p.angle+spread*17)),1);
      g.fillStyle=p.color;
      g.fillRect(-size*.59,-size,size*1.18,size*2);
    }
    g.restore();
  }
}

// Draw a copy of only the moving silhouette. The original photograph stays
// in the DOM and is untouched when the overlay is cleared.
function portion(g,img,points){
  if(!img?.naturalWidth)return;
  g.save();
  path(g,points);
  g.clip();
  g.drawImage(img,0,0,1000,666);
  g.restore();
}
function layer(field,className,designHeight){
  const node=document.createElement('canvas');
  node.className=className;
  node.setAttribute('aria-hidden','true');
  const ratio=Math.min(1.6,Math.max(1,window.devicePixelRatio||1));
  node.width=Math.round(1000*ratio);
  node.height=Math.round(designHeight*ratio);
  node.style.height=(100*designHeight/666)+'%';
  field.append(node);
  const ctx=node.getContext('2d');
  ctx?.scale(node.width/1000,node.height/designHeight);
  return ctx;
}

export function binMechanism(field){
  const street=field.querySelector('#street');
  const g=layer(field,'bin-rig',666),sky=layer(field,'bin-spray',224);
  let b,correct,reduced,particles,squashKey;
  function prepare(index,hit,combo,reduce){
    b=bins[index];
    squashKey='--squash'+index;
    correct=hit;
    reduced=reduce;
    particles=correct&&!reduce?sparks(combo):[];
  }
  function clear(){
    if(squashKey)field.style.setProperty(squashKey,'1');
    g?.clearRect(0,0,1000,666);
    sky?.clearRect(0,0,1000,224);
    particles=[];
  }
  function paint(time){
    if(!b||!g)return b?.lip??197;
    if(time<-.156||(!correct&&time<0))return b.lip;
    const {x,half:w,lip:y,foot}=b;
    g.clearRect(x-w-16,0,2*w+32,666);
    sky?.clearRect(0,0,1000,224);
    if(reduced){
      if(time>=0){
        const line=correct?'#baf8c4':'#ffaf72';
        outline(g,line,[[x-w+17,y],[x+w-17,y+2],[x+w-17,y+6],[x-w+17,y+4]],2);
      }
      return y;
    }
    if(!correct){
      // The photo slice and lettering rock together in CSS. The lid stays
      // shut and three angular impact lines fade as the object rebounds.
      if(sky&&time<.185){
        const u=time/.185;
        sky.save();
        sky.globalAlpha=1-u*u;
        sky.lineJoin='round';
        for(let i=-1;i<=1;i++){
          sky.save();
          sky.translate(x,b.hinge-16);
          sky.rotate(i*.83);
          sky.translate(0,-10-31*u);
          const points=[[-7,0],[-22,-39],[-5,-34],[-14,-74],[16,-67],[10,-49],[25,-51],[3,0]];
          outline(sky,'#75211b',points,5);
          polygon(sky,'#ff6549',points);
          polygon(sky,'#ffd7aa',[[-5,0],[-14,-32],[4,-27],[-2,-60],[9,-57],[3,-39],[14,-41],[0,0]]);
          sky.restore();
        }
        sky.restore();
      }
      return y;
    }
    const u=Math.max(time,0);
    const spring=Math.exp(-20*u);
    const sink=11*spring*Math.sin(61*u);
    const sway=4.7*spring*Math.sin(77*u);
    const scaleY=1-sink/(foot-y);
    if(time>=0)field.style.setProperty(squashKey,String(scaleY));
    const open=sweep(time,-.156,-.044)*(1-sweep(time,.066,.173));
    const angle=open*(1.212+.034*Math.sin((time+.044)*69));
    g.save();
    g.translate(x,foot);
    g.rotate(sway/(foot-y));
    g.scale(1,scaleY);
    g.translate(-x,-foot);
    if(time>=0&&time<.21){
      const side=w-17;
      portion(g,street,[[x-side,y+2],[x+side,y+2],[x+side-6,foot-21],[x+side-20,foot],[x-side+18,foot],[x-side+6,foot-18]]);
    }
    if(open>.001){
      g.globalAlpha=sweep(open,0,.18);
      lid(g,b,angle);
      mouth(g,b);
      // Keep the original material on the moving cap for the first few
      // degrees of motion, until the underside becomes visible.
      if(open<.27){
        g.globalAlpha=1-sweep(open,0,.27);
        g.translate(0,-Math.sin(angle)*85);
        portion(g,street,b.shell);
      }
    }else if(time>=0){
      const elapsed=Math.max(0,time-.173);
      const bounce=3.4;
      g.translate(0,-bounce*Math.abs(Math.sin(73*elapsed))*Math.exp(-33*elapsed));
      portion(g,street,b.shell);
    }
    g.restore();
    if(time>=0&&sky)spray(sky,b,particles,time);
    return y+sink;
  }
  return {prepare,paint,clear};
}
