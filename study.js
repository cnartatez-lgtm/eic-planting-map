'use strict';
// Preserve rail stops as correspondence areas. One line can have multiple branches.
const routeIndex = new Map(RAIL.lines.map(l=>[l.id,l]));
const modes={metro:'Métro',rer:'RER',train:'Train'};
const railSource='https://data.iledefrance-mobilites.fr/explore/dataset/emplacement-des-gares-idf/';
const stationRecords=RAIL.stations.map(s=>({...s,layer:'rail',level:'station',
  area:s.lines.map(id=>routeIndex.get(id).name).join(' · '),
  detail:'Scheduled lines at this station or interchange. Check Sunday schedules and works with the operator.',
  year:2026,source:'Île-de-France Mobilités · Stations',url:railSource}));
const shownModes=new Set(['metro','rer','train']);
let lineFilter='',stationView=[],selectedRoutes=[],probe=null;
function setRailFilter(params){
  const selection=(params.get('modes')||'').split(',').filter(k=>Object.hasOwn(modes,k));
  if(selection.length){shownModes.clear();selection.forEach(k=>shownModes.add(k))}
  if(routeIndex.has(params.get('line')))lineFilter=params.get('line');
  updateRail();
}
function updateRail(){
  selectedRoutes=RAIL.lines.filter(l=>lineFilter?l.id===lineFilter:shownModes.has(l.mode));
  const ids=new Set(selectedRoutes.map(l=>l.id));
  stationView=stationRecords.map(s=>({...s,routeIds:s.lines.filter(id=>ids.has(id))})).filter(s=>s.routeIds.length);
}
function railControls(){
  return `<div class="rail-options">
   <div class="group" aria-label="Rail modes">${Object.entries(modes).map(([id,label])=>
     `<button data-mode="${id}" aria-pressed="${shownModes.has(id)}">${shownModes.has(id)?icon('check'):''}${label}</button>`).join('')}</div>
   <select aria-label="Filter by rail line" data-route>
     <option value="">All selected lines (${RAIL.lines.filter(l=>shownModes.has(l.mode)).length})</option>
     ${Object.entries(modes).map(([id,name])=>`<optgroup label="${name}">${RAIL.lines.filter(l=>l.mode===id).map(l=>
       `<option value="${l.id}" ${l.id===lineFilter?'selected':''}>${l.name}</option>`).join('')}</optgroup>`).join('')}
   </select>
   <div class="rail-caption">${stationView.length} stations · Tap a stop or check any point.</div>
  </div>`;
}
function railBadges(ids){
  return `<div class="rail-chips">${ids.map(id=>{
    const route=routeIndex.get(id);
    return `<button data-track="${id}" title="Show ${route.name}" style="--route:${route.color}">${route.name}</button>`;
  }).join('')}</div>`;
}
const fmtKm=d=>d<1?Math.round(d*1000)+' m':d.toFixed(2)+' km';
const railMemo=new WeakMap();
function railAccess(point,stops=stationRecords){
  const memo=railMemo.get(point);
  if(memo?.stops===stops)return memo.access;
  let nearest;
  const close=[];
  for(const stop of stops){
    const km=distance(stop,point);
    if(!nearest||km<nearest.km)nearest={stop,km};
    if(km<=1)close.push({stop,km});
  }
  close.sort((a,b)=>a.km-b.km);
  const routes=Array.from(new Set(close.flatMap(t=>t.stop.routeIds||t.stop.lines)));
  const access={close,routes,nearest};
  railMemo.set(point,{stops,access});
  return access;
}
function railPanel(point){
  const live=active.has('rail');
  const {close,routes,nearest}=railAccess(point,live?stationView:stationRecords);
  if(!nearest)return '';
  const count=routes.length;
  const title=count===0?'No station within 1 km':`${count} line${count===1?'':'s'} within 1 km`;
  return `<div class="note access">
    <h3>${icon('train-front')}${title}</h3>
    ${railBadges(routes)}
    <p class="small">${live&&selectedRoutes.length!==RAIL.lines.length?'Filtered network':'Métro, RER and Transilien'} · Straight-line distance from this point. Walking routes and service frequency vary.</p>
    ${(close.length?close.slice(0,3):[nearest]).map(t=>`<button class="stop" data-id="${t.stop.id}"><span>${safe(t.stop.name)}</span><b>${fmtKm(t.km)}</b>${icon('chevron-right')}</button>`).join('')}
    ${!live?`<button class="list-only" data-network>Show rail connections ${icon('arrow-right')}</button>`:''}
  </div>`;
}
function nearestStop(point){
  if(!active.has('rail'))return null;
  const p=atlas.project({lng:point[0],lat:point[1]});
  const limit=atlas.pos().zoom<10?7:13;
  const nearest=railAccess({lng:point[0],lat:point[1]},stationView).nearest;
  if(!nearest)return null;
  const q=atlas.project(nearest.stop);
  return Math.hypot(p.x-q.x,p.y-q.y)<limit?byId.get(nearest.stop.id):null;
}
function railProbe(point,rows){
  switchPage('probe');
  probe={lng:point[0],lat:point[1]};
  $('sub-panel').innerHTML=heading('Rail access')+`<div class="detail"><p>Selected point · ${probe.lat.toFixed(4)}° N, ${probe.lng.toFixed(4)}° E</p>
    ${railPanel(probe)}
    ${rows.length?`<div class="note"><h3>Other layers here</h3>${rows.map(r=>row(r,false)).join('')}</div>`:''}</div>`;
  if(small.matches)atlas.go(point,atlas.pos().zoom,offset());
  queuePins();
}
// Reference points are municipal halls, not addresses of schools or households.
function buildCandidates(){
  const ratio=a=>a.total/a.population;
  const candidates=[];
  for(const programme of RESIDENTS.programs){
    const code=programme.id.slice(8);
    const census=[...RESIDENTS.districts,...RESIDENTS.departments].find(a=>containsPoint(a.geometry,[programme.lng,programme.lat]));
    if(!census)throw Error('Missing census context for '+programme.name);
    const nearest=CHURCHES.map(c=>({id:c.id,km:distance(c,programme)})).sort((a,b)=>a.km-b.km)[0];
    if(nearest.km<3||CHURCHES.some(c=>containsPoint(ZONES[code],[c.lng,c.lat])))continue;
    const contextRate=ratio(census),regionRate=ratio(RESIDENTS.region);
    const priority=contextRate>=regionRate&&programme.count>=2;
    const rank=priority?1:programme.count>=2||contextRate>=regionRate?2:3;
    const area=census.name+(census.id.length===3?' district':' department');
    const evidence=localEvidence.find(a=>a.codes.includes(code));
    candidates.push({id:'plant-'+code,layer:'plant',level:'candidate',name:programme.name,
      lat:programme.lat,lng:programme.lng,year:2026,geometry:ZONES[code],area,nearest,census,programme,rank,
      contextRate,regionRate,evidence,source:'INSEE · Census context',url:census.url,
      detail:`${programme.count} British or American school programme${programme.count===1?'':'s'} in this area. The nearest international Protestant or evangelical church in this directory is ${fmtKm(nearest.km)} from the town hall.`});
  }
  return candidates.sort((a,b)=>a.rank-b.rank||b.programme.count-a.programme.count||b.nearest.km-a.nearest.km);
}
const priorityLabels=['','First visit','Explore','Verify locally'];
const localEvidence=[
  {codes:['78551','78481'],label:'British Section',url:'https://www.britishsection.fr/content/our-host-schools',
    text:'The British Section expanded across five sites serving Saint-Germain-en-Laye and Le Pecq. Treat the two towns as one network when planning visits.'},
  {codes:['78126','78455'],label:'GrandChêne',url:'https://grandchene.org/our-history/',
    text:'A parent-led association connects English-speaking families across La Celle-Saint-Cloud and Noisy-le-Roi. Ask how far families travel.'},
  {codes:['92012','92064','92072'],label:'SIS Paris Ouest',url:'https://www.sisparisouest.org/qui-nous-sommes/chiffres-clefs',
    text:'SIS Paris Ouest works across Boulogne-Billancourt, Sèvres and Saint-Cloud with English- and German-speaking families. The three towns share this network.'},
  {codes:['94052'],label:'APESIA',url:'https://apesia.weebly.com/qui-sommes-nous.html',
    text:'Parents support the English-language section at several schools in Nogent-sur-Marne through APESIA. Ask whether families live locally or commute.'},
  {codes:['93051'],label:'Académie de Créteil',url:'https://www.ac-creteil.fr/actualites/college-et-lycee-international-de-l-est-parisien-de-noisy-le-grand-121714',
    text:'The international schools in Noisy-le-Grand draw from the wider eastern suburbs. Check where families spend weekends.'},
  {codes:['77268'],label:'École Internationale de Marne-la-Vallée',url:'https://www2.eimlv.org/letablissement/',
    text:'In nearby Montry a parent-run bilingual school connects English- and French-speaking families. Check the local ministry in Val d’Europe before assuming any gap.'},
  {codes:['94033'],label:'ASIBA',url:'https://www.asiba.fr/parents-associations-2/',
    text:'The nearby Nogent-sur-Marne network may serve families in both towns. Ask local associations about the reach of its programmes.'}
];
function plantOptions(){
  const n=candidates.filter(r=>r.nearest.km>=gap).length;
  return `<div class="study-options">
   <div class="line"><span>Minimum church distance</span><button class="link" data-cat="plant">${n} areas ${icon('chevron-right')}</button></div>
   ${group({3:'3 km',5:'5 km',8:'8 km'},String(gap),'gap')}
   <p class="small">Filled stars mark first visits. Outlines show other leads. Gaps refer to this directory only.</p>
  </div>`;
}
function plantSummary(r){
  const nearest=byId.get(r.nearest.id);
  const rail=railAccess(r).routes;
  return `<div class="stat"><b>${priorityLabels[r.rank]}</b>${fmtKm(r.nearest.km)} to the nearest listed church</div>
    <p>${r.programme.count} British or American school programme${r.programme.count===1?'':'s'} in the municipality. ${rail.length?rail.map(id=>routeIndex.get(id).name).join(' · ')+' within 1 km of the town hall.':'No Métro, RER or Transilien station within 1 km of the town hall.'}</p>
    <button class="stop" data-id="${nearest.id}">${icon('church')}<span>${safe(nearest.name)}</span>${icon('chevron-right')}</button>
    <div class="note"><h3>Residential evidence</h3>
    <p>The 2023 census estimates <b>${format(r.census.total)}</b> British, US and Canadian nationals in the wider ${safe(r.area)}. That is <b>${(100*r.contextRate).toFixed(2)}%</b> of residents, compared with ${(100*r.regionRate).toFixed(2)}% across Île-de-France.</p>
    <p class="small">These figures cover the wider area. The school directory counts programmes, and families may commute.</p>
    ${r.evidence?`<p>${safe(r.evidence.text)}</p><a class="source" href="${safe(r.evidence.url)}" target="_blank" rel="noopener noreferrer">${safe(r.evidence.label)} ${icon('external-link')}</a>`:''}
    <p class="small">Check French-speaking churches, house groups and missing listings before assuming a gap in ministry.</p></div>`;
}
function circleAround(p,km){
  const coords=[];
  for(let i=0;i<80;i++){
    const t=i*Math.PI/40;
    coords.push([p.lng+km*Math.sin(t)/(111.195*Math.cos(p.lat*Math.PI/180)),p.lat+km*Math.cos(t)/111.195]);
  }
  return {type:'Polygon',coordinates:[[...coords,coords[0]]]};
}
