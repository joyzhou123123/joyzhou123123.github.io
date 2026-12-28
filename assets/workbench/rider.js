// Channel Islands Curren Hex, using the three colours and proportions of the official mark.
function ciHex(c,x,y,width){
 c.save();c.translate(x,y);c.scale(width/300,width/300);
 const trio=[[0,-70,'#ffef00'],[-80,70,'#ef1926'],[80,70,'#ff8d14']];
 for(const [dx,dy,color] of trio){
  for(const shadow of [true,false]){
   const r=shadow?79:77;c.beginPath();
   for(let j=0;j<6;j++)c.lineTo(dx+(shadow?5:0)+r*Math.sin(TAU*j/6),dy+(shadow?12:0)+r*Math.cos(TAU*j/6));
   c.closePath();c.fillStyle=shadow?'#181719':color;c.fill();
   if(!shadow){c.strokeStyle='#fff';c.lineWidth=3;c.stroke()}
  }
 }
 c.restore()
}
// Model the two rails, deck rocker and bottom as one rounded, closed surface.
function makeBoard(g){
 const v=[],faces=[],rows=100,rings=48,front=9,tail=690;
 const bez=(a,b,c,d,t)=>a*(1-t)**3+3*b*t*(1-t)**2+3*c*t*t*(1-t)+d*t*t*t;
 const edges=[[170,690,194,690,218,680],[218,271,315,316,680,637,507,373],[316,317,254,170,373,215,76,8]];
 function profile(t){
  if(t<.04){const k=t/.04;return [170+48*k,690-10*k*k]}
  const n=t<.49?1:2,b=edges[n],k=n===1?(t-.04)/.45:(t-.49)/.51;
  return [bez(...b.slice(0,4),k),bez(...b.slice(4),k)]
 }
 for(let i=0;i<=rows;i++){
  const [x,y]=profile(i/rows),u=(tail-y)/(tail-8);
  const width=(x-170)/1080,rock=.025*Math.pow(Math.max(0,(u-.53)/.47),2.7)+.011*Math.pow(1-u,6);
  for(let j=0;j<rings;j++){
   const a=TAU*j/rings,d=Math.sin(a),c=Math.cos(a);
   const cross=width*Math.sin(a),edge=Math.pow(Math.abs(c),.65)*Math.sign(c);
   const thick=.015*(.60+.40*Math.sin(Math.PI*u));
   v.push(u,cross,rock+thick*edge,(170+682*cross)/340,y/700,c);
   if(i<rows){
    const q=i*rings+j,k=i*rings+(j+1)%rings;
    faces.push(q,k,q+rings,k,k+rings,q+rings)
   }
  }
 }
 const shader=(vs,fs)=>{
  const p=g.createProgram();
  for(const [type,src] of [[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){
   const sh=g.createShader(type);g.shaderSource(sh,src);g.compileShader(sh);
   if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(sh));
   g.attachShader(p,sh)
  }
  g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));
  return p
 };
 const vs=`
 precision highp float;
 attribute vec3 p,paint;
 uniform vec3 tail,axis,across,n;
 uniform float lengthB,aspect,ratio,horizon,optic;
 varying vec3 tex;
 void main(){
  vec3 spot=tail+lengthB*(p.x*axis+p.y*across+p.z*n);
  tex=paint;
  gl_Position=vec4(2.96*spot.x/aspect+2.*optic*spot.z,-spot.z+ratio*((2.-2.*horizon)*spot.z+2.96*(spot.y-1.)),spot.z-2.,spot.z);
 }
 `,fs=`
 precision highp float;
 varying vec3 tex;
 uniform sampler2D printDeck;
 uniform float tilt;
 void main(){
  vec3 art=texture2D(printDeck,tex.xy).rgb;
  float edge=1.-smoothstep(.15,.41,tex.z);
  float stripe=smoothstep(.43,.52,tex.z);
  vec3 ice=mix(vec3(.31,.53,.67),vec3(.97,.99,1.),smoothstep(-.42,.23,tex.z));
  vec3 col=mix(art,ice,edge);
  col+=vec3(.14,.145,.18)*pow(1.-tex.x,6.)*(1.-edge);
  float gloss=exp(-89.*pow(abs(tex.x-.31+.24*tex.y+.31*tilt),2.));
  col+=.074*gloss+.045*(1.-stripe);
  vec2 a=tex.xy-vec2(.5,.464),b=tex.xy-vec2(.5,.768);
  float shadow=exp(-12.*a.x*a.x-515.*a.y*a.y)+exp(-12.*b.x*b.x-550.*b.y*b.y);
  col*=vec3(1.)-vec3(.21,.165,.12)*shadow;
  col-=vec3(.13,.066,.024)*smoothstep(.27,.76,tex.y)*(1.-smoothstep(.39,.62,tex.x));
  gl_FragColor=vec4(col,1.);
 }
 `;
 const program=shader(vs,fs),vb=g.createBuffer(),ib=g.createBuffer();
 g.bindBuffer(g.ARRAY_BUFFER,vb);g.bufferData(g.ARRAY_BUFFER,new Float32Array(v),g.STATIC_DRAW);
 g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib);g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint16Array(faces),g.STATIC_DRAW);
 const uniform=(p,keys)=>Object.fromEntries(keys.split(' ').map(key=>[key,g.getUniformLocation(p,key)]));
 const u=uniform(program,'optic tail axis across n lengthB aspect ratio horizon tilt printDeck');
 const texture=g.createTexture();
 // Single ivory deck with a wooden stringer, grip and the three-hex decal.
 const canvas=document.createElement('canvas');canvas.width=680;canvas.height=1400;
 const ink=canvas.getContext('2d');ink.scale(2,2);
 const glaze=ink.createLinearGradient(0,0,340,0);
 for(const [at,col] of [[0,'#f9ffff'],[.24,'#fffefa'],[.5,'#fff8e7'],[.8,'#fff9f3'],[1,'#d6edf8']])glaze.addColorStop(at,col);
 ink.fillStyle=glaze;ink.fillRect(0,0,340,700);ink.fillStyle='#c99867';ink.fillRect(168.8,0,2.4,700);
 ciHex(ink,170,118,108);
 ink.fillStyle='#234657';ink.beginPath();ink.roundRect(72,526,196,134,18);ink.fill();
 ink.strokeStyle='#648080';ink.lineWidth=1;
 for(let j=0;j<2;j++)for(let i=0;i<56;i++){
  const u=72+i*3.5;ink.beginPath();ink.moveTo(u,532);ink.lineTo(u+(j?6:-6),652);ink.stroke()
 }
 ink.fillStyle='#ee8433';ink.fillRect(168,526,4,134);
 g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,texture);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
 g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,canvas);g.activeTexture(g.TEXTURE0);
 function attribute(p,name,slots,stride,offset){
  const i=g.getAttribLocation(p,name);
  g.enableVertexAttribArray(i);g.vertexAttribPointer(i,slots,g.FLOAT,false,stride,offset)
 }
 function draw(r){

  g.useProgram(program);
  g.bindBuffer(g.ARRAY_BUFFER,vb);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib);
  attribute(program,'p',3,24,0);attribute(program,'paint',3,24,12);
  g.uniform3fv(u.tail,r.tail);g.uniform3fv(u.axis,r.axis);g.uniform3fv(u.across,r.across);g.uniform3fv(u.n,r.normal);
  g.uniform1f(u.lengthB,r.length);g.uniform1f(u.aspect,r.aspect);g.uniform1f(u.optic,r.optic);g.uniform1f(u.ratio,r.ratio);
  g.uniform1f(u.horizon,r.horizon);g.uniform1f(u.tilt,r.tilt+r.angle);g.uniform1i(u.printDeck,1);
  g.drawElements(g.TRIANGLES,faces.length,g.UNSIGNED_SHORT,0)
 }
 const sprayVS=`
 precision highp float;
 attribute vec4 drop;
 uniform float ratio,horizon,sizing,aspect,optic;
 varying float opacity;
 void main(){
  vec3 pos=drop.xyz;
  gl_Position=vec4(2.96*pos.x/aspect+2.*optic*pos.z,-pos.z+ratio*((2.-2.*horizon)*pos.z+2.96*(pos.y-1.)),pos.z-2.,pos.z);
  gl_PointSize=clamp(sizing*drop.w/pos.z,1.,14.);
  opacity=min(.94,drop.w*1.2);
 }
 `,sprayFS=`
 precision mediump float;
 varying float opacity;
 void main(){
  float dist=length(gl_PointCoord-.5);
  gl_FragColor=vec4(.93,.99,1.,opacity*(1.-smoothstep(.08,.50,dist)));
 }
 `;
 const mist=shader(sprayVS,sprayFS),ms=uniform(mist,'optic ratio horizon sizing aspect'),cloud=g.createBuffer();
 const drops=[],data=new Float32Array(4*2250);
 let accum=0,fan=0;
 function spray(r,dt){
  const foreground=r.foregroundSpray??=[];
  foreground.length=0;
  if(paused){drops.length=0;fan=accum=0;return}
  const speed=r.speed+.5*r.burst,fly=rand;
  // A fan thrown from the loaded rail at the lip, then a much lower
  // wake on the flats. All droplets leave the current moving rail in 3D.
  const lip=r.run*smooth(.765,.999,Math.cos(r.phase-.232))**1.55;
  const base=r.run*smooth(.64,1,-Math.cos(r.phase+.05))**2;
  fan=Math.min(190,fan+dt*(2100*lip+525*base));
  while(fan>=1&&drops.length<2220){
   fan--;
   const j=fly(),out=fly(),amp=(.72+.35*fly())*(.58+.42*lip);
   const [x,y,z]=deckAt(r,.035+.26*j,-.061-.042*j,.007);
   drops.push({x:x+.08*(fly()-.5),y,z,age:0,max:.31+.20*fly(),
    vx:-(1.37+2.55*out)*amp,vy:(1.31+2.90*(1-out)+fly()*.73)*amp,
    vz:-.61-1.8*fly(),size:.32+.88*fly()**1.5});
  }
  accum=Math.min(202,accum+dt*(920+1780*speed));
  while(accum>=1&&drops.length<2240){
   accum--;
   if(fly()<.55){
    const along=fly()*1.38-.065;
    const x=r.tailX-r.span*along,z=r.peak-.235*(x-r.tailX)-fly()*.34;
    const y=waterHeight(x,z,r);
    const jet=(.63+.62*speed)*(.87+.37*Math.sin(x*7+r.tm*3));
    drops.push({x,z,y:y-.052,vx:-fly()*1.59,vy:jet*(.55+fly()*1.99),vz:-1.35-fly()*2.45,size:.28+fly()**2*.91,age:0,max:.29+fly()*.53});continue
   }
   const side=fly()>.72?1:-1,run=.046+fly()**1.65*.55;
   const edge=deckAt(r,run,side*(.087+.061*Math.sin(run*Math.PI)));
   let x=edge[0]+.20*(fly()-.5),z=edge[2]+(fly()-.8)*.29;
   const dist=run/.69,h=Math.max(edge[1],waterHeight(x,z,r));
   drops.push({front:side<0&&run<.37,x,z,y:h+.014,vx:-1.37-speed*(1.16+3.74*fly()),vy:(1.48+speed*(.43+3.83*fly()*fly()))*(1.-dist*.31),vz:-.41+side*(.66+speed*.95)*fly(),size:.38+1.04*fly()**2,age:0,max:.33+fly()*.5})
  }
  let n=0;
  for(let i=drops.length-1;i>=0;i--){
   const b=drops[i];b.age+=dt;b.vy-=10.5*dt;b.x+=dt*b.vx;b.z+=dt*b.vz;b.y+=dt*b.vy;
   if(b.age>b.max||b.y<-.42){drops[i]=drops[drops.length-1];drops.pop();continue}
   if(b.front&&b.z<r.tail[2]-.02&&b.age<.23)foreground.push(b);
   data[n++]=b.x;data[n++]=b.y;data[n++]=b.z;data[n++]=b.size*(1.-b.age/b.max)
  }
  if(!n)return;
  g.useProgram(mist);g.bindBuffer(g.ARRAY_BUFFER,cloud);g.bufferData(g.ARRAY_BUFFER,data.subarray(0,n),g.DYNAMIC_DRAW);
  attribute(mist,'drop',4,16,0);
  g.uniform1f(ms.sizing,32*ocean.width/oceanWidth*(r.narrow?.74:1));g.uniform1f(ms.aspect,r.aspect);
  g.uniform1f(ms.optic,r.optic);g.uniform1f(ms.ratio,r.ratio);g.uniform1f(ms.horizon,r.horizon);
  g.enable(g.BLEND);g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ONE,g.ONE_MINUS_SRC_ALPHA);g.depthMask(false);
  g.drawArrays(g.POINTS,0,n/4);g.depthMask(true);g.disable(g.BLEND)
 }
 return {draw,spray,texture}
}
