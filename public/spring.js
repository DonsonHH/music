// Position and velocity share one animation clock, regardless of control count.
const springSteps=new Set();
let springFrame=0;
function advanceSprings(now){
  springFrame=0;
  for(const step of [...springSteps])if(springSteps.has(step))step(now);
  if(springSteps.size&&!springFrame)springFrame=requestAnimationFrame(advanceSprings);
}
function springMotion(from,target,update,{omega=22,zeta=.68,velocity=0,done}={}){
  let value=from,previous=performance.now(),frames=0;
  const drag=omega*zeta,freq=omega*Math.sqrt(Math.abs(1-zeta*zeta));
  const settled=()=>Math.abs(value-target)<.0005&&Math.abs(velocity)<.005;
  function stop(){
    springSteps.delete(step);
    if(!springSteps.size&&springFrame){cancelAnimationFrame(springFrame);springFrame=0}
  }
  function finish(){
    stop();value=target;velocity=0;update(value,velocity);done?.();
  }
  function step(now){
    if(!canAnimate())return finish();
    // Keep the first few paints continuous even under load. Then allow
    // delayed frames to catch up, so a throttled tab never crawls for seconds.
    if(now<=previous)return;
    const t=Math.min(frames++<3?1/30:1,(now-previous)/1000);
    previous=Math.max(now,previous);
    // Closed-form damped oscillator. A missed frame changes time, not stiffness.
    const d=value-target,decay=Math.exp(-drag*t),phase=freq*t;
    const c=decay*(zeta>1?Math.cosh(phase):Math.cos(phase));
    const s=decay*(freq?(zeta>1?Math.sinh(phase):Math.sin(phase))/freq:t);
    value=target+d*c+(velocity+drag*d)*s;
    velocity=velocity*c-(drag*velocity+omega*omega*d)*s;
    if(settled())return finish();
    update(value,velocity);
  }
  function to(next,initial=velocity){
    if(target!==next||!springSteps.has(step))frames=0;
    target=next;velocity=initial;
    if(!canAnimate()||settled())return finish();
    if(!springSteps.has(step)){
      previous=performance.now();springSteps.add(step);update(value,velocity);
    }
    if(springSteps.size&&!springFrame)springFrame=requestAnimationFrame(advanceSprings);
  }
  to(target);
  function place(next){
    stop();value=target=next;velocity=0;update(value,velocity);
  }
  return {to,stop,place,get value(){return value},get velocity(){return velocity}};
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&springFrame){cancelAnimationFrame(springFrame);advanceSprings(performance.now())}
});
