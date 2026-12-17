'use strict';
const $ = (q,r=document)=>r.querySelector(q);
const $$ = (q,r=document)=>Array.from(r.querySelectorAll(q));
const root = document.documentElement;
const motion = $('#motion');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let paused = reduced.matches;
try { paused = JSON.parse(localStorage.getItem('forte-paused')) ?? paused; } catch {}
function syncMotion(){
  const canvas=$('#mark');
  canvas.tabIndex=paused||!canvas.classList.contains('mark-ready')?-1:0;
  canvas.setAttribute('aria-disabled',String(canvas.tabIndex < 0));
  root.classList.toggle('paused',paused);
  root.classList.toggle('override',!paused);
  motion.textContent = paused ? 'הפעלת אנימציות' : 'השהיית אנימציות';
  motion.setAttribute('aria-pressed',paused);
  mascotState();if(paused) {
    stage.style.setProperty('--x',0);stage.style.setProperty('--y',0);
    $$('.wait').forEach(el=>el.classList.remove('wait'));
  }
}
motion.onclick=()=>{paused=!paused;syncMotion();try{localStorage.setItem('forte-paused',JSON.stringify(paused))}catch{}};
reduced.addEventListener('change',e=>{paused=e.matches;syncMotion()});
$('#year').textContent=new Date().getFullYear();

const bar=$('#topbar'), toggle=$('.nav-toggle'), nav=$('#nav'), stage=$('.stage-art'), portrait=$('.portrait img');
syncMotion();
function setNav(open){
  toggle.setAttribute('aria-expanded',open);
  toggle.setAttribute('aria-label',open?'סגירת התפריט':'פתיחת התפריט');
  bar.classList.toggle('open',open);
}
toggle.onclick=()=>{
  const open=!bar.classList.contains('open');
  setNav(open);
  if(open)nav.querySelector('a').focus({preventScroll:true});
};
document.addEventListener('click',e=>{if(!toggle.contains(e.target))setNav(false)});
document.addEventListener('focusin',e=>{if(!nav.contains(e.target)&&!toggle.contains(e.target))setNav(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&bar.classList.contains('open')){setNav(false);toggle.focus()}
});
const mobileMenu=matchMedia('(max-width:800px)');
function syncMenuOrder(){
  const compact=mobileMenu.matches||root.classList.contains('acc-xl');
  const openBefore=bar.classList.contains('open');
  const inMenu=nav.contains(document.activeElement);
  if(compact && toggle.nextElementSibling!==nav){
    toggle.after(nav);
  }else if(!compact && nav.nextElementSibling!==$('.nav-contact')){
    $('.nav-contact').before(nav);
  }else return;
  setNav(false);
  if(inMenu || openBefore) (compact?toggle:nav.querySelector('a')).focus({preventScroll:true});
}
syncMenuOrder();
mobileMenu.addEventListener('change',syncMenuOrder);
new MutationObserver(syncMenuOrder).observe(root,{attributeFilter:['class']});
// Let the browser keep its native fragment history, and move focus with it.
for (const a of $$('a[href^="#"]:not(.choice)')) {
  if (!a.hash) continue;
  const target=document.getElementById(a.hash.slice(1));
  if (!target) continue;
  if(!target.hasAttribute('tabindex'))target.tabIndex=-1;
  a.addEventListener('click',ev=>{
    if(ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.defaultPrevented)return;
    if(bar.contains(a))setNav(false);
    target.focus({preventScroll:true});
  });
}
for (const a of $$('a[target="_blank"]:not(.film)')) {
  const hint=document.createElement('span');
  hint.className='sr-only';hint.textContent=' (נפתח בחלון חדש)';
  if(!a.hasAttribute('aria-label'))a.append(hint);
  else if(!a.getAttribute('aria-label').includes('חלון חדש'))a.setAttribute('aria-label',a.getAttribute('aria-label')+', נפתח בחלון חדש');
}
document.addEventListener('focusin', e=>{
  const block=e.target.closest('.enter');
  if(block)block.classList.remove('wait');
});
const entries=$$('nav a').map(a=>[a,$(a.hash)]);
let scrollPending=false;
function onScroll(){
  scrollPending=false;
  bar.classList.toggle('scrolled',scrollY>35);
  const section = entries.filter(([a,s])=>s.getBoundingClientRect().top<=innerHeight*.35)
    .sort((a,b)=>b[1].offsetTop-a[1].offsetTop)[0];
  entries.forEach(([a])=>{
    a.classList.toggle('current',section?.[0]===a);
    if(section?.[0]===a)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
  });
  if(!paused) {
    const rect=portrait.parentElement.getBoundingClientRect();
    if(rect.top<innerHeight&&rect.bottom>0)portrait.style.setProperty('--scroll',((rect.top+rect.height*.5)/innerHeight-.5)*4+'%');
  }
}
function queueScroll(){if(!scrollPending){scrollPending=true;requestAnimationFrame(onScroll)}}
addEventListener('scroll',queueScroll,{passive:true});
addEventListener('resize',queueScroll,{passive:true});

