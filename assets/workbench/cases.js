const steps=[
 ['认识 AI Turbo Engine','Welcome','시작하기'],['会议取景与音频','Meeting setup','화상 회의와 음향'],['语音与 AI','Voice and AI','음성 및 AI'],['手势与快捷操作','Gesture shortcuts','제스처와 바로 가기'],['DeskView','DeskView','DeskView'],['环境关怀与防护','Care and protection','환경 관리와 보호'],['算力调度','Compute resources','컴퓨팅 자원'],['回看或进入应用','Review or finish','다시 보기 또는 완료']
];
const ranges=$$('.ranges input');
function estimate(){
 const [pct,cloud,cost,fee]=ranges.map(el=>+el.value),net=cloud*pct/100-fee,all=cloud*36,mixed=cost+(cloud-net)*36,save=Math.round(all-mixed),m=net>0?Math.ceil(cost/net):Infinity;
 const money=x=>'¥'+Math.round(x).toLocaleString('en-US');
 updatePayback(pct,cloud,cost,fee,net);
 ranges.forEach((el,i)=>{let value=i===0?el.value+'%':money(+el.value);el.previousElementSibling.textContent=value;el.style.setProperty('--filled',((el.value-el.min)/(el.max-el.min)*100)+'%');el.setAttribute('aria-valuetext',value)});
 $('#answer').innerHTML=m===Infinity?t('无法回本','No payback','회수 불가'):m.toLocaleString('en-US')+' <em>'+t('个月','mo','개월')+'</em>';
 const dial=$('#monthsSample');
 dial.textContent=Number.isFinite(m)?m.toLocaleString('en-US'):'∞';
 dial.style.fontSize=(dial.textContent.length>3?16:dial.textContent.length===3?23:29)+'cqw';
 $('#dialCaption').textContent=Number.isFinite(m)?t('个月回本','MO. TO PAYBACK','개월 후 회수'):t('无法回本','NO PAYBACK','회수 불가');
 $('.payDial').style.setProperty('--fraction',Number.isFinite(m)?Math.min(.999,m/36):0);
 $('#answer').classList.toggle('wide',m>999);
 $('#delta').textContent=save<0?t('三年多支出','Extra cost in 3 years','3년 추가 비용'):t('三年净节省','Net savings in 3 years','3년 순절감액');$('#savings').textContent=money(Math.abs(save));
 $('#bill1').textContent=money(all);$('#bill2').textContent=money(mixed);
 $('#barCloud').style.width=all/Math.max(all,mixed)*100+'%';$('#barMixed').style.width=mixed/Math.max(all,mixed)*100+'%';
}
ranges.forEach(e=>e.oninput=estimate);$('#reset').onclick=()=>{ranges.forEach(e=>e.value=e.defaultValue);estimate()};
function review(){
 const include=$('#reviews').checked,count=+$('#quality').value,total=include?850:550;
 const unitCost=total/count,price='¥'+unitCost.toFixed(2),parity=total/10;
 $('#feeRow td:last-child').textContent=include?'¥300':t('未计入','Excluded','미포함');
 $('#accepted').textContent=$('#taskSample').textContent=price;
 $('#acceptedCount').textContent=$('#qualityRead').textContent=count;
 $('#taskCaption').textContent=t('每份合格结果的成本','COST PER ACCEPTED TASK','통과 건당 비용');
 $('.paperStudy').style.setProperty('--ratio',Math.min(unitCost/10,1.4));
 const pct=Math.round(Math.abs(unitCost/10-1)*100);
 const result=count===parity?t('与原流程持平','equal to the baseline','기존과 동일'):
   count<parity?t('比原流程贵约 '+pct+'%','about '+pct+'% above baseline','기존보다 약 '+pct+'% 비쌉니다'):
    t('比原流程便宜约 '+pct+'%','about '+pct+'% below baseline','기존보다 약 '+pct+'% 저렴합니다');
 $('#reviewText').textContent=t('总成本 ¥'+total+'，通过 '+count+' 份。每份合格结果 '+price+'，'+result+'。','¥'+total+' for '+count+' accepted outputs. Each costs '+price+', '+result+'.','총 ¥'+total+'에 '+count+'건을 통과했습니다. 건당 '+price+', '+result+'.');
 $('#threshold').textContent=t('按总成本 ¥'+total+' 计算，通过 '+parity+' 份恰好持平。从第 '+(parity+1)+' 份起，AI 方案每份才更便宜。','At ¥'+total+', '+parity+' accepted outputs break even. Output '+(parity+1)+' makes the AI workflow cheaper.','총비용 ¥'+total+' 기준으로 '+parity+'건에서 비용이 같고 '+(parity+1)+'건부터 AI가 더 저렴합니다.')
}
$('#quality').oninput=review;
$('#reviews').onchange=review;
const photos=[$('#hwPhoto').src,new URL('assets/workbench/io.webp',document.baseURI).href,new URL('assets/workbench/flow.webp',document.baseURI).href];
const captions=[
 ['机箱放在桌下，侧面可能挨着桌腿或另一台机器。我把侧面的空间限制，作为风道设计的起点。','A desk leg or a second tower can block the sides. That constraint became the starting point for airflow design.','책상 다리나 옆 기기가 측면을 막을 수 있어 이 제약을 공기 흐름 설계의 출발점으로 삼았습니다.'],
 ['把常用接口放在机箱顶部。人坐着就能看到插口，接硬盘时不用弯腰去摸机箱背面。','Frequently used ports sit on top. From a chair you can see where to plug in a drive without reaching behind the tower.','자주 쓰는 단자를 위에 배치했습니다. 의자에 앉은 채로도 뒷면을 더듬지 않고 드라이브를 연결할 수 있습니다.'],
 ['顶部进风，底部出风，侧面不用留进风孔。防尘网也放在伸手够得到的地方，拆洗不用工具。','Air enters at the top and exits at the base, keeping the sides clear. The dust filter is within reach and comes off without tools.','상단 흡기와 하단 배기로 옆면 통풍구를 없앴습니다. 손이 닿는 곳에 있는 먼지 필터는 공구 없이 분리할 수 있습니다.']
];
function setHW(n){hw=n;$$('#hwBtns button').forEach((b,i)=>b.setAttribute('aria-pressed',i===n));const img=$('#hwPhoto');if(img.src!==photos[n])img.src=photos[n];img.alt='ThinkCentre X Tower · '+$$('#hwBtns button')[n].innerText;$('#hwText').textContent=captions[n][l]}
$$('#hwBtns button').forEach((b,i)=>b.onclick=()=>setHW(i));
function setWalk(n){walk=n;$$('#walkBtns button').forEach((b,i)=>{b.setAttribute('aria-pressed',i===n);$$('.phones img')[i].classList.toggle('selected',i===n)})}
$$('#walkBtns button').forEach((b,i)=>b.onclick=()=>setWalk(i));setWalk(0);
function videoLabel(){$('#replayLabel').textContent=video.paused?t('播放 4 秒原型','Play 4s demo','4초 시연 재생'):t('暂停演示','Pause demo','시연 일시정지')}
video.onpause=videoLabel;video.onplay=videoLabel;video.onended=videoLabel;
$('#replay').onclick=()=>{if(video.paused){video.scrollIntoView({block:'nearest'});if(video.ended)video.currentTime=0;video.play().catch(()=>{video.controls=true})}else video.pause()};
function tourLabel(){const hide=$('#tourlist').hidden;$('#tour').textContent=hide?t('展开引导流程','View the eight steps','8단계 보기'):t('收起引导流程','Hide steps','접기');$('#tour').setAttribute('aria-expanded',!hide)}
$('#tour').setAttribute('aria-controls','tourlist');$('#tour').onclick=()=>{$('#tourlist').hidden=!$('#tourlist').hidden;tourLabel();if(!$('#tourlist').hidden)$('#tourlist').scrollIntoView({block:'nearest'})};
function uiMotion(){motion.ariaLabel=motion.title=paused?t('播放背景动效','Play animation','배경 재생'):t('暂停背景动效','Pause animation','배경 일시정지');motion.setAttribute('aria-pressed',paused);root.classList.toggle('still',paused)}
