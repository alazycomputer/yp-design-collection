'use strict';
const favKey='yabu-pushelberg.favourites.v1';
const byKey=new Map(allPhotos.map(a=>[a.pic[1],a]));
const saved=new Set();
let volatile=false,dirty=false;
function readSaved(){
 try{
  const ids=JSON.parse(localStorage.getItem(favKey)||'[]');
  saved.clear();
  for(const id of ids)if(byKey.has(id))saved.add(id);
 }catch{volatile=true}
}
readSaved();
const heartIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3.6 12.6C-2.2 6.7 6.3-.5 12 5.4 17.7-.5 26.2 6.7 20.4 12.6Z"/></svg>';
function paintHeart(button,id){
 const on=saved.has(id);
 button.dataset.key=id;
 button.setAttribute('aria-pressed',on);
 button.title=on?'Remove from favourites':'Save to favourites';
 button.setAttribute('aria-label',button.title);
 if(!button.firstChild)button.innerHTML=heartIcon;
 button.onclick=()=>{if(saved.has(id))saved.delete(id);else saved.add(id);syncSaved(true)};
}
function refreshSaved(){
 if(scope==='Favourites'&&!current&&!viewer.open){
  dirty=false;
  render();
 }
}
function syncSaved(write){
 if(write){
  try{localStorage.setItem(favKey,JSON.stringify([...saved]));volatile=false}catch{volatile=true}
 }
 dirty=true;
 document.querySelectorAll('.heart[data-key]').forEach(b=>paintHeart(b,b.dataset.key));
 document.querySelector('[data-scope="Favourites"] small').textContent=saved.size;
 document.getElementById('exportFav').disabled=!saved.size;
 if(volatile)alert('Browser storage unavailable. Use Export in Favourites before closing this page.');
 refreshSaved();
}
function attachHeart(button,pic){
 const wrap=document.createElement('div');
 wrap.className='photo';wrap.style.aspectRatio=pic[2]+'/'+pic[3];
 button.className='openPhoto';
 const save=document.createElement('button');save.className='heart';paintHeart(save,pic[1]);
 wrap.append(button,save);
 return wrap;
}
window.addEventListener('storage',e=>{if(e.key===favKey){readSaved();syncSaved(false)}});
document.getElementById('exportFav').onclick=()=>{
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([JSON.stringify({images:[...saved]},null,2)],{type:'application/json'}));
 a.download='Yabu Pushelberg Favourites.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
};
document.getElementById('importFav').onclick=()=>$('favFile').click();
document.getElementById('favFile').onchange=async e=>{
 const input=e.target;
 try{
  const data=JSON.parse(await input.files[0].text());
  if(!Array.isArray(data.images)||!data.images.some(id=>byKey.has(id)))throw Error();
  for(const id of data.images)if(byKey.has(id))saved.add(id);
  search.value='';cat.value='';syncSaved(true);
 }catch{alert('Select a favourites JSON file exported by this gallery.')}
 finally{input.value=''}
};

// Coordinates are relative to the centre of the fitted image.
function setupZoom(){
 let factor=1,target=1,x=0,y=0,px=0,py=0,raf=0,last=0,drag=null,swipe=null;
 const badge=$('magnification');
 const cap=(v,b)=>Math.max(-b,Math.min(v,b));
 function fit(){
  const pic=activeList[activeIndex].pic;
  return Math.min(stage.clientWidth/pic[2],stage.clientHeight/pic[3]);
 }
 function paint(){
  const pic=activeList[activeIndex].pic,scale=fit()*factor;
  // Allow travel in both directions even when a portrait still has side margins.
  const travel=scale*(1-1/factor)/2;
  x=cap(x,pic[2]*travel);
  y=cap(y,pic[3]*travel);
  full.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+factor+')';
  stage.classList.toggle('magnified',factor>1);
  $('zoom').setAttribute('aria-pressed',factor>1);
  badge.hidden=factor<=1;badge.textContent=Math.round(scale*100)+'% · Fit';
 }
 function tick(t){
  const dt=last?Math.min(50,t-last):16;last=t;
  const f=Math.abs(target-factor)<.001?target:factor+(target-factor)*(1-Math.exp(-dt/54));
  x=px+(x-px)*f/factor;y=py+(y-py)*f/factor;factor=f;
  paint();
  if(factor!==target)raf=requestAnimationFrame(tick);
  else{raf=0;last=0}
 }
 function setScale(value,event){
  const r=stage.getBoundingClientRect();
  px=event?event.clientX-r.left-r.width/2:0;
  py=event?event.clientY-r.top-r.height/2:0;
  target=Math.min(Math.max(12,1/fit()),Math.max(1,value));
  if(!raf)raf=requestAnimationFrame(tick);
 }
 function reset(){
  cancelAnimationFrame(raf);raf=last=x=y=0;factor=target=1;
  drag=swipe=null;stage.classList.remove('dragging');
  if(activeList)paint();
 }
 function zoom(e){setScale(target>1?1:Math.max(1/fit(),1.5),e)}
 stage.addEventListener('wheel',e=>{
  e.preventDefault();
  const units=e.deltaMode===1?16:e.deltaMode===2?stage.clientHeight:1;
  setScale(target*Math.exp(-cap(e.deltaY*units,250)*.0021),e);
 },{passive:false});
 stage.onpointerdown=e=>{
  if(e.pointerType==='touch'&&factor===1){swipe=e.clientX;return}
  if(e.button!==1&&!(e.pointerType==='touch'&&factor>1))return;
  e.preventDefault();stage.setPointerCapture(e.pointerId);
  cancelAnimationFrame(raf);last=raf=0;target=factor;
  drag={id:e.pointerId,left:e.clientX-x,top:e.clientY-y};
  stage.classList.add('dragging');
 };
 stage.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  x=e.clientX-drag.left;y=e.clientY-drag.top;paint();
 };
 function end(e){
  if(drag?.id===e.pointerId){drag=null;stage.classList.remove('dragging')}
  if(e.type==='pointerup'&&swipe!==null&&Math.abs(e.clientX-swipe)>65)advance(e.clientX<swipe?1:-1);
  swipe=null;
 }
 stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=end;
 stage.onmousedown=e=>{if(e.button===1)e.preventDefault()};
 stage.onauxclick=e=>e.preventDefault();
 full.onclick=e=>{if(e.pointerType!=='touch'||factor===1)zoom(e)};
 $('zoom').onclick=()=>zoom();badge.onclick=()=>setScale(1);
 $('zoom').title='Scroll to zoom · Middle-drag to pan · Z to toggle';
 viewer.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
  if(e.key.toLowerCase()==='z')zoom();
  if(e.key.toLowerCase()==='f')$('savePhoto').click();
 });
 viewer.addEventListener('close',()=>{reset();if(dirty)refreshSaved()});
 new ResizeObserver(()=>{if(viewer.open)paint()}).observe(stage);
 return reset;
}
