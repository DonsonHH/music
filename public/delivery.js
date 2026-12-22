// The anonymous shell alone declares its responsive artwork. The same size
// list drives preload and display, including fractional device pixel ratios.
const publicTiles=new Map([...document.querySelectorAll('link[data-tile]')].map(link=>[
  '/compact/'+link.dataset.tile+'.webp',link
]));
function guestTile(path,cls){
  const link=publicTiles.get(path);
  if(!link)return;
  return '<picture data-guest-art style="display:contents"><source type="image/avif" srcset="'+
    esc(link.getAttribute('imagesrcset'))+'" sizes="'+esc(link.getAttribute('imagesizes'))+'">'+
    '<img alt="" class="'+esc(cls)+'" src="'+artworkURLs[path]+'" srcset="'+
    artworkURLs[path.replace('/compact/','/dense/')]+' 2x" decoding="async"></picture>';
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
formatProbe?.parentElement.remove();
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
