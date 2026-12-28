let frameAt=-100,hideAt=0,aboutAt=0,experienceAt=0,navMark,oldScroll=-1,activeSea=false,lastHeight,copyTimer;
const nav=$('nav'),menu=$('#menu'),navItems=$$('nav a'),copy=$('#copy');
function translate(n){
 l=n;root.lang=['zh-CN','en','ko'][l];
 $$('[data-t]').forEach(s=>s.innerHTML=s.dataset.t.split('|')[l]);
 $$('[data-lang]').forEach((el,i)=>el.setAttribute('aria-pressed',i===l));
 for(const id of ['sizingLink','advisorLink']){let a=$('#'+id),u=new URL(a.href);u.searchParams.set('lang',l?'en':'zh');a.href=u.toString()}
 for(const el of $$('#pa,#back,#angleBack'))el.ariaLabel=t('上一个','Previous','이전');
 for(const el of $$('#na,#forward,#angleNext'))el.ariaLabel=t('下一个','Next','다음');
 rows.forEach((b,i)=>b.querySelector('span').textContent=covers[i][5][l]);
 $$('.zoomPhone').forEach((b,i)=>b.ariaLabel=t('放大','Enlarge','확대')+' · '+$$('#walkBtns button')[i].textContent);
 $('#tourlist').innerHTML=steps.map(s=>'<li>'+s[l]+'</li>').join('');
 setHW(hw);estimate();review();tourLabel();videoLabel();setWalk(walk);viewLabel();pitchWork();uiMotion();size()
}
$$('[data-lang]').forEach((el,i)=>el.onclick=()=>translate(i));
$$('.cv')[1].href=$('.cv').href;
function toggleMotion(next){
 paused=next;uiMotion();fx?.setPaused(paused||reader.open);dirty=true;
 if(paused){phase=1;spinv=0;trail=[];mouseTX=mouseTY=0;pos=target;velocity=0;mouse=[-10,0];surge=0;waterLine=-1}
}
mq.onchange=e=>toggleMotion(e.matches);
motion.onclick=()=>toggleMotion(!paused);
function menuState(value){menu.setAttribute('aria-expanded',value);nav.classList.toggle('on',value)}
menu.onclick=()=>menuState(!nav.classList.contains('on'));
document.addEventListener('pointerdown',e=>{if(!e.target.closest('header'))menuState(false)});
copy.onclick=async()=>{
 const email='joyzhou123@gmail.com';let ok=false;
 try{await navigator.clipboard.writeText(email);ok=true}catch{
  let r=document.createRange();r.selectNodeContents($('.mail'));let s=getSelection();s.removeAllRanges();s.addRange(r);
  try{ok=document.execCommand('copy')}catch{}
  if(ok)s.removeAllRanges()
 }
 const txt=copy.firstElementChild;txt.textContent=ok?t('已复制 ✓','Copied ✓','복사 완료 ✓'):t('请复制选中地址','Copy selection','선택한 주소 복사');
 clearTimeout(copyTimer);copyTimer=setTimeout(()=>txt.textContent=txt.dataset.t.split('|')[l],1800)
};
let focusDelay,jumpRetry;
function cancelJumpRetry(){clearTimeout(jumpRetry)}
for(const event of ['pointerdown','touchmove','wheel','keydown','popstate']){
 window.addEventListener(event,cancelJumpRetry,{passive:true,capture:true})
}
function jumpTo(id,instant=false){
 clearTimeout(focusDelay);cancelJumpRetry();
 menuState(false);if(reader.open)leave();
 const section=$(id);if(!section)return;
 if(section.matches('details.featureJob')){section.open=true;if(!instant)section.querySelector('summary').focus({preventScroll:true})}
 if(location.hash!==id)deepLink(id,'push');
 if(history.state?.work)history.replaceState({},'',location.href);
 const startY=scrollY,animate=!paused&&!instant;
 section.scrollIntoView({behavior:animate?'smooth':'instant',block:'start'});
 // WebKit can drop the first smooth scroll while restoring the page after a dialog.
 // Retry only a jump that never moved, and yield to any new input.
 if(animate)jumpRetry=setTimeout(()=>{
  if(location.hash===id&&scrollY===startY&&!reader.open&&!lab.open)
   section.scrollIntoView({behavior:'instant',block:'start'})
 },320);
 if(id==='#projects'&&!instant)focusDelay=setTimeout(()=>{if(!reader.open&&scrollY>=H*.93&&scrollY<H*1.32)toggle.focus({preventScroll:true})},paused?30:940)
}
$$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey)return;e.preventDefault();jumpTo(a.hash)}));
function route(initial=false){
 const hash=location.hash;
 if(lab.open)closeLab();
 if(hash==='#sensor'){
  if(reader.open)leave();
  if(flat)setFlat(false);
  hubWanted=true;showShape(0,true);select(0,true);setIndex();
  scrollTo(0,0);layoutScroll();dirty=true;return
 }
 if(hash.startsWith('#case/')){
  const i=covers.findIndex(x=>'#case/'+x[0]===hash);
  if(i<0)return;
  if(initial){scrollTo(0,H*1.1);select(i,true);layoutScroll()}
  readProject(i,null,true);return
 }
 if(reader.open){
  // On back, browsers may reapply a role fragment after closing the case.
  const trigger=returnTo,top=jobScroll;
  leave();
  if(top!==null&&trigger?.isConnected)requestAnimationFrame(()=>{
   if(reader.open||location.hash!==hash)return;
   scrollTo({top,behavior:'instant'});trigger.focus({preventScroll:true})
  });
  return
 }
 if(['#home','#projects','#experience','#lenovo','#yitu','#about','#contact'].includes(hash))jumpTo(hash,true)
}
window.onpopstate=()=>route();
document.addEventListener('keydown',e=>{
 if(holding&&e.key.startsWith("Arrow"))return;
 if(lab.open||e.altKey||e.metaKey||e.ctrlKey)return;
 if(reader.open){
  if(e.target.closest('input,video'))return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   let d=e.key==='ArrowLeft'?-1:1;
   if(rIndex===0)setAngle(angle+d);
   if(rIndex===1)setHW(mod(hw+d,3));
   if(rIndex===5)setWalk(mod(walk+d,3))
  }return
 }
 if(e.key==='Escape'){if(nav.classList.contains('on'))menuState(false);else if(flat&&progress>.6)setFlat(false);return}
 if(scrollY>H*1.55||e.target.closest('input'))return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  const d=e.key==='ArrowLeft'?-1:1;
  if(progress<.48)swap(d);else if(!flat)go(d);else return;
  e.preventDefault()
 }
 if(e.key==='Enter'&&e.target===document.body){if(progress>.6&&!flat)readProject(index,cards[index]);else if(progress<.3)$('#object').click()}
});
function size(){
 W=pin.clientWidth;H=pin.clientHeight;
 compact=W<=760&&!(W>H&&H<=560);
 space=Math.min(W*(compact?.635:.28),H*(compact?.37:.375));
 if(H<560&&!compact)space=Math.min(space,H*.365);
 root.style.setProperty('--size',space+'px');
 sizeCloud();canvasSize(wake);canvasSize(tide);swellView.resize();fx?.resize();
 hideAt=$('#track').offsetHeight;aboutAt=about.offsetTop;if(scrollY+innerHeight>aboutAt)stepOcean(0);experienceAt=$('#experience').offsetTop;oldScroll=-1;dirty=true
}
function cloudVisibility(){
 return 1-(links[point]===index?smooth(.449,.643,progress):smooth(.324,.515,progress))
}
function layoutScroll(){
 const y=scrollY,before=progress;oldScroll=y;progress=clamp(y/H);
 // The three hero models correspond to three of the seven projects. When
 // coming back, keep the visible selection, even across the 07 / 01 seam.
 if(before>=.79&&progress<.79){
  const current=mod(Math.round(pos)),model=links.indexOf(current);
  select(current,true);setIndex();
  if(model!==-1&&model!==point)showShape(model,true)
 }
 const fromHub=point===0&&playhead>0;
 const a=smooth(fromHub?.155:.03,.386,progress);unfold=smooth(fromHub?.178:.038,.519,progress);deck=smooth(.49,.951,progress);
 const gallery=progress>.51;
 if(progress>.18&&holding)releaseGrip();
 if(progress<.23&&flat)setFlat(false);
 if(progress<.25)tipX=tipY=mouseTX=mouseTY=0;
 hero.inert=gallery;reel.inert=!gallery;
 hero.style.opacity=1-a;hero.style.transform=paused?'none':'translateY('+(-a*6)+'%)';
 glcan.style.opacity=cloudVisibility();
 wake.style.opacity=1-.66*deck;
 reel.style.opacity=smooth(.234,.454,progress);
 reel.style.visibility=progress<.254?'hidden':'visible';
 $('.gHead').style.transform='translateY('+((1-deck)*38)+'px)';
 $('#under').style.opacity=$('.slideArrows').style.opacity=smooth(.76,.99,progress);
 root.classList.toggle('below',y>1.31*H);
 root.classList.toggle('coastal',y>=aboutAt-.15*H&&y<aboutAt+about.offsetHeight*.56);
 const mark=y+innerHeight>=document.body.scrollHeight-10?3:y>aboutAt-.38*H?2:y>=experienceAt-.36*H?1:gallery?0:-1;
 if(mark!==navMark){navMark=mark;navItems.forEach((e,i)=>e.classList.toggle('active',i===mark))}
 activeSea=y+innerHeight>aboutAt&&y<aboutAt+about.offsetHeight;
}
function tick(ms){
 requestAnimationFrame(tick);
 if(document.hidden||reader.open||lab.open)return;
 const scrollChanged=oldScroll!==scrollY;
 if(!dirty&&!scrollChanged&&(ms-frameAt<13||(paused&&!gestureUntil)))return;
 const dt=Math.min(.05,(ms-frameAt)/1000);frameAt=ms;
 if(!paused)clock+=dt;
 if(scrollChanged)layoutScroll();
 if(scrollY<hideAt){
  if(progress<.8)stepCloud(dt);
  if(progress>.25)advance(dt,ms);
  water(wake);if(progress>.38&&!flat)flowDust(dt)
 }
 if(scrollY>=hideAt||progress<=.25)syncFlip();
 if(activeSea)surge=stepOcean(dt);
 else surge=Math.max(0,surge-dt*1.35);
 fx?.surge(.44*Math.sin(unfold*Math.PI)+.68*surge);
 dirty=false
}
window.addEventListener('resize',size);
new ResizeObserver(()=>{aboutAt=about.offsetTop;oldScroll=-1;dirty=true}).observe($('#experience'));
window.addEventListener('pointermove',e=>{
 if(!paused&&scrollY<H&&e.clientY>H*.6)waterLine=e.clientX/W;else waterLine=-1
});
try{
 fx=new HoloFluid($('#fluid'),{palette:[[.52,.55,.78],[.30,.28,.20],[1,1,1],[.08,.18,.40]],speed:.62,warp:1.55,bright:.9,sat:1.15,contrast:1.05,wave:.65,scale:.5,freq:.58});
 if(!fx.dead){fx.step(0);fx.setPaused(paused)}else fx=null
}catch{fx=null}
$$('.jobLinks button').forEach(el=>el.onclick=()=>readProject(+el.dataset.work,el));
setIndex();translate(l);layoutScroll();route(true);requestAnimationFrame(tick);
document.fonts.ready.then(size);

// Settle an unfinished transition only after the visitor has stopped scrolling.
let settleTimer,lastYPos=0,usingTouch=false;
window.addEventListener('touchstart',()=>usingTouch=true,{passive:true});
for(const type of ['touchend','touchcancel'])window.addEventListener(type,()=>usingTouch=false,{passive:true});
window.addEventListener('scroll',()=>{
 clearTimeout(settleTimer);
 const direction=scrollY-lastYPos;lastYPos=scrollY;
 if(paused||reader.open||!direction)return;
 if(scrollY>.18*H&&scrollY<.95*H)settleTimer=setTimeout(()=>{
  if(!reader.open&&!paused&&!usingTouch&&scrollY>.18*H&&scrollY<.95*H)
   window.scrollTo({top:direction>0?1.1*H:0,behavior:'smooth'})
 },330)
},{passive:true});
