/* Extrusions traced in the original 2048px logo coordinates. */
(()=>{
'use strict';
const vertex=`
precision highp float;
attribute vec3 point,normal;
attribute float piece;
uniform vec4 form;
uniform vec2 aspect;
varying vec3 N,P,local;
varying float shade;
mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){
  float id=piece;
  float side=step(2.,id)*2.-1.;
  float small=1.-mod(id,2.);
  float t=form.z;
  vec3 explode=side*vec3(mix(.20,-.19,small),mix(-.24,-.41,small),mix(.19,-.14,small));
  vec3 p=point;
  vec3 n=normal;
  mat2 burst=spin(form.w*side*.24),yRot=spin(form.x),xRot=spin(form.y),roll=spin(.04*sin(t*.75));
  p.xy=burst*p.xy;
  n.xy=burst*n.xy;
  p+=explode*form.w;
  local=point;
  p.xz=yRot*p.xz;n.xz=yRot*n.xz;
  p.yz=xRot*p.yz;n.yz=xRot*n.yz;
  p.xy=roll*p.xy;n.xy=roll*n.xy;
  p.y+=.035*sin(t*1.35);
  P=p; N=n;
  float factor=.843-form.w*.262;
  gl_Position=vec4(p.xy*aspect*factor,-p.z*.4,1.-p.z*.173);
  shade=.75+.25*small;
}`;
const fragment=`
precision highp float;
varying vec3 P,N,local;
varying float shade;
uniform vec3 accent;
uniform vec4 form;
float strip(float x,float width,float softness){return 1.-smoothstep(width,width+softness,abs(x));}
void main(){
  vec3 n=normalize(N+vec3(local.x*.08,local.y*.077,0.));
  vec3 view=normalize(vec3(-P.xy,5.8)-vec3(0.,0.,P.z));
  if(dot(n,view)<0.) n=-n;
  vec3 r=reflect(-view,n);
  float k=clamp(.49+.46*local.x+.40*local.y,0.,1.);
  vec3 violet=vec3(.26,.055,.95), pink=vec3(.96,.075,.43), amber=vec3(1.,.43,.075);
  vec3 base=mix(violet,pink,smoothstep(.12,.67,k));
  base=mix(base,amber,smoothstep(.60,.98,k));
  base=mix(base,accent,.17);
  float fr=1.-max(0.,dot(n,view));
  float edge=fr*fr;
  float wall=smoothstep(.07,.90,abs(local.z)/.176);
  float room=.36+.30*n.y-.105*n.x+.14*r.y+.11*sin(5.*P.y+P.x+form.z*.83);
  vec3 color=base*(.38+room)*mix(.51,1.,wall);
  color+=base*base*(.20+.30*n.x)*wall;
  float h=r.y+.20*r.x+.21*P.y;
  float a=r.x+.12*P.x;
  float bands=strip(h-.65,.085,.15)*.55+strip(h+.56,.02,.035)*.46+strip(h+.63,.01,.02)*.23;
  float softbox=strip(h+.14*a-.8,.045,.05)*strip(a+.24,.35,.27);
  color+=vec3(1.,.86,.8)*softbox*1.25;
  color+=mix(base,vec3(1.),.62)*bands*.83;
  color+=vec3(.30,.50,1.)*strip(a+.83,.04,.11);
  color+=vec3(1.,.68,.42)*strip(a-.82,.025,.13)*.88;
  float glint=a+.48*h+.40*P.x+.13*P.y;
  color+=vec3(1.,.88,.96)*(.1*strip(glint+.2,.04,.4)+.32*strip(glint+.2,.01,.07));
  color+=mix(accent,vec3(1.,.88,.98),.67)*edge*(.53+.36*shade);
  color+=.125*accent*strip(h-.16,.07,.4);
  gl_FragColor=vec4(color,1.);
}`;
function outline(short){
  const points=[];
  function add(x,y){points.push([x,y]);}
  function arc(x,y,r,start,end,steps){
    for(let i=0;i<=steps;i++){
      const a=(start+(end-start)*i/steps)*Math.PI/180;
      add(x+r*Math.cos(a),y+r*Math.sin(a));
    }
  }
  if(short){
    arc(1006,512,110,-135,-45,25);
    arc(1335,694,7,-45,45,7);
    arc(1267,762,7,45,135,7);
    for(let i=0;i<=26;i++){
      const t=i/26,u=1-t;
      add(1045*u*u*u+3*975*u*u*t+3*928*u*t*t+882*t*t*t,551*u*u*u+3*481*u*u*t+3*464*u*t*t+486*t*t*t);
    }
    add(881,484);
    add(881.3,482);
  }else{
    arc(876,643,110,-135,-45,25);
    arc(1204,825,7,-45,45,7);
    arc(1136,893,7,45,135,7);
    arc(876,655,8,-45,-135,8);
    arc(616.4,892.7,7,45,138.8,7);
    arc(694,825,110,140,225,25);
  }
  return points;
}
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);
function face(poly){
  const rest=poly.map((_,i)=>i),triangles=[];
  while(rest.length>2){
    const count=rest.length;
    for(let i=0;i<count;i++){
      const a=rest[(i+count-1)%count],b=rest[i],c=rest[(i+1)%count];
      const A=poly[a],B=poly[b],C=poly[c];
      if(cross(A,B,C)<=0)continue;
      if(rest.some(j=>j!==a&&j!==b&&j!==c&&cross(A,B,poly[j])>=0&&cross(B,C,poly[j])>=0&&cross(C,A,poly[j])>=0))continue;
      triangles.push(a,b,c);
      rest.splice(i,1);
      break;
    }
    if(rest.length===count)break;
  }
  return triangles;
}
function geometry(){
  const data=[],indices=[];
  for(let id=0;id<4;id++){
    const poly=outline(id%2===0),len=poly.length,s=id<2?1:-1;
    const dirs=poly.map(([x,y],i)=>{
      const [u,v]=poly[(i+1)%len],d=Math.hypot(u-x,v-y);
      return [(v-y)/d,(x-u)/d];
    });
    function layer(angle,sign){
      const start=data.length/7;
      const z=(65+9*Math.sin(angle))*sign;
      const offset=6.4*(1-Math.cos(angle));
      const facePoints=poly.map(([x,y],i)=>{
        const [a,b]=dirs[(i+len-1)%len],[c,d]=dirs[i];
        const m=Math.hypot(a+c,b+d),nx=(a+c)/m,ny=(b+d)/m;
        const taper=id%2===0?Math.min(1,Math.max(.12,(x-879)/38)):1;
        const dist=Math.min(2/m,1.6)*offset*taper;
        const px=x-nx*dist,py=y-ny*dist;
        data.push(s*(px-1006.5)/423,-s*(py-825)/423,z/423,s*nx*Math.cos(angle),-s*ny*Math.cos(angle),sign*Math.sin(angle),id);
        return [px,py];
      });
      if(angle===Math.PI/2){
        const cap=face(facePoints);
        for(const n of cap)indices.push(start+n);
      }
      if(start>0 && (angle!==Math.PI/2||sign===1)){
        for(let i=0;i<len;i++){
          const a=start+i,b=start+(i+1)%len;
          indices.push(a,b,b-len,a,b-len,a-len);
        }
      }
    }
    for(let j=9;j>=0;j--)layer(Math.PI*j/18,-1);
    for(let j=0;j<=9;j++)layer(Math.PI*j/18,1);
  }
  return [new Float32Array(data),new Uint16Array(indices)];
}
const atlasURL=new URL('forte-spin.webp',document.currentScript?.src || document.baseURI).href;
const pi2=Math.PI*2;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function gpu(gl){
  const shader=(stage,source)=>{
    const obj=gl.createShader(stage);
    gl.shaderSource(obj,source);
    gl.compileShader(obj);
    if(!gl.getShaderParameter(obj,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(obj));
    return obj;
  };
  const program=gl.createProgram();
  for(const obj of [shader(gl.VERTEX_SHADER,vertex),shader(gl.FRAGMENT_SHADER,fragment)]){
    gl.attachShader(program,obj);
    gl.deleteShader(obj);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const [verts,faces]=geometry();
  const buffer=(type,data)=>{
    const buf=gl.createBuffer();
    gl.bindBuffer(type,buf);
    gl.bufferData(type,data,gl.STATIC_DRAW);
    return buf;
  };
  const vbo=buffer(gl.ARRAY_BUFFER,verts);
  const ibo=buffer(gl.ELEMENT_ARRAY_BUFFER,faces);
  function attribute(name,size,offset){
    const location=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location,size,gl.FLOAT,false,28,offset);
  }
  attribute('point',3,0);
  attribute('normal',3,12);
  attribute('piece',1,24);
  const [form,aspect,tint]=['form','aspect','accent'].map(u=>gl.getUniformLocation(program,u));
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0,0,0,0);
  return {
    draw(w,h,yaw,pitch,t,spread,rgb){
      gl.viewport(0,0,w,h);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(aspect,Math.min(h/w,1),Math.min(w/h,1));
      gl.uniform4f(form,yaw,pitch,t,spread);
      gl.uniform3fv(tint,rgb);
      gl.drawElements(gl.TRIANGLES,faces.length,gl.UNSIGNED_SHORT,0);
    },
    release(){
      gl.deleteProgram(program);
      gl.deleteBuffer(vbo);
      gl.deleteBuffer(ibo);
    }
  };
}
/* Exact 3D renders of this model for non-WebGL / power-constrained devices. */
function atlas(canvas,wake){
  const ctx=canvas.getContext('2d',{alpha:true});
  if(!ctx)return null;
  const sheet=new Image();
  let loaded=false;
  sheet.onload=()=>{loaded=true;wake()};
  sheet.src=atlasURL;
  return {
    draw(w,h,yaw,pitch,t,spread,rgb){
      if(!loaded)return false;
      const expanded=Math.round(spread*8);
      const frame=expanded?31+expanded:(Math.round((yaw+.36-.86*spread)*32/pi2)%32+32)%32;
      const cell=sheet.width/8;
      const box=Math.min(w,h);
      ctx.clearRect(0,0,w,h);
      ctx.drawImage(sheet,cell*(frame%8),cell*Math.floor(frame/8),cell,cell,
        (w-box)*.5,(h-box)*.5,box,box);
      ctx.globalCompositeOperation='source-atop';
      ctx.fillStyle='rgba('+Array.from(rgb,v=>Math.round(v*255)).join(',')+',.1)';
      ctx.fillRect(0,0,w,h);
      ctx.globalCompositeOperation='source-over';
      return true;
    },
    release(){sheet.onload=null}
  };
}
window.initForteMark=function(canvas){
  if(!canvas)return null;
  const html=document.documentElement, motion=matchMedia('(prefers-reduced-motion: reduce)');
  const canMove=()=>!html.classList.contains('paused') && (html.classList.contains('override')||!motion.matches);
  let renderer,gl,raf=0,last=0,time=1,elapsed=0,visible=!('IntersectionObserver' in window),disposed=false;
  let ready=false,drag=null,angle=0,tilt=0,velocity=0,phase=1,targetX=0,targetY=0,followX=0,followY=0;
  const rgb=new Float32Array([.49,.21,1]), goal=rgb.slice();
  let recolor=false;
  const events=[];
  const on=(obj,type,fn,opts)=>{obj.addEventListener(type,fn,opts);events.push(()=>obj.removeEventListener(type,fn,opts))};
  const wrap=a=>a-pi2*Math.round(a/pi2);
  function wake(){
    if(!disposed && renderer && visible && !document.hidden && !raf)raf=requestAnimationFrame(render);
  }
  function sleep(){
    cancelAnimationFrame(raf);raf=0;last=0;
  }
  function size(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const ratio=Math.min(devicePixelRatio||1,2,(gl?800:450)/Math.max(w,h,1));
    if(w&&h){
      const width=Math.round(w*ratio),height=Math.round(h*ratio);
      if(width!==canvas.width||height!==canvas.height){canvas.width=width;canvas.height=height}
    }
    wake();
  }
  function render(now){
    raf=0;
    if(disposed||!renderer||!visible||document.hidden)return;
    const animate=canMove();
    const busy=drag || phase<1 || Math.abs(velocity)>.02 || Math.abs(angle)>.01 || recolor || Math.abs(targetX-followX)>.015 || Math.abs(targetY-followY)>.015;
    if(animate && last && now-last<(busy ? 15 : 47)){wake();return}
    const dt=last?clamp((now-last)*.001,0,.05):.016;
    last=now;
    if(animate){
      time+=dt;
      elapsed+=dt;
      if(!drag){
        angle=wrap(angle+velocity*dt);
        velocity*=Math.exp(-5*dt);
        if(Math.abs(velocity)<.8){
          angle*=Math.exp(-5.2*dt);
          tilt*=Math.exp(-5.2*dt);
        }
      }
      phase=Math.min(1,phase+dt/1.48);
      const ease=1-Math.exp(-dt*7.3);
      followX+=(targetX-followX)*ease;
      followY+=(targetY-followY)*ease;
      if(recolor){
        recolor=false;
        for(let i=0;i<3;i++){
          rgb[i]+=(goal[i]-rgb[i])*ease;
          if(Math.abs(goal[i]-rgb[i])>.002)recolor=true;
        }
      }
    }else{
      phase=1;velocity=0;time=1;angle=tilt=followX=followY=0;
      elapsed=0;rgb.set(goal);recolor=false;
    }
    const spread=phase===1?0:Math.sin(Math.PI*phase)**2;
    const y=-.36+angle+(gl ? Math.sin(elapsed*.75)*.17+followX : 0)+spread*.86;
    const x=.23+tilt+Math.sin(elapsed*.82)*.11+followY-spread*.4;
    const painted=renderer.draw(canvas.width,canvas.height,y,x,time,spread,rgb);
    if(!gl)canvas.classList.toggle('atlas-static', !animate || (!busy && phase===1));
    if(!ready && painted!==false){ready=true;canvas.classList.add('mark-ready')}
    if(animate && (gl || busy))wake();
    else last=0;
  }
  function pulse(){
    if(!canMove())return;
    phase=0;
    velocity=0;
    wake();
  }
  function accent(hex){
    if(!/^#[0-9a-f]{6}$/i.test(hex))return;
    for(let i=0;i<3;i++)goal[i]=parseInt(hex.slice(1+i*2,3+i*2),16)/255;
    recolor=true;wake();
  }
  try {
    gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,powerPreference:'low-power'});
    renderer=gl?gpu(gl):atlas(canvas,wake);
  }catch{return null}
  if(!renderer)return null;
  if(gl){
    on(canvas,'webglcontextlost',e=>{
      e.preventDefault();
      sleep();ready=false;renderer=null;
      canvas.classList.remove('mark-ready');
    });
    on(canvas,'webglcontextrestored',()=>{
      try{renderer=gpu(gl);size()}catch{}
    });
  }
  const io='IntersectionObserver' in window ? new IntersectionObserver(entries=>{
    visible=entries[entries.length-1].isIntersecting;
    if(visible)wake();else sleep();
  },{rootMargin:'45px'}) : null;
  io?.observe(canvas);
  const ro='ResizeObserver' in window ? new ResizeObserver(size):null;
  if(ro)ro.observe(canvas);else on(window,'resize',size);
  const mo=new MutationObserver(wake);
  mo.observe(html,{attributes:true,attributeFilter:['class']});
  on(motion,'change',wake);
  on(document,'visibilitychange',()=>document.hidden?sleep():wake());
  on(canvas,'pointerdown',e=>{
    if(!canMove()||drag||!e.isPrimary||e.button!==0)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,stamp:e.timeStamp,
      start:angle,pitch:tilt,width:Math.max(160,canvas.clientWidth),moved:false};
    velocity=0;phase=1;
    canvas.setPointerCapture?.(e.pointerId);
    wake();
  });
  on(canvas,'pointermove',e=>{
    if(!canMove())return;
    if(!drag){
      if(e.pointerType==='mouse'){
        const rect=canvas.getBoundingClientRect();
        targetX=((e.clientX-rect.left)/rect.width-.5)*.67;
        targetY=((e.clientY-rect.top)/rect.height-.5)*.45;
      }
      return;
    }
    if(drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved && Math.hypot(dx,dy)<6)return;
    drag.moved=true;
    const sensitivity=5.6/drag.width;
    angle=wrap(drag.start-dx*sensitivity);
    tilt=clamp(drag.pitch+dy*2/drag.width,-.8,.8);
    const speed=(drag.last-e.clientX)*sensitivity*1000/Math.max(10,e.timeStamp-drag.stamp);
    velocity=clamp(velocity*.44+speed*.56,-9,9);
    drag.last=e.clientX;drag.stamp=e.timeStamp;
    targetX=targetY=0;
    canvas.style.cursor='grabbing';
    wake();
  },{passive:true});
  function release(e){
    if(!drag||drag.id!==e.pointerId)return;
    const tap=e.type==='pointerup'&&!drag.moved;
    if(e.type!=='pointerup'||e.timeStamp-drag.stamp>90)velocity=0;
    drag=null;
    canvas.style.cursor=canMove()?'grab':'default';
    if(tap)pulse();else wake();
  }
  on(canvas,'pointerup',release);
  on(canvas,'pointercancel',release);
  on(canvas,'lostpointercapture',release);
  on(canvas,'pointerleave',()=>{targetX=targetY=0});
  canvas.style.touchAction='pan-y pinch-zoom';
  canvas.style.cursor=canMove()?'grab':'default';
  size();
  return {
    pulse,accent,
    rotate(key){
      if(!canMove())return;
      velocity=0;phase=1;
      if(key==='ArrowLeft'||key==='ArrowRight')angle=wrap(angle+(key==='ArrowLeft'?1:-1)*.85);
      else tilt=clamp(tilt+(key==='ArrowUp'?-.28:.28),-.8,.8);
      wake();
    },
    destroy(){
      disposed=true;sleep();events.forEach(remove=>remove());
      mo.disconnect();io?.disconnect();ro?.disconnect();renderer?.release();
      canvas.classList.remove('mark-ready');
    }
  };
};
})();
