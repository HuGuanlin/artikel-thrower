// One transparent viewport layer, independent of the throw and its input lock.
let stopPrevious=null;
const clamp=x=>Math.min(1,Math.max(0,x));
const ink=['#ffbf35','#ffeb86','#fffad5','#70ffbc','#beff93','#ffdf57'];

// Each bin has a separate pivot at its wheels. Use the existing photograph
// and its silhouette for all three slices, including the non-WebGL view.
export function prepareBins(photo){
  const row=photo.parentNode;
  return [0,1,2].map(i=>{
    const piece=document.createElement('div');
    piece.className='bin-piece';
    piece.dataset.piece=i;
    const art=i===0?photo:photo.cloneNode(false);
    if(i===0)row.insertBefore(piece,photo);
    else {
      art.removeAttribute('id');
      art.className='bin-art';
      art.alt='';
      row.insertBefore(piece,row.querySelector('#targets'));
    }
    piece.append(art);
    return piece;
  });
}
function glint(g,x,y,r,turn,color){
  g.save();
  g.translate(x,y);
  g.rotate(turn);
  g.fillStyle=color;
  g.beginPath();
  g.moveTo(0,-r);
  g.lineTo(.18*r,-.2*r);
  g.lineTo(.74*r,0);
  g.lineTo(.18*r,.2*r);
  g.lineTo(0,r);
  g.lineTo(-.18*r,.2*r);
  g.lineTo(-.74*r,0);
  g.lineTo(-.18*r,-.2*r);
  g.fill();
  g.restore();
}

