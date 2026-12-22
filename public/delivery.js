// The anonymous shell alone declares its responsive artwork. The same size
// list drives preload and display, including fractional device pixel ratios.
const publicTiles=new Map([...document.querySelectorAll('#guestArt picture[data-tile]')].map(tile=>[
  '/compact/'+tile.dataset.tile+'.webp',tile
]));
function guestTile(path,cls){
  const tile=publicTiles.get(path);
  if(!tile)return;
  const img=tile.querySelector('img');
  img.className=cls;img.decoding='async';
  return '<picture data-guest-art style="display:contents">'+tile.innerHTML+'</picture>';
}
document.addEventListener('error',event=>{
  const img=event.target;
  if(img.tagName!=='IMG'||!img.currentSrc.endsWith('.avif'))return;
  img.closest('picture[data-guest-art]')?.querySelector('source')?.remove();
},true);

const formatProbe=document.querySelector('#bannerFormat img');
// No fallback URL on this probe: an unsupported type leaves it complete
// with no source. Chromium may not set currentSrc until bytes arrive.
const useAVIF=formatProbe&&(!formatProbe.complete||formatProbe.currentSrc.endsWith('.avif'));
const publicBanners=useAVIF?[...document.querySelectorAll('link[data-banner]')]:[];
document.querySelector('#guestArt')?.remove();
const bannerFallbacks={desktop:'compact/sunset',phone:'compact/sunsetmobile',wide:'dense/sunset',small:'dense/sunsetmobile'};
const bannerProps={desktop:'--wide',phone:'--small',wide:'--full',small:'--dense'};
const failedBanners=new Set();
function guestBanner(){
  if(!publicBanners.length)return;
  const urls={};
  for(const link of publicBanners){
    const key=link.dataset.banner;
    if(failedBanners.has(key))continue;
    urls[key]=link.getAttribute('href');
    if(matchMedia(link.media).matches)checkBanner(link);
  }
  return urls;
}
function checkBanner(link){
  const key=link.dataset.banner;
  if(link.dataset.checked||failedBanners.has(key))return;
  link.dataset.checked='1';
  const probe=new Image();
  probe.onerror=()=>{
    failedBanners.add(key);
    const fallback=artworkURLs['/'+bannerFallbacks[key]+'.webp'];
    document.querySelector('.hero.slide0')?.style.setProperty(bannerProps[key],"url('"+fallback+"')");
  };
  probe.src=link.href;
}
for(const link of publicBanners)matchMedia(link.media).addEventListener('change',event=>{
  if(event.matches&&document.querySelector('.hero.slide0'))checkBanner(link);
});
