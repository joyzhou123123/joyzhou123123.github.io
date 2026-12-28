// The render already contains the exact seam between the metal housing and
// the curved glass. Keep both sides of that seam in the same 680 x 900
// coordinates. There is no separate "closed" frame to remove during travel.
const hubStage=$('#hubStage'),assembly=$('#assembly'),detailGlass=$('#detailGlass');
const loadHubImage=url=>{const im=new Image();im.src=url;return im};
const originalHub=loadHubImage('assets/workbench/hub1.webp');
const rearShot=loadHubImage('assets/workbench/hub-rear.png');
const openShot=loadHubImage('assets/workbench/hub-exposed.png');
const seam='M246 247 C247 149 273 87 335 65 C388 44 486 48 535 79 C591 113 605 183 607 259 C612 352 597 431 553 466 C524 489 468 498 408 495 C337 491 288 458 264 387 C250 346 245 301 246 247Z';
const mountOutline='M84 259Q82 99 222 52Q350 6 514 58Q620 100 620 275Q623 494 416 519L415 565L382 588L379 794L401 815L643 832L644 848L280 877L43 845L44 811L221 590L222 510Q82 480 84 259Z';
const hardware=[
 {image:originalHub,cx:350,cy:274,x:-1.558,y:.56,s:1.278/538,mask:mountOutline},
 {image:openShot,cx:215,cy:221,x:-.248,y:.095,s:1.192/387,
  mask:`M31 88L59 79L59 71L110 53L120 55L139 49L139 30L176 18L184 21L185 32L203 26L225 36L237 32L253 38L255 46L366 87L369 99L384 105L390 111L403 149Q411 188 403 192L382 202Q373 206 377 228L377 276L372 277L373 284L381 281L382 303L373 308L370 344L344 359L343 366L351 371L340 378L336 390L290 415L279 414L257 424L241 416L223 406L208 411L199 406L199 399L183 397L180 387L76 335L58 341L50 338L49 330L35 328L24 118L24 105L34 100Z
   M83 312L109 302L110 331L102 332L83 323Z M199 220L206 200L222 192L222 222L215 227L213 242L198 248Z
   M368 159L382 151Q396 174 378 181L368 185Z M396 174Q403 168 403 181L396 186Z M351 160L358 164L358 181L354 181Z`},
 {image:openShot,cx:560,cy:341,x:.852,y:-.304,s:.754/242,
  mask:'M439 469L442 389Q443 366 458 330L467 305L535 272L537 274L536 312L545 316L590 294L599 278L601 240L661 212Q684 249 679 277L673 347L652 358L635 372L617 377L588 363L571 372Q541 436 507 437L443 470Z'},
 {image:originalHub,cx:427,cy:274,x:1.768,y:-.57,s:1.325/445,mask:seam}
];
const hubCanvas=document.createElement('canvas'),scene2d=hubCanvas.getContext('2d');
assembly.append(hubCanvas);
let photosReady=false,showHub=0;
// Textures are cut once at native resolution. All pieces are opaque and
// already nested behind the real glass when the particles resolve.
function hubTexture(part,i){
 const c=document.createElement('canvas'),im=part.image;
 c.width=im===originalHub?680:im.naturalWidth;c.height=im===originalHub?900:im.naturalHeight;
 const q=c.getContext('2d');
 part.path=new Path2D(part.mask);part.canvas=c;
 if(i===0){
  // The stand, hinge and housing share one rigid transform at all times.
  q.drawImage(im,-390,-320);
  const opening=new Path2D(seam);
  q.save();q.clip(opening);
  q.fillStyle='#252529';q.fillRect(230,40,400,480);
  // Interior walls from frame 67 are visible only through the opening.
  q.drawImage(rearShot,164,78,265,339,245,49,367,452);
  const shade=q.createLinearGradient(257,240,607,262);
  shade.addColorStop(0,'#060710ce');shade.addColorStop(.43,'#100e1919');shade.addColorStop(.85,'#160f1408');shade.addColorStop(1,'#120e1f8a');
  q.fillStyle=shade;q.fillRect(240,45,380,460);
  q.lineWidth=14;q.strokeStyle='#11111aac';q.stroke(opening);
  q.lineWidth=6;q.strokeStyle='#c8c7cd';q.stroke(opening);q.restore()
 }else{
  q.clip(part.path,'evenodd');
  if(im===originalHub)q.drawImage(im,-390,-320);else q.drawImage(im,0,0)
 }
}
Promise.all([originalHub,rearShot,openShot].map(i=>i.decode())).then(()=>{
 hardware.forEach(hubTexture);
 photosReady=true;dirty=true
}).catch(e=>console.warn('Sensor Hub',e));
// Positions are local to their physical part, in pixels of the source image.
const targets=[
 [0,352,58,.46,.222,173],[0,173,196,.395,.30,206],[0,153,371,.479,.31,166],
 [1,121,175,.49,.50,152],[1,313,124,.38,.223,134],[1,332,174,.359,.24,97],
 [1,329,314,.367,.269,111],[1,246,390,.414,.214,134],
 [2,522,380,.389,.374,196],[3,378,226,.46,.615,202],[0,307,604,.56,.42,304]
];
const hubNames=[
 [['麦克风阵列','Microphone array','마이크 어레이'],['顶上这几个小孔，让桌前的人声传到会议另一端。','The tiny openings on top pick up your voice during a call.','위쪽의 작은 구멍으로 회의 중 목소리를 담아요.']],
 [['触控区','Touch surface','터치 영역'],['长按可以在通话中静音，轻拍两下可以截屏。','Hold to mute a call or tap twice for a screenshot.','통화 중 길게 눌러 음소거하거나 두 번 두드려 화면을 캡처합니다.']],
 [['扬声器','Speaker','스피커'],['同事的声音从侧面的开孔传出来。','Hear your teammates through the grille on the side.','동료의 목소리가 옆면의 구멍을 통해 들려요.']],
 [['加速度计与陀螺仪','Motion sensors','가속도계와 자이로'],['你把它拿起来，或转个角度，它都能感知到。','It can sense when you pick it up or turn it.','들어 올리거나 돌리는 움직임을 감지해요.']],
 [['环境光传感器','Ambient light sensor','주변광 센서'],['拉开窗帘，桌边的明暗变化就能被它捕捉到。','Open the curtains and it senses the change in light.','커튼을 열면 주변 밝기의 변화를 감지해요.']],
 [['摄像头','Camera','카메라'],['开会时换个位置，自动取景会跟着调整画面。','Auto framing follows you as you move during a call.','회의 중 자리를 옮기면 자동으로 구도를 맞춥니다.']],
 [['ToF 距离传感器','Distance sensor · ToF','ToF 거리 센서'],['刚坐回电脑前？它能测到你和屏幕之间的距离变化。','As you sit down, it senses how close you are.','자리에 앉으면 얼마나 가까이 있는지 감지해요.']],
 [['环境传感器','Room sensors','환경 센서'],['屋里有点闷？这里能测温度、湿度和二氧化碳浓度。','Feeling stuffy? It measures temperature, humidity and CO₂.','방이 답답한가요? 온도와 습도, 이산화탄소 농도를 측정해요.']],
 [['双 LCD 屏','Twin LCDs','듀얼 LCD'],['两块小屏组成一双眼睛。详情页的原型演示了如何用它们确认静音状态。','Two displays form the eyes. Try the mute indicator in the feedback prototype.','두 화면이 눈이 됩니다. 프로토타입에서 음소거 표시를 확인해 보세요.']],
 [['前面板','Front cover','전면 커버'],['弧面护住里面的屏幕，两扇小窗让你看见它的表情。','A curved cover protects the displays and lets the eyes shine through.','곡면 커버가 화면을 보호하고 두 눈을 보여줘요.']],
 [['桌面支架','Desk stand','데스크 스탠드'],['底座托住机身，镜头和小屏幕一起朝向你。','The stand keeps the camera and displays facing you.','받침대가 카메라와 화면을 눈앞에 고정해 줘요.']]
];
let glassIndex=-1;
function magnify(id){
 if(glassIndex===id)return;
 const [i,x,y,,,d]=targets[id],p=hardware[i],c=detailGlass.getContext('2d'),r=detailGlass.width;
 c.clearRect(0,0,r,r);c.imageSmoothingQuality='high';
 // From the lower viewpoint of the mounted photo the mic holes are nearly
 // edge-on. Use the higher viewpoint of the same housing in the film.
 if(id===0)c.drawImage(rearShot,131,0,d,d,0,0,r,r);
 else c.drawImage(p.canvas,x-d/2,y-d/2,d,d,0,0,r,r);
 glassIndex=id
}
// Project each rigid layer about its own centre. As the plate clears the
// rim we see more of its left edge. The mount always stays in the same pose.
function projectedPart(p,x,y,s,turn){
 const a0=.61,a=a0+.326*turn,b=.30*turn;
 const xx=s*Math.cos(a)/Math.cos(a0),yx=-s*Math.sin(b)*Math.sin(a)/Math.cos(a0);
 const yy=s*Math.cos(b);
 return {x,y,xx,yx,yy,ox:x-p.cx*xx,oy:y-p.cx*yx-p.cy*yy}
}
function toScreen(m,u,v){return [m.xx*u+m.ox,m.yx*u+m.yy*v+m.oy]}
function toTexture(m,x,y){
 const u=(x-m.ox)/m.xx;return [u,(y-m.oy-u*m.yx)/m.yy]
}
const probes=targets.map(([i,u,v,w,h])=>{
 const p=hardware[i],m=projectedPart(p,p.x,-p.y,p.s,i===3?1:0);
 const [a,b]=toScreen(m,u,v);return [a,-b,w,h]
});
function hubPose(t){
 // The three distances are measured *relative to the layer behind*. Pull
 // the glass away, then the LCD carrier, finally slide the core out of its
 // socket. The common camera follows the growing extent of the assembly.
 const plate=smooth(.322,.642,t),lcd=smooth(.477,.812,t),core=smooth(.625,.971,t);
 const travel=.275*plate+.320*lcd+.405*core;
 const [shell,board,eyes,glass]=hardware,{x,y,size}=hubBox;
 const scale=lerp(1.136*zoom/538,shell.s*size,travel);
 const sx=lerp(cx+.013*zoom,x+size*shell.x,travel);
 const sy=lerp(cy-.387*zoom,y-size*shell.y,travel);
 const rootView=projectedPart(shell,sx,sy,scale,0);
 const next=(parent,from,p,dx,dy,localScale,progress,turn=0)=>{
  const px=parent.x+lerp(dx*scale,(p.x-from.x)*size,progress);
  const py=parent.y+lerp(dy*scale,(from.y-p.y)*size,progress);
  return projectedPart(p,px,py,lerp(localScale*scale,p.s*size,progress),turn)
 };
 // Summed offsets place the glass back at exactly (427,274) on closure.
 const pcb=next(rootView,shell,board,55,0,.731,core);
 const display=next(pcb,board,eyes,26,-23,.964,lcd);
 const face=next(display,eyes,glass,-4,23,1,plate,smooth(.05,.96,plate));
 return {parts:[rootView,pcb,display,face],plate,lcd,core,travel}
}
let rasterKey='',hubPixelRatio=1,stageLeft=0,stageTop=0;
function sizeAssembly(){
 stageLeft=compact?0:Math.floor(W*.455);stageTop=Math.floor(H*.065);
 const width=W-stageLeft,height=Math.ceil(H*.824);
 hubPixelRatio=Math.min(2,devicePixelRatio||1,2250/width,2000/height);
 hubCanvas.width=Math.ceil(width*hubPixelRatio);hubCanvas.height=Math.ceil(height*hubPixelRatio);
 Object.assign(hubCanvas.style,{width:width+'px',height:height+'px',left:stageLeft+'px',top:stageTop+'px'});
 rasterKey=''
}
function drawAssembly(pose){
 const c=scene2d,px=hubPixelRatio;
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,hubCanvas.width,hubCanvas.height);
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 const motions=[0,pose.core,pose.lcd,pose.plate];
 for(let i=0;i<4;i++){
  const p=hardware[i],m=pose.parts[i],a=motions[i];
  c.save();
  c.setTransform(px*m.xx,px*m.yx,0,px*m.yy,px*(m.ox-stageLeft),px*(m.oy-stageTop));
  if(i===3&&a>0){
   // The cover has a machined return. Reveal its side wall from behind
   // the real cut edge, leaving the two white windows unobstructed.
   const lip=18*smooth(0,.36,a);
   const rim=c.createLinearGradient(0,50,0,498);
   rim.addColorStop(0,'#98989d');rim.addColorStop(.21,'#4e4e51');rim.addColorStop(.47,'#26242a');rim.addColorStop(.84,'#111115');rim.addColorStop(1,'#47464c');
   c.save();c.translate(-lip,-lip*.4);c.fillStyle=rim;c.fill(p.path);c.restore()
  }
  c.drawImage(p.canvas,0,0);
  if(i===3&&a>0&&a<1){
   c.clip(p.path);
   const u=180+a*555;
   const glint=c.createLinearGradient(u-95,100,u+43,145);
   glint.addColorStop(0,'#ffffff00');glint.addColorStop(.67,'#ffffff21');glint.addColorStop(1,'#ffffff00');
   c.fillStyle=glint;c.fillRect(220,40,416,470)
  }
  c.restore()
 }
}
function paintHub(t){
 const reveal=smooth(.060,.159,t);
 showHub=reveal;hubStage.hidden=reveal<=0;
 if(!reveal)return;
 hubStage.style.opacity=reveal;
 const pose=hubPose(t),key=[pose.plate,pose.lcd,pose.core].join('/');
 if(key!==rasterKey){drawAssembly(pose);rasterKey=key}
 if(t>.9&&chosen>=0){
  const [i,u,v]=targets[chosen],[a,b]=toScreen(pose.parts[i],u,v);
  partDot.style.transform='translate3d('+a+'px,'+b+'px,0)';
  magnify(chosen)
 }
}