export function celebrate(field,index,combo=0,reduce=false){
  stopPrevious?.();
  const rect=field.getBoundingClientRect();
  const w=window.innerWidth,h=window.innerHeight;
  if(document.hidden||!rect.width||!rect.height||!w||!h)return;
  const layer=document.createElement('canvas');
  layer.className='success-burst';
  layer.setAttribute('aria-hidden','true');
  layer.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:50;user-select:none';
  const density=Math.min(window.devicePixelRatio||1,1.65,Math.sqrt(2300000/(w*h)));
  layer.width=Math.round(w*density);
  layer.height=Math.round(h*density);
  const g=layer.getContext('2d');
  if(!g)return;
  document.body.append(layer);
  g.scale(layer.width/w,layer.height/h);
  const x=rect.left+rect.width*[.211,.486,.75][index];
  const y=rect.top+rect.height*[.254,.269,.274][index];
  const longest=Math.hypot(Math.max(x,w-x),Math.max(y,h-y));
  const unit=Math.max(.72,Math.min(1.34,Math.min(w,h)/540));
  const level=combo===10?3:combo===5?2:combo===3?1:0;
  const count=reduce?0:[31,43,56,74][level];
  const duration=reduce?150:430+level*15;
  const start=performance.now();
  const gold=g.createRadialGradient(x,y,0,x,y,longest);
  gold.addColorStop(0,'rgba(255,247,153,.48)');
  gold.addColorStop(.19,'rgba(118,255,164,.09)');
  gold.addColorStop(.55,'rgba(111,251,168,.014)');
  gold.addColorStop(1,'rgba(138,255,159,.22)');
  // Sample an edge in each direction so the burst spans a phone portrait
  // and a wide desktop equally well, even when the outer bin is selected.
  const sparks=Array.from({length:count},(_,i)=>{
    const side=i%4;
    const along=(Math.floor(i/4)+.14+Math.random()*.72)/Math.ceil(count/4);
    const tx=side<2?w*along:side===2?0:w;
    const ty=side>=2?h*along:side===0?0:h;
    const dx=tx-x,dy=ty-y;
    return {dx,dy,len:Math.max(1,Math.hypot(dx,dy)),delay:Math.random()*.16,
      reach:.86+Math.random()*.28,rotation:Math.atan2(dy,dx),
      size:unit*(3.3+Math.random()*4.9),color:ink[i%ink.length],
      arc:(Math.random()-.45)*32*unit,flake:i%3===0,star:i%3===1};
  });
  const corners=reduce?[]:[[.074,.12],[.926,.12],[.085,.88],[.915,.88]].map(([a,b],j)=>({
    x:w*a,y:h*b,delay:.34+.14*(j%2)+Math.random()*.06
  }));
  let frame=0;
  function stop(){
    cancelAnimationFrame(frame);
    layer.remove();
    window.removeEventListener('resize',stop);
    document.removeEventListener('visibilitychange',stop);
    if(stopPrevious===stop)stopPrevious=null;
  }
  stopPrevious=stop;
  window.addEventListener('resize',stop,{once:true});
  document.addEventListener('visibilitychange',stop,{once:true});
  function paint(now){
    const t=clamp((now-start)/duration);
    if(t>=1){stop();return}
    g.clearRect(0,0,w,h);
    g.globalAlpha=(reduce?.46:.81)*(1-t)*(1-t);
    g.fillStyle=gold;
    g.fillRect(0,0,w,h);
    if(!reduce){
      // A low ellipse catches the rim, then breaks into an upward fan of
      // glints. This stays close to the winning bin even on wide screens.
      const rise=clamp(t*1.35);
      if(rise<1){
        const d=Math.min(rect.width*.13,h*.175);
        const arc=1-(1-rise)**2;
        g.save();
        g.globalAlpha=.95*(1-rise);
        g.strokeStyle='#bdff9d';
        g.lineWidth=unit*4.5;
        g.beginPath();
        g.ellipse(x,y-arc*d*.36,d*(.63+arc*.88),d*(.13+arc*.18),0,0,Math.PI*2);
        g.stroke();
        for(let i=-2;i<=2;i++){
          const spread=i*.49;
          const r=d*(.22+arc*(1.55-.22*Math.abs(i)));
          const size=(i===0?27:16)*unit*(1+.1*level)*Math.sin(Math.PI*Math.sqrt(rise));
          glint(g,x+r*Math.sin(spread),y-r*Math.cos(spread),size,spread*.36,i%2?'#aaffbf':'#fff194');
        }
        g.restore();
      }
      // Two broken wave fronts. Keep the centre transparent and all type legible.
      for(let j=0;j<2;j++){
        const u=clamp((t-j*.095)*1.48);
        if(!u||u===1)continue;
        const radius=unit*16+longest*(1-(1-u)*(1-u))*.83;
        g.strokeStyle=j?'#ffd88a':'#fff2bf';
        g.globalAlpha=(j?.13:.31)*(1-u)*(1-u);
        g.lineWidth=unit*(j?1.5:3.3);
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4+j*.52;
          g.beginPath();
          g.arc(x,y,radius,a,a+.48+(i%3)*.07);
          g.stroke();
        }
      }
      for(const p of sparks){
        const u=clamp((t-p.delay)/(1-p.delay));
        if(!u)continue;
        const flight=p.reach*(1-(1-u)**2.4);
        const px=x+p.dx*flight, py=y+p.dy*flight+p.arc*4*u*(1-u);
        const fade=clamp(u*8)*clamp((1-u)*3.5);
        g.globalAlpha=fade*.87;
        if(p.star){
          glint(g,px,py,p.size*(1.35+.32*Math.sin(16*u)),u*.7,p.color);
        }else{
          g.save();
          g.translate(px,py);
          g.rotate(p.rotation+(p.flake?u*8:0));
          g.fillStyle=p.color;
          const r=p.size;
          const length=p.flake?r*1.6:Math.min(45*unit,p.len*.12)*(1-u)+r;
          const breadth=p.flake?r*(.25+.75*Math.abs(Math.cos(u*11))):r*.38;
          g.beginPath();
          g.moveTo(r,0);g.lineTo(0,-breadth*.63);
          g.lineTo(-length,p.flake?-breadth*.48:0);
          g.lineTo(p.flake?-length*.88:0,breadth*.63);g.fill();
          g.restore();
        }
      }
      for(const point of corners){
        const u=clamp((t-point.delay)/(1-point.delay));
        if(!u)continue;
        const size=unit*(26+level*6)*(1-(1-u)**3);
        g.globalAlpha=.72*Math.sin(Math.PI*u);
        glint(g,point.x,point.y,unit*11*(1-u),.15,'#fff0bf');
        for(let i=0;i<6+level;i++){
          const a=i*2*Math.PI/(6+level)+.24;
          const d=size*(i%2?.74:1.04);
          glint(g,point.x+d*Math.cos(a),point.y+d*Math.sin(a),unit*(2.5+i%3),a,ink[i%ink.length]);
        }
      }
    }
    frame=requestAnimationFrame(paint);
  }
  paint(start);
}
