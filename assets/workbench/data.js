const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const langCodes=['zh','en','ko'], locale=new URLSearchParams(location.search).get('lang');
let l=Math.max(0,langCodes.indexOf(({cn:'zh',kr:'ko'})[locale]||locale)),hw=0,walk=0,unit=0;
const t=(zh,en,ko)=>[zh,en,ko][l];
const root=document.documentElement, motion=$('#motion'), mq=matchMedia('(prefers-reduced-motion: reduce)'),video=$('#film');
let paused=mq.matches,clock=0,fx,dirty=true,progress=0,deck=0,W,H,compact,space,atY=0;
const rand=Math.random, TAU=2*Math.PI,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,p)=>a+(b-a)*p;
const smooth=(a,b,v)=>{let z=clamp((v-a)/(b-a));return z*z*(3-2*z)};
const reader=$('#reader'),pin=$('#pin'),hero=$('#hero'),reel=$('#reel'),intro=$('.intro'),touch=$('#touch'),about=$('#about');
const arr='<svg class="arrow ur"><use href="#arr"/></svg>';
const covers=[
 ['hub','Sensor Hub','PERCEPTION','#f8c6bc','assets/workbench/hub.webp',['感知硬件','Perception','센서']],
 ['tower','ThinkCentre X Tower','HARDWARE','#bbc6f8','assets/workbench/tower.webp',['企业级 AI PC','Enterprise AI PC','기업용 AI PC']],
 ['software','AI Turbo Engine','SOFTWARE','#bbddfe','assets/workbench/meeting.webp',['首次使用引导','Onboarding','첫 사용 안내']],
 ['compute','AI Compute','ECONOMICS','#262055','',['本地 AI 回本测算','Payback calculator','투자 회수 계산기']],
 ['value','AI Value Study','RESEARCH','#f9cf92','',['AI 价值白皮书','AI value framework','AI 가치 백서']],
 ['loop','Loopstead','SIDE PROJECT','#d8e9a0','assets/workbench/back.webp',['散步小程序','Walking mini app','산책 미니 앱']],
 ['bali','Bali','OFFLINE','#edd7ee','assets/workbench/surf.webp',['工作之外','Off the clock','일 밖에서']]
];
const two=n=>String(n).padStart(2,'0'),mod=(n,m=covers.length)=>(n%m+m)%m;