const logoList=[
  [143,'קפה קפה',54,'round'],['samscooter','סאמסקוטר',157,'dark'],['manor','מנור מעצבים תאורה',119,'line'],
  [158,'שלהבות חב״ד',138,'dark'],[140,'SEGAL',83,'dark'],[149,'ביתילי',108,'dark'],
  [164,'Burgerim',121,'dark'],[146,'צחר סטון',104,'dark'],[137,'פרנגליקו',42,'light'],
  [167,'צ׳מפיון מוטורס',115,'blue'],[161,'לנדוור',95,'line'],[134,'נגיסה',48,'light'],
  [155,'אוטופון תקשורת',95,'dark'],[152,'Gavish Glass',88,'line']
];
const logos=document.createElement('div');
logos.className='logo-set';
logos.setAttribute('role','list');
logos.setAttribute('aria-label','לקוחות פורטה');
logoList.forEach(([file,title,size,tone])=>{
  const slot=document.createElement('span');
  slot.className='client-logo';slot.setAttribute('role','listitem');
  slot.style.setProperty('--size',size);
  const im=new Image();im.src='assets/clients/'+file+'.png';im.alt=title;
  im.className='logo-'+tone;im.draggable=false;
  slot.append(im);
  logos.append(slot);
});
const duplicate=logos.cloneNode(true);duplicate.setAttribute('aria-hidden','true');
$('#logo-track').append(logos,duplicate);
const mascot=$('.mascot'), art=$('.track');
$('.hero').addEventListener('pointermove',e=>{
  if(paused||e.pointerType!=='mouse')return;
  stage.style.setProperty('--x',e.clientX/innerWidth*2-1);
  stage.style.setProperty('--y',e.clientY/innerHeight*2-1);
});
$('.hero').addEventListener('pointerleave',()=>{stage.style.setProperty('--x',0);stage.style.setProperty('--y',0)});
let jumping=false;
mascot.onclick=()=>{
  if(paused)return;
  if(jumping)return;jumping=true;
  const hop=mascot.animate([
    {transform:'translateY(0) rotate(0)'},{transform:'translateY(4%) scale(.98,.94) rotate(-4deg)',offset:.15},
    {transform:'translateY(-10%) scale(1.04) rotate(6deg)',offset:.45},
    {transform:'translateY(2%) rotate(-2deg)',offset:.76},{transform:'translateY(0) rotate(0)'}
  ],{duration:770,easing:'ease-in-out'});
  hop.onfinish=()=>{jumping=false};
  const colors=['#ff4987','#ffae36','#9762ff','#73daff','#ff704e'];
  for(let i=0;i<15;i++){
    const el=document.createElement('i');el.className='burst';el.ariaHidden=true;
    el.style.setProperty('--color',colors[i%colors.length]);art.append(el);
    const x=art.clientWidth*(.2+Math.random()*.24),y=art.clientHeight*(Math.random()*.6-.41);
    const a=el.animate([
      {transform:'translate(0,0) scale(0)',opacity:0},
      {opacity:1,offset:.23},
      {transform:'translate('+x+'px,'+y+'px) scale('+(.3+Math.random()*.7)+')',opacity:0}
    ],{duration:450+Math.random()*550,delay:210+i*8,easing:'ease-out',fill:'both'});
    a.onfinish=()=>el.remove();
  }
};

