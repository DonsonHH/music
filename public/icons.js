const paths={
  settings:'M9.6 3.1 10 1.8h4l.4 1.3 1 1.8 2 .8 2.1-.4 2 3.5-1.3 1.5-.4 1.7.4 1.7 1.3 1.5-2 3.5-2.1-.4-2 .8-1 1.8-.4 1.3h-4l-.4-1.3-1-1.8-2-.8-2.1.4-2-3.5 1.3-1.5.4-1.7-.4-1.7-1.3-1.5 2-3.5 2.1.4 2-.8z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z',
  home:'M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-5v-7h-4v7H5a2 2 0 0 1-2-2Z',
  compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16.5 7.5l-3 6-6 3 3-6Z',
  library:'M4 4v16M9 4v16m4-15 4-1 4 15-4 1Z',
  heart:'M20.8 5.8a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 1 0-7.8 7.8L12 22l8.8-8.4a5.5 5.5 0 0 0 0-7.8Z',
  recent:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l3 2',
  search:'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0M16 16l5 5',
  prev:'M19 4.5v15L7 12zM4 5v14',next:'M5 4.5v15L17 12zM20 5v14',
  play:'M6 4.6c0-1 .8-1.5 1.8-.9l12.1 7.5c.9.6.9 1.1 0 1.7L7.8 20.4c-1 .6-1.8.1-1.8-.9Z',
  pause:'M6 4h3v16H6zM15 4h3v16h-3z',
  left:'m15 6-6 6 6 6',right:'m9 6 6 6-6 6',down:'m5 9 7 7 7-7',up:'m5 15 7-7 7 7',
  repeat:'M3 11V9a4 4 0 0 1 4-4h13m-3-3 3 3-3 3m4 5v2a4 4 0 0 1-4 4H4m3-3-3 3 3 3',
  shuffle:'M3 5h3c5 0 7 14 12 14h3m-3-3 3 3-3 3M3 19h3c1.8 0 3.1-1.7 4.5-4M14 9c1.4-2.3 2.5-4 4-4h3m-3-3 3 3-3 3',
  volume:'M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
  mute:'M3 9h4l5-4v14l-5-4H3zM17 10l5 5m0-5-5 5',
  queue:'M3 6h18M3 12h11M3 18h9m5-4 5 3-5 3z',
  lyrics:'M5 3h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4l-3 3-3-3H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM7 9h10M7 13h6',
  user:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm-12 12a8 6 0 0 1 16 0',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  moon:'M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z',
  plus:'M5 12h14M12 5v14',close:'M6 6l12 12M6 18 18 6',check:'M4 12l5 5L20 6',
  music:'M9 17V5l11-2v12M9 8l11-2M9 17a3.5 2.5 0 1 1-7 0 3.5 2.5 0 0 1 7 0Zm11-2a3.5 2.5 0 1 1-7 0 3.5 2.5 0 0 1 7 0Z',
  radio:'M9 12a3 3 0 1 1 6 0 3 3 0 1 1-6 0ZM6.8 7a7 7 0 0 0 0 10M17.2 7a7 7 0 0 1 0 10M4 4a11 11 0 0 0 0 16M20 4a11 11 0 0 1 0 16',
  more:'M5 12h.01M12 12h.01M19 12h.01',upload:'M12 16V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  expand:'M9 4H4v5M15 4h5v5M4 15v5h5m6 0h5v-5',menu:'M3 6h18M3 12h18M3 18h18',
  disc:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Zm-8 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM6 12a6 6 0 0 1 6-6m0 12a6 6 0 0 0 6-6',
  trash:'M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7',
  lock:'M6 10h12a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1ZM8 10V7a4 4 0 0 1 8 0v3',
  wave:'M3 9v6m4.5-9v12M12 3v18m4.5-15v12M21 9v6'
};
export function icon(name,size=20,filled=false){
  return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+(filled||['play','pause','prev','next'].includes(name)?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(name==='more'?3.3:1.8)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
}
