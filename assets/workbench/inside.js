// The annotated shot changes angle after 2.72s. Pin parts to the
// unlabelled frame only. The rest of the render stays freely scrubbable.
const lab=$('#inside'),film=$('#exploded'),pins=$('#probes'),seek=$('#scrub'),playFilm=$('#runFilm');
const parts=[
 [['ToF · 距离感知','ToF · DISTANCE','ToF · 거리 감지'],
 ['我刚坐下，电脑怎么知道？','How does it know I’m here?','자리에 앉은 걸 어떻게 알까요?'],
 ['ToF 传感器测量人与设备的距离。我把走近和离开设计成两种输入，先让设备判断桌前有没有人。','The time-of-flight sensor measures distance. I used arrival and departure as inputs so the PC can tell when someone is at the desk.','ToF 센서가 사람과 기기 사이의 거리를 잽니다. 다가오고 멀어지는 움직임을 입력으로 삼아 자리에 사람이 있는지 판단하도록 했습니다.'],
 ['桌前无人','Desk empty','자리 비움'],['检测到有人','Someone is here','사용자 감지'],['模拟走近','Approach','다가가기'],['模拟离开','Leave','떠나기']],
 [['Camera · 手势识别','CAMERA · GESTURE','CAMERA · 손동작'],
 ['不用碰设备，如何确认静音？','Where’s mute when you need it?','회의 중 음소거를 더 빠르게 하려면?'],
 ['开会时想临时静音，我不想先找鼠标，再找会议窗口。产品片里用长按静音。我还做了一版隔空手势原型，模拟摄像头识别动作后，软件怎样切换麦克风状态。','The film shows a long press. This prototype explores a gesture instead. The camera picks up the movement and the software toggles the microphone, even when the call window is out of sight.','회의 중 마우스와 통화 창을 찾지 않아도 되도록 음소거를 손동작에 연결했습니다. 카메라가 동작을 감지하면 소프트웨어가 마이크 상태를 바꿉니다.'],
 ['麦克风已开启','Mic on','마이크 켜짐'],['麦克风已静音','Muted','음소거됨'],['模拟手势','Try gesture','동작 시도'],['再次模拟','Repeat','다시 시도']],
 [['LCD · 状态反馈','LCD · DEVICE FEEDBACK','LCD · 상태 표시'],
 ['刚才那一下，静音了吗？','Did that work?','방금 음소거됐나요?'],
 ['手势没有按键的触感。我想让人一抬眼就能确认结果。试试切换静音，看这块小屏怎么回应。','A gesture has no physical click. I wanted confirmation you could see at a glance. Toggle mute to try one possible response on the display.','손동작에는 버튼을 누르는 감촉이 없습니다. 화면만 봐도 결과를 알 수 있도록 작은 디스플레이에 상태를 표시하는 방식을 제안합니다.'],
 ['正在收音','Live','마이크 켜짐'],['已静音','Muted','음소거됨'],['切换静音','Mute','음소거'],['取消静音','Unmute','음소거 해제']]
];
let labReturn=null,partIndex=0,present=false,silenced=false,lockFrame=-1,filmRAF=0;
function reactSensor(){
 const active=partIndex===0?present:silenced, data=parts[partIndex];
 $('#signal').textContent=data[3+Number(active)][l];
 $('#trySignal').textContent=data[5+Number(active)][l];
 $('.face').className='face '+(partIndex===0?(active?'awake':'asleep'):active?'silent':'awake');
}
function choosePart(n){
 partIndex=n;
 $$('#inside [data-part]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.part===n)));
 const data=parts[n];
 for(const [k,id] of ['labLabel','labQuestion','labAnswer'].entries())$('#'+id).textContent=data[k][l];
 reactSensor()
}
function paintFilm(){
 const frame=Math.min(233,Math.floor(film.currentTime*25+.001));
 seek.value=frame;
 $('#counter').textContent=(frame/25).toFixed(2)+' / 9.36';
 seek.style.setProperty('--at',frame/233*100+'%');
 pins.hidden=!(film.paused&&frame>=65&&frame<=67);
 for(const b of $$('.cue button')){
  const step=frame<65?0:frame<71?66:frame<150?107:150;
  b.setAttribute('aria-pressed',+b.dataset.cue===step);
 }
 const pausedNow=film.paused;
 playFilm.ariaLabel=pausedNow?t('播放','Play','재생'):t('暂停','Pause','일시 정지');
 playFilm.querySelector('path').setAttribute('d',pausedNow?'M5 2L18 10L5 18Z':'M4 3H8V17H4ZM12 3H16V17H12Z')
}
function pauseAt(n){
 lockFrame=-1;film.pause();film.currentTime=(n+.12)/25;paintFilm()
}
function monitorFilm(){
 cancelAnimationFrame(filmRAF);
 if(!lab.open)return;
 if(lockFrame>=0&&film.currentTime>=lockFrame/25){pauseAt(lockFrame);return}
 paintFilm();
 if(!film.paused)filmRAF=requestAnimationFrame(monitorFilm)
}
function resumeFilm(start,stop=-1){
 lockFrame=stop;
 if(start>=0)film.currentTime=start/25;
 film.play().then(monitorFilm).catch(()=>{if(lab.open&&lockFrame>=0)pauseAt(lockFrame)})
}
function toggleFilm(){
 if(film.paused)resumeFilm(film.ended||film.currentTime>9.25?0:-1);
 else{film.pause();lockFrame=-1;paintFilm()}
}
function openLab(button){
 if(lab.open)return;
 releaseGrip();pauseCaseMedia();
 mouse=[-10,0];trail=[];wakeEyes=gazeX=gazeY=0;see=0;dirty=true;
 labReturn=button;silenced=present=false;choosePart(0);
 $('#shutLab').ariaLabel=t('返回','Back','돌아가기');
 root.classList.add('inLab');lab.showModal();lab.scrollTop=0;
 fx?.setPaused(true);video.pause();
 if(!paused){
  lab.animate([{opacity:0,transform:'translate3d(3%,1%,0) scale(.94)'},{opacity:1,transform:'none'}],{duration:410,easing:'cubic-bezier(.16,.76,.2,1)'});
  resumeFilm(0,66)
 }else pauseAt(66);
 paintFilm()
}
function closeLab(){
 if(!lab.open)return;
 cancelAnimationFrame(filmRAF);lockFrame=-1;film.pause();
 lab.close();root.classList.remove('inLab');fx?.setPaused(paused||reader.open);dirty=true;
 if(labReturn?.isConnected&&document.activeElement!==labReturn)labReturn.focus({preventScroll:true});
}
$('#trySignal').onclick=()=>{if(!partIndex)present=!present;else silenced=!silenced;reactSensor()};
film.onseeked=film.onpause=film.onended=paintFilm;
film.onplay=monitorFilm;
film.onclick=playFilm.onclick=toggleFilm;
seek.oninput=()=>pauseAt(+seek.value);
$$('[data-cue]').forEach(b=>b.onclick=()=>{
 const f=+b.dataset.cue;
 if(!f)resumeFilm(0,66);else if(f===150)resumeFilm(150);else pauseAt(f)
});
$$('#inside [data-part]').forEach(b=>b.onclick=()=>{pauseAt(66);choosePart(+b.dataset.part)});
$('#shutLab').onclick=closeLab;
lab.oncancel=e=>{e.preventDefault();closeLab()};
lab.onclick=e=>{if(e.target===lab){const a=lab.getBoundingClientRect();if(e.clientX<a.left||e.clientY<a.top||e.clientX>a.right||e.clientY>a.bottom)closeLab()}};
lab.onkeydown=e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.target===seek)return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();pauseAt(clamp(+seek.value+(e.key==='ArrowLeft'?-1:1),0,233))}
};
$('#insideFilm').onclick=()=>{closeLab();readProject(2,labReturn)};
$('#insideLink').onclick=e=>openLab(e.currentTarget);