const viewer = $('#viewer'), films = $$('.film'), screenEl = $('#screen');
const filmLink = $('#film-source'), currentTitle = $('#now-playing'), closeFilm = $('#close-viewer');
const hoverPreview = matchMedia('(hover: hover) and (pointer: fine)');
const filmInfo=$('.film-description'), playerStatus=$('#player-status');
let returnFilm;
let playingIndex = 0, preview, previewTimer, loadingTimer;
function stopPreview(){
  clearTimeout(previewTimer);
  if(!preview) return;
  preview.pause();
  preview.removeAttribute('src');
  preview.load();
  preview.remove();
  preview = null;
}
function clearScreen(){
  clearTimeout(loadingTimer);
  const oldVideo=$('video',screenEl);
  if(oldVideo) {
    oldVideo.onerror=null;
    oldVideo.pause();
    oldVideo.removeAttribute('src');
    oldVideo.load();
  }
  screenEl.replaceChildren();
  screenEl.className='';
}
function loadReel(film, title){
  const embed=document.createElement('iframe');
  playerStatus.textContent='טוען נגן של אינסטגרם.';
  embed.tabIndex=-1;
  embed.title=title+' באינסטגרם';
  embed.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';
  embed.allowFullscreen=true;
  embed.referrerPolicy='strict-origin-when-cross-origin';
  embed.src=film.href+'embed/';
  screenEl.className='remote pending';
  embed.onload=()=>{
    if(!embed.isConnected)return;
    clearTimeout(loadingTimer);
    screenEl.classList.remove('pending','slow');
    embed.removeAttribute('tabindex');
    playerStatus.textContent='אם נגן אינסטגרם אינו זמין, אפשר לפתוח תיאור כתוב או לעבור לקישור החיצוני.';
  };
  loadingTimer=setTimeout(()=>{
    screenEl.classList.add('slow');
    playerStatus.textContent='הטעינה מתעכבת. אפשר לפתוח את תיאור הסרטון או את הקישור לאינסטגרם.';
  },6500);
  screenEl.append(embed);
}
function selectFilm(index){
  playingIndex=(index+films.length)%films.length;
  const film=films[playingIndex], title=$('.film-name',film).textContent;
  const descriptor=title+', '+$('.film-note',film).textContent;
  const fromInstagram=film.hostname==='www.instagram.com';
  stopPreview();
  clearScreen();
  currentTitle.textContent=title;
  currentTitle.setAttribute('aria-label',descriptor+', סרטון '+(playingIndex+1)+' מתוך '+films.length);
  playerStatus.textContent=descriptor;
  filmInfo.open=false;
  $('#film-description').textContent=film.dataset.description;
  filmInfo.querySelector('summary').textContent=film.dataset.movie?'תיאור הסרטון':'תקציר הסרטון';
  viewer.scrollTop=0;
  filmLink.href=film.href;
  filmLink.textContent=fromInstagram?'לצפייה באינסטגרם':'לפתיחה בחלון חדש';
  filmLink.setAttribute('aria-label',filmLink.textContent+', '+descriptor+(fromInstagram?', נפתח בחלון חדש':''));
  if(!film.dataset.movie) {
    loadReel(film,descriptor);
    return;
  }
  const movie=document.createElement('video');
  movie.controls=true;
  movie.playsInline=true;
  movie.dir='ltr';
  movie.setAttribute('aria-label',descriptor);
  movie.poster=$('img',film).src;
  movie.onerror=()=>{
    if(!movie.isConnected)return;
    clearScreen();
    if(fromInstagram){loadReel(film,descriptor);return}
    const retry=document.createElement('button');
    retry.textContent='לנסות שוב';
    retry.onclick=()=>selectFilm(playingIndex);
    const message=document.createElement('div');
    message.className='video-failed';message.setAttribute('role','alert');
    message.append('הסרטון לא נטען.',retry);
    screenEl.append(message);
  };
  movie.src=film.dataset.movie;
  for(const [kind,suffix,label] of [['captions','','עברית'],['descriptions','-description','תיאור חזותי בעברית']]){
    const track=document.createElement('track');
    track.kind=kind; track.srclang='he';track.label=label;
    track.src=film.dataset.movie.replace(/\.mp4$/,suffix+'.vtt');
    track.default=kind==='captions';
    movie.append(track);
  }
  screenEl.append(movie);
  if (!paused && !filmInfo.open) movie.play().catch(()=>{ /* Native controls remain available when autoplay is limited. */ });
}
if(typeof viewer.showModal==='function'){
  films.forEach((film,i)=>{
    film.setAttribute('aria-haspopup','dialog');
    film.addEventListener('click',ev=>{
      if(ev.defaultPrevented||ev.metaKey||ev.ctrlKey||ev.altKey||ev.shiftKey||ev.button!==0)return;
      ev.preventDefault();
      returnFilm=film;
      viewer.showModal();
      root.classList.add('viewing');
      selectFilm(i);
    });
    if(!film.dataset.movie)return;
    film.addEventListener('pointerenter',ev=>{
      if(ev.pointerType!=='mouse'||!hoverPreview.matches||paused||viewer.open||navigator.connection?.saveData)return;
      stopPreview();
      previewTimer=setTimeout(()=>{
        if(viewer.open||paused||!film.matches(':hover'))return;
        const clip=document.createElement('video');
        preview=clip;
        clip.ariaHidden='true';
        clip.muted=true;
        clip.playsInline=true;
        clip.tabIndex=-1;
        clip.src=film.dataset.movie;
        clip.addEventListener('playing',()=>clip.classList.add('running'),{once:true});
        clip.ontimeupdate=()=>{if(clip.currentTime>4&&preview===clip)stopPreview()};
        $('.film-cover',film).append(clip);
        clip.play().catch(()=>{if(preview===clip)stopPreview()});
      },300);
    });
    film.addEventListener('pointerleave',stopPreview);
  });
  motion.addEventListener('click',stopPreview);
  reduced.addEventListener('change',stopPreview);
  filmInfo.addEventListener('toggle',()=>{
    if(filmInfo.open){
      $('video',screenEl)?.pause();
      if($('iframe',screenEl))clearScreen();
      filmInfo.scrollIntoView({block:'nearest',behavior:'instant'});
    } else if (viewer.open && !screenEl.childElementCount && !films[playingIndex].dataset.movie) {
      loadReel(films[playingIndex],currentTitle.textContent);
    }
  });
  closeFilm.onclick=()=>viewer.close();
  $('#next-film').onclick=()=>selectFilm(playingIndex+1);
  $('#previous-film').onclick=()=>selectFilm(playingIndex-1);
  viewer.addEventListener('keydown',ev=>{
    if(ev.key!=='Tab')return;
    const last=$('#next-film');
    if(ev.shiftKey&&document.activeElement===closeFilm){ev.preventDefault();last.focus()}
    else if(!ev.shiftKey&&document.activeElement===last){ev.preventDefault();closeFilm.focus()}
  });
  viewer.addEventListener('click',ev=>{if(ev.target===viewer)viewer.close()});
  viewer.addEventListener('keydown',ev=>{
    if(ev.target.tagName==='VIDEO'||ev.altKey||ev.metaKey||ev.ctrlKey||ev.shiftKey)return;
    if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){
      ev.preventDefault();
      selectFilm(playingIndex+(ev.key==='ArrowLeft'?1:-1));
      if(!viewer.contains(document.activeElement))closeFilm.focus();
    }
  });
  viewer.addEventListener('close',()=>{
    clearScreen();
    root.classList.remove('viewing');
    if(returnFilm?.isConnected) returnFilm.focus({preventScroll:true});
    playerStatus.textContent='';
  });
  addEventListener('pagehide',()=>{stopPreview();if(viewer.open)viewer.close()});
}

