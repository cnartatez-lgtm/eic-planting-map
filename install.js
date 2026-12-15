'use strict';
(()=>{
  const standalone=matchMedia('(display-mode: standalone)');
  const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||
    (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  function showInstall(){
    $('install').hidden=standalone.matches||navigator.standalone===true||!window.isSecureContext||location.protocol==='file:';
  }
  showInstall();
  standalone.addEventListener('change',showInstall);
  window.addEventListener('appinstalled',()=>{
    deferredInstall=null;
    $('install').hidden=true;
    toast('EIC Map installed');
  });
  async function promptInstall(){
    if(!deferredInstall)return false;
    const prompt=deferredInstall;
    deferredInstall=null;
    try{
      await prompt.prompt();
      if((await prompt.userChoice).outcome==='accepted')$('install').hidden=true;
      return true;
    }catch{return false}
  }
  $('install').onclick=async()=>{
    if(await promptInstall())return;
    const guide=apple?
      'Open this page in <b>Safari</b>. Tap <b>Share</b>, then <b>Add to Home Screen</b>. Choose <b>Open as Web App</b> if offered and tap <b>Add</b>.':
      /Android/i.test(navigator.userAgent)?
        'Open this page in <b>Chrome</b>. Tap <b>⋮</b> and look for <b>Install app</b>, <b>Add to Home screen</b> or <b>Install and create shortcut</b>. Select <b>Install</b> and confirm.':
        'Open this page in Chrome or Edge. Choose the install icon in the address bar or select <b>Install</b> in the browser menu.';
    modal('Install EIC Map','<p>'+guide+'</p><p class="small">Open the map online once to save the study data on this device. Lite works offline. Street details and the PDF need a connection.</p>');
  };

  if(!('serviceWorker' in navigator)||location.protocol==='file:')return;
  window.addEventListener('load',async()=>{
    try{
      const sw=navigator.serviceWorker;
      const registration=await sw.register('./sw.js',{scope:'./',updateViaCache:'none'});
      function offerUpdate(){
        if(!sw.controller||!registration.waiting)return;
        $('update').hidden=false;
        $('update').onclick=()=>{
          if(!registration.waiting)return location.reload();
          sw.addEventListener('controllerchange',()=>location.reload(),{once:true});
          registration.waiting.postMessage('activate');
        };
      }
      function watch(worker){
        if(!worker)return;
        worker.addEventListener('statechange',()=>{if(worker.state==='installed')offerUpdate()});
      }
      registration.addEventListener('updatefound',()=>watch(registration.installing));
      watch(registration.installing);
      offerUpdate();
      let checked=Date.now();
      document.addEventListener('visibilitychange',()=>{
        if(!document.hidden&&navigator.onLine&&Date.now()-checked>3600000){
          checked=Date.now();
          registration.update().catch(()=>{});
        }
      });
    }catch{
      if(navigator.onLine)toast('Offline storage unavailable. You can still use the map online.');
    }
  });
})();
