// One wave equation drives both vertex displacement and the board's contacts.
// Each component is (direction.x, direction.z, height, wavelength, phase, steepness).
const swellSet=[
 [.24,.971,.089,3.55,.10,.82],[.44,.898,.068,2.81,2.3,.81],
 [.68,.73,.031,1.72,3.01,.62],[.17,.985,.027,1.13,.12,.67],
 [.48,.877,.012,.71,3.78,.6],[.79,.609,.008,.522,1.98,.42],[.05,.998,.006,.35,4.78,.54]
];
const glslN=n=>Number(n).toFixed(6);
const surfaceGLSL=swellSet.map(([dx,dz,...r])=>'roll(p,vec2('+[dx,dz].map(glslN)+'),'+r.map(glslN)+');').join(' ');
const ride={tm:1.71,time:0,run:0,speed:0,power:0,peak:0,tilt:0,bank:0,lean:0,burst:0,drift:0,offset:0,travel:0,ratio:.43,horizon:.23,center:0,front:0,turn:0};
const add3=(a,b,k=1)=>a.map((v,i)=>v+k*b[i]),scale3=(a,k)=>a.map(v=>v*k);
const deckAt=(r,u,v,n=0)=>add3(add3(add3(r.tail,r.axis,u*r.length),r.across,v*r.length),r.normal,n*r.length);
const board=$('#coast figure');
let oceanWidth=0,oceanHeight=0,viewHeight=0;
function sizeRide(){
 oceanWidth=about.clientWidth;oceanHeight=about.clientHeight;
 viewHeight=$('#measure').clientHeight;

 ride.ratio=viewHeight/oceanHeight;ride.focal=1.48*viewHeight;
 ride.aspect=oceanWidth/viewHeight;

 ride.narrow=matchMedia('(max-width:760px) and (orientation:portrait)').matches
}
// The peeling section is behind the tail. Across the shoulder the lip tapers out.
// A section is measured along the image of the crest, with depth in world units.
function sectionAt(x,z,r){
 const side=(x-r.tailX)/r.span;
 const d=z-r.peak+.235*(x-r.tailX);
 const taper=(.36+.64*smooth(-2.74,-.10,side))*(1-.36*smooth(.11,2.85,side));
 const ramp=d<0?.68:.23;
 return r.power*taper*Math.exp(-ramp*d*d)
}
function waterHeight(x,z,r){
 let y=0;
 for(const [ax,az,amp,len,ph] of swellSet){
  const k=TAU/len,phase=k*((x+r.drift)*ax+z*az)+Math.sqrt(8.7*k)*r.tm+ph;
  y+=amp*Math.sin(phase)
 }
 return sectionAt(x,z,r)+.39*y;
}
function toPixel(pos,r){
 return [oceanWidth*(.5+r.optic)+r.focal*pos[0]/pos[2],oceanHeight-viewHeight*(1-r.horizon)+r.focal*(1-pos[1])/pos[2]]
}
// The gaze selects the exit while the nose is still climbing. Model
// propagation through the kinetic chain in wave time so the sequence
// survives a changing ride speed, a release, and frame-by-frame scrubbing.
function lipTransfer(phase,k){
 const u=phase/TAU, x=u-Math.floor(u-.54);
 const lead=smooth(.747,.903,x);
 const thorax=smooth(.811,.970,x)*lead;
 const pelvis=smooth(.871,1.022,x)*thorax;
 const board=smooth(.934,1.076,x)*pelvis;
 const blend=k*smooth(.72,.795,x)*(1-smooth(1.056,1.206,x));
 return {lead,thorax,pelvis,board,blend}
}
function updateRide(dt){
 const r=ride,m=r.narrow;
 // Hold starts the run. A tap still gives one short turn. Release coasts out.
 if(paused){r.speed=0;r.run=0;r.burst=0;charge=waveHold?1:0;ripple=1.7}
 else{
  r.time+=dt;
  if(waveHold){charge=Math.min(1,charge+dt*1.17);ripple=0}
  else{ripple=Math.min(1.7,ripple+dt);charge=Math.max(0,charge-1.38*dt)}
  const target=waveHold?1:1-smooth(.19,.76,ripple);
  r.speed=lerp(r.speed,target,1-Math.exp(-dt*(target>r.speed?4.5:3.0)));
  r.run=lerp(r.run,r.speed,1-Math.exp(-dt*5.5));
  r.burst=lerp(r.burst,Math.max(0,r.speed-r.run)*2.5,1-Math.exp(-dt*9));
  if(r.speed<.0001)r.speed=0;
  if(r.run<.0001)r.run=0;
  r.tm+=dt*(.55+.18*r.speed);
  r.drift+=dt*(2.92*r.speed+.65*r.burst);
  if(r.run===0)r.travel=0;
  else{
   // Drive out of compression, then speed up the tail pivot at the lip.
   const angle=r.travel+.94;
   const rate=1.962+.30*Math.cos(angle)-.122*Math.sin(angle)+.115*Math.cos(2*angle)+.065*Math.sin(.5*angle);
   r.travel+=dt*rate*r.run
  }
 }
 const go=r.run,k=smooth(.01,1,go),h=oceanHeight,w=oceanWidth,f=r.focal;
 const unit=Math.min(h,m?w*1.93:w*.87);
 const phase=r.travel+.94;
 r.phase=phase;
 // The board has a wheelbase on the wave: sample the face separately
 // at the tail and the nose. Its pitch follows their height difference.
 const chain=r.chain=lipTransfer(phase,k);
 // Keep pressure on the tail until the hips come through. Rotate the
 // actual contact line, including the fins and spray, rather than an image.
 const rail=chain.blend*(chain.thorax-chain.board);
 const p=phase+.059*Math.sin(2*phase)+.056*Math.sin(phase)-.182*rail;
 const low=.5-.5*Math.cos(p),down=Math.sin(p);
 const home=m?.53:Math.min(.697,.968-.320*unit/w);
 const path=home*w+unit*(go*(m?.036:.06)-(m?.047:.066)*k*Math.sin(p+.68)+.009*Math.sin(r.time*1.31));
 const edge=w-Math.max(12,.024*w)-unit*(m?.151:.188);
 const mid=.5*(edge+path-Math.hypot(edge-path,unit*.027));
 r.optic=home-.5;
 const cx=(.5+r.optic)*w;
 const base=unit*(m?.274:.338)*(1+.03*go+.046*k*(low-.5));
 const idle=.63+.028*Math.cos(r.time*.87);
 const level=u=>.036+.952*(.5+.5*Math.cos(u));
 const dAt=value=>-Math.sqrt(-Math.log(clamp(value,.021,.994))/.68);
 const delta=(m?.423:.495)*(.82+.18*down*down);
 const tailLevel=lerp(idle,level(p-delta),k);
 const noseLevel=lerp(idle-.048-.025*Math.sin(.91*r.time),level(p+delta+.10),k);
 const lane=dAt(tailLevel),noseLane=dAt(noseLevel);
 r.bottom=k*smooth(.685,.995,low);
 r.lip=k*(1-smooth(.008,.203,low));
 r.drop=k*down;r.turn=k*Math.sin(p+.1);
 r.power=(m?1.79:1.97)+.047*Math.sin(r.time*1.6)+go*(m?.34:.53);
 r.peak=4.49+.22*k+.028*Math.sin(r.time*1.42);
 // Keep the action between copy and controls as the rider moves from
 // crest to flats. The wave and athlete share a single moving camera.
 r.horizon=.23+(m?(.128-.33*low):(.025-.071*low))*k;
 const tz=r.peak+lane;
 let span=base,tx,nx,nz,tailY,noseY;
 for(let iter=0;iter<3;iter++){
  tx=(mid-.5*span-cx)*tz/f;
  const slope=(mid+.5*span-cx)/f;
  nz=(r.peak+.235*tx+noseLane)/(1+.235*slope);
  nx=nz*slope;
  r.tailX=tx;r.span=nx-tx;
  const rear=waterHeight(tx,tz,r),front=waterHeight(nx,nz,r);
  tailY=lerp(rear,tailLevel*r.power,.86*k)-.031;
  noseY=lerp(front,noseLevel*r.power,.86*k)+.025;
  const dy=f*((1-noseY)/nz-(1-tailY)/tz);
  if(iter<2)span=Math.sqrt(Math.max(.49*base*base,base*base-.94*dy*dy));
 }
 r.center=tailY;r.front=noseY;
 const len=Math.hypot(nx-tx,nz-tz,noseY-tailY);
 const axis=[(nx-tx)/len,(noseY-tailY)/len,(nz-tz)/len];
 const widthX=-axis[2],widthZ=axis[0],wl=Math.hypot(widthX,widthZ);
 const side=[widthX/wl,0,widthZ/wl];
 const up=[-axis[0]*axis[1]/wl,wl,-axis[2]*axis[1]/wl];
 const heels=k*smooth(.40,.99,-Math.cos(p+.33));
 const bank=.674+.053*go-.256*heels-.14*r.lip-.108*r.turn+.072*chain.blend*(2*chain.board-chain.pelvis)+.034*Math.sin(r.tm*2.);
 r.bank=bank;r.angle=bank;
 r.axis=axis;
 r.across=add3(scale3(side,Math.cos(bank)),up,Math.sin(bank));
 r.normal=add3(scale3(up,Math.cos(bank)),side,-Math.sin(bank));
 r.tail=[tx,tailY,tz];r.length=len;r.initialized=true;
 r.pivot=toPixel(r.tail,r);r.nose=deckAt(r,1,0);r.tip=toPixel(deckAt(r,1,0,.025),r);
 r.heading=Math.atan2(r.tip[1]-r.pivot[1],r.tip[0]-r.pivot[0]);
 poseSurfer(r,phase);
 surf.style.setProperty('--hold',charge*100+'%');
 return r
}