$$('details[name=service]').forEach(d=>d.addEventListener('toggle',()=>{
  if(d.open)$$('details[name=service]').forEach(other=>{if(other!==d)other.open=false});
}));
function updateContact(){
  const list=$$('.interests input:checked').map(i=>i.value);
  let subject='שיווק העסק שלי';
  if(list.length)subject=list.length===1?list[0]:list.slice(0,-1).join(', ')+' ו'+list.at(-1);
  const body=encodeURIComponent('היי ירדן, הגעתי דרך האתר של פורטה. אשמח לדבר איתך על '+subject+'.');
  $('#whatsapp').href='https://wa.me/972524277977?text='+body;
  $('#mail').href='mailto:Fortemedia10@gmail.com?subject='+encodeURIComponent('פנייה לפורטה בנושא '+subject)+'&body='+body;
}
$('.interests').addEventListener('change',updateContact);
addEventListener('pageshow',updateContact);
updateContact();
if('IntersectionObserver' in window&&!paused){
  const observer=new IntersectionObserver(es=>es.forEach(e=>{
    if(e.isIntersecting){e.target.classList.remove('wait');observer.unobserve(e.target)}
  }),{rootMargin:'0px 0px 35px'});
  $$('.enter').forEach(el=>{if(el.getBoundingClientRect().top>innerHeight){el.classList.add('wait');observer.observe(el)}})
}
onScroll();

function mascotState(){
  const control=$('.mascot');
  control.disabled=paused;
  control.style.cursor=paused?'default':'pointer';
}
