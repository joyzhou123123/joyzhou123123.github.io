const storyScopes=[
 ['联想｜软硬件产品定义与交互设计','Lenovo · Hardware, software & interaction design','레노버 · 하드웨어, 소프트웨어 및 인터랙션 설계'],
 ['联想｜产品定义至全球上市 · CES 2026','Lenovo · Definition to global launch · CES 2026','레노버 · 제품 정의 및 글로벌 출시 · CES 2026'],
 ['联想｜软件产品规划与交互原型','Lenovo · Software strategy & prototyping','레노버 · 소프트웨어 전략 및 시안'],
 ['独立开发｜企业算力选型与成本测算原型','Built independently · Sizing & cost prototypes','개인 개발 · 사양 및 비용 산정 도구'],
 ['方法研究｜企业 AI 评估工具与双语模板','Research · Evaluation tools and bilingual templates','연구 · 기업 AI 평가 도구 및 이중 언어 템플릿'],
 ['个人项目｜微信小程序 · 本地测试版','Personal project · WeChat mini app in testing','개인 프로젝트 · 위챗 미니 앱 테스트 버전']
];
const launch=$('#launch'),chapters=$$('.cueList button'),modes=$$('#turboModes button'),demos=$$('.turboDemos video');
const caseMedia=$$('#reader video');
function pauseCaseMedia(except=null){
 caseMedia.forEach(m=>{if(m!==except&&!m.paused)m.pause()})
}
function playCaseMedia(m){
 if(!reader.open||lab.open||m.closest('[hidden]'))return;
 pauseCaseMedia(m);m.play().catch(()=>{/* Manual play is available in the native controls. */})
}
caseMedia.forEach(m=>m.addEventListener('play',()=>pauseCaseMedia(m)));
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseCaseMedia()});
const watchMedia=new IntersectionObserver(entries=>{
 for(const entry of entries)if(!entry.isIntersecting&&!entry.target.paused&&document.fullscreenElement!==entry.target)entry.target.pause()
},{root:reader});
caseMedia.forEach(v=>watchMedia.observe(v));
function markChapter(){
 const current=chapters.reduce((a,b)=>Number(b.dataset.start)<=launch.currentTime?b:a,chapters[0]);
 for(const b of chapters){
  if(b===current)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')
 }
}
launch.addEventListener('timeupdate',markChapter);
chapters.forEach(b=>b.onclick=()=>{
 launch.currentTime=Number(b.dataset.start);markChapter();
 if(launch.getBoundingClientRect().top<$('.readerTop').offsetHeight-2)launch.scrollIntoView({block:'start',behavior:paused?'instant':'smooth'});
 playCaseMedia(launch)
});
$$('[data-jump]').forEach(b=>b.onclick=()=>{
 launch.scrollIntoView({block:'start',behavior:'instant'});
 chapters.find(ch=>ch.dataset.start===b.dataset.jump).click()
});
const turboCopy=[
 ['本地跑模型时，前台应用还要流畅。我会把生成速度与前台响应放在一起看，再决定哪些任务交给 CPU、GPU 或 NPU。','For local AI I look at both generation speed and foreground responsiveness before assigning work to the CPU, GPU or NPU.','로컬 AI는 생성 속도와 전면 앱의 반응성을 함께 보고 CPU, GPU, NPU에 작업을 배분합니다.'],
 ['镜头追踪讲话的人，麦克风也要跟得上。我用人换位置这个动作，把自动取景和收音放在一起验证。','When the speaker moves, framing and audio need to keep up together. One movement tests both.','화자가 움직일 때 자동 구도와 음성이 함께 따라오는지 확인합니다.'],
 ['手机轻碰是开始，文件出现在电脑上才算完成。我把配对、传输和接收结果作为同一个任务来设计。','A tap starts the handoff. The job ends when the file appears on the PC. I treat pairing, transfer and receipt as one task.','휴대폰을 태그한 뒤 파일이 PC에 도착할 때까지 연결, 전송, 수신 확인을 하나의 과정으로 설계합니다.']
];
function selectMode(n,play=false){
 modes.forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===n));demos[i].hidden=i!==n;if(i!==n)demos[i].pause()});
 $('#turboNote').textContent=turboCopy[n][l];
 if(play){demos[n].currentTime=0;if(!paused)playCaseMedia(demos[n])}
}
modes.forEach((b,i)=>b.onclick=()=>selectMode(i,true));
function prepareCase(i){
 $('#caseScope').textContent=storyScopes[i][l];
 reader.classList.toggle('filmCase',i===0);
 if(i===0){
  const language=l?'en':'cn';
  if(launch.dataset.version!==language){
   launch.dataset.version=language;launch.src=launch.dataset[language];
   launch.load()
  }else launch.currentTime=0;
  launch.muted=true;
  launch.ariaLabel=t('Sensor Hub 中文产品片','Sensor Hub product film','Sensor Hub 제품 영상 · 영어');
  $('#filmEdition').textContent=t('中文','EN','영어')+' · 01:04';
  markChapter();if(!paused&&!document.hidden)playCaseMedia(launch)
 }
 if(i===2)selectMode(0);
}
$$('[data-related]').forEach(b=>b.onclick=()=>readProject(Number(b.dataset.related)));
function updatePayback(pct,cloud,cost,fee,net){
 const raw=cloud?(fee+cost/36)/cloud:Infinity;
 const possible=raw<=1;
 const required=Math.ceil(raw*1000-1e-7)/10;
 $('#needShare').textContent=possible?required+'%':t('三年内无法回本','Over 3 years','3년 내 회수 불가');
 $('#whyShare').textContent=t('当前每月净节省 ¥'+Math.round(net)+'。','Monthly net saving is ¥'+Math.round(net)+'. ','월 순절감액은 ¥'+Math.round(net)+'입니다. ')+(possible?
  net*36>=cost?t('按当前用量，三年内可以收回设备投入。','The hardware pays for itself within three years.','3년 안에 하드웨어 비용을 회수합니다.'):t('按当前用量，三年内无法收回设备投入。','The current workload falls short.','현재 사용량으로는 3년 내 회수가 어렵습니다.'):
  t('即便所有任务都在本地处理，三年节省的云费也不够覆盖设备和维护。','Even moving all tasks on-device would not cover hardware and upkeep in three years.','모든 일을 로컬로 옮겨도 3년간 장비 및 유지비를 충당하지 못합니다.'));
 $$('[data-share]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.share===pct)))
}
$$('[data-share]').forEach(b=>b.onclick=()=>{$('#share').value=b.dataset.share;estimate()});
