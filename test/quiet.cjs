'use strict';
// Test processes only. Mute the isolated browsers and set the real media
// volume to zero before the first play, including detached handover players.
const pw=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
function quietMedia(){
  const p=HTMLMediaElement.prototype,volume=Object.getOwnPropertyDescriptor(p,'volume');
  const original=p.play;
  if(!volume?.set||!volume.get)throw Error('Media volume control unavailable');
  Object.defineProperty(p,'volume',{...volume,set(){volume.set.call(this,0)}});
  p.play=function(...args){
    volume.set.call(this,0);
    if(volume.get.call(this)!==0)throw Error('Test audio is not silent');
    return original.apply(this,args);
  };
  document.addEventListener('loadstart',event=>{
    if(event.target instanceof HTMLMediaElement)volume.set.call(event.target,0);
  },true);
}
for(const engine of ['chromium','webkit','firefox']){
  const type=pw[engine],launch=type.launch.bind(type);
  type.launch=async(options={})=>{
    const settings={...options};
    if(engine==='chromium')settings.args=[...(options.args||[]),'--mute-audio'];
    if(engine==='firefox')settings.firefoxUserPrefs={...options.firefoxUserPrefs,'media.volume_scale':'0.0'};
    const browser=await launch(settings);
    const create=browser.newContext.bind(browser);
    browser.newContext=async(...args)=>{
      const ctx=await create(...args);await ctx.addInitScript(quietMedia);return ctx;
    };
    return browser;
  };
}
