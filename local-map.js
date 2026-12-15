'use strict';
// A regional reference map drawn from local public data. No requests to a tile provider.
function localMap(){
  const major=new Set('78000 78646 78551 92063 92050 92012 93066 93008 94028 94068 95018 95127 95500 91174 91228 91477 77186 77284 77288 77390 77183 77168 78297 78440 78172 91549 91521 95218 77445 78498'.split(' '));
  const xy=(lng,lat)=>[(180+lng)/360,(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2];
  const tiles=[];
  const strokes=[];
  function line(points,type){
    let x0=1,y0=1,x1=0,y1=0;
    const path=[];
    for(const [lng,lat] of points){
      const [x,y]=xy(lng,lat);
      x0=Math.min(x0,x);y0=Math.min(y0,y);
      x1=Math.max(x1,x);y1=Math.max(y1,y);
      path.push(x,y);
    }
    strokes.push({x0,y0,x1,y1,path,type});
  }
  for(const edge of LANDMARKS.edges){
    const points=[];
    let x=0,y=0;
    for(let i=0;i<edge.length;i+=2){
      x+=edge[i];y+=edge[i+1];
      points.push([1+x/10000,48+y/10000]);
    }
    line(points,0);
  }
  for(const {geometry:g} of RESIDENTS.departments){
    for(const poly of g.type==='MultiPolygon'?g.coordinates:[g.coordinates])line(poly[0],1);
  }
  LANDMARKS.rivers.forEach((river,i)=>line(river,i<5?4:i<13?3:2));
  const priority=new Set([...PLACES.map(r=>r.id.split('-')[1]),...RESIDENTS.programs.map(r=>r.id.slice(8))]);
  const names=TOWNS.map(([name,code,lng,lat])=>{
    const [x,y]=xy(lng,lat),arr=code.startsWith('751');
    const order=code==='75056'?0:major.has(code)?1:arr?2:priority.has(code)?3:4;
    return {x,y,name:arr?name.split(' · ')[0]:name,order};
  }).sort((a,b)=>a.order-b.order);
  const fonts=['bold 24px Roboto, sans-serif','bold 15px Roboto, sans-serif','500 13px Roboto, sans-serif','500 14px Roboto, sans-serif','13px Roboto, sans-serif'];
  function labels(ctx,z,world){
    if(tiles[z])return tiles[z];
    const placed=[],cells=new Map();
    for(const {x,y,order,name} of names){
      if((!order&&z>=14)||(order===2&&z<13)||(order>=3&&z<10))continue;
      ctx.font=fonts[order];
      const px=x*world,py=y*world;
      const half=ctx.measureText(name).width/2+(z<12?12:5),h=!order?23:z<12?17:11;
      const region=[];
      let busy=false;
      for(let i=Math.floor((px-half)/128);i<=Math.floor((px+half)/128);i++){
        for(let j=Math.floor((py-h)/128);j<=Math.floor((py+h)/128);j++){
          const cell=i+':'+j;
          if(!cells.has(cell))cells.set(cell,[]);
          const list=cells.get(cell);
          if(list.some(n=>Math.abs(n.px-px)<n.half+half&&Math.abs(n.py-py)<n.h+h))busy=true;
          region.push(list);
        }
      }
      if(busy)continue;
      const label={px,py,name,order,half,h};
      placed.push(label);
      for(const list of region)list.push(label);
    }
    return tiles[z]=placed;
  }
  const grid=L.gridLayer({tileSize:512,keepBuffer:1,updateWhenIdle:true,maxNativeZoom:16,
    attribution:'<a href="https://geo.api.gouv.fr/decoupage-administratif/communes" target="_blank" rel="noopener">Etalab</a> · Paris Open Data · AESN / IAU îdF'});
  grid.createTile=({x,y,z})=>{
    const canvas=document.createElement('canvas'),s=512,world=256*2**z;
    const ratio=Math.min(1.5,devicePixelRatio);
    canvas.width=canvas.height=Math.round(s*ratio);
    const ctx=canvas.getContext('2d',{alpha:false});
    ctx.scale(canvas.width/s,canvas.width/s);
    ctx.fillStyle='#f6f4ee';
    ctx.fillRect(0,0,s,s);
    const left=x*s,top=y*s;
    const widths=[z<11?.55:1,1.35,1.2,Math.min(11,1.6*2**((z-10)*.65)),Math.min(21,3.8*2**((z-11)*.72))];
    const colors=['#dcdad1','#b7b6ac','#b7dcdf','#98d0e6','#8ac8e2'];
    ctx.lineJoin=ctx.lineCap='round';
    let kind=-1;
    for(const {x0,y0,x1,y1,path,type} of strokes){
      if((z<10&&!type)||x0*world>left+s+12||y0*world>top+s+12||x1*world<left-12||y1*world<top-12)continue;
      if(type!==kind){
        if(kind!==-1)ctx.stroke();
        kind=type;
        ctx.beginPath();
        ctx.strokeStyle=colors[type];
        ctx.lineWidth=widths[type];
      }
      ctx.moveTo(path[0]*world-left,path[1]*world-top);
      for(let i=2;i<path.length;i+=2)ctx.lineTo(path[i]*world-left,path[i+1]*world-top);
    }
    if(kind!==-1)ctx.stroke();
    ctx.strokeStyle='#fff';
    ctx.lineWidth=3.5;
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    for(const {px,py,name,order,half,h} of labels(ctx,z,world)){
      const a=px-left,b=py-top;
      if(a< -half||a>s+half||b< -h||b>s+h)continue;
      ctx.font=fonts[order];
      ctx.fillStyle=order<2?'#3e4c54':'#59666a';
      ctx.strokeText(name,a,b);
      ctx.fillText(name,a,b);
    }
    return canvas;
  };
  return grid;
}
