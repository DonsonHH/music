// This runs in the same-origin worker, never on the page. VERTEX and
// FRAGMENT are the original upstream strings, in scope at build time.
// Chrome/ANGLE can synchronously wait seconds for a cold program, even
// with parallel compilation. Prime the driver's cache before any host
// opts in. A renderer that cannot share the result keeps the CSS controls.
async function warm(){
  const test=async(reuse)=>{
    const frame=new OffscreenCanvas(1,1);
    const gl=frame.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false});
    if(!gl)return false;
    const ext=gl.getExtension('KHR_parallel_shader_compile');
    if(!ext)return false;
    const start=performance.now();
    try{
      // Also cover the engine's two catch-all programs. If they're cold
      // a new canvas after a route change may wait for a driver-wide lock.
      const flat='#define BEND\n#define PASS\n#define DROPS\n#define BLOB\n#define NEAR\n#define LIT\n';
      for(const features of ['#define FACE\n#define LIT\n','#define FACE\n','#define LIT\n',
        '#define FACE\n#define TAB\n#define FRAME\n'+flat,flat]){
        const program=gl.createProgram();
        for(const [type,src] of [[gl.VERTEX_SHADER,VERTEX],[gl.FRAGMENT_SHADER,FRAGMENT.replace('\n','\n'+features)]]){
          const shader=gl.createShader(type);
          gl.shaderSource(shader,src);gl.compileShader(shader);gl.attachShader(program,shader);gl.deleteShader(shader);
        }
        gl.bindAttribLocation(program,0,'a');gl.linkProgram(program);gl.flush();
        while(!gl.getProgramParameter(program,ext.COMPLETION_STATUS_KHR)){
          if(gl.isContextLost()||performance.now()-start>(reuse?950:35000))return false;
          await new Promise(done=>setTimeout(done,32));
        }
        if(!gl.getProgramParameter(program,gl.LINK_STATUS))return false;
        gl.deleteProgram(program);
      }
      return !reuse||performance.now()-start<1000;
    }finally{gl.getExtension('WEBGL_lose_context')?.loseContext()}
  };
  return await test(false)&&await test(true);
}
warm().then(ok=>postMessage(ok),()=>postMessage(false));
