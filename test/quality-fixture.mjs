import assert from 'node:assert/strict';

// Advance only the wall clock used to expire inspection results. Playback
// timers and requestAnimationFrame still run on the browser's real clock.
export function ageInspection(page,hours=24){
  return page.evaluate(delta=>{
    const previous=Date.now;
    Date.now=()=>previous()+delta;
  },hours*3600000);
}

// go-music-dl's /inspect is independent of playback and may report a
// different file. These synthetic URLs only reach the test site's parser.
export function inspected(query,available=['standard','high','lossless','hires']){
  const id=query.get('quality');
  if(!available.includes(id))return JSON.stringify({valid:false,reason:'not_found'});
  const kbps={standard:128,higher:192,high:320,lossless:944,hires:1764}[id];
  const ext=['lossless','hires'].includes(id)?'flac':'mp3';
  return JSON.stringify({valid:true,preview_only:false,bitrate:kbps+' kbps',
    url:'https://example.invalid/'+id+'.'+ext+'?redacted=fixture'});
}
export async function chooseLevel(page,name){
  const input=page.locator('#qualityLevel');
  await input.waitFor({state:'visible'});
  await input.press('Home');
  const steps=Number(await input.getAttribute('max'))/100;
  for(let i=0;i<=steps;i++){
    if(await input.getAttribute('aria-valuetext')===name){
      await input.press('Enter');return;
    }
    await input.press('ArrowRight');
  }
  assert.fail('missing playable tier '+name);
}
