// Standalone fallback for devices without a WebGL context. Each object uses
// the same local origin at the centre of the grip. The fingers sit in front.
const items={
  apple:`
    <path fill="#623820" d="M-5-51l4-34 7-5 3 6-7 33Z"/>
    <path fill="#306825" d="M3-72l11-18 25-2-9 13-16 9Z"/>
    <path fill="#79aa39" d="M4-73l11-15 24-4-22 13Z"/>
    <path fill="#af231d" d="M-1-59l-20-9-18 5-12 17-3 25 9 28 16 24 16 6 13-4 18 5 17-10 14-24 6-31-7-25-18-15-16 1Z"/>
    <path fill="#dc3827" d="M-1-59l-20-9-18 5-12 17-3 25 15 27 26 11 26-9 14-24 1-28-14-22Z"/>
    <path fill="#f95330" d="M-1-59l-20-9-18 5-12 17-1 16 15 14 25-6Z"/>
    <path fill="#ffb57d" d="M-39-45l9-12 11 1-8 7-9 16-6-3Z"/>
    <path fill="#821610" d="M-12-58l13 6 17-10-6 10-10 6Z"/>`,
  tomato:`
    <path fill="#b22b15" d="M-55-27l9-21 25-12 22 3 23-5 22 13 12 23-1 23-16 25-25 12-36-3-22-12-13-24Z"/>
    <path fill="#e8381b" d="M-55-27l9-21 25-12 22 3 23-5 22 13 9 25-13 22-24 14-35 5-26-11-12-12Z"/>
    <path fill="#ff5c26" d="M-55-27l9-21 25-12 19 7-8 10-4 29-20 8-20-7ZM6-49l16-10 18 10 5 17-13 11Z"/>
    <path fill="#ffbf8e" d="M-43-31l9-12 9 1-11 13-2 7-8-2Z"/>
    <path fill="#26521e" d="M-6-62l-14-13 4-5 17 17 28-8-14 14 26 12-31-5-8 23-6-22-29 12 16-18-23-9Z"/>
    <path fill="#68902f" d="M-6-62l-10-18 17 17 28-8-23 14 22 8-25-3-1 13-7-14-23 10 15-15-18-5Z"/>`,
  bread:`
    <g transform="rotate(-13)">
      <path fill="#7e3b1a" d="M-63-35l7-21 25-13 65 1 24 10 9 17-4 53-25 16-85-2-15-13Z"/>
      <path fill="#bd6329" d="M-63-35l7-21 25-13 65 1 24 10-20 13-7 61-77-1-13-11Z"/>
      <path fill="#e19843" d="M-63-35l7-21 25-13 65 1 24 10-19 21-4 10-74 2Z"/>
      <path fill="#733514" d="M-43-36l10-17 17-11-9 21ZM-17-35L-5-55l17-10L2-44ZM11-35l12-20 14-7-7 16Z"/>
      <path fill="#f4cb82" d="M-43-36l10-17 17-11-13 16ZM-17-35L-5-55l17-10L-1-50ZM11-35l12-20 14-7-10 12Z"/>
      <path fill="#ffdaa0" d="M38-34l8-14 10-3 6 10-4 50-18 11-4-7Z"/>
      <path fill="#c38751" d="M45-19l5-3 1 6-5 2ZM51-32l4-5 2 6-4 3ZM49-3l4 2-1 5-4-3Z"/>
    </g>`,
  roll:`
    <path fill="#a1511d" d="M-58-18l9-23 22-19 26-6 29 5 23 16 9 28-6 24-22 18-34 9-33-10-18-16Z"/>
    <path fill="#e89434" d="M-58-18l9-23 22-19 26-6 29 5 23 16 9 25-20 24-35 12-40-8Z"/>
    <path fill="#f9bf5a" d="M-58-18l9-23 22-19 26-6 29 5 12 9-39 44-32 6Z"/>
    <path fill="#a85722" d="M-37 0l11-25 21-21 37-13-8 21-24 26Z"/>
    <path fill="#ffe2a0" d="M-37 0l16-21 19-16 34-22-13 24L-1-15Z"/>
    <path fill="#fff0bd" d="M-43-33l6-6 4 2-7 6ZM-20-50l7-5 2 3-8 6ZM28-22l4-6 4 2-5 7ZM14-5l7-6 3 3-8 6Z"/>`,
  milk:`
    <path fill="#224579" d="M-38-48l12-24v-10h54v10l13 23v76L27 38h-65Z"/>
    <path fill="#447cbc" d="M-38-48l12-24h54L17-48Z"/>
    <path fill="#8bbfe7" d="M17-48l11-24 13 23-7 6Z"/>
    <path fill="#f9f3dd" d="M-38-48h55v78h-55Z"/>
    <path fill="#b7c9cd" d="M17-48l24-1v76l-24 3Z"/>
    <path fill="#307ac0" d="M-38-48h55v10h-55ZM-38 4l16-5 21 9 18-4v26h-55Z"/>
    <path fill="#347bb7" d="M-11-35l-13 20 2 9 8 5h8l8-6 1-9Z"/>
    <path fill="#ecf7f5" d="M-18-17l2 8-4-2-1-4Z"/>
    <path fill="#5b83aa" d="M21-36h16v6H21ZM21-24h16v4H21ZM21-15h14v4H21Z"/>
    <path fill="#dbe5e1" d="M-21-66l3-6h17l4 6-2 6h-20Z"/>`,
  cheese:`
    <path fill="#ca7218" d="M-55-36L20-73l25 9 12 20v58L21 34l-76-11Z"/>
    <path fill="#ffdf68" d="M-55-36L20-73l25 9 12 20-36 19Z"/>
    <path fill="#f9b82e" d="M-55-36l76 11v59l-76-11Z"/>
    <path fill="#e59522" d="M21-25l36-19v58L21 34Z"/>
    <g fill="#b66718">
      <ellipse cx="9" cy="-50" rx="12" ry="6"/><ellipse cx="37" cy="-48" rx="6" ry="4"/>
      <circle cx="-34" cy="-15" r="10"/><circle cx="-5" cy="3" r="12"/><circle cx="7" cy="-16" r="5"/>
      <ellipse cx="38" cy="-14" rx="8" ry="12"/>
    </g>
    <path fill="#ffe16f" d="M-43-13l9 5 8-4-5 7-9-2ZM-15 7l12 5 8-6-5 10-9-1Z"/>`,
  egg:`
    <path fill="#b59b78" d="M-41-15l6-22 13-24 13-11h16l15 11 14 24 6 26-4 21-14 19-24 8-22-7-16-18Z"/>
    <path fill="#e0c49c" d="M-41-15l6-22 13-24 13-11h16l15 11 12 28-7 33L9 22l-26 5-19-14Z"/>
    <path fill="#f7e6c6" d="M-41-15l6-22 13-24 13-11h16l8 13-3 37-18 23-24 4Z"/>
    <path fill="#fff6e2" d="M-31-32l11-23 11-10 7 3-4 17-15 20Z"/>`,
  juice:`
    <path fill="#c1630c" d="M-17-67h34v11l17 15 3 12v54l-7 11h-59l-7-10v-56l4-12 15-14Z"/>
    <path fill="#f59512" d="M-17-67h28v12l14 17 3 9v49l-6 9h-47l-11-7v-52l4-12 15-14Z"/>
    <path fill="#ffc946" d="M-17-57h9l-7 14-5 15h-11l4-13Z"/>
    <path fill="#245736" d="M-20-82h40v17h-40Z"/>
    <path fill="#438846" d="M-18-81H9v12h-27Z"/>
    <path fill="#fff0be" d="M-36-35l31 3 42-3v48l-42 4-31-3Z"/>
    <circle cx="-4" cy="-10" r="22.5" fill="#e7740b"/>
    <circle cx="-4" cy="-10" r="18" fill="#ffb31c" stroke="#fff4cc" stroke-width="2"/>
    <path d="M-22-10h36M-4-28V8M-17-23L9 3M9-23L-17 3" stroke="#fff4cc" stroke-width="2.6"/>
    <path fill="#508329" d="M2-28l8-12 16-1-10 12Z"/>`,
  bag:`
    <path fill="none" stroke="#6b4025" stroke-width="6" d="M-22-46v-19l8-14L1-83l15 5 7 13v19"/>
    <path fill="#7a4924" d="M-51-53l17-8h86l-13 8Z"/>
    <path fill="#995825" d="M39-53l13-8-4 83-16 10Z"/>
    <path fill="#db9952" d="M-51-53h90l-7 85h-76Z"/>
    <path fill="#f0bd71" d="M-51-53h90l-1 8h-88Z"/>
    <path fill="#275f37" d="M-46 12h80l-1 9h-78Z"/>
    <path fill="none" stroke="#835831" stroke-width="6" d="M-28-46v-19l8-12 14-5 14 5 9 12v19"/>
    <circle cx="-6" cy="-17" r="22" fill="#ffe4a8"/>
    <path fill="#225d31" d="M-23-22h34v5H8L5-6h-22l-3-11h-3Z"/>
    <path d="M-17-21l7-10M5-21l-7-10" stroke="#225d31" stroke-width="4"/>
    <path d="M-12-16v7M-6-16v7M0-16v7" stroke="#ffe4a8" stroke-width="3"/>`,
  checkout:`
    <path fill="#282d30" d="M-53 1H53v34H-53ZM-17-58h34v36h-34Z"/>
    <path fill="#b8b7a3" d="M-52 3l8-41h87l10 41v25H-52Z"/>
    <path fill="#e4dfc7" d="M-52 3l8-41h87l10 41Z"/>
    <path fill="#3e4646" d="M-45 0l7-34h76l7 34ZM-48 9h96v16h-96Z"/>
    <path fill="#999889" d="M-44 12h88v10h-88Z"/>
    <path fill="#212828" d="M-29 12h44v6h-44Z"/>
    <path stroke="#eee8d2" stroke-width="8" stroke-dasharray="12 3" d="M-36-28h44M-36-17h44M-36-6h44"/>
    <path fill="#c44c35" d="M15-32h19v8H15Z"/>
    <path fill="#589650" d="M15-21h20l3 18H15Z"/>
    <rect x="-47" y="-80" width="94" height="37" rx="4" fill="#252c2e"/>
    <rect x="-41" y="-75" width="82" height="27" fill="#113529"/>
    <path stroke="#baf4b4" stroke-width="3.8" fill="none" d="M-27-71v19M-20-70h13v9h-13v9h13M0-55v4M21-70H8v9h13v9H8M28-70h10v18H28Z"/>`,
};

