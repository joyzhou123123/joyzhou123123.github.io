function cube(a,b,c,r,y0,kind){
 let x=rand()*2-1,y=rand()*2-1,z=rand()*2-1,which=rand()*(a*b+a*c+b*c);
 if(which<a*b)z=z>0?1:-1;else if(which<a*b+a*c)y=y>0?1:-1;else x=x>0?1:-1;
 x*=a;y*=b;z*=c;
 let ox=clamp(x,r-a,a-r),oy=clamp(y,r-b,b-r),oz=clamp(z,r-c,c-r),f=r/Math.hypot(x-ox,y-oy,z-oz);
 x=ox+(x-ox)*f;y=oy+(y-oy)*f;z=oz+(z-oz)*f;
 let lum=.18+.6*rand()+.19*y/b+.14*x/a;
 if(kind===1){
  if(z>.391)lum*=.34;
  if(Math.abs(z-.389)<.008)lum=1.2;
  if(x>a-.007&&y<-.018&&y>-.18&&Math.cos(y*181)>.22)lum=.02;
 }else if(kind===2){
  if(y>b-.055&&Math.sin(x*209)>.1)lum*=.06;
  if(x>a-.01)lum*=.57;
  if(z>c-.04&&Math.abs(y-.56)<.009)lum=1.45;
  if(z>c-.02&&Math.abs(x+.29)<.022&&Math.abs(y-.59)<.022)lum=4.;
 }
 return [x,y+y0,z,lum]
}
function xt(){
 let t=rand();
 if(t<.86)return cube(.41,.825,.563,.035,.074,2);
 if(t<.955){let u=rand(),x=rand();return [x>.89?.365:x<.11?-.365:(x-.5)*.935,x>.89||x<.11?-.75-u*.14:-.89,(rand()>.5?1:-1)*.448+rand()*.03,1.15]}
 return [(rand()-.5)*.64,.906,.47+rand()*.045,rand()>.55?1.4:.12]
}
function swell(){
 // Tubular wave. Sample the inner wall, the offshore face and the spray separately.
 const u=rand()*2-1,r=rand(),v=rand(),a=.69+.082*Math.cos(3.2*u)-.06*u;
 const z=.78*u,bend=.16*u+.095*Math.sin(4*u),wobble=.012*Math.cos(53*u)+.009*Math.sin(82*u);
 if(r<.65){
  const t=v*(1.45+.055*Math.sin(u*6))*Math.PI;
  const radius=a*(1.-.325*v*v)+wobble;
  const spray=v>.84?(v-.84)*rand()*.45:0;
  return [.12+bend-radius*Math.sin(t)+spray,.02-radius*Math.cos(t)+.045*Math.sin(u*6+t*2)+spray,z,.23+.46*v+.18*rand()]
 }
 if(r<.894){
  const h=v*v*(3-2*v),x=(-1.04+v*1.19)+bend;
  return [x, -.65+1.32*h+.046*Math.sin(24*v+4*u)+wobble,z,.28+.34*v+.12*rand()]
 }
 if(r<.958)return [.19+bend+.47*v,-.67+.082*v+.06*Math.sin(6*u+v*3)+wobble,z,.51*rand()+.11];
 const drop=rand()*rand();
 return [.08+bend+v*.65,.63+.21*Math.sin(3.1*v)-.29*v+.18*drop+.083*Math.sin(5*u),z+.26*drop,.82+rand()*.26]
}
const glcan=$('#cloud'),g=glcan.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true}),N=innerWidth<720?25500:65000;
let wakeEyes=0,gazeX=0,gazeY=0,see=0,separate=0,pressedAt=-1,shifted=0;
const reality=$("#real");
let point=0,spin=.54,spinv=0,phase=paused?1:0,cx,cy,zoom,holding=false,lastX=0,lastY=0,mouse=[-10,0],ratio=1,prev=2,unfold=0,surge=0,tilt=.18;
const shapes=['Sensor Hub','ThinkCentre X Tower','Bali · Swell'],links=[0,1,6];
const fields=[createHub(N),...[xt,swell].map(make=>{let data=new Float32Array(N*4);for(let i=0;i<N;i++)data.set(make(),4*i);return data})];
let program,bufs,trail=[],uni={};
if(g){
 const vertex=`precision highp float;
 attribute vec4 A,B;
 uniform float time,progress,ang,mag,dpr,fold,kind,portrait,span,tilt,real,landing,alignPhoto;
 uniform vec2 dim,center;uniform float beat;uniform vec3 attention;uniform vec3 brush[6];varying vec4 col;
 float hash(float x){return fract(sin(x)*43758.5453);}
 mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 void main(){
 float seed=dot(B,vec4(4.07,33.31,8.13,213.11));
 float r=hash(seed),q=hash(seed+.41),s=hash(seed+35.);
 float f=smoothstep(0.,1.,clamp((progress-.26*r)/.74,0.,1.));float k=sin(3.14159*f);
 vec4 m=mix(A,B,f);vec3 p=m.xyz;
 if(kind>1.5){
  p.y+=.052*sin(p.x*5.+time*2.4+p.z*6.)*f;
  p.x+=.043*sin(time*1.55+4.*p.y+3.*p.z)*f;
  p*=1.-.092*f;
 }
 p.y+=k*(1.8*s-1.09);p.xz=rot(k*(r*3.6-1.8))*p.xz*(1.+k*(.27+q*1.1));
 // Simulate the two small displays using only local pointer coordinates.
 float eyes=(kind<.5 && B.w>2.)?f:0.;
 if(eyes>0.){
  float blink=max(beat,1.-smoothstep(.0,.095,abs(mod(time+1.1,5.9)-2.88)));
  p.y+=eyes*((p.y-.445)*(-.82*blink+.12*attention.z)+.066*attention.y);
  p.x+=eyes*.104*attention.x;
 }
 p.xz=rot(ang)*p.xz;
 p.yz=rot(tilt+.047*sin(time*.6))*p.yz;
 float scale=4.6/(4.6-p.z);vec2 xy=p.xy*scale;
 xy.y+=.021*sin(time*1.25);
 float dust=step(.953,r);
 if(dust>.5){xy=vec2(4.38*(q-.5),2.9*(fract(s-time*(.014+r*.026))-.5));m.w=.18+.32*s;}
 float wind=0.;
 for(int i=0;i<6;i++){vec2 delta=xy-brush[i].xy;float d=dot(delta,delta);float force=exp(-16.*d)*brush[i].z*(1.-eyes*.94);wind+=force;
 xy+=force*(vec2(delta.x*.74-delta.y*.9,delta.x*.9+delta.y*.74)+vec2(q-.5,s-.5)*.23);}
 xy+=vec2(q-.5,s-.5)*(.009+.03*abs(sin(1.1*time+r*11.))*(1.-smoothstep(.6,1.1,m.w)));
 // The particle eyes land on the centres of the real display windows.
 if(eyes>0. && alignPhoto>0. && dust<.5){
  float side=sign(B.x);
  vec2 pupil=vec2(.244+.172*side+.73*(B.x-.199*side),.488+.698*(B.y-.435));
  xy=mix(xy,pupil/.925,alignPhoto);
 }
 float halo=smoothstep(0.,.90,real-.1*s);
 float turn=6.28318*q+halo*(.85+.44*r)+time*.18;
 vec2 arc=vec2(cos(turn),sin(turn))*(.96+.17*r+.025*sin(12.*turn+time)+.75*pow(s,6.));
 xy=mix(xy,arc,halo)+vec2(0.,.16*sin(3.*turn))*sin(3.14*halo);
 float v=smoothstep(.0,.936,fold-.064*r);
 float burst=sin(v*3.14159);
 // Scroll translates the actual silhouette onto the selected cover.
 // Loose particles trail the main body instead of filling a rectangular cloud.
 float drift=burst*(.021+.31*pow(s,5.));
 vec2 path=rot(.107*burst*(q-.56))*xy+vec2(q-.5,r-.5)*drift;
 // Match the visible bounds of the product in the cover image.
 float sizeOnCard=kind<.5?.382:(kind>1.5?.404:.443);
 vec2 destination=dim*vec2(.5,landing)-vec2(0.,span*(kind<.5?.004:.027));
 vec2 pos=mix(center,destination,v)+mix(mag,span*sizeOnCard,v)*path*vec2(1.,-1.);
 pos.y-=burst*span*.086;
 gl_Position=vec4(pos/dim*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
 float size=(.67+1.46*q+.38*scale)*max(1.,dpr);
 gl_PointSize=size*(1.+.63*wind+.31*k+.18*step(2.,m.w)-.14*portrait);
 vec3 ink=mix(vec3(.155,.069,.63),vec3(.22,.41,.97),clamp(.46+p.y*.8-p.x*.4,0.,1.));
 ink=mix(ink,vec3(.60,.17,.87),.37*s);
 if(m.w>1.12)ink=vec3(.18,.05,.65);
 if(m.w>2.0)ink=vec3(.115,.037,.57);
 if(eyes>.01)ink=mix(ink,vec3(.10,.36,.98),.91*attention.z);
 if(m.w>3.4)ink=vec3(.96,.08,.12);
 float alpha=(.93+.24*sin(q*13.+time*1.5))*m.w*(.88+p.z*.7);
 if(q>.957 && m.w<1.5) ink=vec3(1.,.99,1.);
 ink=mix(ink,vec3(.96,.32,.45),min(1.,(wind*1.35+burst*r*.64)));
 float fade=(kind<.5 && B.w<.18)?.11:1.;
 col=vec4(ink,fade*clamp(alpha+.43*wind,.06,1.)*(1.-.36*dust)*(1.-halo*.88));
 }`;
 const frag='precision mediump float;varying vec4 col; void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(col.rgb,col.a*(1.-smoothstep(.18,.52,r)));}';
 program=g.createProgram();
 for(const [ty,txt] of [[g.VERTEX_SHADER,vertex],[g.FRAGMENT_SHADER,frag]]){let s=g.createShader(ty);g.shaderSource(s,txt);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))console.warn(g.getShaderInfoLog(s));g.attachShader(program,s)}
 g.linkProgram(program);g.useProgram(program);g.enable(g.BLEND);g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ONE,g.ONE_MINUS_SRC_ALPHA);
 bufs=fields.map(data=>{let b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,data,g.STATIC_DRAW);return b});
 for(const n of ['time','progress','mag','ang','dim','center','dpr','landing','alignPhoto','beat','brush','kind','portrait','fold','span','tilt','real','attention'])uni[n]=g.getUniformLocation(program,n)
}
const fallback=g?null:glcan.getContext('2d');
function sizeCloud(){
 ratio=Math.min(compact?2:1.6,devicePixelRatio||1);glcan.width=W*ratio;glcan.height=H*ratio;
 cx=W*(compact?.50:.735);cy=H*(compact?.649:.46);
 zoom=compact?Math.min(H*.159,W*.352):Math.min(H*.345,W*.197);
 if(g)g.viewport(0,0,glcan.width,glcan.height);
 reality.style.cssText='left:'+cx+'px;top:'+cy+'px;--z:'+zoom+'px';
 fitParts();revealPhoto()
}
function renderCloud(){
 let rot=spin-.115*gazeX+Math.sin(clock*.65-1.8)*(point===2?.135:.19);
 // Follow the shorter arc back to the photographed angle, even after a full spin.
 const pose=point===0?.61:point===1?.57:-.24;
 rot=pose+(1-unfold)*Math.atan2(Math.sin(rot-pose),Math.cos(rot-pose));
 const align=point===0?smooth(.0,.098,separate):0;
 if(align){
  // The closed product image looks towards the right, like the open view.
  const yaw=-.495;
  rot=yaw+(1-align)*Math.atan2(Math.sin(rot-yaw),Math.cos(rot-yaw))
 }
 if(g){
  g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);
  for(const [att,idx] of [['A',prev],['B',point]]){let p=g.getAttribLocation(program,att);g.enableVertexAttribArray(p);g.bindBuffer(g.ARRAY_BUFFER,bufs[idx]);g.vertexAttribPointer(p,4,g.FLOAT,false,0,0)}
  g.uniform1f(uni.alignPhoto,align);g.uniform1f(uni.landing,compact?.495:.513);g.uniform1f(uni.beat,blinkBack);
  g.uniform3f(uni.attention,gazeX*(1-align),gazeY*(1-align),wakeEyes*(1-align));g.uniform1f(uni.real,see);g.uniform1f(uni.fold,unfold);g.uniform1f(uni.tilt,lerp(lerp(tilt,point===1?.36:.13,unfold),-.052-.047*Math.sin(clock*.6),align));g.uniform1f(uni.span,space);g.uniform1f(uni.time,clock);g.uniform1f(uni.progress,phase);g.uniform1f(uni.ang,rot);g.uniform1f(uni.kind,point);g.uniform1f(uni.mag,zoom*(1-.075*align));g.uniform1f(uni.portrait,+compact);g.uniform1f(uni.dpr,ratio);g.uniform2f(uni.dim,W,H);g.uniform2f(uni.center,cx,cy);
  let brushes=new Float32Array(18);trail.slice(0,6).forEach((v,i)=>brushes.set(v,3*i));g.uniform3fv(uni.brush,brushes);g.drawArrays(g.POINTS,0,N)
 }else{
  let c=fallback,a=fields[prev],b=fields[point],co=Math.cos(rot),si=Math.sin(rot);c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,W,H);c.fillStyle='#4330c2';c.globalCompositeOperation='source-over';
  for(let i=0;i<Math.min(92000,b.length);i+=4){let x=b[i]*phase+a[i]*(1-phase),y=b[i+1]*phase+a[i+1]*(1-phase),z=b[i+2]*phase+a[i+2]*(1-phase);let xx=x*co-z*si,yy=y-tilt*(z*co+x*si),dx=xx-mouse[0],dy=yy-mouse[1],k=.9*Math.exp(-12*(dx*dx+dy*dy));c.globalAlpha=Math.min(1,b[i+3]*.66);c.fillRect(lerp(cx+(xx+k*dx)*zoom,W*.5+xx*space*(point===0?.382:.442),unfold),lerp(cy-(yy+k*dy)*zoom,H*(compact?.495:.513)-(point===0?yy*.382+.004:yy*.442+.027)*space,unfold),1.4,1.4)}
 }
}
function touchLabel(){
 const hint=$('#touchHint');
 hubToggle.hidden=point!==0;
 if(point!==0){
  touch.ariaLabel=shapes[point]+t('，按住查看',' · Hold to reveal',' 꾹 눌러 보기');
  hint.textContent=t('拖动旋转，长按看原图','Drag to rotate · Hold to reveal','드래그로 회전 · 길게 눌러 원본 보기');
  return
 }
 hubToggle.setAttribute('aria-expanded',String(examining));
 hubToggle.querySelector('span').textContent=examining?t('合上','Close','닫기'):t('拆开','Open','열기');
 touch.ariaLabel=shapes[0]+(examining?t('，用方向键浏览部件',', use arrow keys to explore parts',' 방향키로 부품 탐색'):t('，点击拆开',', click to open',' 눌러서 열기'));
 const tapHint=t('轻点标注或部件，看看它能做什么','Tap a label or part to explore','이름이나 부품을 탭해 보세요');
 hint.textContent=examining?(compact?tapHint:t('移到标注或部件上，看它能做什么','Hover over a label or part to explore','이름이나 부품 위에 커서를 올려 보세요'))
  :hubWanted?t('正在拆开 Sensor Hub','Opening Sensor Hub','Sensor Hub를 여는 중입니다')
  :t('拖动旋转 · 轻点拆开','Drag to turn · Tap to open','드래그로 회전 · 탭하여 열기');
 if(chosen>=0)setPiece(chosen,true)
}
function revealPhoto(){
 touchLabel();
 const id=links[point];reality.className=covers[id][0];
 if(reality.dataset.key!==String(point)){
  const img=new Image();img.alt='';img.src=covers[id][4];reality.replaceChildren(img);reality.dataset.key=point
 }
}
function showShape(which,instant=false){
 finishHub(true);
 prev=point;point=which;phase=instant||paused?1:0;spin=point===2?-.24:.54;spinv=see=0;tilt=point===2?-.10:.18;dirty=true;
 $('#object small').textContent='0'+(point+1)+' / 03';$('#object strong').textContent=shapes[point];
 revealPhoto()
}
function swap(d){
 if(flat)setFlat(false);
 showShape(mod(point+d,3));
 select(links[point],true);setIndex();surge=paused?0:1
}
$('#pa').onclick=()=>swap(-1);$('#na').onclick=()=>swap(1);
$('#object').onclick=()=>readProject(links[point],$('#object'));
function brush(e,force){
 mouse=[(e.clientX-cx)/zoom,(cy-e.clientY)/zoom];
 if(!paused){trail.unshift([...mouse,force]);trail.length=Math.min(6,trail.length)}
 dirty=true
}
bindHub();
function stepCloud(dt){
 const reach=point===0&&!paused&&Math.abs(spinv)<.01&&(!holding||shifted<13)&&Math.abs(mouse[0])<2?1-smooth(.77,1.58,Math.hypot(mouse[0],mouse[1]-.17)):0;
 const easing=1-Math.exp(-dt*11);
 wakeEyes=lerp(wakeEyes,reach,easing);
 gazeX=lerp(gazeX,reach*clamp((mouse[0]+.1)*1.54,-1,1),easing);
 gazeY=lerp(gazeY,reach*clamp((mouse[1]-.35)*1.8,-1,1),easing);
 stepParts(dt);
 const on=point!==0&&holding&&pressedAt>=0&&(hubKey!==''||performance.now()-pressedAt>175||paused);
 see=paused?+on:clamp(see+dt*(on?1.85:-1.6));
 const show=smooth(.14,.91,see)*(1-unfold);
 reality.style.opacity=point===0?0:show;
 reality.style.transform='translate(-50%,-50%) scale('+(.63+.37*show)+') rotate('+(-14+14*show)+'deg)';
 glcan.style.opacity=(1-showHub)*(g?1:1-show)*cloudVisibility();
 if(!paused){
  phase=Math.min(1,phase+dt*(examining?3.5:point===0&&hubWanted?1.5:.84));
  if(!holding){spin+=spinv*dt*60;spinv*=Math.pow(.91,dt*60)}
  trail.forEach((p,i)=>p[2]*=Math.pow(.926-i*.009,dt*60))
 }
 if(showHub<1)renderCloud()
}
// Floating spray catches the cursor without drawing repeated wire contours.
const wake=$('#wakes'),ocean=$('#ocean'),surf=$('#surf');
let waveHold=false,charge=0,ripple=1.7,crest=0,waterLine=-1;
function canvasSize(el){
 const r=Math.min(1.6,devicePixelRatio||1);
 el.width=el.clientWidth*r;el.height=el.clientHeight*r;
 el.getContext('2d').setTransform(r,0,0,r,0,0)
}
const spray=Array.from({length:520},()=>[rand(),rand(),rand(),rand()]);
function water(el){
 const c=el.getContext('2d'),w=el.clientWidth,h=el.clientHeight;
 c.clearRect(0,0,w,h);
 if(progress>.5)return;
 c.fillStyle='#7050ce';
 for(const [seed,q,z,u] of spray){
  const x=(seed+clock*.009*(.24+q))%1;
  const ripple=waterLine<0?0:Math.exp(-80*(x-waterLine)**2);
  const y=(.86-.73*z*z+.066*Math.cos(clock*.45+x*6+u*5)-.27*ripple*u)*h;
  c.globalAlpha=(.06+.37*q*ripple+.14*u)*z;
  const radius=.5+q*(1.1+ripple);
  c.beginPath();c.arc(x*w,y,radius,0,TAU);c.fill()
 }
 c.globalAlpha=1
}
function hold(e){if(e.type==='pointerdown')surf.setPointerCapture(e.pointerId);if(waveHold)return;
 waveHold=true;dirty=true;surf.setAttribute('aria-pressed','true');surf.classList.add('pressed')}
function release(){if(!waveHold)return;crest=Math.max(.66,charge);ripple=0;waveHold=false;dirty=true;surf.setAttribute('aria-pressed','false');surf.classList.remove('pressed')}
window.addEventListener('blur',release);
document.addEventListener('visibilitychange',()=>{if(document.hidden)release()});
surf.onpointerdown=e=>{if(e.isPrimary&&e.button===0)hold(e)};surf.onpointerup=release;surf.onpointercancel=release;surf.onlostpointercapture=release;surf.oncontextmenu=e=>e.preventDefault();
surf.onkeydown=e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();hold(e)}};
surf.onkeyup=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();release()}};surf.onblur=release;
surf.onclick=e=>{if(e.detail===0&&!waveHold&&ripple>.1){hold(e);release()}};
