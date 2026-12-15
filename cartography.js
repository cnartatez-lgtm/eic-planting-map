// Keep the same filters, camera and selection when changing the base map.
function createAtlas({onMove, onClick, onReady, onReset}) {
  const box = document.getElementById('map');
  const status = document.getElementById('map-status');
  const lite = document.getElementById('lite');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const touch = matchMedia('(any-pointer:coarse)').matches || navigator.maxTouchPoints>0;
  let vector, raster, shapes, railTracks, railStops, features = [], ready = false;
  let railKey='',network=[[],[]],started=false,camera,watchdog,busy=false;
  function drawRail(routes,stations){
    network=[routes,stations];
    if(!ready)return;
    const key=routes.map(l=>l.id).join(',');
    if(railKey===key)return;
    railKey=key;
    if(vector){
      const lines=routes.map(({id,color,paths})=>({type:'Feature',properties:{id,color},
        geometry:{type:'MultiLineString',coordinates:paths.map(p=>p.map(([lat,lng])=>[lng,lat]))}}));
      const stops=stations.map(({lng,lat,name,routeIds})=>({type:'Feature',properties:{name,hub:routeIds.length>1},
        geometry:{type:'Point',coordinates:[lng,lat]}}));
      vector.getSource('rail-lines').setData({type:'FeatureCollection',features:lines});
      vector.getSource('rail-stops').setData({type:'FeatureCollection',features:stops});
    }else{
      railTracks.clearLayers();
      for (const l of routes)L.polyline(l.paths,{weight:3,opacity:.88,color:l.color,interactive:false}).addTo(railTracks);
      if(!stations.length){railStops.remove();return}
      railStops.points=stations.map(s=>({pt:raster.project([s.lat,s.lng],0),hub:s.routeIds.length>1}));
      if(raster.hasLayer(railStops))railStops.redraw();
      else railStops.addTo(raster);
    }
  }
  function showWarning(text) {
    status.hidden = !text;
    status.textContent = text;
  }
  function renderShapeData(data) {
    features = data;
    if (!ready) return;
    if (vector) {
      vector.getSource('indicators').setData({type:'FeatureCollection', features});
    } else {
      shapes.clearLayers();
      shapes.addData(features);
    }
  }
  function finish(local){
    ready=true;
    lite.disabled=busy=false;
    lite.setAttribute('aria-pressed',String(local));
    lite.title=local?'Switch to the detailed street map':'Use the lightweight offline map';
    renderShapeData(features);
    drawRail(...network);
    if(!started){started=true;onReady()}
    else onReset();
  }
  function localStart() {
    raster = L.map('map',{center:camera?[camera.lat,camera.lng]:[48.86,2.34],zoom:camera?camera.zoom+1:12,
      zoomSnap:0,zoomDelta:1,preferCanvas:true,minZoom:8,maxZoom:19,zoomControl:false,
      zoomAnimation:!reduced.matches,fadeAnimation:false,attributionControl:false,
      maxBounds:[[47.45,.2],[50.12,4.7]],maxBoundsViscosity:1});
    L.control.attribution({prefix:false}).addTo(raster);
    L.control.scale({imperial:false}).addTo(raster);
    localMap().addTo(raster);
    shapes=L.geoJSON(null,{interactive:false,style:f=>({
      color:f.properties.color,weight:f.properties.width,opacity:.65,fillOpacity:f.properties.opacity,
      dashArray:f.properties.district?'5 4':null
    })}).addTo(raster);
    railTracks=L.layerGroup().addTo(raster);
    // Draw the stops in a single canvas grid, not 715 independent Leaflet layers.
    raster.createPane('stations').style.zIndex=430;
    railStops=L.gridLayer({pane:'stations',tileSize:512,keepBuffer:1,updateWhenIdle:true});
    railStops.points=[];
    railStops.createTile=({x,y,z})=>{
      const tile=document.createElement('canvas'),size=512;
      tile.width=tile.height=size;
      const ctx=tile.getContext('2d');
      ctx.strokeStyle='#24384c';ctx.fillStyle='#fff';ctx.lineWidth=z<11?.9:1.3;
      const factor=2**z;
      for(const {pt,hub} of railStops.points){
        const a=pt.x*factor-x*size,b=pt.y*factor-y*size;
        if(a<-8||b<-8||a>size+8||b>size+8)continue;
        const r=hub?(z<11?2.3:4):(z<11?1.2:2.7);
        ctx.beginPath();ctx.arc(a,b,r,0,Math.PI*2);ctx.fill();ctx.stroke();
      }
      return tile;
    };
    raster.on('move',onMove);
    raster.on('resize zoomend',onReset);
    raster.on('click',e=>onClick([e.latlng.lng,e.latlng.lat]));
    finish(true);
  }
  async function change(local,manual=false){
    if(busy)return;
    if(!local&&!navigator.onLine){toast('Offline · Lite keeps all study layers available');return}
    lite.disabled=busy=true;
    const loaded=await mapBoot.engine(local);
    if(!loaded){
      lite.disabled=busy=false;
      if(!local&&!raster)return change(true);
      showWarning('Map files unavailable. Reconnect and reload the page.');
      return;
    }
    if(ready)camera=pos();
    ready=false;
    clearTimeout(watchdog);
    if(vector){const old=vector;vector=null;old.remove()}
    if(raster){raster.remove();raster=shapes=railTracks=railStops=null}
    box.replaceChildren();
    box.className='';
    railKey='';
    showWarning('');
    if(manual){
      try{localStorage.setItem('eic-map-lite',local?'1':'0')}catch{}
      toast(local?'Lite · Towns and study layers without street detail':'Detailed street map');
    }else if(local&&!navigator.onLine)toast('Offline · Lite map');
    else if(local&&(!mapBoot.local||started))toast('Street map unavailable · Using Lite');
    if(local)localStart();
    else vectorStart();
  }
  function fallback(){
    if(busy&&ready)return;
    busy=false;
    return change(true);
  }
  function start(){
    lite.onclick=()=>change(!raster,true);
    window.addEventListener('offline',()=>{if(vector)fallback()});
    window.addEventListener('online',()=>{if(raster)toast('Back online · Tap Lite for street detail')});
    change(mapBoot.local||!navigator.onLine);
  }
  function vectorStart() {
    try {
      if (!window.maplibregl)return fallback();
      vector=new maplibregl.Map({container:box,style:MAP_STYLE,
        center:camera?[camera.lng,camera.lat]:[2.34,48.86],
        zoom:camera?camera.zoom:10.6,minZoom:7,maxZoom:18,maxBounds:[[.2,47.45],[4.7,50.12]],
        dragRotate:false,touchPitch:false,pitchWithRotate:false,renderWorldCopies:false,
        pixelRatio:Math.min(devicePixelRatio,touch?1.25:2),
        attributionControl:false,fadeDuration:touch?0:100,canvasContextAttributes:{antialias:!touch}});
      if(!vector.getCanvas().getContext('webgl2'))return fallback();
    } catch {return fallback();}
    const owner=vector;
    vector.touchZoomRotate.disableRotation();
    vector.keyboard.disableRotation();
    vector.addControl(new maplibregl.AttributionControl({compact:innerWidth<740}));
    vector.addControl(new maplibregl.ScaleControl({maxWidth:100,unit:'metric'}),'bottom-left');
    let failures=0,baseLoaded=false;
    vector.on('webglcontextlost',()=>{if(vector===owner)fallback()});
    vector.on('error',e=>{
      if (vector!==owner||busy&&ready) return;
      if (e.sourceId==='openmaptiles' && (++failures>4 || !e.tile))fallback();
    });
    vector.on('sourcedata',e=>{if(e.sourceId==='openmaptiles' && e.tile && e.tile.state==='loaded'){baseLoaded=true;failures=0}});
    vector.on('move',onMove);
    vector.on('resize',onReset);
    vector.on('zoomend',onReset);
    vector.on('click',e=>onClick([e.lngLat.lng,e.lngLat.lat]));
    vector.on('style.load',()=>{
      if (vector!==owner) return;
      vector.addSource('indicators',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
      const before=MAP_STYLE.layers.find(l=>l.type==='symbol').id;
      vector.addLayer({id:'indicator-fill',type:'fill',source:'indicators',
        paint:{'fill-color':['get','color'],'fill-opacity':['get','opacity']}},before);
      vector.addLayer({id:'indicator-line',type:'line',source:'indicators',
        filter:['!=',['get','district'],true],
        paint:{'line-color':['get','color'],'line-width':['get','width'],'line-opacity':.64}},before);
      vector.addLayer({id:'district-line',type:'line',source:'indicators',
        filter:['==',['get','district'],true],
        paint:{'line-color':['get','color'],'line-width':['get','width'],'line-opacity':.85,'line-dasharray':[4,3]}},before);
      for(const id of ['rail-lines','rail-stops'])vector.addSource(id,{type:'geojson',data:{type:'FeatureCollection',features:[]}});
      const lineStyle={type:'line',source:'rail-lines',layout:{'line-cap':'round','line-join':'round'}};
      vector.addLayer({...lineStyle,id:'rail-casing',paint:{'line-color':'#ffffff','line-opacity':.82,
        'line-width':['interpolate',['linear'],['zoom'],7,1.8,11,4.4,14,7]}},before);
      vector.addLayer({...lineStyle,id:'rail-color',paint:{'line-color':['get','color'],'line-opacity':.9,
        'line-width':['interpolate',['linear'],['zoom'],7,1,11,2.7,14,4.5]}},before);
      vector.addLayer({id:'rail-points',type:'circle',source:'rail-stops',paint:{
        'circle-radius':['interpolate',['linear'],['zoom'],8,['case',['get','hub'],2,.55],11,['case',['get','hub'],3.8,1.8],14,['case',['get','hub'],6,4]],
        'circle-color':'#fff','circle-stroke-color':'#203a50','circle-stroke-width':['interpolate',['linear'],['zoom'],8,.45,11,1.1,14,2]}},before);
      vector.addLayer({id:'rail-names',type:'symbol',source:'rail-stops',minzoom:11.5,
        layout:{'text-field':['get','name'],'text-font':['Noto Sans Regular'],'text-size':12,
          'text-anchor':'top','text-max-width':10,'text-offset':[0,.66],'text-padding':6},
        paint:{'text-color':'#18374f','text-halo-color':'white','text-halo-width':1.7}},before);
      finish(false);
    });
    watchdog=setTimeout(()=>{if(vector===owner&&!baseLoaded)fallback()},10000);
  }
  const pos = () => {
    const m=vector||raster, c=m.getCenter();
    return {lng:c.lng,lat:c.lat,zoom:m.getZoom()-(raster?1:0)};
  };
  function go(point,z,offset=[0,0],instant=false) {
    if (!ready) return;
    const duration=instant||reduced.matches?0:touch?290:420;
    if (vector) vector.easeTo({center:point,zoom:z,offset,duration,essential:false});
    else {
      const px=raster.project([point[1],point[0]],z+1).subtract(offset);
      raster.setView(raster.unproject(px,z+1),z+1,{animate:false});
    }
  }
  function project(p) {
    return vector?vector.project([p.lng,p.lat]):raster.latLngToContainerPoint([p.lat,p.lng]);
  }
  function zoomBy(n) {
    if (!ready)return;
    if(vector)vector.zoomTo(vector.getZoom()+n,{duration:reduced.matches?0:touch?170:240});
    else raster.setZoom(raster.getZoom()+n,{animate:false});
  }
  return {start,pos,go,project,zoomBy,renderShapeData,drawRail,isReady:()=>ready,isLite:()=>!!raster};
}

// Ray casting includes islands and excludes holes in municipal boundaries.
function containsPoint(geometry,[x,y]) {
  const ringContains=ring=>{
    let inside=false;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
      const [a,b]=ring[i],[c,d]=ring[j];
      if ((b>y)!==(d>y) && x<(c-a)*(y-b)/(d-b)+a) inside=!inside;
    }
    return inside;
  };
  const inPolygon=rings=>ringContains(rings[0])&&!rings.slice(1).some(ringContains);
  return geometry.type==='Polygon'?inPolygon(geometry.coordinates):geometry.coordinates.some(inPolygon);
}