const card=`
  <rect x="-65" y="-64" width="130" height="88" rx="8" fill="#1c5158"/>
  <rect x="-61" y="-60" width="122" height="80" rx="6" fill="#397f82"/>
  <rect x="-58" y="-52" width="116" height="55" rx="3" fill="#ffebba"/>
  <text x="0" y="-22" text-anchor="middle" dominant-baseline="middle" font-family="Noto Sans SC,Noto Sans,sans-serif" font-weight="bold" fill="#153839"></text>
  <path d="M-19-5h38" stroke="#bb8140" stroke-width="2"/>`;

const hand=`
  <g data-palm>
    <path fill="#986444" d="M410 238L90 32 69-2 46-18-7-22-52-6-47 20-26 48 10 64 58 79 296 360Z"/>
    <path fill="#bf7e55" d="M410 238L90 32 58 21 24 19-43 3-38 25-10 48 33 55 68 67 306 303Z"/>
    <path fill="#da9364" d="M410 238L92 34 71 42 98 68 311 247Z"/>
    <path fill="#aa714c" d="M-45 8l-24-21-5-19 6-7 8 2 9 17 33 12Z"/>
    <path fill="#c38058" d="M-55 23l-19-12-8-20 6-8 9 3 9 13 28 14Z"/>
    <path fill="#da9667" d="M23 27l9-49 14-17 14-1 10 8 2 22-6 24 17 24Z"/>
    <path fill="#ab704e" d="M44 19l11-37 7-16 7 6 2 16-5 26 12 18Z"/>
  </g>
  <g data-object></g>
  <g data-grip>
    <path fill="#9e6945" d="M-56-26l17-8 7 12-9 13-15 10-9-8Z"/>
    <path fill="#dc9569" d="M-59-24l16-10 9 2 1 10-20 15-10-2Z"/>
    <path fill="#f6b489" d="M-48-26l8-5 5 3-2 5-8 3Z"/>
    <path fill="#ab714e" d="M-59-4l16-10 10 2 2 10-13 16-18 1-5-9Z"/>
    <path fill="#dd9267" d="M-61-5l18-9 8 4-4 11-19 8-7-4Z"/>
    <path fill="#f9b68b" d="M-50-8l9-4 4 3-3 6-9 2Z"/>
    <path fill="#b27753" d="M-58 13l16-9 13 3 2 10-14 14-14-3-8-7Z"/>
    <path fill="#dc9566" d="M-59 13l16-9 12 4-2 8-14 7-12-3Z"/>
    <path fill="#cd835a" d="M-47 28l14-10 10 1 4 9-12 13-12-4Z"/>
    <path fill="#a06846" d="M88 46L61 5 28-12 4-18-8-12-11 3 5 16 24 21 44 43 63 55Z"/>
    <path fill="#d1875b" d="M83 40L63 4 29-13 4-18-7-12-6 1 12 11 33 17 48 36Z"/>
    <path fill="#eda372" d="M62 4L29-13 4-18-6-12 18 1 34 3Z"/>
    <path fill="#ffc196" d="M-3-11l7-4 13 4 1 8-7 4L0-4Z"/>
    <path fill="#b87753" d="M29-9L20 6l12-8ZM40-3L31 8l12-6Z"/>
  </g>`;

