// Coordinates describe the space around the assembly. The beginning of
// each leader is always projected from the part itself, never the viewport.
const guides=$('#hubGuides'),wires=guides.querySelector('svg');
// Labels share two baselines. The order on each side follows the optical
// centres, keeping the callouts distinct even at narrow phone widths.
const hubLabels=[
 [0.224,-1.62,['麦克风阵列','Mic array','마이크 어레이'],['麦克风','Mic','마이크']],
 [0.065,-1.62,['触控区','Touch','터치 영역'],['触控区','Touch','터치']],
 [0.069,1.23,['扬声器','Speaker','스피커'],['扬声器','Speaker','스피커']],
 [0.386,-1.16,['惯性单元','Motion','관성 센서'],['惯性单元','Motion','관성 센서']],
 [0.553,-1.16,['环境光','Ambient light','주변광 센서'],['环境光','Light','조도']],
 [0.711,-1.16,['摄像头','Camera','카메라'],['摄像头','Camera','카메라']],
 [0.586,1.23,['ToF 测距','ToF','ToF 거리'],['ToF','ToF','ToF']],
 [0.4,1.23,['温湿度 / CO₂','Temp / CO₂','온습도·CO₂'],['环境感知','Climate','온습도']],
 [0.884,-0.68,['双 LCD 屏','Twin LCDs','듀얼 LCD'],['双屏','LCDs','듀얼 LCD']],
 [0.867,1.65,['前面板','Cover','전면부'],['前面板','Cover','전면부']],
 [0.221,1.23,['支架','Stand','받침대'],['支架','Stand','받침대']]
];
let labelSpan=0,guideDirty=true,leaveTimer=0;
function pickGuide(id){
 clearTimeout(leaveTimer);leaveTimer=0;
 if(!examining||guides.hidden)return;
 setPiece(id);dirty=true
}
function leaveGuide(e){
 if(e.pointerType==='touch'||chosen<0||leaveTimer)return;
 // Allow travel between a part and its label without flickering the detail.
 leaveTimer=setTimeout(()=>{leaveTimer=0;setPiece(-1);dirty=true},140)
}
const tinyNames=[
 ['麦克风','Mic','마이크'],['触控','Touch','터치'],['扬声器','Audio','스피커'],
 ['惯性','IMU','관성'],['光感','Light','조도'],['摄像头','Camera','카메라'],
 ['测距','ToF','ToF'],['环境','Climate','환경'],['双屏','LCD','LCD'],
 ['面板','Cover','패널'],['底座','Stand','받침대']
];
const guideNodes=hubLabels.map((_,id)=>{
 const b=document.createElement('button'),span=document.createElement('span');
 b.type='button';b.className='hubLabel';b.append(span);
 b.setAttribute('aria-controls','componentNote');
 b.onpointerenter=e=>{if(e.pointerType!=='touch')pickGuide(id)};
 b.onpointerleave=leaveGuide;
 b.onclick=()=>pickGuide(id);
 b.onfocus=()=>{if(b.matches(':focus-visible'))pickGuide(id)};
 b.onblur=()=>{if(b.matches('.active')&&!b.matches(':hover'))leaveGuide({})};
 b.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  e.stopPropagation();e.preventDefault();
  guideNodes[mod(id+(['ArrowRight','ArrowDown'].includes(e.key)?1:-1),targets.length)].button.focus({preventScroll:true})
 };
 guides.append(b);
 const svg=tag=>document.createElementNS(wires.namespaceURI,tag);
 const g=svg('g'),edge=svg('path'),ink=svg('path'),dot=svg('circle');
 edge.setAttribute('class','contrast');ink.setAttribute('class','leader');
 edge.setAttribute('pathLength',1);ink.setAttribute('pathLength',1);
 g.append(edge,ink,dot);wires.append(g);
 return {button:b,span,g,edge,ink,dot}
});
function lightGuide(id){
 guides.classList.toggle("readingPart",id>=0);
 guideNodes.forEach(({button,g},i)=>{
  const selected=i===id;
  g.classList.toggle('active',selected);button.classList.toggle('active',selected);
  button.setAttribute('aria-pressed',String(selected))
 });
}
function fitGuides(){
 const narrow=compact||W<1020, low=!compact&&H<=560;
 // Keep the title, main actions, control row and detail outside the drawing.
 const head=compact?$('.actions').getBoundingClientRect().bottom-hero.getBoundingClientRect().top:$('header').offsetHeight;
 const foot=$('.deckControl').offsetTop;
 const noteH=compact?Math.max(70,Math.min(94,H*.094)):low?68:Math.max(87,Math.min(139,H*.123));
 const face=clamp((compact?W*.031:W*.0098),narrow?11:12,compact?14:17);
 const top=head+face*1.8,bottom=foot-noteH-face*1.65;
 const hSpace=Math.max(100,bottom-top);
 labelSpan=Math.min(W*(compact?.985:.493),hSpace*2.06);
 hubBox.size=Math.min(labelSpan*.19,hSpace/3.44);
 hubBox.x=W*(compact?.504:.744);
 hubBox.y=clamp(H*(compact?.618:.435),top+1.80*hubBox.size,bottom-1.64*hubBox.size);
 callout.style.left=hubBox.x+'px';
 callout.style.top=Math.min(foot-noteH,hubBox.y+hubBox.size*1.64+face*2.05)+'px';
 guides.style.fontSize=face+'px';
 guides.classList.toggle('tight',labelSpan<555);
 guides.classList.toggle('small',labelSpan<365);
 guides.setAttribute('aria-label',t('Sensor Hub 部件','Sensor Hub parts','Sensor Hub 부품'));
 guideNodes.forEach(({button,span},i)=>{
  span.textContent=(labelSpan<292?tinyNames[i]:hubLabels[i][labelSpan<505?3:2])[l];
  button.setAttribute('aria-label',hubNames[i][0][l])
 });
 guideDirty=true
}
function positionGuides(){
 const {x,y,size}=hubBox,parts=hubPose(1).parts;
 const gap=parseFloat(guides.style.fontSize)*1.04;
 guideNodes.forEach(({button,edge,ink,dot},i)=>{
  const [col,row]=hubLabels[i],[layer,u,v]=targets[i];
  const [ax,ay]=toScreen(parts[layer],u,v);
  const tx=x+(col-.5)*labelSpan,ty=y+row*size;
  button.style.left=tx+'px';button.style.top=ty+'px';
  const ey=ty-gap*Math.sign(row);
  const path='M'+ax+' '+ay+' L'+tx+' '+ey;
  edge.setAttribute('d',path);ink.setAttribute('d',path);
  dot.setAttribute('cx',ax);dot.setAttribute('cy',ay);dot.setAttribute('r',clamp(size*.019,1.8,3.2))
 });
 guideDirty=false
}
function drawGuides(t){
 // The core comes to rest at .971. Reveal the whole diagram together.
 const amount=smooth(.971,1,t);
 if(!amount){
  if(!guides.hidden){guides.hidden=true;guideDirty=true}
  return
 }
 if(guides.hidden)guides.hidden=false;
 if(guideDirty)positionGuides();
 if(amount<1||guides.style.opacity!=='1')guides.style.opacity=amount;
}
