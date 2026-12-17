/* Independent controls for the price selector, brand sculpture and hero. */
(()=>{
  'use strict';
  const html=document.documentElement;
  const still=()=>html.classList.contains('paused');
  const section=document.getElementById('plans');
  const tabs=Array.from(section.querySelectorAll('.choice'));
  const cards=tabs.map(item=>document.getElementById(item.hash.slice(1)));
  const group=section.querySelector('.choice-set');
  let current=1, model=null;
  const mark=document.getElementById('mark');
  const activeColor=()=>tabs[current].style.getPropertyValue('--tint');
  function changePackage(i,animate=true){
    const changed=current!==i;
    current=i;
    section.dataset.active=cards[i].id.slice(5);
    tabs.forEach((tab,index)=>{
      tab.setAttribute('aria-selected',String(index===i));
      tab.tabIndex=index===i?0:-1;
      cards[index].hidden=index!==i;
    });
    if(changed && animate){
      const open=cards.some((card)=>card.querySelector('.scope').open);
      if(open)cards[i].querySelector('.scope').open=true;
      cards.forEach((card,j)=>{if(j!==i) card.querySelector('.scope').open=false});
      if(!still()){
        cards[i].animate([{opacity:.35,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:320,easing:'cubic-bezier(.22,.75,.3,1)'});
        model?.pulse();
      }
      model?.accent(activeColor());
    }
  }
  group.setAttribute('role','tablist');
  const updateOrientation=()=>group.setAttribute('aria-orientation',getComputedStyle(group).gridTemplateColumns.trim().split(/\s+/).length===1?'vertical':'horizontal');
  if ('ResizeObserver' in window) new ResizeObserver(updateOrientation).observe(group);
  updateOrientation();
  group.setAttribute('aria-label','חבילות פרסום חודשיות');
  section.classList.add('tabs-ready');
  tabs.forEach((tab,i)=>{
    tab.setAttribute('role','tab');
    tab.setAttribute('aria-controls',cards[i].id);
    cards[i].setAttribute('role','tabpanel');
    cards[i].setAttribute('aria-labelledby',tab.id);
    cards[i].tabIndex=0;
    tab.addEventListener('click',ev=>{
      ev.preventDefault();
      changePackage(i);
    });
    tab.addEventListener('keydown',ev=>{
      const keys={Home:0,End:tabs.length-1,ArrowLeft:(i+1)%tabs.length,ArrowRight:(i+tabs.length-1)%tabs.length,' ':i};
      if(group.getAttribute('aria-orientation')==='vertical'){
        keys.ArrowUp=(i+tabs.length-1)%tabs.length;keys.ArrowDown=(i+1)%tabs.length;
      }
      if(!Object.hasOwn(keys,ev.key)||ev.altKey||ev.ctrlKey||ev.metaKey)return;
      ev.preventDefault();
      const index=keys[ev.key];
      changePackage(index);
      tabs[index].focus();
    });
  });
  function selectByHash(){
    const selected=tabs.findIndex(t=>location.hash===t.hash);
    if(selected<0)return;
    changePackage(selected,false);
    model?.accent(activeColor());
    section.scrollIntoView({block:'start',behavior:'instant'});
  }
  changePackage(1,false);
  selectByHash();
  window.addEventListener('hashchange',selectByHash);
  const quickCompare=section.querySelector('.jump-compare');
  const comparison=section.querySelector('.compare');
  function compareHash(){
    if(location.hash!=='#compare')return;
    comparison.open=true;
    comparison.querySelector('summary').focus();
    comparison.scrollIntoView({block:'start',behavior:'instant'});
  }
  addEventListener('hashchange',compareHash);
  compareHash();
  quickCompare.hidden=false;
  quickCompare.addEventListener('click',()=>{
    comparison.open=true;
    comparison.querySelector('summary').focus({preventScroll:true});
    comparison.scrollIntoView({block:'start',behavior:still()?'instant':'smooth'});
  });
  function enableModel(){
    model=window.initForteMark?.(mark);
    if(!model){
      mark.hidden=true;
      return;
    }
    model.accent(activeColor());
    function syncMark(){
      const enabled=mark.classList.contains('mark-ready')&&!still();
      mark.tabIndex=enabled?0:-1;
      mark.setAttribute('aria-disabled',String(!enabled));
    }
    new MutationObserver(syncMark).observe(mark,{attributes:true,attributeFilter:['class']});
    syncMark();
    mark.addEventListener('click',ev=>{if(ev.detail===0&&!still())model.pulse()});
    mark.addEventListener('keydown',ev=>{
      if(still()||ev.metaKey||ev.ctrlKey||ev.altKey)return;
      if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(ev.key)){
        ev.preventDefault();model.rotate(ev.key);
      }
      if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();model.pulse()}
    });
  }
  if('IntersectionObserver' in window){
    const lazy=new IntersectionObserver(entries=>{
      if(!entries.some(entry=>entry.isIntersecting))return;
      lazy.disconnect();
      enableModel();
    },{rootMargin:'300px'});
    lazy.observe(section);
  }else enableModel();

  // A light tracks the pointer over the original covers. Touch interaction opens the player directly.
  const hover=matchMedia('(hover: hover) and (pointer: fine)');
  document.querySelectorAll('.film').forEach(tile=>{
    const cover=tile.querySelector('.film-cover');
    tile.addEventListener('pointermove',e=>{
      if(still()||e.pointerType!=='mouse'||!hover.matches)return;
      const r=tile.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
      cover.style.setProperty('--pitch',(0.5-y)*8+'deg');
      cover.style.setProperty('--yaw',(x-0.5)*10+'deg');
      cover.style.setProperty('--glint-x',x*100+'%');
      cover.style.setProperty('--glint-y',y*100+'%');
    });
    tile.addEventListener('pointerleave',()=>{cover.style.removeProperty('--pitch');cover.style.removeProperty('--yaw')});
  });

  // Project a tilted, reflective orbit onto two planes, with depth sorting on either side of the mascot.
  const hero=document.querySelector('.hero'), track=hero.querySelector('.track');
  const layers=Array.from(track.querySelectorAll('.orbit'),c=>c.getContext('2d'));
  if(layers.length!==2||layers.some(c=>!c))return;
  const tau=2*Math.PI;
  let width=0,rAF=0,visible=false,last=0,time=0,x=0,y=0,tx=0,ty=0,pop=2,leaving=0;
  track.classList.add('orbital');
  function resize(){
    const size=Math.ceil(Math.min(1030,layers[0].canvas.clientWidth*Math.min(1.8,devicePixelRatio||1)));
    if(!size || size===width)return;
    width=size;
    layers.forEach(g=>{g.canvas.width=width;g.canvas.height=width});
    draw();
  }
  const gradientStops=(g,list)=>{for(const [t,c] of list)g.addColorStop(t,c);return g};
  const warm=[[0,'#fff1af'],[.17,'#ffb352'],[.43,'#ff5238'],[.73,'#952025'],[.9,'#4a172d'],[1,'#ff4373']];
  const violet=[[0,'#dbceff'],[.14,'#9264ff'],[.36,'#6723e2'],[.66,'#251465'],[.9,'#11102c'],[1,'#b450ff']];
  const blush=[[0,'#ffc6df'],[.19,'#fc5689'],[.44,'#cc1a6f'],[.7,'#660c56'],[.92,'#270f36'],[1,'#ff865f']];
  function marble(g,x,y,r,scheme){
    g.save();g.translate(x,y);
    g.beginPath();g.arc(0,0,r,0,tau);g.clip();
    g.fillStyle=gradientStops(g.createRadialGradient(r*.39,-r*.59,0,r*.05,-r*.02,r*1.06),scheme);
    g.fillRect(-r,-r,r*2,r*2);
    const edge=g.createRadialGradient(0,0,r*.76,0,0,r);
    gradientStops(edge,[[0,'#ffccff00'],[.75,'#ffccff12'],[1,'#ffc3f27a']]);
    g.fillStyle=edge;g.fillRect(-r,-r,2*r,2*r);
    g.rotate(.54);g.fillStyle='#fff9edaa';
    g.beginPath();g.ellipse(r*.05,-r*.8,r*.25,r*.044,0,0,tau);g.fill();
    g.restore();
  }
  function draw(){
    if(!width)return;
    const unit=width/1.48;
    const strike=pop<1.35?Math.sin(Math.PI*pop/1.35)**2:0;
    const t=still()?0:time;
    const lean=-.375+.038*Math.sin(t*.58)+x*.082-strike*.17-leaving*.13;
    const tilt=1.12+.053*Math.sin(t*.7)+y*.10-strike*.12;
    const c=Math.cos(lean),s=Math.sin(lean),m=Math.cos(tilt),z=Math.sin(tilt);
    const radius=.595+strike*.045;
    function point(a,p=1){
      const depth=z*Math.sin(a),u=Math.cos(a)*radius*p,v=Math.sin(a)*m*radius*p;
      const scale=1/(1-.135*depth);
      return [(c*u-s*v)*scale,(s*u+c*v)*scale+.028,depth,scale];
    }
    for(let side=0;side<2;side++){
      const g=layers[side];
      g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,width,width);
      g.setTransform(unit,0,0,unit,width*.5,width*.5);
      const a0=side?0:Math.PI;
      const pts=[];
      for(let i=-1;i<=101;i++)pts.push(point(a0+i*Math.PI/100));
      const normals=pts.slice(1,-1).map(([x,y,d],j)=>{
        const dx=pts[j+2][0]-pts[j][0],dy=pts[j+2][1]-pts[j][1];
        const f=(1+.42*Math.abs(d)+strike*.7)/Math.hypot(dx,dy);
        return [dy*f,-dx*f];
      });
      const blend=.34+.10*Math.sin(t*.84)+strike*.18;
      const metal=gradientStops(g.createLinearGradient(-radius*.96,0,radius*.96,0),[[0,'#8766ff'],[.06,'#5c28f5'],[blend-.1,'#9a2dff'],[blend,'#fdabff'],[blend+.065,'#bd3bf2'],[.74,'#ff3877'],[.96,'#ff9931'],[1,'#ffcca2']]);
      function stroke(offset,thick,style,alpha){
        g.beginPath();
        for(let i=0;i<=100;i++){
          const p=pts[i+1],n=normals[i];
          g.lineTo(p[0]+offset*n[0],p[1]+offset*n[1]);
        }
        g.lineWidth=thick;g.strokeStyle=style;g.globalAlpha=alpha;g.stroke();
      }
      stroke(0,.038,metal,.054);
      stroke(0,.024,metal,.1);
      stroke(0,.014,'#2f123e',.75);
      stroke(0,.0126,metal,side ? .96 : .76);
      stroke(.002,.0055,'#3d0d5a',.42);
      stroke(-.003,.0018,'#fffaff',.78);
      stroke(.0046,.0015,'#ffdfef',.52);
      g.globalAlpha=1;
    }
    const dots=[
      [4.09+t*.14+strike*1.2,.050,violet,1.01],
      [.79+t*.14+strike*1.2,.029,warm,1],
      [2.94+t*.14+strike*1.2,.014,blush,1],
    ].map(([a,r,pal,f])=>[...point(a,f),r,pal]).sort((a,b)=>a[2]-b[2]);
    for(const [u,v,d,scale,r,pal] of dots)marble(layers[d>0?1:0],u,v,r*scale,pal);
    marble(layers[0],-.35+x*.012,-.363+Math.sin(t*.73)*.016,.066,violet);
  }
  function tick(now){
    rAF=0;
    if(!visible||document.hidden)return;
    if(still()){last=0;x=y=leaving=0;pop=2;draw();return}
    if(!last||now-last>=(pop<1.35?15:39)){
      const dt=last?Math.min(.06,(now-last)/1000):.016;
      last=now;time+=dt;pop+=dt;
      const smooth=1-Math.exp(-6*dt);
      x+=(tx-x)*smooth;y+=(ty-y)*smooth;
      leaving+=(Math.min(1,Math.max(0,window.scrollY/Math.max(400,innerHeight)))-leaving)*smooth;
      draw();
    }
    wake();
  }
  function wake(){
    if(!rAF&&visible&&!document.hidden)rAF=requestAnimationFrame(tick);
  }
  if('IntersectionObserver' in window){
    new IntersectionObserver(entries=>{
      visible=entries[entries.length-1].isIntersecting;last=0;wake();
    }).observe(track);
  }else{visible=true;wake()}
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{
       hero.classList.toggle('at-rest',!entry.isIntersecting);
    }).observe(hero);
  }
  new MutationObserver(wake).observe(html,{attributes:true,attributeFilter:['class']});
  if('ResizeObserver' in window)new ResizeObserver(resize).observe(track);
  else addEventListener('resize',resize,{passive:true});
  hero.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse')return;
    tx=2*e.clientX/innerWidth-1;ty=2*e.clientY/innerHeight-1;
  });
  hero.addEventListener('pointerleave',()=>{tx=ty=0});
  track.querySelector('.mascot').addEventListener('click',()=>{if(!still()&&pop>.75){pop=0;wake()}});
  document.addEventListener('visibilitychange',wake);
  resize();
})();
