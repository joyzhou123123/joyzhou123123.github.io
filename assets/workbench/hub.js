// Closed form for the interactive particle model. Photos take over on hold.
function createHub(n){
 const shut=new Float32Array(n*4);
 const R=()=>Math.random(),U=()=>R()*2-1,{sin,cos,abs,sqrt,hypot}=Math;
 // A rounded PCB, a circular lens, and the bent carrier for both displays.
 const plate=(x,y,z,w,h,d,r=.009)=>{const a=cube(w,h,d,Math.min(r,w*.96,h*.96,d*.96),y,0);return [a[0]+x,a[1],a[2]+z]};
 const disc=(x,y,z,r,h,ring=0)=>{
  const a=R()*TAU,l=r*sqrt(ring*ring+(1-ring*ring)*R());return [x+cos(a)*l,y+sin(a)*l,z+U()*h]
 };
 for(let i=0;i<n;i++){
  const t=R(),s=R(),q=R(),a=R()*TAU;
  let pos,br=.45+.48*R(),opacity=1,eyes=false;
  if(t<.30){
   // Open-backed cup with a rolled lip and a grille.
   if(s<.18){
    const l=U(),front=R()<.53;
    const x=sin(a)*.556,y=cos(a)*.503;
    const f=1/Math.pow(Math.pow(abs(x/.556),3.07)+Math.pow(abs(y/.503),3.07),1/3.07);
    pos=[x*f,y*f,front?.344+.014*l:U()*.215+.08];br=front?1.14:.42
   }else{
    let x,y,z;
    do{[x,y,z]=cube(.563,.512,.421,.24,0,0)}while(z>.34);
    pos=[x,y,z];br=.26+.6*R()+.26*y-.08*z;
    if(x<-.53&&y<-.056&&y>-.234&&abs(z)<.216){
     br=.12;
     if(cos(139*y)>.18&&sin(z*137)>.04)br=1.4
    }
   }
  }else if(t<.422){
   // Top board and the populated component side. Expose chip edges.
   opacity=.105;
   if(s<.44)pos=plate(0,.318,-.026,.405,.018,.306);
   else if(s<.53){pos=plate(0,.33,.28,.392,.008,.012)}
   else{
    const x=Math.floor(R()*6),y=Math.floor(R()*5);
    const E=x===3&&y===2||x===2&&y===1;
    pos=plate((x-2.5)*.122,.36+(E?.022:0),-.034+(y-2)*.115,.039+.012*cos(y*7+x),E?.04:.021,.042);
    br=.73+q*.61
   }
  }else if(t<.59){
   opacity=.082;
   if(s<.43){
    pos=plate(0,.118,.001,.38,.17,.282);
    if(abs(pos[0])>.37){br*=.54}
   }else if(s<.58){
    pos=plate(.0,.14,.29,.181,.157,.058)
   }else if(s<.91){
    const r=s<.792?.152:s<.844?.094:.054;
    pos=disc(0,.147,.37,r,s<.792?.038:.005,s<.844?.79:0);
    br=1.1+q*.4
   }else{
    pos=plate(-.39,.05,U()*.203,.012,.123,.017)
   }
  }else if(t<.683){
   opacity=.102;
   if(s<.6)pos=plate(0,-.176,.016,.358,.116,.268);
   else if(s<.734){pos=plate(.015,-.145,.304,.219,.082,.063)}
   else{
    pos=disc(q>.5?.112:-.095,-.141,.381,.063,.014,.64);br=1.34
   }
  }else if(t<.791){
   const u=q>.5?1:-1;
   if(s<.596){
    const v=sqrt(R());pos=[.199*u+.057*v*cos(a),.019+.104*v*sin(a),.4695];eyes=true; br=2.41
   }else{
    opacity=.109;
    if(s<.845)pos=disc(.2*u,.022,.402,.154,.025,.84);
    else if(s<.95)pos=plate(.193*u,.02,.361,.161,.161,.012);
    else pos=plate(0,.02,.355,.24,.037,.01);
    pos[2]-=abs(pos[0])*.09
   }
  }else if(t<.899){
   let x,y;
   if(s<.26){
    const f=1/Math.pow(abs(sin(a))**3+abs(cos(a))**3,1/3);
    x=.533*sin(a)*f;y=.483*cos(a)*f;br=1.09
   }else{
    do{x=U()*.53;y=U()*.483}
    while((abs(x)/.53)**3+(abs(y)/.483)**3>1||Math.hypot((abs(x)-.2)/.089,(y-.02)/.157)<1);
    br=.33+.44*R()
   }
   pos=[x,y,.462-.164*(x*x+y*y)+U()*.009];
   if(s>.959){pos=disc(.0,.295,.469,.038,.005);br=1.46}
  }else{
   if(s<.59){
    const h=R();pos=[U()*(.157+.078*h),-.448-.79*h,-.12+.22*sin(h*3.1)-.05*h+R()*.036];
   }else pos=plate(0,-1.249,0,.422,.024,.358,.017)
  }
  const [x,y,z]=pos;
  shut.set([x,y+.416,z,eyes?2.41:Math.min(1.6,br*opacity)],4*i);
 }
 return shut
}
const unfoldMs=1630,returnMs=1240,hubToggle=$("#hubToggle");
const hubBox={x:0,y:0,size:1},heat=new Float32Array(probes.length),callout=$('#componentNote');
// Keep the visitor's choice independent of the pointer and the scroll transition.
let hubWanted=true,playhead=0,examining=false;
let chosen=-1,grabbedId=-1,hubKey='',blinkBack=0,blinkAt=-1;
let homeX=0,homeY=0,gripX=0,gripY=0,openStart=0,openFrom=0;
const noteName=$('#partName'),noteUse=$('#partUse'),partDot=$('#partDot');
function fitParts(){
 sizeAssembly();
 fitGuides()
}
function closestPiece(){
 const x=(gripX-hubBox.x)/hubBox.size,y=(hubBox.y-gripY)/hubBox.size;
 // Give the actual silhouette priority, including both ends of the LCD
 // carrier. The more forgiving zones between parts are helpful on touch.
 const views=hubPose(1).parts;
 let hit=-1;
 for(let i=views.length-1;i>=0;i--){
  const p=hardware[i],uv=toTexture(views[i],gripX,gripY);
  if(p.path&&p.canvas.getContext('2d').isPointInPath(p.path,...uv,'evenodd')){
   hit=i;
   if(i===0&&uv[1]>514)return 10;
   if(i===0&&uv[0]>260&&uv[1]>115)return 2;
   break
  }
 }
 let winner=-1,best=Infinity;
 for(let id=0;id<probes.length;id++){
  if(hit>=0&&targets[id][0]!==hit)continue;
  const [a,b,w,h]=probes[id];
  const distance=Math.hypot((x-a)/w,(y-b)/h)*(chosen===id?.91:1);
  if(distance<best){best=distance;winner=id}
 }
 // Keep empty space quiet until the user actually points at a part.
 return hit<0&&best>.49?-1:winner
}
function setPiece(id,refresh=false){
 if(id===chosen&&!refresh)return;
 chosen=id;lightGuide(id);
 if(id<0){callout.hidden=partDot.hidden=true;return}
 noteName.textContent=hubNames[id][0][l];noteUse.textContent=hubNames[id][1][l];
 if(!paused&&separate>.91)noteUse.animate([{opacity:.16,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:212,easing:'ease-out'});
}
function beginHub(){
 if(point!==0||examining)return;
 hubWanted=true;examining=true;spinv=0;openFrom=playhead;openStart=performance.now();
 blinkAt=-1;trail.length=0;hero.classList.add('examining');
 setPiece(-1);
 touchLabel();dirty=true
}
function releaseGrip(){
 holding=false;pressedAt=-1;hubKey='';mouse=[-10,0];
 const id=grabbedId;grabbedId=-1;
 if(id>=0&&touch.hasPointerCapture(id))touch.releasePointerCapture(id);
 dirty=true
}
function finishHub(reset=false){
 clearTimeout(leaveTimer);leaveTimer=0;releaseGrip();setPiece(-1);drawGuides(0);
 if(!reset)hubWanted=false;
 if(examining){
  openStart=performance.now();openFrom=playhead;blinkAt=paused?-1:openStart+openFrom*returnMs;
  examining=false;hero.classList.remove('examining');touchLabel()
 }
 if(reset){
  openFrom=playhead=separate=blinkBack=0;blinkAt=-1;heat.fill(0);
  callout.hidden=partDot.hidden=true;paintHub(0);glcan.style.opacity=cloudVisibility();setPiece(-1)
 }
}
function inspectAt(e){
 if(guides.hidden)return;
 gripX=e.clientX;gripY=e.clientY;
 const id=closestPiece();
 if(id>=0||e.pointerType==='touch')pickGuide(id);else leaveGuide(e)
}
function bindHub(){
 hubToggle.onclick=()=>examining?finishHub():beginHub();
 touch.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||holding)return;
  if(examining){if(e.pointerType!=='touch')inspectAt(e);return}
  grabbedId=e.pointerId;touch.setPointerCapture(grabbedId);
  holding=true;shifted=0;pressedAt=performance.now();lastX=homeX=e.clientX;lastY=homeY=e.clientY;
  brush(e,1.52);spinv=0
 };
 touch.onpointermove=e=>{
  if(!e.isPrimary||holding&&grabbedId!==e.pointerId)return;
  if(examining){if(e.pointerType!=='touch')inspectAt(e);return}
  const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;
  if(holding){
   shifted=Math.max(shifted,Math.hypot(lastX-homeX,lastY-homeY));
   if(shifted>13&&see<.28)pressedAt=-1;
   if(shifted>3){spin+=dx/zoom*1.98;spinv=dx/zoom*.89;tilt=clamp(tilt+dy/zoom,-.86,.89)}
  }
  brush(e,Math.min(.72,.13+Math.hypot(dx,dy)*.016))
 };
 touch.onpointerup=e=>{
  // Touch gets a selection only after a tap. A native pan cancels the pointer.
  if(examining&&e.pointerType==='touch'&&e.isPrimary)inspectAt(e);
  if(e.pointerId!==grabbedId)return;
  releaseGrip();
  if(point===0&&shifted<7)beginHub();
  else if(point===0){hubWanted=false;touchLabel()}
 };
 touch.onpointercancel=touch.onlostpointercapture=e=>{if(e.pointerId===grabbedId)releaseGrip()};
 touch.oncontextmenu=e=>e.preventDefault();
 touch.onpointerleave=e=>{if(examining)leaveGuide(e);if(!holding){mouse=[-10,0];dirty=true}};
 // Native button activation by keyboard or assistive technology.
 touch.onclick=e=>{
  if(e.detail!==0||point!==0)return;
  if(!examining)beginHub();
  else pickGuide(mod(chosen+1,probes.length))
 };
 touch.onkeydown=e=>{
  if(['Space','Enter'].includes(e.code)){
   e.stopPropagation();
   if(e.repeat||holding){e.preventDefault();return}
   if(point===0)return;
   e.preventDefault();hubKey=e.code;pressedAt=performance.now();holding=true;shifted=0;dirty=true
  }else if(examining&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
   e.preventDefault();e.stopPropagation();
   const next=['ArrowRight','ArrowDown'].includes(e.key);
   pickGuide(chosen<0?(next?0:probes.length-1):mod(chosen+(next?1:-1),probes.length))
  }
 };
 touch.onkeyup=e=>{if(e.code===hubKey)releaseGrip()};
 touch.onblur=()=>{if(hubKey)releaseGrip()};
 document.addEventListener('keydown',e=>{
  if(examining&&e.key==='Escape'&&progress<.18&&!reader.open&&!lab.open&&!nav.classList.contains('on')){
   e.preventDefault();finishHub()
  }
 });
 window.addEventListener('blur',releaseGrip);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseGrip()});
}
function stepParts(dt){
 if(point===0&&hubWanted&&!examining&&!holding&&photosReady&&progress<.04&&(phase>=.96||paused))beginHub();
 const now=performance.now(),tau=now-openStart;
 playhead=point!==0?0:paused?Number(examining):examining?Math.min(1,openFrom+tau/unfoldMs):Math.max(0,openFrom-tau/returnMs);
 // Scrub back into the particle model while entering the gallery. This
 // never changes which part was selected or whether the viewer closed it.
 separate=playhead*(1-smooth(.012,.245,progress));
 blinkBack=blinkAt>0&&now>blinkAt&&!paused?1-smooth(14,119,Math.abs(now-blinkAt-95)):0;
 if(!separate&&!examining&&chosen<0&&!showHub)return;
 const ease=paused?1:1-Math.exp(-dt*17);
 for(let i=0;i<heat.length;i++)heat[i]=lerp(heat[i],+(examining&&chosen===i),ease);
 const value=photosReady?separate:0;
 paintHub(value);
 drawGuides(examining?value:0);
 const reveal=smooth(.971,1,value),visible=examining&&chosen>=0&&reveal>.01;
 callout.hidden=partDot.hidden=!visible;
 if(visible&&chosen>=0){
  partDot.style.opacity=String(reveal*heat[chosen]);
  callout.style.opacity=reveal;
  callout.style.transform='translate(-50%,'+(1-reveal)*7+'px)';
 }
 if(!playhead&&!examining&&chosen>=0)setPiece(-1)
}
