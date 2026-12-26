// Loaded on demand after the controls are already usable. Only the active
// controls share this overlay. Artwork, text and user data stay in the DOM.
(()=>{
  let canvas,gl,program,uniform;
  const vertex=`#version 300 es
out vec2 uv;
void main(){
  vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;
  gl_Position=vec4(p,0,1);
  uv=p*vec2(1,-1);
}`;
  // Reconstruct only the optical backing of the control. Keeping this field
  // analytic lets each refracted ray sample it without a page-sized texture.
  const fragment=`#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform vec2 size,mouse;
uniform vec4 rail;
uniform vec3 tint;
uniform float radius,light,ellipse,lastStop;
uniform int kind;

float box(vec2 p,vec2 halfSize,float r){
  vec2 q=abs(p)-halfSize+r;
  return length(max(q,0.))+min(max(q.x,q.y),0.)-r;
}
vec3 field(vec2 p){
  vec3 base=mix(vec3(.16,.14,.25),vec3(.92,.91,.99),light);
  vec3 glow=mix(base,tint,.18+.10*dot(p/size,vec2(-1.0,-.6)));
  if(kind<2)return glow;
  if(kind==2){
    float d=box(p-vec2(rail.x,0),rail.yz,rail.z);
    vec3 pool=mix(vec3(.56,.55,.62),vec3(.58,.42,.94),rail.w);
    return mix(glow,pool,1.-smoothstep(-.7,.7,d));
  }
  if(kind==3){
    vec3 bar=mix(vec3(.66,.54,.99),mix(base,vec3(.65),.32),smoothstep(-.6,.6,p.x));
    float d=box(p-vec2(rail.x,0),rail.yz,rail.z);
    return mix(glow,bar,1.-smoothstep(-.45,.45,d));
  }
  // rail = first stop offset, pitch, half-height and horizontal end inset.
  float pitch=rail.y,middle=pitch*lastStop*.5,halfWidth=middle+rail.w;
  float d=box(p-vec2(rail.x+middle,0),vec2(halfWidth,rail.z),rail.z);
  vec3 ink=mix(vec3(.51,.38,.84),vec3(.70,.58,1.),clamp(1.+p.x/halfWidth,0.,1.));
  vec3 paint=mix(ink,mix(base,vec3(.55,.55,.60),.27),smoothstep(-.6,.6,p.x));
  float mark=clamp(round((p.x-rail.x)/pitch),0.,lastStop);
  float spot=length(p-vec2(rail.x+pitch*mark,0));
  paint=mix(paint,vec3(1),.72*(1.-smoothstep(1.9,2.6,spot)));
  return mix(glow,paint,1.-smoothstep(-.6,.6,d));
}
void main(){
  vec2 p=uv*size;
  // A 50% radius scales to an ellipse under a non-uniform spring. A fixed
  // corner radius still uses a pill or rounded rectangle as usual.
  vec2 sizeXY=mix(size,vec2(radius),ellipse);
  float d=box(uv*sizeXY,sizeXY,radius);
  float aa=max(.25,fwidth(d)*.6);
  float mask=1.-smoothstep(-aa,aa,d);
  if(mask<.001)discard;
  // A flat interior with a convex bevel around its outer fifth.
  float h=min(size.x,size.y);
  vec2 q=abs(uv)*sizeXY-sizeXY+radius,corner=max(q,0.);
  vec2 wall=dot(corner,corner)>0.?normalize(corner):step(q.yx,q);
  float slope=smoothstep(-.24*h,0.,d);
  vec3 n=normalize(vec3(wall*sign(p)*sizeXY/size*slope*3.,1));
  vec3 ray=refract(vec3(0,0,-1),n,1./1.45);
  vec2 bend=ray.xy/(-ray.z)*min(h*.54,9.);
  vec2 sampleAt=p*.86+bend;
  vec2 shift=n.xy*.57;
  vec3 glass=vec3(field(sampleAt+shift).r,field(sampleAt).g,field(sampleAt-shift).b);
  float rim=1.-smoothstep(.22,1.35,abs(d+.6));
  float fresnel=.034*slope+.966*pow(1.-n.z,5.);
  vec2 key=normalize(vec3(mouse+vec2(-.12,-.25),.02)).xy;
  float facing=max(dot(n.xy,key),0.);
  float spec=pow(facing,5.);
  float shine=.12*slope+fresnel+rim*(.18+.46*facing)+spec*.54;
  // Leave all central glyphs untouched. Only the slider and switch contain
  // glass over the backing itself.
  float body=kind<2?0.:kind==2?.34:kind==3?.58:.70;
  float alpha=min(.96,body+shine)*mask;
  color=vec4(mix(glass,vec3(1),clamp(shine,0.,1.))*alpha,alpha);
}`;

  function link(){
    program=gl.createProgram();
    for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,code);gl.compileShader(shader);gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))return false;
    gl.useProgram(program);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    uniform={};
    for(const name of ['size','mouse','rail','radius','light','kind','tint','ellipse','lastStop'])
      uniform[name]=gl.getUniformLocation(program,name);
    return true;
  }

  function initialize(){
    gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,depth:false,stencil:false,
      antialias:false,powerPreference:'low-power',failIfMajorPerformanceCaveat:true});
    if(!gl||!link())throw Error('WebGL unavailable');
  }
  function paint({x,y,width,height,w,h,views,rgb,light,pointer}){
    if(canvas.width!==w)canvas.width=w;
    if(canvas.height!==h)canvas.height=h;
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uniform.light,light);
    if(rgb?.length===3)gl.uniform3f(uniform.tint,rgb[0]/255,rgb[1]/255,rgb[2]/255);
    else gl.uniform3f(uniform.tint,.59,.45,.86);
    for(const view of views){
      const b=view.box;
      gl.viewport(Math.round((b.left-x)*w/width),Math.round((y+height-b.bottom)*h/height),
        Math.round(b.width*w/width),Math.round(b.height*h/height));
      gl.uniform1f(uniform.radius,view.radius);
      gl.uniform1f(uniform.ellipse,Number(view.ellipse));
      if(view.lastStop)gl.uniform1f(uniform.lastStop,view.lastStop);
      gl.uniform2f(uniform.size,b.width/2,b.height/2);
      const px=pointer?2*(pointer[0]-b.left)/b.width-1:-.3;
      const py=pointer?2*(pointer[1]-b.top)/b.height-1:-.5;
      gl.uniform2f(uniform.mouse,px,py);
      gl.uniform1i(uniform.kind,view.rail?{quality:4,range:3,switch:2}[view.kind]:view.kind==='travel'?1:0);
      if(view.rail)gl.uniform4fv(uniform.rail,view.rail);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
  }

  // Serve exactly the same immutable script to a dedicated drawing thread.
  // No worker animation loop. Each reply permits at most one new scene.
  if(typeof document==='undefined'){
    self.onmessage=({data})=>{
      try{
        if(!canvas){
          canvas=data;
          canvas.addEventListener('webglcontextlost',()=>self.postMessage('failed'));
          initialize();self.postMessage('ready');
        }else{
          paint(data);self.postMessage('paint');
        }
      }catch{self.postMessage('failed')}
    };
    return;
  }

  const targets=new Map();
  const reduce=matchMedia('(prefers-reduced-motion:reduce),(prefers-reduced-transparency:reduce),(forced-colors:active)');
  // WebKit can retain the old MediaQueryList value for one frame after an
  // accessibility change. A fresh match avoids dropping the first new action.
  const disabled=()=>document.hidden||document.body.classList.contains('still')||
    (reduce.matches&&matchMedia(reduce.media).matches);
  const watch=new MutationObserver(()=>{
    if(!canvas?.isConnected)return destroy();
    for(const el of targets.keys()){
      if(!el.isConnected||el.closest('[hidden],[inert],[data-closing]'))track(el,'',false);
    }
  });
  let pointer,events,idle,renderer,busy=false,dirty=false,failed=false,frame=0,acceptPaint=false;
  const src=document.currentScript?.src;
  function unavailable(){
    failed=true;destroy();
    window.dispatchEvent(new Event('dm:lens-unavailable'));
  }
  function mount(){
    canvas=document.createElement('canvas');
    try{
      if(src&&window.Worker&&canvas.transferControlToOffscreen&&new URL(src).origin===location.origin){
        renderer=new Worker(src);
        renderer.onerror=event=>{event.preventDefault();unavailable()};
        renderer.onmessage=({data})=>{
          if(data==='failed')return unavailable();
          busy=false;
          if(!targets.size)return;
          if(data==='paint'&&acceptPaint)canvas.hidden=false;
          if(dirty)schedule();
        };
        const surface=canvas.transferControlToOffscreen();
        busy=true;renderer.postMessage(surface,[surface]);
      }else initialize();
    }catch{unavailable();return false}
    canvas.id='lensLayer';
    canvas.hidden=true;
    canvas.setAttribute('aria-hidden','true');
    canvas.style.cssText='position:fixed;inset:0 auto auto 0;pointer-events:none;z-index:31';
    document.body.append(canvas);
    events=new AbortController();
    const {signal}=events;
    for(const event of ['pointermove','pointerdown','pointerup','pointercancel','resize','scroll'])
      window.addEventListener(event,move,{passive:true,capture:true,signal});
    document.addEventListener('visibilitychange',sleep,{signal});
    window.addEventListener('blur',sleep,{signal});
    window.addEventListener('pagehide',destroy,{signal});
    reduce.addEventListener('change',event=>{if(event.matches)destroy()},{signal});
    canvas.addEventListener('webglcontextlost',unavailable,{signal});
    return true;
  }
  function sleep(){
    targets.clear();watch.disconnect();dirty=acceptPaint=false;
    cancelAnimationFrame(frame);frame=0;
    if(canvas)canvas.hidden=true;
  }
  function warm(){
    if(failed||canvas||idle||disabled())return;
    const start=()=>{
      idle=0;
      if(disabled())return sleep();
      if(mount()&&targets.size)observe();
    };
    idle=window.requestIdleCallback?requestIdleCallback(start,{timeout:1200}):setTimeout(start,64);
  }
  function observe(){
    watch.observe(document.body,{childList:true,subtree:true,
      attributes:true,attributeFilter:['hidden','inert','data-closing']});
    schedule();
  }
  function schedule(){
    if(busy){dirty=true;return}
    if(!frame&&canvas)frame=requestAnimationFrame(draw);
  }
  function move(event){
    if(!targets.size)return;
    if(event.type.startsWith('pointer'))pointer=[event.clientX,event.clientY];
    schedule();
  }

  function draw(){
    frame=0;dirty=false;
    if(disabled())return sleep();
    const views=[];
    let moved=false;
    for(const [el,target] of targets){
      const {kind,last}=target;
      const rect=el.getBoundingClientRect();
      const box={left:rect.left,top:rect.top,right:rect.right,bottom:rect.bottom,width:rect.width,height:rect.height};
      if(!box.width||!box.height||box.right<=0||box.bottom<=0||box.left>=innerWidth||box.top>=innerHeight){
        targets.delete(el);continue;
      }
      if(!last||last.left!==box.left||last.top!==box.top||last.width!==box.width||last.height!==box.height||
        el.getAnimations().some(a=>a.playState==='running'&&Number.isFinite(a.effect?.getComputedTiming().endTime)))moved=true;
      target.last=box;
      const r=Math.min(box.width,box.height)/2;
      const rounding=getComputedStyle(el).borderTopLeftRadius;
      const radius=rounding.includes('%')?r:Math.min(r,parseFloat(rounding)||r);
      const view={box,kind,radius,ellipse:rounding==='50%'};
      if(kind==='quality'){
        const rail=el.closest('.levelRail'),dots=rail?.querySelectorAll('.levelStops i');
        if(dots?.length>=2){
          view.lastStop=dots.length-1;
          const first=dots[0].getBoundingClientRect(),last=dots[view.lastStop].getBoundingClientRect();
          const offset=first.left+first.width/2;
          const pitch=(last.left-first.left)/view.lastStop;
          const fill=rail.querySelector('.levelFill');
          if(pitch>0&&fill)view.rail=[offset-box.left-box.width/2,pitch,
            fill.getBoundingClientRect().height/2,offset-fill.getBoundingClientRect().left];
        }
      }else if(kind==='switch'||kind==='range'){
        const parent=el.parentElement,bar=parent.getBoundingClientRect();
        const half=kind==='switch'?bar.height/2:el.closest('.immersive .timeline')?3:2;
        view.rail=[bar.left+bar.width/2-box.left-box.width/2,bar.width/2,half,
          Number(kind==='switch'&&!!parent.querySelector(':checked'))];
      }
      views.push(view);
    }
    if(!views.length)return sleep();
    const x=Math.floor(Math.min(...views.map(v=>v.box.left)));
    const y=Math.floor(Math.min(...views.map(v=>v.box.top)));
    const width=Math.ceil((Math.max(...views.map(v=>v.box.right))-x)/64)*64;
    const height=Math.ceil((Math.max(...views.map(v=>v.box.bottom))-y)/64)*64;
    const ratio=Math.min(devicePixelRatio,2,Math.sqrt(1200000/(width*height)));
    const w=Math.ceil(width*ratio),h=Math.ceil(height*ratio);
    const lit=document.querySelector('#ambience .lit')?.style.getPropertyValue('--a')||'';
    const rgb=lit[0]==='#'?lit.slice(1).match(/../g)?.map(v=>parseInt(v,16)):lit.match(/\d+/g);
    const light=Number(document.body.classList.contains('light'));
    const scene={x,y,width,height,w,h,views,rgb,light,pointer};
    if(renderer){
      busy=acceptPaint=true;
      renderer.postMessage(scene);
    }else paint(scene);
    canvas.style.width=width+'px';canvas.style.height=height+'px';
    canvas.style.transform='translate3d('+x+'px,'+y+'px,0)';
    if(!renderer)canvas.hidden=false;
    if(moved)schedule();
  }
  function track(el,kind,active=true){
    if(!active){
      if(!targets.delete(el))return;
      if(!targets.size)return sleep();
    }
    else{
      if(failed||disabled()||!el?.isConnected||el.closest('[hidden],[inert],[data-closing]'))return;
      if(!targets.size&&canvas)observe();
      if(targets.size===6&&!targets.has(el))targets.delete(targets.keys().next().value);
      targets.set(el,{kind});
    }
    if(canvas)schedule();else warm();
  }
  function destroy(){
    sleep();events?.abort();canvas?.remove();
    if(idle){
      if(window.cancelIdleCallback)cancelIdleCallback(idle);else clearTimeout(idle);
      idle=0;
    }
    if(renderer){renderer.onmessage=renderer.onerror=null;renderer.terminate();renderer=null;busy=false}
    if(gl&&!gl.isContextLost()){
      if(program)gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    canvas=gl=program=uniform=pointer=events=null;
  }
  window.dmLens?.destroy();
  window.dmLens={track,destroy,warm};
})();
