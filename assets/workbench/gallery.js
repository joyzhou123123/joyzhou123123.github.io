const belt=$('#belt'),dots=$('#dots'),list=$('#index'),toggle=$('#changeView'),openBtn=$('#open');
let pos=0,target=0,velocity=0,index=0,press=false,sx=0,ox=0,ot=0,dragged=0,unitVelocity=0,dragFrom=0,flat=false,gestureUntil=0,mouseTX=0,mouseTY=0,rIndex=-1,returnTo=null,fromLink=false,jobScroll=null;
const cards=[],bullets=[],rows=[];
let tipX=0,tipY=0;
// Both preview objects reflect the last values from the live calculators.
const computeArt='<div class="payDial" aria-hidden="true"><div class="dialInside"><em>LOCAL AI</em><strong id="monthsSample"></strong><label id="dialCaption"></label></div></div>';
const valueArt='<div class="paperStudy" aria-hidden="true"><em>FIELD STUDY　/　01</em><div>AI Value<br>Study.</div><div class="compBars"><span>01</span><i></i><span>02</span><i></i></div><small id="taskCaption"></small><strong id="taskSample"></strong></div>';
covers.forEach(([key,name,tag,bg,img],i)=>{
 const el=document.createElement('button');el.className='poster '+key;el.style.setProperty('--tint',bg);el.setAttribute('aria-label',name);
 const art=key==='bali'?'<video id="surfFlip" aria-hidden="true" tabindex="-1" playsinline loop muted preload="none" poster="assets/workbench/bali-card.jpg" src="assets/workbench/bali-card.mp4"></video>':img?'<img draggable="false" alt="" src="'+img+'">':key==='compute'?computeArt:valueArt;
 el.innerHTML='<small><span>'+two(i+1)+'</span> '+tag+'</small>'+art+'<b>'+name+'</b>'+arr;
 belt.append(el);cards.push(el);
 el.onclick=e=>{if(dragged>6&&e.detail!==0)return;let d=distance(i);if(Math.abs(d)>.4)select(i);else readProject(i,el)};
 let dot=document.createElement('button');dot.setAttribute('aria-label',name);dot.onclick=()=>select(i);dots.append(dot);bullets.push(dot);
 const row=document.createElement('button');row.innerHTML='<small>'+two(i+1)+'</small><b>'+name+'</b><span></span>'+arr;
 row.style.setProperty('--tone',bg);row.onclick=()=>{select(i,true);readProject(i,row)};rows.push(row);list.append(row)
});
const distance=i=>mod(i-pos+3.5)-3.5;
function select(i,instant=false){
 target=Math.round(pos+distance(i));if(instant||paused){pos=target;velocity=0}
 gestureUntil=0;press=false;dirty=true
}
function go(d){
 target=(gestureUntil||press?Math.round(pos):target)+d;
 if(paused){pos=target;velocity=0}
 press=false;gestureUntil=0;dirty=true
}
const workPitches=[
 ['通话中长按静音，挂断后长按唤起 AI。','One press mutes a call. Afterward it summons AI.','통화 중에는 음소거, 통화 후에는 AI 호출.'],
 ['34 升的双显卡台式机，从产品定义到全球上市。','A 34-litre dual-GPU desktop, from definition to global launch.','34L 듀얼 GPU 데스크톱의 기획부터 글로벌 출시까지.'],
 ['一套软件，协调算力、会议设备和手机。','One app for compute, meetings and device handoff.','연산과 회의, 기기 연동을 하나의 앱으로.'],
 ['12 个机型、37 种配置，从模型选型算到采购回本。','37 configurations across 12 models, from sizing to payback.','12개 모델과 37개 구성, 사양 선정부터 투자 회수까지.'],
 ['把重试和人工复核都算上，AI 还省钱吗？','Still saving after retries and human review?','재시도와 검수 비용을 더해도 절약될까요?'],
 ['每一次散步，都能给自己的小屋添点什么。','A home that grows with each walk.','산책할 때마다 작은 집이 자랍니다.'],
 ['6′10″ 短板，Airport Left，按住试一条浪。','A 6′10″ board at Airport Left. Hold to ride.','6′10″ 보드로 에어포트 레프트에서 파도를 타 보세요.']
];
function pitchWork(){
 $('#workNum').textContent=two(index+1)+' / 07';
 $('#workPitch').textContent=workPitches[index][l];
}
function setIndex(){
 index=mod(Math.round(pos));$('#open b').textContent=covers[index][1];pitchWork();
 cards.forEach((card,i)=>{
  card.tabIndex=i===index?0:-1;card.setAttribute('aria-current',i===index);
  bullets[i].setAttribute('aria-pressed',i===index)
 })
}
// One continuous strip of seven cards. Wrap only behind the fan, where
// the returning card is completely transparent. A token never has two copies.
const surfFlip=$('#surfFlip');
let loopWanted=false;
function syncFlip(){
 const live=!paused&&!document.hidden&&!reader.open&&!flat&&progress>.52&&scrollY<1.58*H&&Math.abs(distance(6))<1.52;
 if(loopWanted===live)return;
 loopWanted=live;
 if(live){surfFlip.muted=true;surfFlip.play().catch(()=>{})}else surfFlip.pause()
}
document.addEventListener('visibilitychange',syncFlip);
const galleryStride=()=>space*(compact?.929:.978);
function layoutCards(){
 const p=deck,stride=galleryStride();
 const intro=smooth(.427,.643,progress);
 const motion=clamp(press?unitVelocity:velocity,-6,6);
 cards.forEach((c,i)=>{
  const d=distance(i),a=Math.abs(d),focus=1-smooth(0,1.06,a);
  const fan=smooth(.49+.021*a,.921+.027*a,progress);
  // Fold the lettering away before the edges of the next cover obscure it.
  const type=compact?1-smooth(.18,.59,a):1-smooth(.04,.53,a)*(1-smooth(.78,.969,fan));
  const room=compact?1:1-smooth(W*.472,W*.509,space*(a*.82+.45));
  c.style.setProperty('--legend',type*room);
  const u=d*fan;
  const x=u*stride*(1-.016*a),y=space*.057*u*u;
  const z=-Math.min(a,3.3)*space*.389*fan;
  const rx=focus*tipY,ry=focus*tipX;
  const yaw=-u*(compact?24:23.5)+ry;
  const roll=u*4.3-focus*motion*.37;
  c.style.setProperty('--glint',(48-24*d+mouseTX*5+Math.sin(clock*.73)*12)+'%');
  c.style.setProperty('--right',clamp(d*.22+.28*smooth(.12,.95,d)));
  c.style.setProperty('--far',smooth(1.15,2.25,d));
  c.style.transform='translate(-50%,-50%) translate3d('+x+'px,'+y+'px,'+z+'px) rotateY('+yaw+'deg) rotateX('+rx+'deg) rotateZ('+roll+'deg) scale('+(.941+.059*intro)+')';
  const appear=lerp(intro,smooth(.08,.52,fan),smooth(.01,.98,a));
  c.style.opacity=(1-smooth(2.15,2.925,a))*appear;
  c.style.zIndex=Math.round(130-a*30); c.style.pointerEvents=a>2.65||p<.4?'none':'auto'
 });
 syncFlip()
}
function advance(dt,ms){
 const ease=paused?1:1-Math.exp(-dt*16);
 tipX=lerp(tipX,mouseTX,ease);tipY=lerp(tipY,mouseTY,ease);
 if(gestureUntil&&ms>=gestureUntil){gestureUntil=0;target=Math.round(pos)}
 if(!press&&!gestureUntil){
  if(paused){pos=target;velocity=0}
  else if(Math.abs(target-pos)>.0001||Math.abs(velocity)>.001){
   for(let i=0;i<4;i++){velocity+=((target-pos)*144-velocity*21)*dt/4;pos+=velocity*dt/4}
  }else{pos=target;velocity=0}
 }
 if(index!==mod(Math.round(pos)))setIndex();
 layoutCards()
}
function viewLabel(){
 toggle.lastElementChild.textContent=flat?t('封面','Covers','표지'):t('目录','Index','목록');
 toggle.setAttribute('aria-pressed',flat);belt.ariaLabel=t('精选作品','Selected work','주요 프로젝트')
}
function setFlat(b){
 flat=b;list.hidden=!b;reel.classList.toggle('flat',b);
 viewLabel();syncFlip();
 if(b&&!paused)rows.forEach((el,i)=>el.animate([{transform:'translateY(30px)',opacity:0},{}],{duration:420,delay:32*i,fill:'backwards',easing:'cubic-bezier(.2,.7,.2,1)'}))
}
toggle.onclick=()=>setFlat(!flat);
$('#back').onclick=()=>go(-1);$('#forward').onclick=()=>go(1);openBtn.onclick=()=>readProject(index,cards[index]);
belt.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;
 press=true;dragFrom=pos;sx=ox=e.clientX;ot=performance.now();dragged=0;unitVelocity=velocity=gestureUntil=0;mouseTX=mouseTY=0;
 const card=e.target.closest('.poster')||belt;card.setPointerCapture(e.pointerId);belt.classList.add('dragging')
};
belt.onpointermove=e=>{
 if(!e.isPrimary)return;
 if(!press){
  if(!paused&&e.pointerType==='mouse'){
   mouseTX=clamp((e.clientX-W*.5)/space,-.5,.5)*8;mouseTY=clamp((H*.515-e.clientY)/space,-.5,.5)*8;
  }
  return
 }
 const now=performance.now(),dx=ox-e.clientX,div=galleryStride();
 dragged=Math.max(dragged,Math.abs(sx-e.clientX));pos+=dx/div;
 unitVelocity=lerp(unitVelocity,clamp(dx/div*1000/Math.max(6,now-ot),-12,12),.56);
 ot=now;ox=e.clientX;dirty=true
};
belt.onlostpointercapture=e=>{
 belt.classList.remove('dragging');
 if(!press)return;
 press=false;velocity=performance.now()-ot>95?0:unitVelocity;
 if(dragged>6){target=Math.round(pos+clamp(velocity*.114,-1.08,1.08));if(dragged>space*.14&&target===Math.round(dragFrom)&&Math.abs(pos-dragFrom)>.11)target+=Math.sign(pos-dragFrom)}
 else target=Math.round(pos);
 dirty=true
};
belt.onpointerleave=()=>{mouseTX=mouseTY=0};
reel.addEventListener('wheel',e=>{
 if(flat||Math.abs(e.deltaX)<=Math.abs(e.deltaY)||e.ctrlKey)return;
 e.preventDefault();velocity=0;pos+=clamp(e.deltaX*(e.deltaMode?15:1)/galleryStride(),-.58,.58);gestureUntil=performance.now()+105;dirty=true
},{passive:false});
function deepLink(key,mode){
 if(location.hash!==key)history[mode+'State'](mode==='push'?{work:true}:history.state,'',location.pathname?location.href.split('#')[0]+key:key)
}
function readProject(i,source,direct=false){
 if(i===6){jumpTo('#about');return}
 const [key,title,tag,bg]=covers[i],already=reader.open;
 if(!already){returnTo=source||null;fromLink=direct;jobScroll=source?.closest('.jobLinks')?scrollY:null}
 pauseCaseMedia();rIndex=i;
 $$('[data-case]').forEach(s=>s.hidden=s.dataset.case!==key);
 $('#caseTag').textContent=two(i+1)+' / '+tag;$('#projectName').textContent=title;
 reader.style.setProperty('--cover',bg);
 if(!already){
  const box=source?.getBoundingClientRect();
  root.classList.add('reading');reader.showModal();syncFlip();fx?.setPaused(true);
  if(!paused&&box&&box.width>1){
   const start='inset('+Math.max(0,box.top)+'px '+Math.max(0,W-box.right)+'px '+Math.max(0,innerHeight-box.bottom)+'px '+Math.max(0,box.left)+'px round 14px)';
   reader.animate([{clipPath:start},{clipPath:'inset(0px 0px 0px 0px round 0px)'}],{duration:520,easing:'cubic-bezier(.22,.75,.17,1)'})
  }
 }
 reader.scrollTop=0;prepareCase(i);
 if(!paused)$('#reader article').animate([{opacity:0,transform:'translateY(34px)'},{opacity:1,transform:'none'}],{duration:460,delay:already?0:130,fill:'both',easing:'cubic-bezier(.25,.8,.23,1)'});
 if(!direct)deepLink('#case/'+key,already?'replace':'push');
 if(progress>.6){select(i,true);setIndex();layoutCards()}
}
function leave(){
 if(!reader.open)return;
 if(zoomBox.open)zoomBox.close();
 pauseCaseMedia();reader.close();root.classList.remove('reading');rIndex=-1;fx?.setPaused(paused);dirty=true;
 if(returnTo?.isConnected)returnTo.focus({preventScroll:true});
 returnTo=null
}
function exitReader(){
 if(!reader.open)return;
 if(!fromLink&&history.state?.work){history.back()}
 else{leave();deepLink('#projects','replace');scrollTo(0,H*1.1)}
}
reader.oncancel=e=>{e.preventDefault();exitReader()};
$('#exit').onclick=exitReader;$('#another').onclick=()=>readProject((rIndex+1)%6);$('#toFilm').onclick=()=>readProject(2);
const view=$('#view'),angles=['assets/workbench/hub5.webp',view.src,'assets/workbench/hub4.webp','assets/workbench/hub6.webp','assets/workbench/hub3.webp','assets/workbench/hub1.webp'];
let angle=1,anchorX;
function setAngle(n){angle=mod(n,6);if(view.src!==angles[angle])view.src=angles[angle];$('#angles small').textContent=two(angle+1)+' / 06'}
$('#angleBack').onclick=()=>setAngle(angle-1);$('#angleNext').onclick=()=>setAngle(angle+1);
view.onpointerdown=e=>{anchorX=e.clientX;view.setPointerCapture(e.pointerId)};
view.onpointermove=e=>{if(view.hasPointerCapture(e.pointerId)&&Math.abs(e.clientX-anchorX)>view.clientWidth*.094){setAngle(angle+Math.sign(anchorX-e.clientX));anchorX=e.clientX}};
setAngle(1);
// Make the original mobile screens readable at full height.
const zoomBox=document.createElement('dialog');
zoomBox.id='screenView';zoomBox.setAttribute('aria-label','Loopstead');
zoomBox.innerHTML='<button class="ring closeScreen" aria-label="Close">×</button><img alt="" draggable="false"><div><button class="ring"><svg class="arrow left"><use href="#arr"/></svg></button><span></span><button class="ring"><svg class="arrow"><use href="#arr"/></svg></button></div>';
document.body.append(zoomBox);
const screenShot=zoomBox.querySelector('img'),screenButtons=zoomBox.querySelectorAll('button');
function inspect(n){
 n=mod(n,3);setWalk(n);
 const source=$$('.phones img')[n],text=$$('#walkBtns button')[n].textContent;
 screenShot.src=source.src;screenShot.alt=text;
 zoomBox.querySelector('span').textContent=two(n+1)+' / '+text;
 if(!zoomBox.open)zoomBox.showModal();
 screenButtons[0].ariaLabel=t('关闭','Close','닫기');screenButtons[1].ariaLabel=$('#back').ariaLabel;screenButtons[2].ariaLabel=$('#forward').ariaLabel
}
$$('.phones img').forEach((img,i)=>{
 const btn=document.createElement('button');btn.className='zoomPhone';img.replaceWith(btn);btn.append(img);btn.onclick=()=>inspect(i)
});
screenButtons[0].onclick=()=>zoomBox.close();screenButtons[1].onclick=()=>inspect(walk-1);screenButtons[2].onclick=()=>inspect(walk+1);
zoomBox.onclick=e=>{if(e.target===zoomBox)zoomBox.close()};
zoomBox.onkeydown=e=>{e.stopPropagation();if(e.key==='ArrowLeft')inspect(walk-1);if(e.key==='ArrowRight')inspect(walk+1)};
screenShot.onpointerdown=e=>{anchorX=e.clientX;screenShot.setPointerCapture(e.pointerId)};
screenShot.onpointerup=e=>{const d=anchorX-e.clientX;if(Math.abs(d)>32)inspect(walk+Math.sign(d))};
const tide=$('#tide');
// Loose particles collect around the focal object and shear with the
// carousel's velocity. The glow is diffused, with no contour strokes.
const flecks=Array.from({length:innerWidth<760?1350:3450},()=>[rand()*TAU,rand(),rand(),rand(),rand()]);
let vapour=0,drift=0;
function flowDust(dt){
 const ctx=tide.getContext('2d'),s=space;
 ctx.clearRect(0,0,W,H);
 const cx=W*.5,cy=H*(compact?.495:.513);
 const speed=paused?0:clamp(press?unitVelocity:velocity,-6,6);
 vapour=lerp(vapour,speed,1-Math.exp(-dt*6));
 drift=lerp(drift,pos,paused?1:1-Math.exp(-dt*6));
 const shift=clamp(pos-drift,-1,1),r=s*1.24;
 const glow=(x,y,ink,size)=>{
  const color=ctx.createRadialGradient(x,y,0,x,y,size);
  color.addColorStop(0,ink);color.addColorStop(1,'#ffffff00');
  ctx.fillStyle=color;ctx.fillRect(x-size,y-size,size*2,size*2)
 };
 glow(cx-s*(.45+shift*.61),cy+s*.07,'#9b8ffa62',r);
 glow(cx+s*(.46-shift*.72),cy-s*.17,(index===3?'#87a9fa':covers[index][3])+'87',r*.9);
 const t=clock*.145;
 const ink=['#5425c8','#7063e7','#466fe5','#ffffff','#e386a1'];
 for(const [phi,w,a,z,u] of flecks){
  const theta=phi+t*(.21+z*.67)-.67*drift+.11*Math.sin(4*phi+clock*.23);
  const radius=.51+.53*w**3+.19*Math.sin(2.3*phi+t+z*2)+.32*(u-.48);
  const dx=radius*Math.cos(theta),dy=radius*Math.sin(theta);
  const swirl=.16*Math.sin(4*dy+3*dx+clock*.55+pos*2);
  const x=cx+s*(dx*1.33+swirl+mouseTX*.012*z-shift*z*(.95+a*1.15));
  const y=cy+s*(dy*.79+.18*dx+.061*Math.cos(3*dx+clock*.56)+mouseTY*.014*a);
  const px=(compact?.44:.55)+(compact?.89:1.05)*a*a;
  ctx.fillStyle=ink[Math.floor(z*ink.length)];
  ctx.globalAlpha=(.17+.6*u*u+.045*Math.abs(vapour))*(1-.53*w);
  ctx.fillRect(x,y,px*(1+Math.abs(vapour)*z*.85),px)
 }
 ctx.globalAlpha=1
}
