// A gesture is committed on pointerup. Never use a synthesized touch click
// to locate its destination: the middle bin is also behind the held object.
export function bindChoices({bins,choose,active,grip}){
  const cursor=document.createElement('span');
  cursor.id='drag-point';
  cursor.hidden=true;
  document.body.append(cursor);
  let gesture=null,lastIndex=-1,lastTime=-Infinity;
  const inside=(element,event)=>{
    const r=element.getBoundingClientRect();
    return event.clientX>=r.left&&event.clientX<r.right&&event.clientY>=r.top&&event.clientY<r.bottom;
  };
  const enabled=button=>!button.disabled&&button.getAttribute('aria-disabled')!=='true';
  const travel=e=>Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y);
  function submit(index){
    if(index<0||!active()||!enabled(bins[index]))return;
    const now=performance.now();
    // A corrective throw can be ready before the double-tap window
    // closes in reduced motion. Only the highlighted bin is enabled.
    if(!bins[index].hasAttribute('data-correct')&&now-lastTime<(index===lastIndex?320:230))return;
    lastIndex=index;
    lastTime=now;
    choose(index);
  }
  function cancel(){
    if(!gesture)return;
    const {element,id}=gesture;
    gesture=null;
    if(element.hasPointerCapture(id))element.releasePointerCapture(id);
    cursor.hidden=true;
    bins.forEach(b=>b.removeAttribute('data-hover'));
  }
  function start(e,element,index){
    if(!e.isPrimary||e.button!==0||gesture||!active()||!enabled(element))return;
    gesture={element,id:e.pointerId,x:e.clientX,y:e.clientY,index,moved:false};
    if(element===grip)e.preventDefault();
    element.setPointerCapture(e.pointerId);
  }
  function dropTarget(e){
    if(inside(grip,e)||travel(e)<12)return -1;
    return bins.findIndex(b=>enabled(b)&&inside(b,e));
  }
  function move(e){
    if(gesture?.id!==e.pointerId)return;
    if(gesture.element!==grip){
      if(travel(e)>16||!inside(gesture.element,e))gesture.moved=true;
      return;
    }
    if(!gesture.moved&&travel(e)<8)return;
    gesture.moved=true;
    cursor.hidden=false;
    cursor.style.left=e.clientX+'px';
    cursor.style.top=e.clientY+'px';
    const target=dropTarget(e);
    bins.forEach((b,i)=>b.toggleAttribute('data-hover',i===target));
  }
  function release(e){
    if(gesture?.id!==e.pointerId)return;
    const {element,index,moved}=gesture;
    let target=-1;
    if(element===grip)target=dropTarget(e);
    else if(!moved&&travel(e)<=16&&inside(element,e))target=index;
    cancel();
    submit(target);
  }
  function bind(element,index){
    element.addEventListener('pointerdown',e=>start(e,element,index));
    element.addEventListener('pointermove',move);
    element.addEventListener('pointerup',release);
    element.addEventListener('lostpointercapture',e=>{
      if(gesture?.id===e.pointerId)cancel();
    });
    if(element!==grip){
      element.addEventListener('keydown',e=>{
        if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault();
      });
      element.addEventListener('click',e=>{
        // Retain native keyboard and assistive-technology activation.
        if(!e.detail&&!gesture)submit(index);
        else e.preventDefault();
      });
    }
  }
  bins.forEach(bind);
  bind(grip,-1);
  document.addEventListener('pointerdown',e=>{
    if(gesture&&e.pointerId!==gesture.id)cancel();
  },true);
  document.addEventListener('pointercancel',cancel,true);
  window.addEventListener('blur',cancel);
  window.addEventListener('resize',cancel);
  document.addEventListener('visibilitychange',cancel);
  return ()=>gesture!==null;
}