export function flatScene(field){
  const host=field.querySelector('#flat-item');
  host.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:3;pointer-events:none;overflow:hidden';
  host.setAttribute('aria-hidden','true');
  host.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 666" preserveAspectRatio="none" style="display:block;width:100%;height:100%">'+hand+'</svg>';
  const palm=host.querySelector('[data-palm]');
  const grip=host.querySelector('[data-grip]');
  const object=host.querySelector('[data-object]');
  const x0=510,y0=666*.855;
  let busy=false;
  function move(el,x,y,angle=0,scale=1){
    el.setAttribute('transform','translate('+x+' '+y+') rotate('+angle+') scale('+scale+')');
  }
  function pose(x,y,angle,open){
    move(palm,x,y,angle);
    move(grip,x,y,angle);
    grip.style.display=open?'none':'';
  }
  function rest(empty=false){
    pose(x0,y0,0,empty);
    move(object,x0,y0);
    object.style.display=empty?'none':'';
  }
  function show(){
    host.hidden=false;
  }
  function hold(word){
    show();
    const known=Object.prototype.hasOwnProperty.call(items,word?.id);
    object.innerHTML=known?items[word.id]:card;
    if(!known){
      const text=object.querySelector('text');
      text.textContent=word?.word||'';
      text.setAttribute('font-size',String(Math.min(25,172/Math.max(1,text.textContent.length))));
    }
    rest(!word);
  }
  function toss(index,{hit,combo,reduce,onLand,onEnd}){
    if(busy||!Number.isInteger(index)||index<0||index>2) return false;
    busy=true;
    const animate=!reduce&&typeof requestAnimationFrame==='function';
    const targetX=[215,487,751][index], targetY=[154,163,165][index];
    const startX=474+(index-1)*25,startY=455;
    const spin=combo>=3?320:185;
    const start=Date.now();
    let frame;
    const mix=(a,b,t)=>a+(b-a)*t;
    function draw(){
      const t=Date.now()-start;
      if(t<112){
        const u=Math.max(0,(t-42)/70), back=Math.min(1,t/42)*(1-u);
        const x=mix(x0,startX,u)+14*back,y=mix(y0,startY,u)+15*back;
        pose(x,y,-6*u,false);
        move(object,x,y,-6*u);
      }else{
        const settle=Math.min(1,(t-112)/290);
        pose(mix(startX,x0,settle),mix(startY,y0,settle),-6*(1-settle),true);
        const outbound=t<290;
        const u=outbound?(t-112)/178:Math.max(0,1-(t-290)/156);
        const x=mix(outbound?startX:x0,targetX,u);
        const y=mix(outbound?startY:y0,targetY,u)-(outbound?500:265)*u*(1-u);
        move(object,x,y,spin*u,.99-.72*u);
        if(hit&&!outbound) object.style.display='none';
      }
      if(t<446) frame=requestAnimationFrame(draw);
    }
    if(animate) frame=requestAnimationFrame(draw);
    // Completion does not depend on frame delivery in a background tab.
    setTimeout(()=>{
      if(hit) rest(true);
      onLand?.();
    },animate?290:25);
    setTimeout(()=>{
      if(animate) cancelAnimationFrame(frame);
      rest(hit);
      busy=false;
      onEnd?.();
    },animate?450:105);
    return true;
  }
  rest(true);
  return {static:true,show,hold,toss};
}
