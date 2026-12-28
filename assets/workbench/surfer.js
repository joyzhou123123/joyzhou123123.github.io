// The deck moves in 3D. Work in camera space scaled to 300 units per projected
// board length. +z is towards the viewer. Both soles stay in deck coordinates.
const poseSurfer=(()=>{
 const sheet=$('#surfer'),c=sheet.getContext('2d');
 const {cos,sin,hypot,atan2,sqrt}=Math;
 const sum=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k];
 const mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
 const sub=(a,b)=>sum(a,b,-1);
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const direction=(p,q)=>atan2(q[1]-p[1],q[0]-p[0]);
 const norm=a=>scale3(a,1/Math.max(.0001,hypot(...a)));
 // Work in the supported stance, with the two ankles on one reference line.
 // The inverse rotation about that line is applied once, to the entire pose.
 const back=.223,front=.535,stance=(back+front)/2;
 const rotate=(p,t)=>[cos(t)*p[0]-sin(t)*p[1],sin(t)*p[0]+cos(t)*p[1],p[2]??0];
 const shin=56,thigh=60,humerus=42,forearm=36;
 function knee(a,h,pole){
  const d=add3(h,a,-1),len=hypot(...d),n=norm(d);
  const along=(len*len+shin*shin-thigh*thigh)/(2*len);
  const bend=norm(add3(pole,n,-dot(n,pole)));
  return add3(add3(a,n,along),bend,sqrt(Math.max(0,shin*shin-along*along)))
 }
 // The phase origin is the lip. Joint rotations are measured offline from
 // a down-the-line ride and a mirrored lip turn. See mocap/retarget.py.
 // Periodic cubic Hermite interpolation with limited, nonuniform tangents.
 // Two neighbouring keys never pull a joint past a local extremum.
 function makeTrack(rows){
  const n=rows.length;
  const intervals=rows.map((row,i)=>(i+1===n?1:rows[i+1][0])-row[0]);
  const tangent=rows.map((row,i)=>row.slice(1).map((v,j)=>{
   const h=(i+n-1)%n;
   const a=(v-rows[h][j+1])/intervals[h],b=(rows[(i+1)%n][j+1]-v)/intervals[i];
   return a*b<=0?0:2*a*b/(a+b)
  }));
  return (cycle)=>{
   const u=cycle-Math.floor(cycle);
   let i=0;while(i+1<n&&rows[i+1][0]<=u)i++;
   const k=(i+1)%n,h=intervals[i],s=(u-rows[i][0])/h,blend=s*s*(3-2*s);
   return tangent[i].map((m,j)=>lerp(rows[i][j+1],rows[k][j+1],blend)
     +h*s*(1-s)*((1-s)*m-s*tangent[k][j]))
  }
 }
 const motionAt=makeTrack(surfCapture);
 function solve(r,phase){
  const B=hypot(...sub(r.tip,r.pivot))/300;
  const origin=toPixel(deckAt(r,stance,0,.015),r);
  const local=(u,v,h)=>scale3(sub(toPixel(deckAt(r,u,v,h),r),origin),1/B);
  const foot=u=>{
   const onDeck=(v,h=0)=>{
    const rocker=.025*Math.max(0,(u-.53)/.47)**2.7+.011*(1-u)**6;
    const thickness=.015*(.60+.40*sin(Math.PI*u));
    const width=u===back?.104:.133;
    return local(u,v,rocker+thickness*(1-(v/width)**2)**.325+h)
   };
   const anchor=onDeck(.023,.024);
   return {u,heel:onDeck(.049),center:onDeck(0),toe:onDeck(-.052),a:[...anchor,0]}
  };
  const rear=foot(back),lead=foot(front);
  const run=r.run,t=r.time,init=r.burst,trim=direction(rear.center,lead.center);
  const fromDeck=xyz=>rotate(xyz,trim);
  const a=rotate(rear.a,-trim),b=rotate(lead.a,-trim);
  const cycle=phase/TAU,drive=smooth(0,1,run),breathe=sin(t*1.52+.52);
  const tide=sin(phase*.5+.33),breath=sin(t*.84);
  const measured=motionAt(cycle);
  const [compress,bias,yaw,turn,bend,roll,reach,inside,split]=measured;
  const load=clamp(lerp(.47+.038*breathe,compress,drive)+init*.28+.015*drive*tide);
  const weight=lerp(.377+.024*breath,bias,drive)+.05*init;
  const link=r.chain,arc=link.blend;
  const hipTurn=lerp(lerp(.283+.022*breath,yaw,drive),.296+.36*link.pelvis,arc);
  const hipRoll=.035-.43*trim+.034*run*cos(phase)+.15*arc*(link.pelvis-link.board);
  const pelvisLocal=[lerp(a[0],b[0],weight)-.523*trim*84,
      lerp(a[1],b[1],.5)-95+37.5*load,
      -15.5-9*load+drive*inside*31];
  const hipLocal=rotate([cos(hipTurn),0,-sin(hipTurn)],hipRoll);
  const hips=[-1,1].map(sign=>add3(pelvisLocal,hipLocal,sign*12.2));
  // Limit extension at an ankle by bending the whole stance, never
  // stretching a shin or letting the front knee fold against the ribs.
  for(const [i,foot] of [a,b].entries()){
   const h=hips[i],dx=h[0]-foot[0],dz=h[2]-foot[2];
   const cap=foot[1]-sqrt(Math.max(1,111*111-dx*dx-dz*dz));
   const d=cap-h[1],shift=.5*(d+sqrt(d*d+5));
   for(const j of [pelvisLocal,...hips])j[1]+=shift
  }
  const pelvis=fromDeck(pelvisLocal),hipAxis=fromDeck(hipLocal);
  for(const [i,leg] of [rear,lead].entries()){
   const near=!i;
   leg.h=fromDeck(hips[i]);
   const kneeShift=(split-.5)*drive+.19*arc*(link.pelvis-link.board);
   const pole=near?[.224+.334*load+.263*kneeShift,.103,1]:[.85+.125*load-.25*kneeShift,.01,.89];
   leg.k=fromDeck(knee(near?a:b,hips[i],pole))
  }
  // Body leads the board and the hands follow the shoulders. On the
  // climb the lead arm goes up first. The trailing arm is still low.
  const unwind=arc*(link.thorax-link.pelvis);
  const swivel=lerp(lerp(.568+.044*breathe,turn,drive),.326+.663*link.thorax,arc);
  const lean=lerp(.383+.031*breath,bend,drive)+.196*trim+.076*init
     +.268*unwind+.132*arc*(link.pelvis-link.board);
  // Leading shoulder drops into the wave before the hips have uncoiled.
  const slope=lerp(lerp(.134+.018*breathe,roll,drive),-.266+.577*link.thorax,arc)+.163*trim;
  const depth=lerp(.464+.033*breath,reach,drive)+.235*unwind+.124*arc*link.pelvis;
  const column=norm([sin(lean),-cos(lean),depth]);
  const chest=add3(pelvis,column,65);
  const clavicle=[cos(swivel)*cos(slope),cos(swivel)*sin(slope),-sin(swivel)];
  const left=add3(chest,clavicle,-22.5),right=add3(chest,clavicle,22.5);
  const gaze=arc*(link.lead-link.thorax);
  const exitLook=.595+.047*sin(phase+.62);
  const look=lerp(r.heading,exitLook,arc*link.lead);
  const ahead=.132*drive*cos(phase+.08)*(1-.77*arc*link.lead);
  const pitch=.04+clamp(look*.486+ahead,-.338,.356);
  const head=add3(chest,[8.1+9.3*sin(lean)+4.1*sin(pitch)+6.8*gaze,
     -33.2+1.7*load+3*sin(pitch)-2.2*gaze,5.6+7.1*gaze]);
  // Both elbow and wrist directions come from the same observed frame.
  // A small drag at the fingers is the only added delay.
  const d=Math.PI/180;
  const neutral=[135+5*breathe,23,109+8*breath,45,23+5*breath,-34,44+6*breathe,6];
  const angles=measured.slice(9).map((v,i)=>lerp(neutral[i],v,drive)*d);
  const before=motionAt(cycle-.008);
  const limb=(theta,z)=>[cos(theta)*cos(z),sin(theta)*cos(z),sin(z)];
  function arm(s,near){
   const i=near?0:4;
   const yaw=trim*(near?.125:.139)+(near?.104:.281)*unwind;
   const upper=angles[i]+yaw,lower=angles[i+2]+yaw;
   const elbow=add3(s,limb(upper,angles[i+1]),humerus);
   const wrist=add3(elbow,limb(lower,angles[i+3]),forearm);
   const lag=clamp(.86*(before[11+i]-measured[11+i])*d*drive,-.161,.161);
   const handAngle=lower+lag+(near?.115*sin(lower)-.092:.209);
   return {s,elbow,wrist,near,handAngle}
  }
  const backArm=arm(left,true),frontArm=arm(right,false);
  return {origin,B,rear,lead,load,trim,pelvis,chest,left,right,head,swivel,pitch,look,
    backArm,frontArm,t,run,phase,unwind,gaze,link,slope,clavicle,lean,hipAxis,column,cycle,weight,drive,hipTurn}
 }
 const blend=(a,b,t)=>add3(scale3(a,1-t),b,t);
 const garment=1;
 // The body is a set of oriented cross sections in camera space. Skin and
 // suit UVs are in the neutral pose of the painted reference (1254 square).
 const ink=new Image(),canvas=document.createElement('canvas');
 const lo=-183,hi=-257,W=362,H=342;
 const stride=10,vertices=new Float32Array(stride*15800),tri=new Uint16Array(91000);
 let nv=0,nt=0,engine;
 function vertex(p,n,uv,mat=0,shine=1){
  let q=nv*stride;
  vertices[q++]=p[0];vertices[q++]=p[1];vertices[q++]=p[2];
  vertices[q++]=n[0];vertices[q++]=n[1];vertices[q++]=n[2];
  vertices[q++]=uv[0];vertices[q++]=uv[1];vertices[q++]=mat;vertices[q]=shine;
  return nv++
 }
 function bridge(a,b,count){
  for(let i=0;i<count;i++){
   const j=a+i,k=b+i;
   tri[nt++]=j;tri[nt++]=k;tri[nt++]=j+1;
   tri[nt++]=j+1;tri[nt++]=k;tri[nt++]=k+1
  }
 }
 const cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 // The upper and lower bones retain their true length. Rings roll around
 // the actual bone direction; foreshortening follows from projection.
 function volume(rows,material=0){
  // Fillet each bend before generating the normals. Adjacent skin rings
  // share the transition instead of two rigid caps meeting at the joint.
  const refined=[rows[0]];
  for(let k=1;k<rows.length-1;k++){
   const b=rows[k];
   for(const other of [rows[k-1],rows[k+1]]){
    const h=.212;
    refined.push([blend(b[0],other[0],h),lerp(b[1],other[1],h),lerp(b[2],other[2],h),
      lerp(b[3],other[3],h),lerp(b[4],other[4],h),lerp(b[5]??1,other[5]??1,h)])
   }
  }
  refined.push(rows[rows.length-1]);
  // Add a ring halfway through tight folds. This rounds the outside elbow
  // while keeping the inside of the bend compact.
  rows=[refined[0]];
  for(let i=1;i<refined.length;i++){
   const a=refined[i-1],b=refined[i];
   rows.push([blend(a[0],b[0],.5),.5*(a[1]+b[1]),.5*(a[2]+b[2]),
      .5*(a[3]+b[3]),.5*(a[4]+b[4]),.5*((a[5]??1)+(b[5]??1))],b)
  }
  let last=-1;
  const count=22,first=nv;
  const slim=material===7?.746:material===9?.763:material===10?.769:material===5?.774:.821;
  for(let k=0;k<rows.length;k++){
   const [pos,r,x,y,w,light=1,ratio=1]=rows[k];
   const a=rows[Math.max(0,k-1)],b=rows[Math.min(rows.length-1,k+1)];
   const p0=rows[Math.max(0,k-2)][0],p1=rows[Math.min(k+2,rows.length-1)][0];
   const tangent=norm(add3(add3(p1,p0,-1),add3(b[0],a[0],-1),.73)),u=norm([-tangent[1],tangent[0],0]);
   const v=cross3(tangent,u);
   const d=norm([a[3]-b[3],b[2]-a[2]]);
   const fr=nv;
   for(let j=0;j<=count;j++){
    const h=cos(TAU*j/count),z=sin(TAU*j/count);
    const normal=add3(scale3(u,h),v,z);
    const xyz=add3(add3(pos,u,slim*r*h),v,slim*r*ratio*z);
    const tx=x+w*d[0]*h,ty=y+w*d[1]*h;
    // Avoid sampling the shin or forearm on a surface hidden in the
    // bind pose. Use only skin from the same side of the limb.
    const vy=material===5&&y<924?ty-.49*Math.max(0,ty-824-.54*Math.max(0,tx-276)):
        material===7&&y<545?ty-.62*Math.max(0,ty-489-.2*(tx-249)):ty;
    const safe=material===7&&y>=545?clamp(vy,557,588):vy;
    const ux=material===7&&y>=545?clamp(tx,201,514):tx;
    const legSkin=material===5&&y<890;
    const cu=legSkin?Math.min(ux,313+.67*(safe-766)):ux;
    const cv=legSkin?Math.max(safe,765):safe;
    const sleeve=material===7||material===9;
    const wrist=sleeve?(material===7?x-500:x-1033):0;
    vertex(xyz,normal,[cu,cv],sleeve?-1:0,sleeve?clamp(.5+.048*wrist):light)
   }
   if(last>=0)bridge(last,fr,count);
   last=fr
  }
  // Relax the skin around moving folds in both axes. Using the same
  // vertices on both sides leaves no visible split at the inside elbow.
  const step=(count+1)*stride;
  const firstRow=first*stride+step;
  for(let pass=0;pass<2;pass++){
   for(let ix=firstRow;ix<nv*stride-step;ix+=stride){
    const col=((ix-first*stride)/stride)%(count+1);
    const l=col===0?ix+(count-1)*stride:ix-stride;
    const r=col===count?ix-(count-1)*stride:ix+stride;
    for(let d=0;d<6;d++){
     const a=ix+d;
     vertices[a]=.44*vertices[a]+.219*(vertices[a+step]+vertices[a-step])+
       .061*(vertices[l+d]+vertices[r+d])
    }
   }
  }
 }
 function legs(leg,near){
  const {h,k,a,heel,center,toe}=leg;
  const f=t=>blend(h,k,t),g=t=>blend(k,a,t);
  if(near){
   volume([
    [f(-.13),5,254,747,44,.81],[f(-.06),14,261,761,72,.85],
    [h,17.6,279,781,93,.92],[f(.16),18.3,299,806,117],
    [f(.39),17.7,339,819,78],[f(.67),15.3,377,856,62],
    [f(.82),12.7,405,881,49],[f(.98),11.6,411,908,43],
    [g(.09),10.6,367,942,39],[g(.24),10.4,326,960,48],
    [g(.36),10.23,289,977,39],[g(.47),10.1,270,994,43],
    [g(.63),8.4,236,1033,43],[g(.8),6.7,208,1069,42],
    [g(.9),6.4,184,1113,33],[a,5.76,182,1135,30],
    [g(1.052),3.5,177,1138,24]
   ],5)
  }else{
   volume([
    [f(-.12),7,485,834,45,.77],[f(.013),14.7,509,824,61,.78],
    [f(.19),17.6,558,805,83,.9],[f(.37),17.5,622,782,93,.93],
    [f(.62),15.9,688,752,92],[f(.82),13.1,735,735,71],
    [f(.956),11.8,769,735,57],[g(.046),10.7,779,765,53],
    [g(.16),9.6,789,808,57],[g(.32),10.02,803,866,64],
    [g(.47),10.4,815,919,58],[g(.62),8.5,832,974,49],
    [g(.8),6.42,845,1042,36],[g(.93),5.88,850,1092,32],
    [g(1),5.92,853,1115,34],[g(1.07),2.8,859,1128,24]
   ],10)
  }
  // Follow the shin into a rounded ankle before the foot flattens across
  // the deck. Its width follows the tangent of the board, including roll.
  const angle=direction(heel,toe)-Math.PI*.5;
  const base=mix(heel,toe,.245);
  const support=[a[0]-base[0],a[1]-base[1]];
  const md=near?1:-1;
  const ankle=blend(k,a,.963);
  const rows=[
   [0,3.84,.00],[.13,4.18,.21],[.27,4.31,.41],[.41,4.38,.58],
   [.54,4.81,.69],[.67,5.74,.79],[.76,6.19,.87],
   [.84,6.0,.92],[.92,5.76,.966],[1.,5.42,1]
  ];
  let last=-1;
  for(const [f,r,t] of rows){
   const start=nv,sole=mix(heel,toe,.245+.755*t**1.73);
   const arch=.65*(1.-t)+.22*sin(t*Math.PI);
   const cx=lerp(ankle[0],sole[0]+support[0]*arch,smooth(0,.6,t));
   const cy=lerp(ankle[1],sole[1]+support[1]*arch,smooth(0,.6,t));
   for(let j=0;j<=24;j++){
    const dx=j/12-1,lift=sqrt(Math.max(0,1-dx*dx));
    const arc=angle*(.7+.3*t);
    const span=r*dx;
    const tip=smooth(.76,1,t)*(1.82*dx*dx-.88*md*dx+.46*(1.-cos(dx*14)));
    const q=[cx+span*cos(arc)+tip*sin(arc),cy+span*sin(arc)-tip*cos(arc)-lift*(1-t)*1.57,
        1+12*t+lift*(4-2*t)];
    const tx=near?173-7*t+dx*63:856+65*t*t+dx*59;
    const ty=near?1123+t*104:1103+t*127;
    vertex(q,[dx,-.21,lift],[tx,ty],6,.978-.105*f)
   }
   if(last>=0)bridge(last,start,24);
   last=start
  }
 }
 function trunk(p){
  const {chest,pelvis,clavicle,hipAxis,head}=p;
  const N=32;
  let last=-1;
  // Belt, rib cage and shoulders have separate frames. Depth is largest
  // across the rib cage, tapering to meet the base of the neck.
  const body=[
   [-.136,5,10,.77],[-.067,20.8,16,.86],
   [.075,27.3,18,.97],[.20,23.1,16.4,.98],
   [.34,19.5,14.7,.93],[.47,19.7,14.9,.91],
   [.60,22,17.2,1],[.72,25.9,19.7,1],
   [.8,26.4,19.6,1],[.9,27.2,16.9,1],
   [.99,30,14.8,1],[1.075,27.3,12.5,1],
   [1.142,17.7,11,.981],[1.19,9.8,9.1,.99]
  ];
  const contours=[];
  for(let k=0;k<body.length-1;k++){
   const b=body[k],c=body[k+1],a=body[k-1]||b,d=body[k+2]||c;
   for(const t of [0,.333,.667]){
    contours.push(b.map((q,i)=>q+.5*t*(c[i]-a[i]+t*(2*a[i]-5*q+4*c[i]-d[i]+t*(3*(q-c[i])+d[i]-a[i])))))
   }
  }
  contours.push(body.at(-1));
  for(const [t,r,depth,shade] of contours){
   const spine=blend(pelvis,chest,t),u=norm(blend(hipAxis,clavicle,smooth(.05,.97,t)));
   const waist=sin(Math.PI*clamp(t));
   const ctr=add3(spine,[(-1.2-5.7*p.unwind)*waist,-1.45*p.unwind*waist,(-2.4+4.26*p.unwind)*waist]);
   const zaxis=norm(cross3(p.column,u));
   const start=nv;
   for(let j=0;j<=N;j++){
    const a=cos(TAU*j/N),b=sin(TAU*j/N);
    const chestline=Math.exp(-((t-.759)**2)*46)*Math.max(0,b)**2;
    const hipline=Math.exp(-((t-.103)**2)*50)*Math.max(0,-b);
    const pos=add3(add3(ctr,u,a*r*.866),zaxis,depth*b*.888+3.7*chestline-1.4*hipline);
    vertex(pos,add3(scale3(u,a),zaxis,b),[625+472*a,931-642*t],garment,shade);
   }
   if(last>=0)bridge(last,start,N);
   last=start
  }
  volume([[blend(chest,head,.20),11.15,559,366,29,1],
   [blend(chest,head,.49),9.2,578,340,25,.995],
   [blend(chest,head,.84),9.7,601,304,17,.99]])
 }
 function arms(a){
  const {s,elbow:e,wrist:w,near,handAngle:turn}=a;
  const f=t=>blend(s,e,t),g=t=>blend(e,w,t);
  volume(near?[
   [f(-.22),2.4,374,319,13],[f(-.12),7.85,362,338,28],
   [s,10.4,349,359,43],[f(.17),10.37,325,398,50],[f(.38),9.7,298,432,53],
   [f(.63),8.8,262,488,53],[f(.86),7.3,243,505,34],[e,7.7,233,574,45],
   [g(.112),7.7,271,576,45],[g(.30),7.62,321,579,41],
   [g(.48),7.48,363,578,41],[g(.67),6.24,427,578,33],
   [g(.92),4.8,494,570,25],[w,4.93,516,569,24],[g(1.09),3.7,539,568,20]
  ]:[
   [f(-.18),3,680,391,23,.96],[f(-.1),8,705,402,42,.98],
   [s,9.88,732,432,47],[f(.19),9.83,762,475,42],[f(.44),9.3,796,523,43],
   [f(.66),8.67,832,576,43],[f(.93),6.76,872,613,39],[e,6.6,881,628,38],
   [g(.18),7.42,911,662,44],[g(.36),7.93,944,693,44],
   [g(.54),7.2,973,728,40],[g(.72),5.82,1006,763,30],
   [g(.91),4.75,1031,793,27],[w,4.7,1048,810,25],[g(1.1),3.9,1065,829,22]
  ],near?7:9);
  // Hands: curved palm and finger surface in the wrist frame. Alpha carries
  // the gaps between the relaxed fingers, not the silhouette of the arm.
  const org=near?[523,566]:[1052,809],ang=near?0:.78;
  const size=near?.101:.101;
  let last=-1;
  for(let i=0;i<=18;i++){
   const start=nv,x=(near?223:265)*i/18-20;
   for(let j=0;j<=12;j++){
    const y=(j/6-1)*(near?69:81);
    const uv=[org[0]+x*cos(ang)-y*sin(ang),org[1]+x*sin(ang)+y*cos(ang)];
    const z=Math.max(0,1-y*y/4100);
    const xyz=add3(w,[(x*cos(turn)-(near?-1:1)*y*sin(turn))*size,(x*sin(turn)+(near?-1:1)*y*cos(turn))*size,z*3.7-x*.018]);
    vertex(xyz,[0,y*.012,z],uv,near?2:3,1);
   }
   if(last>=0)bridge(last,start,12);
   last=start
  }
 }
 function portrait(p){
  const {head,t,phase,run,pitch}=p;
  const turn=.085*run*cos(phase+.35)+.034*sin(t*1.64)+.25*p.gaze-.126*p.unwind;
  let last=-1;
  const unit=.11;
  for(let i=0;i<=36;i++){
   const start=nv,y=365*i/36;
   for(let j=0;j<=48;j++){
    const x=274+j*490/48;
    const a=(x-563)*unit,b=(y-171)*unit;
    const fall=1-smooth(323,505,x);
    // Surface of the head and the hair streaming behind it. Oscillation
    // travels from crown to ends and only affects free strands.
    const z=15*sqrt(Math.max(.0,1-(a/19)**2-(b/20)**2));
    const wind=fall*(1.6*sin(t*5.08+.15*a+y*.016)-1.09*run+.89*sin(phase+1.3));
    const dx=a*cos(turn)+z*sin(turn),dy=b+wind;
    const q=add3(head,[dx*cos(pitch)-dy*sin(pitch),dx*sin(pitch)+dy*cos(pitch),z-a*sin(turn)-fall*7]);
    vertex(q,[a/24,b/24,z/18],[x,y],4,1.03);
   }
   if(last>=0)bridge(last,start,48);
   last=start
  }
 }
 // A mask for each open surface. Closed anatomical volumes use the same
 // albedo map with the depth buffer handling their mutual occlusion.
 function surfaceMaps(){
  const map=document.createElement('canvas');map.width=map.height=1254;
  const m=map.getContext('2d');m.fillStyle='#000';m.fillRect(0,0,1254,1254);
  for(const [color,d] of [
   ['#f00','M497 553 L531 547 Q571 538 619 515 Q644 509 682 522 L733 565 L735 620 L639 606 L629 587 L607 586 L569 593 L526 598 L493 596Z'],
   ['#0f0','M1032 822 L1069 790 L1245 913 L1245 1030 L1077 987Z'],
   ['#00f','M274 0H763V307L659 310 Q596 299 565 277 L539 271 Q533 311 563 329 Q483 348 428 328 L361 306 L274 290Z']
  ]){m.fillStyle=color;m.fill(new Path2D(d))}
  return map
 }
 function renderer(){
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,depth:true});
  if(!gl)return null;
  const program=gl.createProgram();
  const shader=(type,src)=>{
   const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
   gl.attachShader(program,sh)
  };
  const common='precision highp float; varying vec3 pos,norm;varying vec4 art;';
  shader(gl.VERTEX_SHADER,common+`
   attribute vec3 P,N;attribute vec4 U;
   void main(){
    pos=P;norm=N;art=U;
    gl_Position=vec4((P.x+183.)/181.-1.,1.-(P.y+257.)/171.,-P.z/175.,1.);
   }`);
  shader(gl.FRAGMENT_SHADER,common+`
   uniform sampler2D paint,cut;
   uniform vec3 elbow,wrist,head;
   uniform vec2 light;
   float distanceToArm(vec3 a,vec3 b){
    vec3 ab=b-a;
    float t=clamp(dot(pos-a,ab)/max(.01,dot(ab,ab)),0.,1.);
    return length(pos-a-ab*t);
   }
   void main(){
    vec2 xy=art.xy/1254.;
    vec4 tex=texture2D(paint,xy);
    float type=art.z;
    vec3 color=tex.rgb;
    float alpha=1.;
    if(type>5.5){alpha=tex.a;if(alpha<.2)discard;}else if(type>1.5){
     vec3 mask=texture2D(cut,xy).rgb;
     alpha=tex.a*(type<2.5?mask.r:(type<3.5?mask.g:mask.b));
     if(alpha<.07)discard;
    }else{
     color=mix(vec3(.925,.799,.754),color,smoothstep(.3,.95,tex.a));
    }
    vec3 N=normalize(norm);
    float rim=pow(1.-max(0.,N.z),3.);
    float key=dot(N,normalize(vec3(light.x,-.77,.6)));
    float lift=dot(N,normalize(vec3(-.32,.87,.37)));
    float gloss=pow(max(0.,dot(N,normalize(vec3(-.38,-.6,.7)))),15.);

    // Soft ink-black swim knit with narrow raglan seams following each
    // shoulder. Surface normals and fill light stay continuous at the cuffs.
    if(type<-.5 || (type>.5&&type<1.5)){
     float torso=step(.5,type);
     float u=(art.x-625.)/472.,t=(931.-art.y)/642.;
     float stripe=1.-smoothstep(.008,.035,abs(abs(u)-(.61+.39*(1.-smoothstep(.70,1.14,t)))));
     float ridge=.0045*sin(33.*u+67.*t)*smoothstep(.05,.19,t)*(1.-smoothstep(.35,.62,t));
     vec3 ink=vec3(.057,.067,.092)+vec3(.027,.038,.053)*key+.077*gloss+vec3(.059,.078,.095)*rim+.016*lift;
     float edge=pow(1.-abs(N.z),2.5);
     float sheen=pow(max(0.,dot(N,normalize(vec3(-.72,-.47,.29)))),4.);
     ink+=vec3(.09,.114,.151)*sheen;
     ink+=vec3(.01,.044,.062)*edge*(.5+.5*lift);
     ink+=.009*sin(pos.x*7.4+pos.y*2.11)*sin(6.6*pos.y+pos.z*.71);
     ink+=torso*.009*sin(42.*t+3.*u)*smoothstep(.20,.31,t)*(1.-smoothstep(.34,.55,t));
     ink+=torso*(ridge+.048*stripe*smoothstep(.69,.82,t));
     float zip=(1.-smoothstep(.011,.031,abs(u)))*smoothstep(.68,.7,t)*torso;
     ink+=zip*.128;
     ink+=.12*zip*(1.-smoothstep(.006,.05,abs(t-1.075)));
     ink+=.052*smoothstep(1.085,1.16,t)*torso;
     color=mix(ink,color,(1.-torso)*art.w);
     gloss*=.13;
    }
    float wave=light.y;
    float armDist=distanceToArm(elbow+vec3(3.,6.,-36.),wrist+vec3(4.,6.,-36.));
    color*=1.-.13*exp(-.0023*armDist*armDist);
    if(type<3.5)color*=1.-.116*exp(-.00295*dot(pos-head,pos-head));
    if(type<3.5||type>5.5){
     // Diffuse skylight fills the side away from the sun. Keep the
     // texture of the suit, ankle leash and watch out of the skin pass.
     float skin=smoothstep(.42,.73,color.r)*smoothstep(.26,.53,color.g);
     color=mix(color,vec3(.972,.841,.791),skin*.193);
     color*=1.00+.064*key;
     color+=vec3(.024,.016,.012)*gloss;
     color+=vec3(.004,.041,.057)*max(0.,lift)*(.48+wave*.52)*(.26+rim);
     color+=vec3(.036,.035,.032)*pow(max(0.,dot(N,normalize(vec3(-.71,-.74,.04)))),5.);
    }
    // A cool bounce from the face of the wave unifies the different
    // materials, especially on the side in shade under the upper arm.
    color+=vec3(.005,.024,.029)*clamp((pos.y+113.)*.013,0.,1.)*(1.-smoothstep(.25,.84,color.r));
    if(type>-.5)color*=mix(art.w,1.,.26*smoothstep(.37,.74,color.r));
    gl_FragColor=vec4(color*alpha,alpha);
   }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const vb=gl.createBuffer(),ib=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,vb);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
  for(const [name,count,offset] of [['P',3,0],['N',3,12],['U',4,24]]){
   const id=gl.getAttribLocation(program,name);
   gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,count,gl.FLOAT,false,40,offset)
  }
  const loc=k=>gl.getUniformLocation(program,k);
  const u=['elbow','wrist','head','light'].map(loc);
  for(const [id,key,texture] of [[0,'paint',ink],[1,'cut',surfaceMaps()]]){
   gl.activeTexture(gl.TEXTURE0+id);
   gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,texture);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.uniform1i(loc(key),id)
  }
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0,0,0,0);
  return (p,dpi)=>{
   if(canvas.width!==W*dpi){canvas.width=W*dpi;canvas.height=H*dpi}
   gl.viewport(0,0,canvas.width,canvas.height);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.bufferData(gl.ARRAY_BUFFER,vertices.subarray(0,nv*stride),gl.DYNAMIC_DRAW);
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,tri.subarray(0,nt),gl.DYNAMIC_DRAW);
   gl.uniform3fv(u[0],p.backArm.elbow);gl.uniform3fv(u[1],p.backArm.wrist);gl.uniform3fv(u[2],p.head);
   gl.uniform2f(u[3],-.53+p.trim*.65,p.load);
   gl.drawElements(gl.TRIANGLES,nt,gl.UNSIGNED_SHORT,0);
   c.drawImage(canvas,lo,hi,W,H)
  }
 }
 // The software path uses the same buffers and depth test. An unsupported
 // or interrupted WebGL context must not make the rider disappear.
 function software(){
  const tex=document.createElement('canvas'),m=tex.getContext('2d');
  tex.width=tex.height=1254;m.drawImage(ink,0,0);
  const rgb=m.getImageData(0,0,1254,1254).data;
  const mask=surfaceMaps().getContext('2d').getImageData(0,0,1254,1254).data;
  const dest=document.createElement('canvas'),s=dest.getContext('2d');
  const d=1.5,w=dest.width=Math.ceil(W*d),h=dest.height=Math.ceil(H*d);
  const depth=new Float32Array(w*h),im=s.createImageData(w,h),dst=im.data;
  return ()=>{
   const v=vertices;dst.fill(0);depth.fill(-200);
   for(let n=0;n<nt;n+=3){
    const A=tri[n]*stride,B=tri[n+1]*stride,C=tri[n+2]*stride;
    const x=(v[A]-lo)*d-.5,y=(v[A+1]-hi)*d-.5;
    const bx=(v[B]-v[A])*d,by=(v[B+1]-v[A+1])*d;
    const cx=(v[C]-v[A])*d,cy=(v[C+1]-v[A+1])*d;
    const denom=bx*cy-cx*by;
    if(Math.abs(denom)<.00001)continue;
    const x0=Math.max(0,Math.ceil(x+Math.min(0,bx,cx))),x1=Math.min(w-1,Math.floor(x+Math.max(0,bx,cx)));
    const y0=Math.max(0,Math.ceil(y+Math.min(0,by,cy))),y1=Math.min(h-1,Math.floor(y+Math.max(0,by,cy)));
    const type=v[A+8];
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
     const b=((i-x)*cy-(j-y)*cx)/denom,a=((j-y)*bx-(i-x)*by)/denom,f=1-a-b;
     if(a<0||b<0||f<0)continue;
     const at=j*w+i,z=f*v[A+2]+b*v[B+2]+a*v[C+2];
     if(z<depth[at])continue;
     const tx=(f*v[A+6]+b*v[B+6]+a*v[C+6])|0,ty=(f*v[A+7]+b*v[B+7]+a*v[C+7])|0;
     let src=(ty*1254+tx)*4;
     const open=type>=2&&type<=4;
     if(open&&mask[src+type-2]<110||type>1&&rgb[src+3]<35)continue;
     depth[at]=z;
     const light=(v[A+9]*f+v[B+9]*b+v[C+9]*a)*(1.-.055*(f*v[A+4]+b*v[B+4]+a*v[C+4]));
     if(type===1||type===-1&&v[A+9]<.5){
      const tone=24.-11.*(f*v[A+4]+b*v[B+4]+a*v[C+4]);
      dst[4*at]=tone-4;dst[4*at+1]=tone;dst[4*at+2]=tone+6;dst[4*at+3]=255;continue
     }
     if(type<2&&rgb[src+3]<115)src=4*(775*1254+358);
     const fill=type!==4&&rgb[src]>155&&rgb[src+1]>112?.23:0;
     dst[4*at]=lerp(rgb[src],248,fill)*light;dst[4*at+1]=lerp(rgb[src+1],214,fill)*light;
     dst[4*at+2]=lerp(rgb[src+2],202,fill)*light;dst[4*at+3]=type>1?rgb[src+3]:255
    }
   }
   s.putImageData(im,0,0);c.drawImage(dest,lo,hi,W,H)
  }
 }
 function createRenderer(){
  try{return renderer()||software()}catch(err){console.warn(err);return software()}
 }
 canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();engine=software();dirty=true});
 canvas.addEventListener('webglcontextrestored',()=>{engine=null;dirty=true});
 function contact(p){
  for(const foot of [p.lead,p.rear]){
   c.save();c.translate(...foot.center);c.rotate(direction(foot.heel,foot.toe));
   c.scale(.58*hypot(...sub(foot.toe,foot.heel)),9.7);
   const shade=c.createRadialGradient(0,0,.35,0,0,1);
   shade.addColorStop(0,'#341c1991');shade.addColorStop(1,'#34203200');
   c.fillStyle=shade;c.fillRect(-1,-1,2,2);c.restore()
  }
 }
 function water(r,p){
  if(!r.foregroundSpray)return;
  for(const d of r.foregroundSpray){
   const [x,y]=toPixel([d.x,d.y,d.z],r);
   const X=(x-p.origin[0])/p.B,Y=(y-p.origin[1])/p.B;
   if(X<-96||X>42||Y<-70||Y>19)continue;
   const f=clamp((96+X)*.04)*clamp((42-X)*.032)*clamp((Y+70)*.024)*clamp((19-Y)*.135);
   const radius=d.size*(1-d.age/d.max);
   c.fillStyle='rgba(242,255,255,'+clamp(f*radius*.79)+')';
   c.beginPath();c.ellipse(X,Y,radius*1.32,radius*.74,atan2(-d.vy,d.vx),0,TAU);c.fill()
  }
 }
 ink.onload=()=>{dirty=true;if(ride.initialized)poseSurfer(ride,ride.phase)};
 ink.src='assets/workbench/joy-bob.png';
 return function draw(r,phase){
  const p=solve(r,phase),{origin,B,lead,rear}=p;
  r.pose=p;r.ankle=origin;
  const dpi=clamp(Math.ceil(devicePixelRatio*B*1.15),2,4);
  if(sheet.width!==404*dpi){sheet.width=404*dpi;sheet.height=380*dpi}
  board.style.transform='translate3d('+origin[0]+'px,'+origin[1]+'px,0) scale('+B+') translate(-164px,-247px)';
  c.setTransform(dpi,0,0,dpi,202*dpi,285*dpi);c.clearRect(-202,-285,404,380);
  if(!ink.naturalWidth)return;
  nv=nt=0;legs(lead,false);legs(rear,true);trunk(p);arms(p.frontArm);arms(p.backArm);portrait(p);
  contact(p);
  if(!engine)engine=createRenderer();
  if(engine)engine(p,dpi);
  water(r,p)
 }
})();
