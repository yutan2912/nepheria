// Žeberklas V • optional scheduler for a dedicated transparent WebGL 2 canvas
((root)=>{
 'use strict';
 root.createZeberklasLayer=function({canvas,now,locate,cellWidth,sound,maxDpr=1.5,maxPixels=2560000,lowPrecision=false}){
  const fx=root.Zeberklas, active=new Map(), seen=new Map();
  if(!canvas||![now,locate,cellWidth].every(f=>typeof f==='function'))throw TypeError('canvas, now(), locate(id), cellWidth() are required.');
  let renderer=fx.create(canvas,{lowPrecision}),raf=null,closed=false,lost=false;
  function schedule(){if(!closed&&!lost&&raf===null&&active.size)raf=root.requestAnimationFrame(step)}
  function cancel(){if(raf!==null)root.cancelAnimationFrame(raf);raf=null}
  function step(){
   raf=null;
   if(closed||lost)return;
   const box=canvas.getBoundingClientRect();
   const dpr=Math.min(maxDpr,root.devicePixelRatio||1,Math.sqrt(maxPixels/Math.max(1,box.width*box.height)));
   const width=Math.max(1,Math.round(box.width*dpr)),height=Math.max(1,Math.round(box.height*dpr));
   if(canvas.width!==width)canvas.width=width;
   if(canvas.height!==height)canvas.height=height;
   const stamp=now(),cellPx=cellWidth(),commands=[];
   const xy=id=>{
    const p=locate(id);
    return p&&Number.isFinite(p.x)&&Number.isFinite(p.y)?{x:p.x-box.left,y:p.y-box.top}:null
   };
   for(const [id,e] of active){
    const time=(stamp-e.startMs)/1000;
    if(time<0)continue;
    if(time>=fx.duration[e.skill]){active.delete(id);continue}
    if(!box.width||!box.height||!Number.isFinite(cellPx)||cellPx<=0)continue;
    const source=xy(e.from);
    if(!source)continue;
    const targets=e.to.map(xy);
    if(e.skill==='thrust'&&!targets[0])continue;
    if(!e.sounded&&sound){
     e.sounded=true;
     try{Promise.resolve(sound(e.skill,time,e.id)).catch(()=>{})}catch{}
    }
    commands.push({source,targets,skill:e.skill,time,cellPx,seed:e.seed})
   }
   renderer.draw(commands,{width:box.width,height:box.height});
   schedule()
  }
  async function play(e){
   if(closed||!e||e.id==null||e.from==null||!Number.isFinite(e.startMs)||
    !Object.prototype.hasOwnProperty.call(fx.duration,e.skill)||(e.to!=null&&!Array.isArray(e.to)))return false;
   const evt={id:e.id,skill:e.skill,from:e.from,to:Array.from(e.to||[]),seed:e.seed|0,startMs:e.startMs,sounded:false};
   if(evt.skill==='thrust'&&evt.to[0]==null)return false;
   await renderer.ready;
   const stamp=now(),end=evt.startMs+fx.duration[evt.skill]*1000;
   for(const [k,v] of seen)if(v<=stamp)seen.delete(k);
   if(closed||seen.has(evt.id)||end<=stamp)return false;
   active.set(evt.id,evt);seen.set(evt.id,end+30000);schedule();return true
  }
  function clear(){
   cancel();active.clear();
   if(!closed&&!lost)renderer.draw([])
  }
  function lostContext(e){e.preventDefault();lost=true;cancel()}
  function restored(){
   if(closed)return;
   renderer.destroy();renderer=fx.create(canvas,{lowPrecision});
   renderer.ready.then(()=>{lost=false;schedule()}).catch(err=>console.error(err))
  }
  canvas.addEventListener('webglcontextlost',lostContext);
  canvas.addEventListener('webglcontextrestored',restored);
  return {play,clear,get ready(){return renderer.ready},destroy(){
   if(closed)return;
   clear();closed=true;seen.clear();renderer.destroy();
   canvas.removeEventListener('webglcontextlost',lostContext);
   canvas.removeEventListener('webglcontextrestored',restored)
  }}
 }
})(globalThis);
