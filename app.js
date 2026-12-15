'use strict';
const $=id=>document.getElementById(id);
const small=matchMedia('(max-width:740px), (min-width:741px) and (max-width:1024px) and (orientation:portrait)');
const format=n=>Number(n).toLocaleString('en-GB');
const icon=(name,size=19)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]||''}</svg>`;
const safe=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const labels={
  church:{name:'International churches',short:'Churches',desc:'Protestant & evangelical',icon:'church',color:'#cd5a13',tint:'#fff0e5'},
  plant:{name:'Planting opportunities',short:'Planting',desc:'Church gaps & residential clues',icon:'star',color:'#aa345c',tint:'#ffebf0'},
  rail:{name:'Rail connections',short:'Rail',desc:'Métro, RER & Transilien',icon:'train-front',color:'#254b64',tint:'#e6f0f6'},
  work:{name:'Work hubs',short:'Work',desc:'Non-French workers · 2023 census',icon:'briefcase-business',color:'#396baf',tint:'#eaf1fc'},
  study:{name:'International students',short:'Students',desc:'University enrolments · 2024–25',icon:'graduation-cap',color:'#008478',tint:'#e2f5ef'},
  home:{name:'Residential areas',short:'Residents',desc:'British, US & Canadian residents',icon:'house',color:'#8058ad',tint:'#f2ecfa'},
  school:{name:'English school programmes',short:'Schools',desc:'British & American sections',icon:'book-open',color:'#ac7414',tint:'#fff4da'}
};
const keys=Object.keys(labels);
const palette=k=>`--color:${labels[k].color};--tint:${labels[k].tint}`;
const withLayer=(rows,layer,level)=>rows.map(r=>({...r,layer,level}));
const {departments,districts,areas,programs,region}=RESIDENTS;
const candidates=buildCandidates();
const records=[
  ...withLayer(CHURCHES,'church','venue'),
  ...candidates,
  ...PLACES.map(r=>({...r,geometry:ZONES[r.id.split('-')[1]]})),
  ...withLayer(departments,'home','department'),...withLayer(districts,'home','district'),
  ...withLayer(areas,'home','clue'),...withLayer(programs,'school','programme')
];
const byId=new Map([...records,...stationRecords].map(r=>[r.id,r]));
const hasEnglish=r=>r.language?.includes('English')&&!r.language.includes('to confirm');
const nationalities={total:'All three',uk:'British',us:'US',ca:'Canadian'};
const languages={all:'All churches · '+CHURCHES.length,english:'English · '+CHURCHES.filter(hasEnglish).length};
const queryParams=new URLSearchParams(location.hash.slice(1));
setRailFilter(queryParams);
let gap=[3,5,8].includes(+queryParams.get('gap'))?+queryParams.get('gap'):3;
const active=new Set(queryParams.has('layers')?queryParams.get('layers').split(',').filter(k=>keys.includes(k)):['church']);
let nation=Object.hasOwn(nationalities,queryParams.get('nation'))?queryParams.get('nation'):'total';
let churchFilter=queryParams.get('english')==='1'?'english':'all';
const examples=new Set((queryParams.get('examples')||'').split(',').filter(k=>['work','study'].includes(k)));
let page='layers',chosen=null,previous='layers',category='all',subset=[],saved=new Set(),pendingFrame=false;
let lastListY=0,lastListCategory='',hasStorage=true;
try {saved=new Set((JSON.parse(localStorage.getItem('eic-prayer')||'[]')).filter(id=>byId.has(id)))}catch{hasStorage=false}
const atlas=createAtlas({onReady:ready,onClick:mapClick,onMove:movePins,onReset:queuePins});
const isEIC=r=>r.id.startsWith('eic-');
const val=r=>r.geometry&&r.layer==='home'?r[nation]:r.metric??r.count;
function visible(r){
  if(!active.has(r.layer))return false;
  if(r.layer==='plant'&&r.nearest.km<gap)return false;
  if(r.layer==='church'&&churchFilter==='english')return hasEnglish(r);
  if(examples.has(r.layer)&&!r.english)return false;
  return r.level!=='clue'||nation==='total'||r.group===nation;
}
function ready(){
  const center=['lng','lat','z'].map(k=>Number(queryParams.get(k)));
  const selected=byId.get(queryParams.get('place'));
  if(center[0]>.2&&center[0]<4.7&&center[1]>47.45&&center[1]<50.12&&center[2]>=7&&center[2]<=18){
    atlas.go(center.slice(0,2),center[2],[0,0],true);
  } else if(active.has('plant'))fitCandidates(true);
  else home(true);
  if(selected) openRecord(selected,false);
  refresh();
}
function offset(){
  if(small.matches){
    const y=['detail','probe'].includes(page)?$('panel').getBoundingClientRect().height:110;
    return [0,(y-70)/2];
  }
  return [$('panel').hidden?0:Math.min(innerWidth*.205,185),0];
}
function home(instant=false){
  const areaWidth=Math.max(300,innerWidth-(small.matches?0:380));
  const z=Math.min(11.4,Math.max(9.65,Math.log2(areaWidth/0.505)));
  atlas.go([2.316,48.861],z,offset(),instant);
}
function fitCandidates(instant=false){
  const rows=candidates.filter(r=>r.nearest.km>=gap);
  if(!rows.length)return;
  const lng=rows.map(r=>r.lng),lat=rows.map(r=>r.lat);
  const left=Math.min(...lng),right=Math.max(...lng),top=Math.max(...lat),bottom=Math.min(...lat);
  const width=innerWidth-(small.matches?86:520);
  const z=Math.log2(Math.max(200,width)*360/512/Math.max(.35,right-left));
  const move=offset();
  atlas.go([(left+right)/2,(top+bottom)/2],Math.max(7.5,Math.min(z,10.6)),[move[0]-22,move[1]],instant);
}
function toast(message){
  $('toast').textContent=message;
  $('toast').hidden=false;
  clearTimeout(toast.timer);
  toast.timer=setTimeout(()=>$('toast').hidden=true,2600);
}
function refresh(){
  $('layers').innerHTML=keys.map(k=>{
    const l=labels[k];
    const description=examples.has(k)?'With examples of English use':l.desc;
    const options=!active.has(k)?'':k==='church'?group(languages,churchFilter,'worship'):
      k==='plant'?plantOptions():k==='rail'?railControls():k==='home'?group(nationalities,nation,'nation'):'';
    return `<button class="layer" style="${palette(k)}" role="switch" aria-checked="${active.has(k)}" data-layer="${k}"><span class="iconbox">${icon(l.icon)}</span><span class="copy"><b>${l.name}</b><small>${description}</small></span><span class="toggle"></span></button>${options}`;
  }).join('');
  $('all').textContent=active.size===keys.length?'Clear all':'Show all';
  $('active-total').textContent=active.size;
  $('saved-total').textContent=saved.size;
  const homeOn=active.has('home');
  const hints=[];
  if(homeOn)hints.push('Dashed borders mark districts. Lettered pins are local leads.');
  if(active.has('study')||active.has('work'))hints.push('Select a shaded area to see its counts.');
  if(active.has('school')&&active.size===1)hints.push('School symbols show programmes by area.');
  if(hints.length)hints.push('Counts do not measure English use.');
  if(!active.size)hints.push('Select a layer to explore the region.');
  $('layer-key').hidden=!hints.length;
  const scales=['work','study','home'].filter(k=>active.has(k)).map(k=>{
    const values=records.filter(r=>visible(r)&&r.geometry&&r.layer===k&&r.level!=='district').map(val);
    return `<div class="scale" style="${palette(k)}"><strong>${labels[k].short}</strong>${format(Math.min(...values))}<span></span>${format(Math.max(...values))}<button data-cat="${k}">List</button></div>`;
  });
  $('layer-key').innerHTML=scales.join('')+hints.join(' ');
  shapes();
  queuePins();
}
function group(options,current,key){
  return `<div class="group">${Object.entries(options).map(([v,n])=>`<button data-${key}="${v}" aria-pressed="${v===current}">${n}</button>`).join('')}</div>`;
}
let previousShapes='';
function shapes(){
  atlas.drawRail(active.has('rail')?selectedRoutes:[],active.has('rail')?stationView:[]);
  const sequence=['home','work','study','plant'].filter(k=>active.has(k));
  const key=[sequence.join(','),nation,gap,[...examples].join(','),chosen?.geometry?chosen.id:''].join('|');
  if(key===previousShapes)return;
  previousShapes=key;
  const features=[];
  for(const k of sequence){
    const rows=records.filter(r=>visible(r)&&r.geometry&&r.layer===k);
    const max=k==='plant'?1:Math.max(...rows.map(val));
    for(const r of rows){
      const emphasis=chosen===r;
      const weight=k==='plant'?(4-r.rank)/3:Math.sqrt(val(r)/max);
      const alpha=sequence.length>1?.66:1;
      const opacity=emphasis?.32:r.level==='district'?0:(.055+.29*weight)*alpha;
      features.push({type:'Feature',geometry:r.geometry,properties:{id:r.id,color:labels[k].color,opacity,
        district:r.level==='district',width:emphasis?3:k==='plant'?2:r.level==='district'?1.5:1}});
    }
  }
  if(chosen?.layer==='plant')features.push({type:'Feature',geometry:circleAround(chosen,gap),
    properties:{id:'radius',color:labels.plant.color,opacity:.025,district:true,width:1.75}});
  atlas.renderShapeData(features);
}
function queuePins(){
  if(!atlas.isReady()||pendingFrame)return;
  pendingFrame=true;
  requestAnimationFrame(()=>{pendingFrame=false;if(atlas.isReady())paintPins()});
}
function mapClick(point){
  hideSearch();
  if(small.matches&&page==='layers'&&!$('panel').classList.contains('compact')){compact(true);return;}
  const rows=records.filter(r=>visible(r)&&r.geometry&&containsPoint(r.geometry,point));
  const station=nearestStop(point);
  if(station)return openRecord(station);
  if(active.has('rail'))return railProbe(point,rows);
  if(!rows.length){showLayers();return;}
  if(rows.length===1)openRecord(rows[0],false);
  else openSubset(rows,'Layers here');
}
function tipFor(rows,cluster){
  if(cluster&&rows[0].layer==='plant')return rows.length+' areas · Select to compare';
  if(cluster)return `${rows.length} churches · Select to explore`;
  const r=rows[0];
  return `${safe(r.name)}<small>${safe(subtitle(r))}</small>`;
}
const currentPins=new Map();
const plane=$('pin-plane');
let anchor,settlePins;
// Panning translates the whole plane. Re-cluster only when we approach its
// pre-rendered edge, change scale substantially, or finish a pinch gesture.
function movePins(){
  if(!atlas.isReady()||pendingFrame)return;
  if(!anchor)return queuePins();
  const {x,y}=atlas.project(anchor.center);
  const dz=atlas.pos().zoom-anchor.center.zoom, scale=2**dz;
  const dx=x-anchor.x*scale,dy=y-anchor.y*scale;
  if(Math.abs(dz)>.16||Math.abs(x-anchor.x)>112||Math.abs(y-anchor.y)>112){
    paintPins();
    return;
  }
  if(!$('tip').hidden)$('tip').hidden=true;
  plane.style.transform='translate3d('+dx+'px,'+dy+'px,0) scale('+scale+')';
  clearTimeout(settlePins);
  if(dz)settlePins=setTimeout(queuePins,90);
}
function paintPins(){
  clearTimeout(settlePins);
  $('tip').hidden=true;
  const center=atlas.pos(),{x,y}=atlas.project(center);
  anchor={center,x,y};
  plane.style.transform='';
  const point=r=>({...atlas.project(r),r});
  const zoom=center.zoom,w=innerWidth,h=innerHeight;
  const inRange=({x,y})=>x>=-210&&x<=w+210&&y>=-210&&y<=h+210;
  const points=records.filter(visible).map(point).filter(inRange);
  const placed=[],used=new Set();
  function overlaps(x,y,d){
    return placed.some(p=>(p.x-x)**2+(p.y-y)**2<((p.d+d)/2+4)**2);
  }
  function place(rows,x,y,d,extra='',label=''){
    const r=rows[0],cluster=rows.length>1,k=r.layer,l=labels[k];
    const id=rows.map(a=>a.id).join('|')+':'+extra+':'+label+':'+nation;
    let btn=currentPins.get(id);
    const eic=isEIC(r),plant=k==='plant';
    if(!btn){
      btn=document.createElement('button');
      btn.className='pin '+(cluster&&!eic&&!plant?'cluster':k)+(eic?' eic':'')+(r===chosen?' selected':'')+' '+extra;
      const name=cluster?(plant?rows.length+' planting areas':eic?r.name+' and nearby churches':rows.length+' nearby churches'):r.name;
      btn.setAttribute('aria-label',name);
      const symbol=eic?'<img src="assets/eic.svg" alt="">':cluster&&!plant?rows.length:r.level==='clue'?r.group.toUpperCase():icon(l.icon);
      btn.innerHTML=`<span class="dot">${symbol}</span>${label?`<span class="placename">${safe(label)}</span>`:''}`;
      if(cluster&&(eic||plant))btn.innerHTML+='<span class="multi">'+rows.length+'</span>';
      btn.onclick=()=>{hideSearch();if(cluster)openSubset(rows,plant?'Planting areas':'Nearby churches',true);else openRecord(r);};
      btn.onmouseenter=btn.onfocus=()=>{
        if(matchMedia('(pointer:coarse)').matches)return;
        const box=btn.getBoundingClientRect(),t=$('tip');
        t.innerHTML=tipFor(rows,cluster);
        t.hidden=false;
        t.style.left=Math.max(120,Math.min(innerWidth-120,box.left+box.width/2))+'px';
        t.style.top=(box.top<78?box.bottom+t.offsetHeight+9:box.top-9)+'px';
      };
      btn.onmouseleave=btn.onblur=()=>$('tip').hidden=true;
      plane.append(btn);
      currentPins.set(id,btn);
    }
    btn.classList.toggle('selected',r===chosen);
    btn.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)';
    if(btn.style.getPropertyValue('--diam')!==d+'px'){
      btn.style.setProperty('--diam',d+'px');
      btn.style.setProperty('--color',l.color);
      btn.style.setProperty('--tint',l.tint);
      btn.style.zIndex=eic?3:cluster?2:1;
    }
    placed.push({x,y:y-((!cluster||eic)&&k==='church'?15:0),d});
    if(label)placed.push({x,y:y+19,d:54});
    used.add(id);
  }
  const churches=points.filter(p=>p.r.layer==='church').sort((a,b)=>Number(b.r===chosen)-Number(a.r===chosen));
  const groups=[];
  for(const p of churches){
    const group=groups.find(g=>Math.hypot(g.x-p.x,g.y-p.y)<(zoom<10?48:43));
    if(group){
      group.rows.push(p.r);
      if(!isEIC(group.rows[0])&&group.rows[0]!==chosen){
        group.x+=(p.x-group.x)/group.rows.length;
        group.y+=(p.y-group.y)/group.rows.length;
      }
    }else groups.push({rows:[p.r],x:p.x,y:p.y});
  }
  for(const g of groups){
    const eic=isEIC(g.rows[0]);
    const d=g.rows.length>1&&!eic?Math.min(48,33+g.rows.length*1.6):34;
    const label=eic&&zoom>=9.3?(g.rows[0].id==='eic-rueil'?'EIC Rueil':'EIC Rive Gauche'):'';
    const blocked=groups.some(h=>g!==h&&Math.abs(h.x-g.x)<(label.length*3.2+23)&&Math.abs(h.y-g.y-21)<32);
    place(g.rows,g.x,g.y,d,'',blocked?'':label);
  }
  const plantGroups=[];
  for(const p of points.filter(p=>p.r.layer==='plant').sort((a,b)=>Number(b.r===chosen)-Number(a.r===chosen))){
    const nearby=plantGroups.find(g=>Math.hypot(g.x-p.x,g.y-p.y)<(zoom<9.5?33:41));
    if(nearby)nearby.rows.push(p.r);
    else plantGroups.push({rows:[p.r],x:p.x,y:p.y});
  }
  for(const g of plantGroups){
    place(g.rows,g.x,g.y,zoom<9.5?28:35,g.rows.some(r=>r.rank===1)?'first':'explore');
  }
  if(chosen?.layer==='rail'){
    const p=atlas.project(chosen);
    place([chosen],p.x,p.y,34,'',chosen.name);
  }
  if(probe){
    const p=atlas.project(probe);
    $('probe').style.cssText='left:'+p.x+'px;top:'+p.y+'px';
  }
  $('probe').hidden=!probe;
  const other=points.filter(p=>!['church','plant'].includes(p.r.layer));
  const strength=r=>r===chosen?10:r.level==='clue'?1.2:r.level==='district'?.5:
    Math.sqrt(val(r)/({home:17700,work:28000,study:15000,school:8}[r.layer]));
  other.sort((a,b)=>strength(b.r)-strength(a.r));
  for(const {x,y,r} of other){
    const clue=r.level==='clue';
    if(zoom<9.3&&clue&&chosen!==r)continue;
    const d=clue?30:Math.round(24+Math.min(strength(r),1)*13);
    if(overlaps(x,y,d+(zoom<10?30:zoom<11.5?15:3))&&r!==chosen)continue;
    place([r],x,y,d,clue?'clue':'');
  }
  for(const [id,btn] of currentPins)if(!used.has(id)){btn.remove();currentPins.delete(id)}
}

function compact(c){
  $('panel').hidden=false;
  $('restore').hidden=true;
  $('panel').classList.toggle('compact',c&&small.matches);
  $('mobile-layers').setAttribute('aria-pressed',!c&&page==='layers');
  $('collapse').innerHTML=icon(small.matches?(c?'chevron-down':'chevron-up'):'panel-left-close');
  $('collapse').ariaLabel=small.matches&&c?'Show layers':'Collapse panel';
}
function switchPage(p){
  listObserver?.disconnect();
  listObserver=null;
  page=p;
  probe=null;
  if(p!=='detail')chosen=null;
  $('main-panel').hidden=p!=='layers';
  $('sub-panel').hidden=p==='layers';
  if(p==='layers')$('sub-panel').replaceChildren();
  $('panel').classList.toggle('detail-mode',p==='detail'||p==='probe');
  $('map-tab').setAttribute('aria-pressed',!['list','saved','subset'].includes(p));
  $('list-tab').setAttribute('aria-pressed',['list','subset'].includes(p));
  $('mobile-list').setAttribute('aria-pressed',p==='list');
  $('mobile-saved').setAttribute('aria-pressed',p==='saved');
  $('sub-panel').scrollTop=0;
  compact(false);
  hideSearch();
  shapes();
  queuePins();
}
function showLayers(collapse=small.matches){
  switchPage('layers');
  compact(collapse);
  refresh();
}
function heading(name,back=false){
  return `<div class="line subheading">${back?`<button class="plain" data-back aria-label="Go back">${icon('arrow-left')}</button>`:''}<h2>${safe(name)}</h2><button class="plain" data-close title="Back to map" aria-label="Back to map">${icon('x')}</button></div>`;
}
function subtitle(r){
  if(r.layer==='plant'){
    const connections=railAccess(r).routes.map(k=>routeIndex.get(k).name);
    return priorityLabels[r.rank]+' · '+fmtKm(r.nearest.km)+' to nearest listed church · '+(connections.join(', ')||'No rail')+' within 1 km';
  }
  if(r.layer==='rail')return r.area;
  if(r.layer==='church')return r.area+' · '+r.language;
  if(r.level==='clue')return nationalities[r.group]+' community lead · '+r.source.split(' · ')[0];
  if(r.layer==='home')return (r.level==='district'?'District':'Department')+' · '+format(val(r))+' '+(nation==='total'?'UK, US & Canadian':nationalities[nation])+' residents';
  if(r.layer==='school')return r.uk+' British · '+r.us+' American programmes';
  return r.area+' · '+format(r.metric)+' '+r.metricLabel;
}
function row(r,metric=true){
  const k=r.layer,l=labels[k];
  const numeric=metric&&val(r)!=null;
  const desc=numeric?(k==='home'?(r.level==='district'?'Administrative district':'Department')+' · '+nationalities[nation]:k==='school'?subtitle(r):r.area):subtitle(r);
  return `<button class="item" data-id="${r.id}" style="${palette(k)}"><span class="iconbox">${icon(r.level==='clue'?'map-pin':l.icon)}</span><span class="copy"><b>${safe(r.name)}</b><small>${safe(desc)}</small></span>${numeric?`<span class="number">${format(val(r))}</span>`:icon('chevron-right')}</button>`;
}
let listObserver,lastRendered=0;
function renderDirectory(present,cat,restore){
  const directory=$('sub-panel').querySelector('.directory');
  if(!present.length)return;
  const more=document.createElement('button');
  more.className='secondary next-page';
  let count=0;
  function append(amount){
    if(!directory.isConnected)return;
    more.remove();
    const batch=present.slice(count,count+amount);
    directory.insertAdjacentHTML('beforeend',batch.map(r=>row(r,cat!=='all')).join(''));
    count+=batch.length;
    lastRendered=count;
    if(count<present.length){
      more.textContent='Show more · '+(present.length-count)+' left';
      directory.append(more);
      listObserver?.observe(more);
    }else listObserver?.disconnect();
  }
  more.onclick=()=>append(48);
  if('IntersectionObserver' in window){
    listObserver=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)&&more.isConnected)append(48);
    },{root:$('sub-panel'),rootMargin:'500px 0px'});
  }
  append(present.length<=90?present.length:restore?Math.max(48,lastRendered):48);
}
function openList(cat='all',restore=false){
  category=cat;
  switchPage('list');
  const present=cat==='rail'?stationView.map(s=>byId.get(s.id)):cat==='all'?records.filter(visible):records.filter(r=>r.layer===cat&&
    (cat!=='plant'||r.nearest.km>=gap)&&
    (cat!=='church'||churchFilter==='all'||hasEnglish(r))&&
    (!examples.has(cat)||r.english)&&
    (r.level!=='clue'||nation==='total'||r.group===nation));
  const buttons=['all',...keys].map(k=>`<button data-cat="${k}" style="${k==='all'?'':palette(k)}" aria-pressed="${cat===k}">${k==='all'?'On map':labels[k].short}</button>`).join('');
  const descriptions={
    all:'Places across the selected layers. Rail stops are listed separately under Rail.',
    plant:'Town halls at least '+gap+' km from a listed international Protestant or evangelical church. Check local congregations before drawing conclusions.',
    rail:'Regular stations and interchanges across Île-de-France. Use search to find a station by name.',
    church:'Includes services and interpretation on request or on selected dates. Check with each church before visiting.',
    work:'Estimated non-French workers in 2023 by workplace, ranked by count.',
    study:'International mobility enrolments in 2024–25 by registration area, ranked by count.',
    home:'Residents by nationality in 2023. District totals are already included in the departments. Local leads have no population estimate.',
    school:'British and American programmes by area in the 2026 education directory.'
  };
  if(!['all','plant'].includes(cat))present.sort((a,b)=>(b.level==='department')-(a.level==='department')||(val(b)||0)-(val(a)||0)||a.name.localeCompare(b.name));
  const filters=cat==='church'?group(languages,churchFilter,'language'):cat==='home'?group(nationalities,nation,'nation'):
    cat==='plant'?group({3:'3 km',5:'5 km',8:'8 km'},String(gap),'gap'):cat==='rail'?railControls():
    ['study','work'].includes(cat)?group({all:'All areas',en:'English examples'},examples.has(cat)?'en':'all','examples'):'';
  if(examples.has(cat))descriptions[cat]+=' Each place has a documented example of English use. The count still covers all nationalities in the indicator.';
  const isolate=cat==='all'?'':`<button class="list-only" data-only="${cat}">${icon('map')}Show only this layer</button>`;
  const empty='<div class="empty">No layers selected. Choose a category above to explore places.</div>';
  $('sub-panel').innerHTML=heading('Places · '+present.length)+`<div class="filters">${buttons}</div>${filters}<p class="small list-note">${descriptions[cat]}</p>${isolate}<div class="directory">${present.length?'':empty}</div>`;
  renderDirectory(present,cat,restore);
  if(restore)$('sub-panel').scrollTop=lastListY;
}
function openSaved(){
  switchPage('saved');
  const rows=Array.from(saved).map(id=>byId.get(id));
  $('sub-panel').innerHTML=heading('Prayer list · '+saved.size)+
    `<p class="small">${hasStorage?'Saved in this browser only. Shared links leave your prayer list private.':'Browser storage is disabled. Saves last for this visit only.'}</p>`+
    (rows.length?`<div class="directory">${rows.map(r=>row(r,false)).join('')}</div><button id="export" class="secondary">${icon('download')}Download prayer list</button>`:
    `<div class="empty">${icon('bookmark')}Select a place on the map and save it here for your next prayer meeting.</div>`);
}
function openSubset(rows,title,zoomIn=false){
  subset={rows,title};
  switchPage('subset');
  $('sub-panel').innerHTML=heading(title+' · '+rows.length)+rows.map(r=>row(r,false)).join('');
  if(zoomIn){
    const center=['lng','lat'].map(prop=>rows.reduce((s,r)=>s+r[prop],0)/rows.length);
    atlas.go(center,Math.min(16,atlas.pos().zoom+1.6),offset());
  }
}
function prayer(r){
  switch(r.layer){
    case 'plant':return 'Pray for wisdom about '+r.name+'. Which local leaders could help verify the languages families use, existing ministries and practical Sunday journeys?';
    case 'rail':return 'Pray for people travelling through '+r.name+'. Ask how the Sunday service pattern affects families who rely on these lines.';
    case 'church':return 'Pray for the leaders and members of '+r.name+'. Ask how EIC could serve alongside them and welcome newcomers together.';
    case 'work':return 'Pray for people commuting to '+r.name+'. Ask local churches which working hours and transport routes shape the week here.';
    case 'study':return 'Pray for students arriving in '+r.area+' without local friendships. Ask campus groups where students live and how they could share a meal with a local family.';
    case 'school':return 'Pray for families settling in '+r.name+'. Ask community associations what support parents would find useful as they adjust to life in France.';
    case 'home':return 'Pray for neighbours in '+r.name+'. Ask existing congregations and local associations which languages people use and what makes it hard to find fellowship.';
  }
}
function distance(a,b){
  const rad=Math.PI/180;
  const h=Math.sin((a.lat-b.lat)*rad/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((a.lng-b.lng)*rad/2)**2;
  return 12742*Math.asin(Math.sqrt(h));
}
function detailBody(r){
  const l=labels[r.layer],clue=r.level==='clue',res=r.layer==='home'&&!clue;
  const title=clue?nationalities[r.group]+' community lead':res?(r.level==='department'?'Department':'Administrative district'):l.name;
  let stat='',note='',detail=r.detail;
  if(r.layer==='rail'){
    stat=railBadges(r.lines);
    note='The marker represents a station area. Select a line to trace it across the region.';
  }else if(r.layer==='plant'){
    stat=plantSummary(r);
    detail='The dashed circle marks the '+gap+' km test around the town hall. The shaded boundary covers the municipality.';
    note='Planning hypothesis only. Nationality and school provision are indirect indicators of English use.';
  }else if(r.layer==='church'){
    stat=`<b style="font-size:17px">${safe(r.language)}</b>${safe(r.tradition)}`;
    note=r.precision==='approximate'?'Approximate location. Confirm the venue and service language before visiting.':'Check the linked source for service times and language arrangements.';
  }else if(res){
    const share=(val(r)/r.population*100).toFixed(2);
    stat=`<b>${format(val(r))}</b>${nation==='total'?'UK, US & Canadian':nationalities[nation]} residents · ${share}% of the population<hr>`+
      ['uk','us','ca'].map(k=>`<div class="line"><span>${nationalities[k]}</span><b>${format(r[k])}</b></div>`).join('');
    detail=detail||`The census covers the entire department of ${r.name}, home to ${format(r.population)} people. The shading compares counts across the eight departments.`;
    note='Nationality is an indirect indicator. French dual citizens count as French. Estimates below 200 are less reliable.';
  }else if(clue){
    stat=`<b style="font-size:16px">Local reference</b>Approximate area · No census count`;
    note='A starting point for conversation. These sources cannot establish neighbourhood population or language use.';
  }else if(r.layer==='school'){
    stat=`<b>${r.count} programme${r.count===1?'':'s'}</b>${r.uk} British · ${r.us} American`;
    note='Area marker only. Families may travel from other towns.';
  }else{
    stat=`<b>${r.layer==='work'?'≈ ':''}${format(r.metric)}</b>${r.metricLabel} out of ${format(r.population)} ${r.layer==='work'?'workers':'main enrolments'}`;
    note=r.layer==='work'?'Workplace estimates cover the whole municipality or Paris district. They include all foreign nationalities and do not measure language use.':'The total covers the registration area, including distance learning at covered institutions. It does not indicate where students live or which languages they use.';
  }
  const adjacent=records.filter(a=>a!==r&&a.layer==='church'&&distance(a,r)<6).sort((a,b)=>distance(a,r)-distance(b,r)).slice(0,3);
  const local=records.filter(a=>a!==r&&a.geometry&&containsPoint(a.geometry,[r.lng,r.lat]));
  const contextual=res?records.filter(a=>a.level==='clue'&&containsPoint(r.geometry,[a.lng,a.lat])&&(nation==='total'||nation===a.group)):local;
  if(r.layer==='plant')contextual.unshift(byId.get(r.programme.id));
  const related=`${contextual.length?`<div class="note"><h3>${res?'Local leads':'Other layers here'}</h3>${contextual.map(a=>row(a,false)).join('')}</div>`:''}
    ${!res&&adjacent.length?`<div class="note"><h3>Nearby churches</h3><p class="small">Within 6 km of the marker, in a straight line.</p>${adjacent.map(a=>row(a,false)).join('')}</div>`:''}`;
  return `<article class="detail" style="${palette(r.layer)}">
    <div class="tag">${icon(clue?'map-pin':l.icon)}${title} · ${r.yearBasis==='checked'||!r.year?'Checked ':''}${r.year||2026}</div>
    <h2>${safe(r.name)}</h2><p class="address">${safe(r.address||r.area||'Île-de-France')}</p>
    ${r.layer==='plant'?stat:`<div class="stat">${stat}</div>`}<p>${safe(detail)}</p>
    <a class="source" href="${safe(r.url)}" target="_blank" rel="noopener noreferrer">${safe(r.source)} ${icon('external-link')}</a>
    ${r.id==='ignite-paris'?'<a class="source" href="https://churchedin.com/church/ignite-church-paris" target="_blank" rel="noopener noreferrer">Language listing · ChurchedIn ↗</a>':''}
    <p class="small">${note}</p>
    ${res||r.layer==='rail'?'':railPanel(r)}
    ${r.english?`<div class="note"><h3>English in this area</h3><p>${safe(r.english.text)}</p><a class="source" href="${safe(r.english.url)}" target="_blank" rel="noopener noreferrer">${safe(r.english.label)} ${icon('external-link')}</a></div>`:''}
    <div class="note"><h3>${icon('heart-handshake')}For prayer</h3><p>${safe(prayer(r))}</p></div>
    <div class="actions"><button class="primary" data-save="${r.id}">${saveLabel(r)}</button><button class="secondary" data-focus aria-label="Focus on this area" title="Focus on this area">${icon('focus')}</button></div>
    ${related}</article>`;
}
function saveLabel(r){return saved.has(r.id)?icon('check')+'Saved to prayer list':icon('bookmark')+'Save to prayer list'}
function focusRecord(r){
  let target=r.layer==='plant'?Math.max(9,Math.min(11.9,Math.log2(Math.max(150,Math.min(innerWidth-offset()[0]*2-95,innerHeight-offset()[1]*2-150))*24/gap))):r.level==='department'?9.4:r.level==='district'?10.1:r.layer==='church'?14.8:12.4;
  atlas.go([r.lng,r.lat],atlas.isLite()?Math.min(13,target):target,offset());
}
function openRecord(r,move=true){
  if(page!=='detail'){
    previous=page;
    lastListCategory=category;
    lastListY=$('sub-panel').scrollTop;
  }
  active.add(r.layer);
  if(r.layer==='plant'&&r.nearest.km<gap)gap=3;
  if(r.layer==='rail'&&!stationView.some(s=>s.id===r.id)){
    Object.keys(modes).forEach(k=>shownModes.add(k));lineFilter='';updateRail();
  }
  if(!r.english)examples.delete(r.layer);
  if(r.layer==='church'&&!hasEnglish(r))churchFilter='all';
  if(r.level==='clue'&&nation!=='total'&&r.group!==nation)nation='total';
  chosen=r;
  switchPage('detail');
  $('sub-panel').innerHTML=heading('Place details',true)+detailBody(r);
  refresh();
  if(move)focusRecord(r);
}
function back(){
  if(previous==='list')openList(lastListCategory,true);
  else if(previous==='saved')openSaved();
  else if(previous==='subset')openSubset(subset.rows,subset.title);
  else showLayers();
}
function save(id){
  saved.has(id)?saved.delete(id):saved.add(id);
  try{localStorage.setItem('eic-prayer',JSON.stringify([...saved]))}catch{hasStorage=false}
  $('saved-total').textContent=saved.size;
  document.querySelector('[data-save]').innerHTML=saveLabel(byId.get(id));
  if(!hasStorage)toast('Saved for this visit only. Browser storage is disabled.');
}
function exportList(){
  const text='EIC Paris | Prayer list\n\n'+[...saved].map(id=>{
    const r=byId.get(id);
    return [r.name,subtitle(r),r.address,r.detail,prayer(r),r.url].filter(Boolean).join('\n');
  }).join('\n\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
  a.download='EIC-Paris-Prayer-List.txt';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}

const fold=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const searchRecords=[...records,...stationRecords].map(r=>({r,name:fold(r.name),terms:fold([r.name,r.area,r.address,r.tradition,r.language,r.layer,r.layer==='rail'?'':r.detail].filter(Boolean).join(' '))}));
const towns=TOWNS.map(([name,id,lng,lat,zip])=>({name,id,lng,lat,zip,norm:fold(name)}));
function search(){
  const q=fold($('query').value);
  $('clear').hidden=!$('query').value.length;
  if(!q){$('matches').hidden=true;return}
  const townMatch=towns.filter(t=>t.norm.includes(q)||t.zip.includes(q)||t.id===q)
    .sort((a,b)=>a.norm.indexOf(q)-b.norm.indexOf(q)||a.name.length-b.name.length).slice(0,4);
  const hits=searchRecords.filter(x=>x.terms.includes(q))
    .sort((a,b)=>Number(b.name.includes(q))-Number(a.name.includes(q))||Number(b.name.startsWith(q))-Number(a.name.startsWith(q))).slice(0,22);
  $('matches').innerHTML=townMatch.map(t=>`<button class="item" data-town="${t.id}"><span class="iconbox">${icon('map-pin')}</span><span class="copy"><b>${safe(t.name)}</b><small>${safe(t.zip.split(',')[0])} · Île-de-France</small></span></button>`).join('')+
    hits.map(x=>row(x.r,false)).join('')||'<div class="empty">No places found. Try a town or postcode in Île-de-France.</div>';
  $('matches').hidden=false;
}
function hideSearch(){
  $('query').value='';
  $('query').blur();
  $('clear').hidden=true;
  $('matches').hidden=true;
}
function modal(title,content){
  $('dialog').innerHTML=`<div class="line"><h2>${title}</h2><button class="plain" data-dismiss aria-label="Close dialog">${icon('x')}</button></div>${content}`;
  $('dialog').showModal();
}
function sources(){
  modal('Sources & methods',`<p>Church Planting Map for EIC Paris · Île-de-France<br>Public sources reviewed 15 December 2026.</p>
    <p>These layers help us decide where to visit, pray and listen. Ask local churches who already serves the area. A blank spot can mean incomplete coverage.</p>
    <h3>Using Lite</h3>
    <p>Tap the lightning bolt to switch between street detail and a lightweight map of towns and rivers. The app remembers your choice on this device. After the first online load, Lite keeps the study layers, search and prayer list available offline while browser storage is retained. Open the PDF and external sources online.</p>
    <h3>International churches</h3>
    <p>${CHURCHES.length} Protestant or evangelical congregations, including ${CHURCHES.filter(hasEnglish).length} with evidence of a service or interpretation in English. We use a broad Protestant definition including Anglican, Lutheran, Pentecostal and Seventh-day Adventist churches. Check service times before visiting. Numbers in orange circles group nearby churches.</p>
    <h3>Planting opportunities</h3>
    <p>We start with 31 municipalities and Paris districts with British or American school programmes. We exclude those with a listed church inside their boundaries. We measure the straight-line distance from each town hall to the closest church in the full directory, including churches with unconfirmed English services. The minimum starts at 3 km. Hiding church pins does not change this calculation.</p>
    <p>A filled star marks a first visit where there are at least two programmes and the share of UK, US and Canadian nationals in the wider census area reaches the regional average of ${(100*region.total/region.population).toFixed(2)}%. We use the smallest available census district or department. An outlined star means one or both criteria need more support. The thresholds are planning choices. Local ministries may be missing, and families may commute.</p>
    <h3>Rail connections</h3>
    <p><a href="${railSource}" target="_blank" rel="noopener">Île-de-France Mobilités stations</a> and <a href="https://data.iledefrance-mobilites.fr/explore/dataset/traces-du-reseau-ferre-idf/" target="_blank" rel="noopener">line paths</a>, October 2026, checked against December service. Licence Ouverte 2.0. The map shows 16 Métro, 5 RER and 9 Transilien lines. Select a station or tap any point to count lines within 1 km. The map uses straight-line distances and regular service, without live departures.</p>
    <h3>Work hubs</h3>
    <p>The <a href="${PLACES.find(r=>r.layer==='work').url}" target="_blank" rel="noopener">INSEE 2023 census</a> estimates 966,164 foreign nationals working in the region. The 72 areas with at least 3,000 each account for about 65% of that estimate. Counts are rounded to ten.</p>
    <h3>International students</h3>
    <p>The <a href="https://data.enseignementsup-recherche.gouv.fr/explore/dataset/fr-esr-sise-effectifs-d-etudiants-inscrits-esr-public/information/" target="_blank" rel="noopener">ministry’s 2024–25 enrolment data</a> covers selected public institutions. The 30 registration areas with at least 200 international mobility enrolments account for 72,955 of 74,207 in the region. Students may study remotely or work as well.</p>
    <h3>Residential areas</h3>
    <p><a href="${region.url}" target="_blank" rel="noopener">INSEE’s 2023 NAT1 table</a> estimates ${format(region.uk)} British, ${format(region.us)} US and ${format(region.ca)} Canadian nationals in Île-de-France. British includes the whole UK. French dual citizens are counted as French. Nationality cannot establish language, belief or need for a church.</p>
    <p>Shading shows totals across eight departments. Seven administrative districts have separate estimates already included in their department. The table gives no breakdown for the 20 Paris arrondissements. Lettered pins show places to investigate, based on institutions and community guides.</p>
    <h3>English school programmes</h3>
    <p>The <a href="${programs[0].url}" target="_blank" rel="noopener">2026 education directory</a> lists 55 British and 18 American programmes in 31 areas. Symbols mark municipalities or arrondissements. No pupil addresses or enrolment counts are shown.</p>
    <h3>How to read the map</h3>
    <p>Darkness compares counts within one layer. Where colours overlap, select the area to see each measure. Markers are spaced and grouped at low zoom. Use List for all entries, including areas beyond the current view.</p>
    <p><a href="https://github.com/cnartatez-lgtm/eic-planting-map/blob/main/church-sources.md" target="_blank" rel="noopener">Church directory and sources</a> · <a href="https://github.com/cnartatez-lgtm/eic-planting-map/blob/main/research-rail.md" target="_blank" rel="noopener">Rail network</a> · <a href="https://github.com/cnartatez-lgtm/eic-planting-map/blob/main/research-residents.md" target="_blank" rel="noopener">Residents and schools</a> · <a href="https://github.com/cnartatez-lgtm/eic-planting-map/blob/main/research-places.md" target="_blank" rel="noopener">Work and study</a></p>
    <p class="small">Boundaries from <a href="https://geo.api.gouv.fr/decoupage-administratif/communes" target="_blank" rel="noopener">Etalab</a> and <a href="https://opendata.paris.fr/explore/dataset/arrondissements/" target="_blank" rel="noopener">Paris Open Data</a>. Addresses from the <a href="https://adresse.data.gouv.fr/outils/api-doc/adresse" target="_blank" rel="noopener">Base Adresse Nationale</a>. Mapping by OpenFreeMap and OpenStreetMap contributors. Lite uses simplified boundaries and a <a href="https://data.iledefrance.fr/explore/dataset/reseau-hydrographique-principal-simplifie-dile-de-france1/" target="_blank" rel="noopener">regional river network</a> from AESN / IAU îdF (1999, Licence Ouverte 2.0) for orientation.</p>`);
}
function share(){
  if(!atlas.isReady())return;
  const {lng,lat,zoom}=atlas.pos();
  const params=new URLSearchParams({layers:[...active].join(','),lng:lng.toFixed(5),lat:lat.toFixed(5),z:zoom.toFixed(2),nation});
  if(active.has('plant'))params.set('gap',gap);
  if(active.has('rail')){
    params.set('modes',[...shownModes].join(','));
    if(lineFilter)params.set('line',lineFilter);
  }
  if(chosen)params.set('place',chosen.id);
  if(examples.size)params.set('examples',[...examples].join(','));
  if(churchFilter==='english')params.set('english','1');
  const root=location.protocol==='file:'?'https://cnartatez-lgtm.github.io/eic-planting-map/':location.href.split('#')[0];
  const url=root+'#'+params;
  modal('Share this view',`<p>The link opens this map position, active layers and selected place. Your prayer list stays private.</p><input readonly aria-label="Map link" id="url" value="${safe(url)}"><button id="copy" class="primary">${icon('copy')}Copy link</button>`);
  $('copy').onclick=async()=>{
    try{await navigator.clipboard.writeText(url)}
    catch{
      $('url').select();
      if(!document.execCommand('copy')){$('copy').textContent='Select and copy the link above';return}
    }
    $('dialog').close();
    toast('Map link copied');
  };
}
function selectRail(line){
  lineFilter=routeIndex.has(line)?line:'';
  if(lineFilter)shownModes.add(routeIndex.get(lineFilter).mode);
  updateRail();
  active.add('rail');
  refresh();
  if(page==='list')openList('rail');
}
document.addEventListener('change',e=>{
  if(e.target.matches('[data-route]'))selectRail(e.target.value);
});
document.addEventListener('click',e=>{
  if(!e.target.closest('#find'))hideSearch();
  const b=e.target.closest('button');
  if(!b)return;
  const a=b.dataset;
  if(a.layer){
    active.has(a.layer)?active.delete(a.layer):active.add(a.layer);
    refresh();
    if(a.layer==='plant'&&active.has('plant'))fitCandidates();
    document.querySelector('[data-layer="'+a.layer+'"]').focus({preventScroll:true});
  }
  if(a.id)openRecord(byId.get(a.id));
  if(a.town){
    const t=towns.find(r=>r.id===a.town);
    hideSearch();showLayers();
    atlas.go([t.lng,t.lat],t.name==='Paris'?11.65:13,offset());
    toast(t.name);
  }
  if(a.cat)openList(a.cat);
  if(a.only){active.clear();active.add(a.only);showLayers();if(a.only==='plant')fitCandidates()}
  if(a.worship){churchFilter=a.worship;refresh()}
  if(a.gap){
    gap=+a.gap;
    active.add('plant');refresh();
    if(page==='list')openList('plant');else fitCandidates();
  }
  if(a.mode){
    if(shownModes.has(a.mode)){
      if(shownModes.size===1){toast('Keep one mode selected or switch off Rail connections.');return}
      shownModes.delete(a.mode);
    }else shownModes.add(a.mode);
    selectRail('');
  }
  if(a.track){selectRail(a.track);showLayers();toast(routeIndex.get(a.track).name)}
  if('network' in a){
    active.add('rail');
    const r=chosen;
    showLayers();
    if(r)atlas.go([r.lng,r.lat],12.2,offset());
  }
  if(a.examples){
    if(a.examples==='en')examples.add(category);else examples.delete(category);
    active.add(category);refresh();openList(category);
  }
  if(a.nation){
    nation=a.nation;
    if(page==='list'){active.add('home');openList('home')}
    refresh();
  }
  if(a.language){
    churchFilter=a.language;
    active.add('church');refresh();openList('church');
  }
  if(a.save)save(a.save);
  if('focus' in a)focusRecord(chosen);
  if('back' in a)back();
  if('close' in a)showLayers();
  if('dismiss' in a)$('dialog').close();
  if(b.id==='export')exportList();
});
$('all').onclick=()=>{
  if(active.size===keys.length)active.clear();
  else keys.forEach(k=>active.add(k));
  refresh();
};
$('query').oninput=search;
$('query').onkeydown=e=>{
  if(e.key==='Enter'||e.key==='ArrowDown'){
    const first=$('matches').querySelector('button');
    if($('matches').hidden||!first)return;
    e.preventDefault();
    e.key==='Enter'?first.click():first.focus();
  }
};
$('matches').onkeydown=e=>{
  if(!['ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();
  (e.key==='ArrowUp'?e.target.previousElementSibling||$('query'):e.target.nextElementSibling)?.focus();
};
$('clear').onclick=()=>{hideSearch();$('query').focus()};
$('about').onclick=sources;
$('bookmarks').onclick=openSaved;
$('map-tab').onclick=()=>showLayers(false);
$('list-tab').onclick=()=>openList(active.size===1?[...active][0]:'all');
$('mobile-layers').onclick=()=>showLayers(page==='layers'&&!$('panel').classList.contains('compact'));
$('mobile-list').onclick=()=>page==='list'?showLayers():$('list-tab').click();
$('mobile-saved').onclick=()=>page==='saved'?showLayers():openSaved();
$('share').onclick=share;
$('home').onclick=()=>{showLayers();home()};
$('region').onclick=()=>{
  showLayers();
  const space=small.matches?innerWidth-45:innerWidth-420;
  const scale=Math.min(space/2.95,(innerHeight-(small.matches?230:95))/2.15);
  atlas.go([2.51,48.69],Math.max(7,Math.log2(scale)),offset());
};
$('plus').onclick=()=>atlas.zoomBy(1);
$('minus').onclick=()=>atlas.zoomBy(-1);
$('fullscreen').hidden=!document.fullscreenEnabled;
$('fullscreen').onclick=async()=>{
  try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}
  catch{toast('Full screen is unavailable in this browser.')}
};
document.onfullscreenchange=()=>{
  const on=!!document.fullscreenElement;
  $('fullscreen').innerHTML=icon(on?'minimize':'maximize');
  $('fullscreen').ariaLabel=$('fullscreen').title=on?'Exit full screen':'Full screen';
};
$('restore').onclick=()=>compact(false);
$('collapse').onclick=()=>{
  if(small.matches)showLayers(!$('panel').classList.contains('compact'));
  else{$('panel').hidden=true;$('restore').hidden=false}
};
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||$('dialog').open)return;
  if(!$('matches').hidden)hideSearch();
  else if(page==='detail')back();
  else showLayers();
});
small.onchange=()=>{
  compact(small.matches&&page==='layers');
  requestAnimationFrame(()=>{if(chosen)focusRecord(chosen);queuePins()});
};
window.addEventListener('resize',queuePins);
document.querySelectorAll('[data-icon]').forEach(node=>node.innerHTML=icon(node.dataset.icon));
compact(small.matches);
refresh();
atlas.start();
