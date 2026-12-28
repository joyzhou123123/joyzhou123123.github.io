// A projected moving grid. Geometry handles the swells and small normal variations
// break up the sky reflection. The grid gets finer with distance on the screen.
let backupSea;
const swellView=(()=>{
 let art,bindSurface,gl=ocean.getContext('webgl',{alpha:true,antialias:true,depth:true,premultipliedAlpha:true}),program,loc={},count=0,ready=false;
 const vertex=`
 precision highp float;
 uniform float tm,aspect,power,peak,tailX,ratio,horizon,drift,optic;
 attribute vec2 uv;
 varying vec3 position,normal;
 varying float crestLight,waveFace,peel;
 uniform vec3 tail,nose;
 vec2 slope=vec2(0.);
 float elevation=0.;
 vec2 displacement=vec2(0.);
 float curl=0.;
 void roll(vec2 p,vec2 dir,float size,float lengthW,float offset,float chop){
  float k=6.2831853/lengthW;
  float phase=k*dot(p,dir)+sqrt(8.7*k)*tm+offset;
  vec2 s=vec2(sin(phase),cos(phase));
  elevation+=size*s.x;
  displacement+=dir*(size*chop*s.y);
  slope+=dir*(k*size*s.y);
  curl+=k*size*chop*s.x;
 }
 void main(){
  float z=1.0/mix(.775,.008,uv.y);
  float x=(uv.x-.5)*z*(aspect/1.48)*1.19-optic*z*(aspect/1.48);
  vec2 p=vec2(x,z);
  p.x+=drift;
  ${surfaceGLSL}
  p.x-=drift;
  float rx=(x-tail.x)/(nose.x-tail.x);
  float d=z-peak+(x-tail.x)*.235;
  float taper=(.36+.64*smoothstep(-2.74,-.10,rx))*(1.-.36*smoothstep(.11,2.85,rx));
  float ramp=d<0.?.68:.23;
  float a=power*taper*exp(-ramp*d*d);
  float aerate=(1.-smoothstep(-.21,.12,rx))*smoothstep(-2.75,-.64,rx)*smoothstep(-2.34,-.06,d);
  float incoming=smoothstep(-2.4,.0,d);
  float fine=.021*sin(6.*x+7.2*tm+14.*d)+.011*sin(25.*x+9.*tm+8.*d);
  float rough=.095*sin(14.*x+5.*z+tm*6.)+.045*sin(32.*x+25.*z-7.*tm)+.07*sin(6.*x-11.*z+4.*tm);
  waveFace=d;peel=rx;
  float lift=.077*sin(1.63*x+tm*2.)+.022*sin(4.6*x+tm*6.);
  elevation=(.72-.36*smoothstep(.22,1.15,a))*elevation+a+(rough*.62+.022*sin(33.*x-6.*tm))*aerate+incoming*(lift+fine);
  elevation+=.055*sin(2.4*d+.59*x+tm)*exp(-2.*(d+2.85)*(d+2.85));
  slope=slope*(1.-.60*smoothstep(.15,.98,a))-2.*ramp*d*a*vec2(.235,1.);
  slope+=incoming*vec2(.21*cos(x*6.+tm*4.),.21*cos(7.2*tm+14.*d));
  float fall=smoothstep(-.44,-.075,d)*(1.-smoothstep(.0,.36,d));
  position=vec3(x+displacement.x*.34,elevation,z+displacement.y*.33-.37*fall*smoothstep(.69,1.65,a));
  vec2 path=nose.xz-tail.xz;
  float along=clamp(dot(position.xz-tail.xz,path)/dot(path,path),0.,1.);
  float beam=length(position.xz-mix(tail.xz,nose.xz,along));
  float damp=1.-smoothstep(.102,.186,beam/length(path));
  vec2 radial=position.xz-tail.xz-along*path;
  float keel=mix(tail.y,nose.y,along)+.014-.036*along+.76*dot(radial,normalize(vec2(-path.y,path.x)));
  position.y=mix(position.y,keel,damp*(1.-smoothstep(.94,1.,along)));
  elevation=position.y;
  normal=vec3(-slope.x,1.-.40*curl,-slope.y);
  crestLight=elevation+curl*.23;
  gl_Position=vec4(2.96*position.x/aspect+2.*optic*position.z,-position.z+ratio*((2.-2.*horizon)*position.z+2.96*(elevation-1.)),position.z-2.,position.z);
 }
 `;
 const fragment=`
 precision highp float;
 varying vec3 position,normal;
 varying float crestLight,waveFace,peel;
 uniform vec3 tail,nose;
 uniform float tm,aspect,drift,speed;
 uniform float boardL;
 uniform sampler2D ripples;
 vec2 grain(vec2 p){return texture2D(ripples,p).rg*2.-1.;}
 void main(){
  vec3 eye=vec3(0.,1.,0.)-position;
  float z=position.z;
  vec2 p=position.xz+vec2(drift,0.);
  float t=tm*.026;
  vec2 n1=grain(p*vec2(.122,.18)+vec2(.13*t,t));
  vec2 n2=grain(p*vec2(.23,.34)+vec2(-.91*t,1.31*t)+.012*n1);
  vec2 n3=grain(vec2(p.x-.3*p.y,p.y)*vec2(.57,.98)+vec2(.44*t,1.85*t)+.017*n2);
  vec2 n4=grain(p*vec2(1.84,2.12)+vec2(-t,3.*t)+.01*n3);
  vec2 chop=n1*.158+n2*.11+n3*.097+n4*.073;
  vec3 N=normalize(normal+vec3(chop.x,0.,chop.y));
  vec3 view=normalize(eye);
  vec3 R=reflect(-view,N);

  float face=clamp(dot(view,N),0.,1.);
  float fresnel=.15+.77*pow(1.-face,3.0);
  float rim=smoothstep(-.14,.36,crestLight);
  vec3 under=mix(vec3(.045,.378,.60),vec3(.20,.755,.79),rim);
  under+=vec3(.08,.105,.15)*clamp(.48+.6*N.x+.54*N.z,0.,1.);
  vec3 sky=mix(vec3(1.,.888,.837),vec3(.53,.656,.956),smoothstep(.0,.65,R.y));
  sky=mix(vec3(.237,.51,.746),sky,smoothstep(-.28,.045,R.y));
  sky+=vec3(.085,.05,.045)*smoothstep(.56,.85,R.y);
  vec3 col=mix(under,sky,fresnel);
  vec3 sun=normalize(vec3(mix(-.19,.12,smoothstep(2.3,2.55,aspect)),.17,1.));
  float highlight=max(dot(R,sun),0.);

  col+=vec3(.30,.188,.138)*pow(highlight,11.);
  col+=vec3(1.,.87,.69)*(.63*pow(highlight,185.)+1.18*pow(highlight,1090.));
  col+=vec3(.08,.11,.12)*smoothstep(.65,.99,face);
  col=mix(col,vec3(.87,.855,.924),.14+.69*smoothstep(4.,55.,z));
  col=mix(col,vec3(1.,.906,.875),smoothstep(37.,118.,z)*.49);
  // The shadow and foam are in world space. Ripples break up the reflected rails.
  vec2 delta=position.xz-tail.xz;
  vec2 water=delta+vec2(.043,.056)*(n1+n2);
  float shade=exp(-dot(water,water)*1.5);
  float foot=length(water*vec2(1.,1.16));
  float refl=exp(-2.8*abs(delta.x+.24*delta.y+.37*N.x)-1.19*abs(delta.y+.4))*smoothstep(.02,.28,-delta.y);
  col*=1.-.24*shade-.32*refl;
  float ring=.31*boardL/4.+.18*speed;
  float froth=1.-smoothstep(.025,.175,abs(foot-ring+.061*n2.x+.047*n3.y));
  float stream=-water.x;
  float track=abs(water.y+.24*water.x);
  float line=abs(track-.28-.21*stream-.06*n1.x);
  float wake=(.36+.64*speed)*smoothstep(-.4,.14,stream)*(1.-smoothstep(.4,4.4,stream));
  float foam=clamp(.72+.39*n1.x+.29*n2.x+.51*n3.x+.69*n4.x,0.,1.);
  float lather=.83*froth+wake*((1.-smoothstep(.048,.32,line))*1.42+.5*(1.-smoothstep(.1,.91,track)));
  col=mix(col,vec3(.934,.999,1.),clamp(lather*foam,0.,.94));
  vec2 course=nose.xz-tail.xz;
  float sAlong=clamp(dot(delta,course)/dot(course,course),0.,1.);
  float width=length(delta-course*sAlong);
  float rail=.124*boardL*pow(.01+sin(3.141592*sAlong),.55);
  float slip=1.-smoothstep(.024,.245,abs(width-rail+.085*n2.y+.074*n1.x));
  float contact=(1.-smoothstep(.53,.97,sAlong))*slip;
  float crestMask=1.-smoothstep(.075,.55,abs(waveFace+.115+.21*n1.x+.135*n3.y));
  float edgeFalloff=1.-smoothstep(-.36,.57,peel);
  float whitecap=smoothstep(-2.32,-.73,peel)*edgeFalloff*crestMask*(.87+.5*speed);
  float broken=.50+.38*n1.y+.44*n2.x+.53*n3.y+.58*n4.x;
  float shadow=exp(-2.9*width*width)*(1.-smoothstep(.68,1.,sAlong));
  col*=1.-.32*shadow;
  col=mix(col,vec3(.97,1.,1.),clamp((whitecap+contact*1.62)*(.34+.81*broken),0.,.94));
  float wisps=n1.x*.14+n2.x*.105+n3.x*.07+n4.x*.044;
  float whitewall=smoothstep(-2.92,-1.86,peel)*(1.-smoothstep(-.42,-.018,peel-.105*waveFace+wisps))*smoothstep(-2.51,-1.53,waveFace+1.43*wisps);
  float streak=(.54+.16*n3.x+.18*n4.y+.12*n2.x);
  float depth=smoothstep(-.10,1.9,crestLight);
  float solid=smoothstep(.0,.45,crestLight)*smoothstep(-2.8,-1.5,waveFace)*(1.-smoothstep(-.05,.31,waveFace));
  float slopeTraces=grain(vec2(p.x*.22+sin(waveFace*1.5)*.023,waveFace*.022+tm*.014)).x;
  vec3 oceanBlue=mix(vec3(.038,.205,.43),vec3(.057,.69,.72),depth);
  oceanBlue+=vec3(.027,.046,.049)*slopeTraces;
  oceanBlue+=vec3(.045,.086,.111)*(streak+.35*sin(peel*10.+tm));
  col=mix(col,oceanBlue,.57*solid*(1.-clamp(lather+contact,0.,1.)));
  float tip=exp(-21.*pow(abs(waveFace+wisps*.52),2.));
  float ribbons=pow(abs(n1.y+.5*n2.y+.32*n3.y),2.);
  float bead=smoothstep(-1.9,-1.,peel)*(1.-smoothstep(.19,1.82,peel));
  float bubble=tip*bead*(.62+.37*ribbons);
  float brine=whitewall+whitecap*.82+bubble;
  float railJet=smoothstep(-1.,-.26,peel)*(1.-smoothstep(.10,.51,peel))*smoothstep(-1.86,-.87,waveFace+wisps);
  brine+=railJet*(.16+.47*ribbons);
  float fleck=smoothstep(.83,1.54,ribbons+.18*wisps)*solid;
  col+=vec3(.13,.17,.18)*fleck*(1.-smoothstep(.8,2.,peel));
  col=mix(col,mix(vec3(.69,.832,.933),vec3(.99,1.,.997),clamp(broken+.19,0.,1.)),smoothstep(.06,.78,brine));
  // Backwash, bubbles and the rail shadow follow the position on the wall.
  vec2 uvFoam=vec2(p.x*.145, waveFace*.21+tm*.15);
  vec2 frothRGB=grain(uvFoam+chop*.023);
  float dd=grain(uvFoam*3.7+frothRGB*.02).x;
  float moire=mix(frothRGB.y,dd,.42);
  col+=vec3(.087,.052,.028)*moire*clamp(brine,0.,1.);
  col=mix(col,vec3(.87,.96,1.),.30*smoothstep(.062,.55,brine)*smoothstep(-.43,.66,moire));
  float below=1.-smoothstep(.02,.42,width);
  col*=1.-.22*below;
  float slant=dot(normalize(vec2(-course.y,course.x)),delta);
  float foamEdge=(1.-smoothstep(.015,.18,abs(slant+.101*boardL+.05*n4.y)))*(1.-smoothstep(.09,.94,sAlong))*smoothstep(-1.,.0,delta.x);
  col=mix(col,vec3(.94,.998,1.),foamEdge*clamp(.43+broken,.05,.99));
  float alpha=1.-smoothstep(54.,118.,z);
  gl_FragColor=vec4(col*alpha,alpha);
 }
 `;
 function init(){
  if(!gl)return;
  const g=gl;
  program=g.createProgram();
  for(const [kind,src] of [[g.VERTEX_SHADER,vertex],[g.FRAGMENT_SHADER,fragment]]){
   const shader=g.createShader(kind);g.shaderSource(shader,src);g.compileShader(shader);
   if(!g.getShaderParameter(shader,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(shader));
   g.attachShader(program,shader)
  }
  g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));
  g.useProgram(program);
  for(const name of ['optic','tm','power','aspect','tailX','peak','drift','ratio','horizon','tail','nose','boardL','speed'])loc[name]=g.getUniformLocation(program,name);
  const cols=innerWidth<720?164:266,rows=236,uv=[],tri=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   uv.push(i/cols,j/rows);
   const a=j*(cols+1)+i,b=a+cols+1;
   if(i<cols&&j<rows)tri.push(a,b,a+1,b,b+1,a+1)
  }
  const vb=g.createBuffer(),ib=g.createBuffer();
  g.bindBuffer(g.ARRAY_BUFFER,vb);g.bufferData(g.ARRAY_BUFFER,new Float32Array(uv),g.STATIC_DRAW);
  const ptr=g.getAttribLocation(program,'uv');g.enableVertexAttribArray(ptr);g.vertexAttribPointer(ptr,2,g.FLOAT,false,0,0);
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib);g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint16Array(tri),g.STATIC_DRAW);count=tri.length;
  const tex=g.createTexture(),side=128,texture=new Uint8Array(side*side*4);
  let seed=16031;
  for(let i=0;i<texture.length;i++){seed=(Math.imul(1664525,seed)+1013904223)>>>0;texture[i]=seed>>>24}
  g.bindTexture(g.TEXTURE_2D,tex);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,side,side,0,g.RGBA,g.UNSIGNED_BYTE,texture);
  g.generateMipmap(g.TEXTURE_2D);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
  g.enable(g.DEPTH_TEST);g.clearColor(0,0,0,0);
  bindSurface=()=>{
   g.useProgram(program);g.bindBuffer(g.ARRAY_BUFFER,vb);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib);
   g.enableVertexAttribArray(ptr);g.vertexAttribPointer(ptr,2,g.FLOAT,false,0,0);
   g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,tex)
  };
  art=makeBoard(g);ready=true
 }
 function resize(){
  sizeRide();
  const ratio=Math.min(1.45,devicePixelRatio||1,1960/ocean.clientWidth);
  const w=Math.round(ocean.clientWidth*ratio),h=Math.round(ocean.clientHeight*ratio);
  if(ocean.width!==w||ocean.height!==h){ocean.width=w;ocean.height=h}
  const v=smooth(2.3,2.55,ride.aspect);
  about.style.setProperty('--sun-x',(ocean.clientWidth*.5+lerp(-.19,.12,v)*1.48*viewHeight)+'px');
  about.style.setProperty('--sun-y',viewHeight*.946+'px');
  gl?.viewport(0,0,w,h)
 }
 const render=(r,dt)=>{
  if(!ready){
   backupSea=backupSea||softwareSea();backupSea.soft.hidden=false;board.classList.add('cpu');


   backupSea.render(r.tm);return
  }
  if(backupSea){backupSea.deck.hidden=true;backupSea.soft.hidden=true;board.classList.remove('cpu')}
  bindSurface();
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  for(let name of ['optic','tm','power','aspect','tailX','peak','drift','ratio','horizon','speed'])gl.uniform1f(loc[name],r[name]);
  gl.uniform3fv(loc.tail,r.tail);gl.uniform3fv(loc.nose,r.nose);gl.uniform1f(loc.boardL,r.length);
  gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
  art.draw(r);art.spray(r,dt)
 };
 try{init()}catch(e){console.warn(e)}
 ocean.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false});
 ocean.addEventListener('webglcontextrestored',()=>{init();resize();dirty=true});
 return {resize,render}
})();
function stepOcean(dt){
 const r=updateRide(dt);
 about.style.setProperty('--sun-y',viewHeight*(1.176-r.horizon)+'px');
 swellView.render(r,dt);
 return .45*r.speed
}
// Reduced-resolution software surface for machines without hardware acceleration.
function softwareSea(){
 const soft=document.createElement('canvas'),c=soft.getContext('2d');
 soft.setAttribute('aria-hidden','true');soft.className='seaLite';ocean.after(soft);
 let last=-1,frame,prevCharge=-1;
 const deck=document.createElement('canvas'),pen=deck.getContext('2d');
 deck.setAttribute('aria-hidden','true');deck.className='backupDeck';soft.after(deck);
 function drawDeck(r){
  deck.hidden=false;
  if(deck.width!==oceanWidth||deck.height!==oceanHeight){deck.width=oceanWidth;deck.height=oceanHeight}
  pen.clearRect(0,0,oceanWidth,oceanHeight);
  const point=(u,v=0)=>toPixel(deckAt(r,u,v,.014+.026*u**5),r);
  const poly=(from,to,fill)=>{
   pen.beginPath();
   for(const side of [1,-1])for(let i=0;i<=45;i++){
    const u=lerp(from,to,side>0?i/45:1-i/45);
    const width=.104*Math.sin(Math.PI*u)**.57;
    pen.lineTo(...point(u,width*side))
   }
   pen.closePath();pen.fillStyle=fill;pen.fill()
  };
  pen.shadowBlur=9;pen.shadowOffsetY=6;pen.shadowColor='#00235274';poly(0,1,'#fffbef');
  pen.shadowColor='transparent';poly(.015,.239,'#1e5261');
  pen.beginPath();pen.moveTo(...point(.22));pen.lineTo(...point(.99));pen.strokeStyle='#ba985e';pen.stroke();
  const at=point(.845),size=.031*Math.hypot(r.tip[0]-r.pivot[0],r.tip[1]-r.pivot[1]);
  pen.save();pen.translate(...at);pen.rotate(1.57+Math.atan2(r.tip[1]-r.pivot[1],r.tip[0]-r.pivot[0]));ciHex(pen,0,0,size*2.8);pen.restore();
  pen.fillStyle='#f4ffff';
  for(let i=1;i<=380;i++){
   const u=(i*.37493)%1,b=(i*.2124)%1,q=(r.time*.83+i*.63453)%1;
   const pos=point(u*.93,(i%4?-.11:.11)*Math.sin(Math.PI*u)**.47);
   const wind=.56*r.pose.B*(.5+r.speed);
   pen.globalAlpha=(1-q)*.89;
   pen.beginPath();pen.arc(pos[0]-q*(40+130*b)*wind,pos[1]-4*q*(1-q)*wind*(b*63+8),.3+2.6*b*wind,0,TAU);pen.fill()
  }
  pen.globalAlpha=1
 }
 function render(t){
  const amp=ride.power;
  drawDeck(ride);
  const aspect=ride.aspect;
  const h=142,w=Math.min(696,Math.round(h*aspect)),px=x=>Math.max(0,Math.min(1,x));
  if(soft.width!==w||!frame){soft.width=w;soft.height=h;frame=c.createImageData(w,h)}
  else if(t>=last&&t-last<.026&&amp===prevCharge)return;
  last=t;prevCharge=amp;
  const values=frame.data;values.fill(0);
  const sun=lerp(-.19,.12,smooth(2.3,2.55,aspect));
  for(let i=0;i<w;i++){
   const u=(i/w-.5-ride.optic)*aspect/1.48;
   let bottom=h-1;
   for(let j=0;j<172&&bottom>0;j++){
    const z=1/(.72-.00415*j),x=u*z;
    const X=x+ride.drift;
    const a=1.72*z+.424*X+3.93*t+.1,b=2.009*z+.98*X+4.41*t+2.3,d=2.67*z+2.48*X+5.64*t+3.01;
    const waveD=z-ride.peak+(x-ride.tailX)*.235;
    const peak=sectionAt(x,z,ride);
    const y=.056*Math.sin(a)+.044*Math.sin(b)+.023*Math.sin(d)+peak;
    const top=Math.floor(h*(ride.horizon+1.48*(1-y)/z));
    if(top>bottom)continue;
    const noise=.14*Math.sin(28*x-17*z+13*t)+.105*Math.sin(61*z+14*x+21*t)+.069*Math.sin(132*x+77*z+22*t);
    const slope=.181*Math.cos(a)+.164*Math.cos(b)+.197*Math.cos(d)-1.36*waveD*peak+noise;
    const glow=px(.44-1.26*slope-.92/z),bright=px(.6+y*1.98);
    const fade=px(.86-4.6/z),flash=px(1-5*Math.abs(u-sun+.53*noise))*px(1.-3.6*Math.abs(.18-1/z+1.5*slope));
    const r=lerp(40+158*glow+bright*27+flash*210,243,fade),g=lerp(115+70*glow+66*bright+flash*151,227,fade),b2=lerp(181+30*glow+bright*31+flash*116,232,fade);
    const peel=(x-ride.tailX)/ride.span;
    const white=smooth(-2.46,-1.51,peel)*(1-smooth(-.41,.09,peel-.1*waveD+noise*.21))*smooth(-2.43,-1.46,waveD+.31*noise);
    for(;bottom>=top&&bottom>=0;bottom--){const k=4*(bottom*w+i);values[k]=lerp(r,224+43*noise,white);values[k+1]=lerp(g,238+32*noise,white);values[k+2]=lerp(b2,246+18*noise,white);values[k+3]=255}
   }
  }
  c.putImageData(frame,0,0)
 }
 return {render,soft,deck}
}
