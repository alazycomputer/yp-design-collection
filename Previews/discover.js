'use strict';
const archive=library.flatMap(p=>p.images.map((pic,i)=>({p,pic,i})));
const igPhotos=instagram.map(p=>({p,pic:p.images[0],i:0}));
const allPhotos=[...archive,...igPhotos];
const feed=document.getElementById('feed');
let pool=[],sequence=[],positions=[],levels=[],frameWidth=0,tileWidth=0,gutter=0;
const mounted=new Map();
function tile(entry,onclick){
 const {p,pic,i}=entry;
 const button=document.createElement('button');
 button.className='photo';
 button.style.aspectRatio=pic[2]+'/'+pic[3];
 button.innerHTML='<img loading="lazy" decoding="async" src="'+preview(pic)+'" alt="'+esc(p.name)+' · image '+(i+1)+'"><span aria-hidden="true">'+esc(p.name)+'</span>';
 button.onclick=onclick;
 return attachHeart(button,pic);
}
function nextCycle(){
 const batch=pool.slice();
 for(let j=batch.length-1;j>0;j--){
  const k=Math.floor(Math.random()*(j+1));
  [batch[j],batch[k]]=[batch[k],batch[j]];
 }
 if(batch.length>1&&batch[0]===sequence.at(-1)) [batch[0],batch[1]]=[batch[1],batch[0]];
 sequence.push(...batch);
}
function startFeed(){
 const selected=new Set(results);
 if(scope==='Favourites'){
  pool=[...saved].reverse().map(id=>byKey.get(id)).filter(a=>selected.has(a.p));
  sequence=pool.slice();
 }else{
  pool=(scope==='Instagram'?igPhotos:allPhotos).filter(a=>selected.has(a.p));
  if(scope==='Instagram')sequence=pool.slice();
  else{sequence=[];nextCycle()}
 }
 frameWidth=0;
 drawFeed();
}
function drawFeed(){
 if(feed.hidden||!feed.clientWidth)return;
 const w=feed.clientWidth,rect=feed.getBoundingClientRect();
 if(w!==frameWidth){
  const n=Math.max(2,Math.min(8,Math.floor(w/245)));
  frameWidth=w;gutter=w<640?9:16;
  tileWidth=(w-(n-1)*gutter)/n;
  levels=Array(n).fill(0);positions=[];
  mounted.clear();feed.replaceChildren();
 }
 // Reserve each photograph's exact height before its preview loads.
 const top=-rect.top,margin=Math.max(900,innerHeight*1.4);
 const bottom=top+innerHeight+margin;
 while(pool.length&&Math.min(...levels)<bottom+margin){
  if(positions.length===sequence.length){
   if(scope!=='All images'||pool.length<2)break;
   nextCycle();
  }
  const pic=sequence[positions.length].pic;
  const col=levels.indexOf(Math.min(...levels)),height=tileWidth*pic[3]/pic[2];
  positions.push({x:col*(tileWidth+gutter),y:levels[col],height});
  levels[col]+=height+gutter;
 }
 feed.style.height=Math.max(0,Math.max(...levels)-gutter)+'px';
 // Only mount the viewport and a buffer above and below it.
 for(const [i,b] of mounted){
  const {y,height}=positions[i];
  if((y+height<top-margin||y>bottom)&&!b.contains(document.activeElement)){b.remove();mounted.delete(i)}
 }
 for(let i=0;i<positions.length;i++){
  const {x,y,height}=positions[i];if(y>bottom)break;
  if(y+height<top-margin||mounted.has(i))continue;
  const b=tile(sequence[i],()=>openPhoto(sequence,i));
  Object.assign(b.style,{left:x+'px',top:y+'px',width:tileWidth+'px',height:height+'px'});
  b.dataset.order=i;mounted.set(i,b);feed.append(b);
 }
 $('goTop').hidden=scrollY<600;
}
let queued=false;
function queueFeed(){
 if(!queued&&!feed.hidden){
  queued=true;requestAnimationFrame(()=>{queued=false;drawFeed()});
 }
}
window.addEventListener('scroll',queueFeed,{passive:true});
window.addEventListener('resize',queueFeed);
const trail=[];
let activeList,activeIndex;
function openPhoto(list,index,follow=false){
 if(follow)trail.push([activeList,activeIndex]);
 else trail.length=0;
 activeList=list;activeIndex=index;
 displayPhoto();
}
function advance(step){
 if(scope==='All images'&&activeList===sequence&&activeIndex+step===sequence.length&&pool.length>1)nextCycle();
 activeIndex=(activeIndex+step+activeList.length)%activeList.length;
 displayPhoto();
}
function displayPhoto(){
 const {p,pic,i}=activeList[activeIndex];
 const [file,key,w,h,kind]=pic;
 paintHeart($('savePhoto'),key);
 full.src=$('original').href=$('download').href=url(file);
 full.alt=p.name+' '+(i+1);
 $('lightTitle').textContent=p.name;
 $('lightTitle').href=p.link||'#'+p.id;
 $('lightTitle').target=p.link?'_blank':'_self';
 $('lightTitle').rel='noopener';
 $('lightTitle').title=p.link?'Open Instagram post':'View project';
 $('undo').hidden=trail.length===0;
 $('position').textContent=activeList===sequence?((activeIndex%pool.length)+1)+' / '+pool.length:(activeIndex+1)+' / '+activeList.length;
 $('dims').innerHTML='<span class="wide">'+kind+' &nbsp; · &nbsp; </span>'+w+' × '+h+' &nbsp; '+file.split('.').pop().toUpperCase();
 const matches=$('matches'),c=[0,0].map(()=>{const col=document.createElement('div');col.className='column';return col});
 const heights=[0,0];
 const items=p.related?p.related.map(id=>igPhotos[id]):similar[key].map(id=>archive[id]);
 items.forEach((item,j)=>{
  const col=heights[0]<=heights[1]?0:1;
  heights[col]+=item.pic[3]/item.pic[2]+.05;
  const b=tile(item,()=>openPhoto(items,j,true));
  b.style.order=j;
  c[col].append(b);
 });
 matches.replaceChildren(...c);matches.scrollTo(0,0);
 if(!viewer.open)viewer.showModal();
 resetZoom();
}

