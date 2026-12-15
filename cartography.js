// The same overlay controls both the vector map and the WebGL-free fallback.
function createAtlas({onMove, onClick, onReady}) {
  const box = document.getElementById('map');
  const status = document.getElementById('map-status');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let vector, raster, shapes, railTracks, railStops, features = [], ready = false, didMove = false;
  let railKey='';
  function drawRail(routes,stations){
    if(!ready)return;
    const key=routes.map(l=>l.id).join(',');
    if(railKey===key)return;
    railKey=key;
    const lines=routes.map(({id,color,paths})=>({type:'Feature',properties:{id,color},
      geometry:{type:'MultiLineString',coordinates:paths.map(p=>p.map(([lat,lng])=>[lng,lat]))}}));
    const stops=stations.map(({lng,lat,name,routeIds})=>({type:'Feature',properties:{name,hub:routeIds.length>1},
      geometry:{type:'Point',coordinates:[lng,lat]}}));
    if(vector){
      vector.getSource('rail-lines').setData({type:'FeatureCollection',features:lines});
      vector.getSource('rail-stops').setData({type:'FeatureCollection',features:stops});
    }else{
      railTracks.clearLayers();
      railStops.clearLayers();
      for (const l of routes)L.polyline(l.paths,{weight:3,opacity:.88,color:l.color,interactive:false}).addTo(railTracks);
      for (const s of stations){
        L.circleMarker([s.lat,s.lng],{radius:s.routeIds.length>1?4:2.7,color:'#24384c',
          fillColor:'#fff',fillOpacity:1,weight:1.3,interactive:false}).addTo(railStops);
      }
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
  function loadRaster() {
    if (vector) {vector.remove(); vector = null;}
    box.replaceChildren();
    ready = false;
    railKey='';
    const script = document.createElement('script');
    script.src = 'vendor/leaflet.js';
    script.onload = () => {
      raster = L.map('map',{center:[48.86,2.34],zoom:12,zoomSnap:0,zoomDelta:1,preferCanvas:true,
        minZoom:8,maxZoom:19,zoomControl:false,zoomAnimation:false,fadeAnimation:false,
        maxBounds:[[47.45,.2],[50.12,4.7]],maxBoundsViscosity:1});
      let errors=0;
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
        maxZoom:19, attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      }).on('tileerror',()=>{if(++errors>4)showWarning('Base map unavailable. Check your connection. The directory is still available.')})
        .on('tileload',()=>{errors=0;showWarning('')}).addTo(raster);
      shapes=L.geoJSON(null,{interactive:false,style:f=>({
        color:f.properties.color,weight:f.properties.width,opacity:.65,fillOpacity:f.properties.opacity,
        dashArray:f.properties.district?'5 4':null
      })}).addTo(raster);
      railTracks=L.layerGroup().addTo(raster);
      railStops=L.layerGroup().addTo(raster);
      raster.on('move resize zoom',onMove);
      raster.on('click',e=>onClick([e.latlng.lng,e.latlng.lat]));
      ready=true;
      onReady();
      renderShapeData(features);
    };
    document.head.append(script);
  }
  function start() {
    try {
      if (!window.maplibregl || !document.createElement('canvas').getContext('webgl2')) return loadRaster();
      vector=new maplibregl.Map({container:box,style:MAP_STYLE,center:[2.34,48.86],
        zoom:10.6,minZoom:7,maxZoom:18,maxBounds:[[.2,47.45],[4.7,50.12]],
        dragRotate:false,touchPitch:false,pitchWithRotate:false,renderWorldCopies:false,
        attributionControl:false,fadeDuration:100,canvasContextAttributes:{antialias:true}});
    } catch {return loadRaster();}
    vector.touchZoomRotate.disableRotation();
    vector.addControl(new maplibregl.AttributionControl({compact:innerWidth<740}));
    vector.addControl(new maplibregl.ScaleControl({maxWidth:100,unit:'metric'}),'bottom-left');
    let failures=0,baseLoaded=false;
    vector.on('error',e=>{
      if (!vector) return;
      if (e.sourceId==='openmaptiles' && !baseLoaded && (++failures>4 || !e.tile)) loadRaster();
    });
    vector.on('sourcedata',e=>{if(e.sourceId==='openmaptiles' && e.tile && e.tile.state==='loaded') baseLoaded=true;});
    vector.on('move',()=>{didMove=true;onMove()});
    vector.on('click',e=>onClick([e.lngLat.lng,e.lngLat.lat]));
    vector.on('style.load',()=>{
      if (!vector) return;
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
      ready=true;
      onReady();
      renderShapeData(features);
    });
    setTimeout(()=>{if(vector && !baseLoaded && !vector.areTilesLoaded() && !didMove)loadRaster();},12000);
  }
  const pos = () => {
    const m=vector||raster, c=m.getCenter();
    return {lng:c.lng,lat:c.lat,zoom:m.getZoom()-(raster?1:0)};
  };
  function go(point,z,offset=[0,0],instant=false) {
    if (!ready) return;
    const duration=instant||reduced.matches?0:480;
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
    if(vector)vector.zoomTo(vector.getZoom()+n,{duration:reduced.matches?0:270});
    else raster.setZoom(raster.getZoom()+n);
  }
  return {start,pos,go,project,zoomBy,renderShapeData,drawRail,isReady:()=>ready};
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
