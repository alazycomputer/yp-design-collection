'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const category=p=>({'Hotels':'Hotel','Branded Residence':'Branded Residences','Rug Collection':'Rug & Textile','Rug':'Rug & Textile'}[p.type]||p.type);
const tag=p=>[p.place,category(p),p.year].filter(Boolean).map(t=>'<span>'+esc(t)+'</span>').join('');
const preview=i=>'Previews/'+i[1]+'.jpg';
const url=s=>s.split('/').map(encodeURIComponent).join('/');
const stack='<svg viewBox="0 0 24 24"><path d="M4 7H2v15h15v-2"/><rect x="6" y="2" width="16" height="16" rx="1"/></svg>';
const viewer=$('viewer'), grid=$('grid'), cat=$('category'), sort=$('sort'), search=$('search');
let scope='All', results=[], current, savedY=0, cols=0;
document.querySelectorAll('.select').forEach(el=>el.insertAdjacentHTML('beforeend','<svg viewBox="0 0 16 16"><path d="m3 6 5 5 5-5"/></svg>'));
function section(s){
 scope=s;
 const isFeed=!!hashes[s];
 $('igInfo').hidden=s!=='Instagram';
 $('sources').href=s==='Instagram'?'Instagram/Sources.csv':'Sources.csv';
 document.body.classList.toggle('browsing',isFeed);
 feed.hidden=!isFeed;
 $('shuffle').hidden=s!=='All images';
 $('backups').hidden=s!=='Favourites';
 feed.setAttribute('aria-label',s);
 grid.hidden=sort.parentElement.hidden=$('tiles').parentElement.hidden=isFeed;
 $('goTop').hidden=true;
 const filtered=scopeProjects().filter(p=>s==='All'||isFeed||s===p.section);
 cat.replaceChildren(new Option('All categories',''),...[...new Set(filtered.map(category))].sort().map(t=>new Option(t,t)));
 for(const b of $('tabs').children){
  b.classList.toggle('active',b.dataset.scope===s);
  b.setAttribute('aria-pressed',b.dataset.scope===s);
 }
 render();
}
function scopeProjects(){
  if(scope==='Instagram')return instagram;
  if(scope==='All images'||scope==='Favourites')return [...library,...instagram];
  return library;
}
const hashes={'All images':'#images',Favourites:'#favourites',Instagram:'#instagram'};
function switchTab(s){
 history.replaceState(null,'',hashes[s]||'#');
 section(s);
 if(scrollY>0)scrollTo(0,0);
}
for(const s of ['All','Spaces','Products','All images','Instagram','Favourites']){
 const b=document.createElement('button');b.dataset.scope=s;
 const count=s==='Instagram'?igPhotos.length:s==='Favourites'?saved.size:s==='All images'?allPhotos.length:library.filter(p=>s==='All'||s===p.section).length;
 b.innerHTML=(s==='All'?'Projects':s==='All images'?'All Images':s)+' <small>'+count.toLocaleString('en-US')+'</small>';
 b.onclick=()=>{if(s!==scope)switchTab(s)};$('tabs').append(b);
}
$('shuffle').onclick=()=>{scrollTo(0,0);startFeed()};
function render(){
 $('catText').textContent=cat.selectedOptions[0].text;
 $('sortText').textContent=sort.value;
 const terms=norm(search.value.trim()).split(/\s+/);
 results=scopeProjects().filter(p=>(scope==='All'||hashes[scope]||scope===p.section)&&(!cat.value||cat.value===category(p))&&terms.every(t=>norm([p.name,p.place,p.type,p.year,p.id,p.section,p.date].join(' ')).includes(t)));
 if(sort.selectedIndex===1)results.sort((a,b)=>a.name.localeCompare(b.name));
 if(sort.selectedIndex===2)results.sort((a,b)=>+b.year- +a.year);
 if(sort.selectedIndex===3)results.sort((a,b)=>b.images.length-a.images.length);
 const fav=scope==='Favourites';
 const counts=new Map();
 if(fav){
  for(const id of saved){const p=byKey.get(id).p;counts.set(p,1+(counts.get(p)||0))}
  results=results.filter(p=>counts.has(p));
 }
 const n=new Set(results.map(p=>p.id)).size,sum=fav?results.reduce((a,p)=>a+counts.get(p),0):results.reduce((a,p)=>a+p.images.length,0);
 $('stats').innerHTML='<b>'+n+' project'+(n===1?'':'s')+'</b><br>'+sum.toLocaleString('en-US')+(sum===1?' image':' images');
 if(scope==='All images')$('stats').textContent=sum.toLocaleString('en-US')+(sum===1?' image':' images');
 if(scope==='Instagram')$('stats').innerHTML='<b>'+n+' post'+(n===1?'':'s')+'</b><br>'+sum+(sum===1?' image':' images');
 if(fav)$('stats').textContent=sum+(sum===1?' favourite':' favourites');
 $('empty').hidden=n!==0;
 $('emptyText').textContent=fav&&!saved.size?'Tap a heart to save your favourite images.':fav?'No matching favourites':hashes[scope]?'No matching images':'No projects found';
 $('reset').hidden=fav&&!saved.size;
 if(hashes[scope]){startFeed();return}
 grid.innerHTML=results.map((p,i)=>'<a class="card" href="#'+p.id+'"><div class="frame"><img loading="'+(i<6?'eager':'lazy')+'" decoding="async" src="'+preview(p.images[p.cover])+'" alt=""></div><div class="caption"><h2>'+esc(p.name)+'</h2><span class="count">'+stack+p.images.length+'</span></div><div class="tag">'+tag(p)+'</div></a>').join('');
}
function view(list){
 grid.classList.toggle('list',list);
 for(const b of [$('tiles'),$('lines')]){
  const on=(b.id==='lines')===list;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on);
 }
}
$('tiles').onclick=()=>view(false);$('lines').onclick=()=>view(true);
search.oninput=cat.onchange=sort.onchange=render;
$('reset').onclick=()=>{search.value='';sort.selectedIndex=0;switchTab(hashes[scope]?scope:'All')};
function layout(){
 if(!current)return;
 const n=innerWidth<=580?1:innerWidth<=960?2:3;
 if(cols===n)return;
 cols=n;
 const heights=Array(n).fill(0),columns=Array.from(heights,()=>{const el=document.createElement('div');el.className='column';return el});
 current.images.forEach((pic,i)=>{
  const j=heights.indexOf(Math.min(...heights));heights[j]+=pic[3]/pic[2]+.05;
  const b=document.createElement('button');b.className='photo';b.style.aspectRatio=pic[2]+'/'+pic[3];
  b.innerHTML='<img src="'+preview(pic)+'" loading="lazy" alt="'+esc(current.name)+' · image '+(i+1)+'"><span>'+(i+1)+' / '+current.images.length+' &nbsp; · &nbsp; '+pic[2]+' × '+pic[3]+'</span>';
  b.onclick=()=>show(i);columns[j].append(attachHeart(b,pic));
 });
 $('photos').replaceChildren(...columns);
}
history.scrollRestoration='manual';
function route(){
 const p=library.find(p=>p.id===location.hash.slice(1));
 if(viewer.open)viewer.close();
 if(p&&!current)savedY=scrollY;
 current=p;
 $('index').hidden=$('searchBox').hidden=!!p;
 $('project').hidden=$('source').hidden=!p;
 document.title=p?p.name+' · Yabu Pushelberg':'Yabu Pushelberg · Project archive';
 if(!p){
  const tab=Object.keys(hashes).find(k=>hashes[k]===location.hash);
  if(tab&&scope!==tab)section(tab);
  else if(!tab&&hashes[scope])section('All');
  else if(dirty)refreshSaved();
  scrollTo(0,savedY);queueFeed();return
 }
 $('back').textContent=scope==='Favourites'?'←  Back to favourites':scope==='All images'?'←  Back to all images':'←  Back to projects';
 $('name').textContent=p.name;$('section').textContent=p.section;
 $('source').href='https://www.yabupushelberg.com/'+p.section.toLowerCase()+'/'+p.id;
 $('meta').innerHTML=tag(p);$('total').textContent=p.images.length+' images';
 $('folder').href='https://github.com/alazycomputer/yp-design-collection/tree/main/'+url(p.images[0][0].split('/').slice(0,-1).join('/'))+'/';
 cols=0;layout();$('neighbors').replaceChildren();
 const set=results.includes(p)?results.filter(q=>!q.link):library,at=set.indexOf(p);
 for(const d of [-1,1]){
  const other=set[at+d];if(!other)continue;
  const b=document.createElement('button');
  b.textContent=d<0?'←  '+other.name:other.name+'  →';b.onclick=()=>location.hash=other.id;
  if(d<0)b.style.marginLeft='0';
  $('neighbors').append(b);
 }
 scrollTo(0,0);
}
$('back').onclick=()=>location.hash=hashes[scope]||'';
$('home').onclick=e=>{e.preventDefault();savedY=0;search.value='';sort.selectedIndex=0;location.hash='';section('All');scrollTo(0,0)};
window.onhashchange=route;window.addEventListener('resize',layout);
const stage=$('stage'),full=$('full');
function show(i){openPhoto(archive.filter(a=>a.p===current),i)}
$('undo').onclick=()=>{[activeList,activeIndex]=trail.pop();displayPhoto()};
$('toggleSimilar').onclick=()=>{
 const solo=viewer.classList.toggle('solo');
 $('toggleSimilar').setAttribute('aria-pressed',!solo);
};
$('lightTitle').onclick=()=>{if(!$('lightTitle').href.startsWith('https:'))viewer.close()};
viewer.addEventListener('close',()=>{viewer.classList.remove('solo');$('toggleSimilar').setAttribute('aria-pressed','true')});
const resetZoom=setupZoom();
$('exportFav').disabled=!saved.size;
$('close').onclick=()=>viewer.close();$('prev').onclick=()=>advance(-1);$('next').onclick=()=>advance(1);
viewer.onkeydown=e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();advance((e.key==='ArrowLeft'?-1:1))}
};
function hint(){search.placeholder=innerWidth<580?'Search projects':'Search projects, cities, brands'}
hint();window.addEventListener('resize',hint);
view(false);section('All');route();

