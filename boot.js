'use strict';
// Download one renderer. The local map has no WebGL, tile server or glyph dependency.
const mapBoot=(()=>{
  let lite=false;
  try{lite=localStorage.getItem('eic-map-lite')==='1'}catch{}
  const scripts=new Map();
  function load(src){
    if(!scripts.has(src))scripts.set(src,new Promise(resolve=>{
      const script=document.createElement('script');
      script.onload=()=>resolve(true);
      script.onerror=()=>{scripts.delete(src);resolve(false)};
      script.src=src;
      document.head.append(script);
    }));
    return scripts.get(src);
  }
  function engine(local){
    return local?Promise.all(['vendor/leaflet.js','data/landmarks.js','local-map.js?v=3'].map(load)).then(results=>results.every(Boolean)):
      load('vendor/maplibre-gl.js');
  }
  const local=lite||!navigator.onLine;
  engine(local);
  return {local,engine};
})();
let deferredInstall;
window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();
  deferredInstall=event;
});
