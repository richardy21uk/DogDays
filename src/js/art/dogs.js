const BAD = (() => {
const V=THREE.Vector3, TAU=Math.PI*2;
const W=0xf5f0e8;

// ---------- breeds + coat variants ----------
const BREEDS={
  corgi:{name:'Corgi',fur:'medium',base:0xec9a48,acc:W,muzzle:1,cheek:1,chest:1,paw:1,lowerArm:1,blaze:1,ears:'pointy',earScale:1.35,tail:'stub',legH:.42,bodyW:1.05,bodyH:1,mz:1,
    variants:[{name:'Red & White'},{name:'Sable',base:0xb8743a},{name:'Tricolour',base:0x2c2725,brow:1,browCol:0xc98a4a}]},
  shiba:{name:'Shiba',fur:'double',base:0xcf6a33,acc:0xf6efe4,muzzle:1,cheek:1,chest:1,paw:1,lowerArm:1,brow:1,ears:'pointy',tail:'curl',legH:.6,bodyW:1,bodyH:1,mz:1,
    variants:[{name:'Red'},{name:'Black & Tan',base:0x2b2522},{name:'Cream',base:0xead8b6}]},
  pug:{name:'Pug',fur:'short',base:0xe9d6b3,mask:0x3b302a,earCol:0x3b302a,wrinkle:1,ears:'rose',tail:'curl',legH:.5,bodyW:1.05,bodyH:.95,mz:.45,
    variants:[{name:'Fawn'},{name:'Black',base:0x2a2726,mask:0x1a1817,earCol:0x1a1817},{name:'Apricot',base:0xd9a66e}]},
  dachshund:{name:'Dachshund',fur:'short',base:0x3d2b25,acc:0xdf9e62,muzzle:1,brow:1,chestDots:1,paw:1,tailUnder:1,ears:'long',tail:'thin',legH:.3,bodyW:.95,bodyH:1.3,mz:1.35,
    variants:[{name:'Black & Tan'},{name:'Red',base:0xb4562a,acc:0xc06a3a},{name:'Chocolate',base:0x5a3a28,acc:0xd8a070}]},
  golden:{name:'Golden Retriever',fur:'long',base:0xe8c27c,acc:0xf3dcaa,muzzle:1,chest:1,earCol:0xd59a4c,ears:'floppy',tail:'plume',legH:.62,bodyW:1,bodyH:1.05,mz:1.05,
    variants:[{name:'Golden'},{name:'Cream',base:0xf0dcae,acc:0xf8ecd0,earCol:0xe4c48e},{name:'Dark Gold',base:0xc98d3e,earCol:0xb0702a}]},
  husky:{name:'Husky',eyeCol:0x5aa6d8,fur:'double',base:0x4b515e,acc:0xf2f2f2,muzzle:1,cheek:1,chest:1,paw:1,lowerArm:1,brow:1,eyeMask:1,blaze:1,blazeW:.03,earIn:0xd9dde3,ears:'pointy',earScale:1.1,tail:'bushy',legH:.6,bodyW:1,bodyH:1.05,mz:1,
    variants:[{name:'Black & White'},{name:'Red & White',base:0xa45a3a},{name:'Grey',base:0x8a8f99}]},
  bulldog:{name:'Bulldog',fur:'short',base:0xdca262,acc:W,muzzle:1,cheek:1,chest:1,paw:1,blaze:1,wrinkle:1,jowls:1,ears:'rose',tail:'stub',legH:.42,bodyW:1.18,bodyH:.95,mz:.5,wideHead:1.12,
    variants:[{name:'Fawn & White'},{name:'Brindle',base:0x7a5a3a},{name:'White',base:0xefe8dc}]},
  poodle:{name:'Poodle',fur:'curly',base:0xf1ece3,ears:'puff',tail:'pom',legH:.82,bodyW:.95,bodyH:1.05,mz:1.1,poodle:1,
    variants:[{name:'White'},{name:'Black',base:0x262424},{name:'Apricot',base:0xe9b98a}]}
};
const QUAL={
  hi:  {label:'Hi',  ico:d=>d===0?2:d+2,seg:14,hseg:6,cone:12,tube:24,shellMul:1},
  game:{label:'Game',ico:d=>d===0?2:3,seg:16,hseg:3,cone:12,tube:16,shellMul:.25}
};
const FUR={
  short: {shells:6, len:.014,dens:190,droop:0, curl:0},
  medium:{shells:12,len:.035,dens:120,droop:.25,curl:0},
  double:{shells:14,len:.05, dens:125,droop:.2, curl:0},
  long:  {shells:18,len:.085,dens:85, droop:.9, curl:0},
  curly: {shells:14,len:.06, dens:70, droop:0, curl:1}
};

const shade=(hex,k)=>new THREE.Color(hex).multiplyScalar(k).getHex();

// ---------- skin colours ----------
function colorFor(B,n,c,H){
  const hy=c.y-H.head, ax=Math.abs(c.x);
  switch(n){
    case 'nose':return 0x2e2826;
    case 'lidU':return shade(colorFor(B,'head',{x:.2,y:H.head+.3,z:.36},H),.86);
    case 'jaw':return shade(B.mask??(B.muzzle?B.acc:B.base),.93);
    case 'maw':return 0x4a0f18;
    case 'brow':{const k=new THREE.Color(B.base),l=k.r*.3+k.g*.6+k.b*.1;return l<.09?shade(B.acc??0xc98a4a,.9):shade(B.base,.42);}
    case 'nostril':return 0x070505;
    case 'pupil':return 0x0c0908;
    case 'lid':return 0x241a15;
    case 'shine':return 0xffffff;
    case 'eye':return shade(B.eyeCol??0x6a3a1a,.38);case 'iris':return B.eyeCol??0x7a431c;case 'iris2':return B.eyeCol?0xa9dcf5:0xb87430;case 'dot':return shade(B.mask??(B.muzzle?B.acc:B.base),.4);case 'tongueL':return 0xc9506e;case 'tooth':return 0xfffaf0;case 'claw':return 0x2a211d;case 'pad':return 0x4a3230;
    case 'ruff':return B.chest?B.acc:shade(B.base,1.07);case 'cheek':return B.cheek?B.acc:B.base;case 'tuft':return shade(B.base,1.06);
    case 'tongue':return 0xec7590;
    case 'mouth':return 0x3a1c1e;
    case 'wrinkle':return shade(B.mask&&hy<.2?B.mask:B.base,.62);
    case 'earIn':return B.earIn??0xeab2a2;
    case 'ear':return B.earCol??B.base;
    case 'muzzle':case 'jowl':return B.mask??(B.muzzle?B.acc:B.base);
    case 'head':{
      if(B.mask){const e=Math.hypot(ax-.2*H.hw,hy-.05,c.z-.4); if(e<.17||(hy<-.05&&c.z>.3&&ax<.3))return B.mask;}
      if(B.brow&&Math.hypot(ax-.17,hy-.22,c.z-.38)<.1)return B.browCol??B.acc;
      if(B.eyeMask&&Math.hypot(ax-.19,hy-.02,c.z-.4)<.16)return B.acc;
      if(B.blaze&&ax<(B.blazeW??.08)&&hy>-.05&&c.z>.1)return B.acc;
      if(B.cheek&&hy<-.06&&c.z>.08)return B.acc;
      if(B.muzzle&&B.acc&&!B.cheek&&hy<-.12&&c.z>.3)return B.acc;
      return B.base;}
    case 'torso':
      if(B.chest&&c.z>.12)return B.acc;
      if(B.chestDots&&c.z>.15&&ax>.1&&ax<.32&&Math.abs(c.y-H.torso-.25)<.13)return B.acc;
      return B.base;
    case 'arm':return (B.lowerArm&&c.y<H.shoulder-.32)?B.acc:B.base;
    case 'paw':return B.paw?B.acc:B.base;
    case 'toe':return shade(B.paw?B.acc:B.base,.38);
    case 'leg':return (B.paw&&c.y<.18)?B.acc:B.base;
    case 'tail':if(B.tail==='bushy')return (c.y>H.hip+.8||c.z<-.68&&c.y>H.hip+.42)?B.acc:B.base;return (B.tailUnder&&c.y<H.hip+.25&&c.x>.15)?B.acc:B.base;
    default:return B.base;
  }
}
function boneOf(n,c,H){
  if(['head','muzzle','nose','nostril','lid','eye','pupil','shine','tongue','ear','earIn','mouth','wrinkle','jowl','lidU','jaw','maw','brow','iris','iris2','dot','tongueL','tooth','cheek','tuft'].includes(n))return 2;
  if(n==='pom'&&c.y>H.head-.45)return 2;
  if(n==='tail'||(n==='pom'&&c.z<-.3))return 7;
  if(n==='arm'||((n==='paw'||n==='pom')&&c.y>.5))return c.x>0?3:4;
  if(n==='leg'||n==='paw'||n==='pom'||n==='toe'||n==='claw'||n==='pad')return c.x>0?5:6;
  if(n==='torso'&&c.y<H.hip+.2)return 0;
  return 1;
}

// ---------- model builder ----------
function buildDog(B,q){
  const P=[],EX=[];const ex=(p,r)=>EX.push([p[0],p[1],p[2],r]);
  const prep=g=>{g=g.index?g.toNonIndexed():g;if(g.attributes.uv)g.deleteAttribute('uv');return g;};
  const push=(g,n,face)=>{g.userData.n=n;g.userData.face=face;P.push(g);};
  const blob=(n,d,pos,sc,rot=[0,0,0])=>{const g=prep(new THREE.IcosahedronGeometry(1,q.ico(d)));
    g.applyMatrix4(new THREE.Matrix4().compose(new V(...pos),new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),new V(...sc)));push(g,n);};
  const limb=(n,a,b,r1,r2)=>{a=new V(...a);b=new V(...b);const d=b.clone().sub(a);
    const g=prep(new THREE.CylinderGeometry(r2,r1,d.length(),q.seg,q.hseg,false));
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0,1,0),d.clone().normalize()));
    const m=a.clone().add(b).multiplyScalar(.5);g.translate(m.x,m.y,m.z);push(g,n);};
  const cone=(n,pos,r,h,rot)=>{const g=prep(new THREE.ConeGeometry(r,h,q.cone,3));
    g.applyMatrix4(new THREE.Matrix4().compose(new V(...pos),new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),new V(1,1,.55)));push(g,n);};
  const tube=(n,pts,r)=>{pts.forEach(p=>ex(p,n==='mouth'?.05:.035));const g=prep(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new V(...p))),q.tube,r,6,false));push(g,n);
    blob(n,0,pts[0],[r,r,r]);blob(n,0,pts[pts.length-1],[r,r,r]);};
  // one smooth, tapered tail: a tube swept along a curve with a radius for each point
  const sweep=(pts,rs)=>{const cv=new THREE.CatmullRomCurve3(pts.map(p=>new V(...p))),n=30,m=14,g=new THREE.TubeGeometry(cv,n,1,m,false),p=g.attributes.position,c=new V(),w=new V();
    const rad=t=>{const f=t*(rs.length-1),i=Math.min(rs.length-2,Math.floor(f)),k=f-i,s=k*k*(3-2*k);return rs[i]+(rs[i+1]-rs[i])*s;};
    for(let i=0;i<=n;i++){cv.getPointAt(i/n,c);const r=rad(i/n);for(let j=0;j<=m;j++){const q=i*(m+1)+j;w.fromBufferAttribute(p,q).sub(c).multiplyScalar(r).add(c);p.setXYZ(q,w.x,w.y,w.z);}}
    push(prep(g),'tail');const e=rs.length-1;blob('tail',1,pts[0],[rs[0],rs[0],rs[0]]);blob('tail',1,pts[e],[rs[e],rs[e],rs[e]]);};
  const strip=(n,pts,r)=>{push(prep(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new V(...p))),10,r,5,false)),n);};
  const chain=(pts,r0,r1)=>sweep(pts,pts.map((_,i)=>r0+(r1-r0)*i/(pts.length-1)));


  const L=B.legH,bw=B.bodyW,bh=B.bodyH,hw=B.wideHead??1,fl=B.poodle?1.02:1,mz=B.mz,es=B.earScale??1;
  const hip=L,torso=L+.45*bh,shoulder=L+.85*bh,head=L+1.38*bh;
  const H={hip,torso,shoulder,head,hw};

  // one egg-shaped body: rounder and fuller towards the hips, with no seam
  {const g=prep(new THREE.IcosahedronGeometry(1,q.ico(2)+2)),p=g.attributes.position,lo=torso-(hip-.15);
   for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),h=Math.hypot(x,z)||1,f=y<0?Math.pow(Math.max(0,1-Math.pow(-y,2.7)),.5)/h:1;p.setXYZ(i,x*f*.42*bw*fl,torso+y*(y<0?lo:.58*bh),z*f*.36*fl);}push(g,'torso');}
  for(const s of[-1,1]){
    limb('leg',[s*.2*bw,hip+.05,0],[s*.21*bw,.1,.03],B.poodle?.1:.15,B.poodle?.08:.11);blob('leg',1,[s*.2*bw,hip+.05,0],B.poodle?[.1,.1,.1]:[.15,.13,.15]);
    // foot: a rounded pad, three toes across the front and two neat lines between them
    const fx=s*.21*bw;blob('paw',1,[fx,.075,.07],[.128,.085,.165]);
    for(const t of[-1,0,1])blob('paw',1,[fx+t*.078,.062,.2-Math.abs(t)*.026],[.05,.06,.062]);
    for(const t of[-1,0,1]){blob('claw',0,[fx+t*.078,.05,.262-Math.abs(t)*.028],[.013,.015,.024],[.5,0,0]);blob('pad',1,[fx+t*.066,.012,.185-Math.abs(t)*.03],[.026,.013,.03]);}blob('pad',1,[fx,.004,.07],[.07,.016,.062]);
    for(const t of[-1,1]){const l=[];for(let i=0;i<=6;i++){const a=(105-i*19)*Math.PI/180;l.push([fx+t*.0385,.062+.0445*Math.sin(a),.187+.0485*Math.cos(a)]);}strip('toe',l,.0055);}
    const sh=[s*(B.poodle?.43:.36)*bw,shoulder,.08],hand=[s*.2,shoulder-.55,.36];
    limb('arm',sh,hand,.1,.09);
    if(B.poodle){blob('pom',1,[s*.21*bw,.22,.04],[.17,.15,.17]);}
  }
  // head + face
  blob('head',2,[0,head,0],[.56*hw,.5,.5]);
  const M={x:0,y:head-.14,z:.38+.06*mz,rx:.27*hw,ry:.19,rz:.17*mz+.06};
  blob('muzzle',1,[M.x,M.y,M.z],[M.rx,M.ry,M.rz]);
  const onM=(x,y,o=.006)=>{const k=1-(x/M.rx)**2-((y-M.y)/M.ry)**2;return [x,y,M.z+M.rz*Math.sqrt(Math.max(0,k))+o];};
  const noseY=head-.06;
  const NZ=M.z+M.rz-.01;
  blob('nose',2,[0,noseY,NZ],[.11,.075,.075]);
  blob('nose',1,[0,noseY+.035,NZ-.02],[.095,.04,.07]);
  for(const s of[-1,1])blob('nostril',1,[s*.04,noseY-.012,NZ+.062],[.026,.015,.012],[0,s*.5,s*.35]);
  blob('shine',1,[-.02,noseY+.04,NZ+.055],[.03,.012,.01],[-.4,0,0]);ex([0,noseY,M.z+M.rz-.01],.14);
  // carved smile: philtrum + upturned corners
  const my=M.y-.07;
  tube('mouth',[onM(0,noseY-.06),onM(0,my)],.012);
  for(const s of[-1,1])tube('mouth',[onM(0,my),onM(s*.07,my-.035),onM(s*.14,my-.02),...(B.jowls?[]:[onM(s*.2,my+.04,.0)])],.013);
  const DROP=.165,TL=.14,CW=.66;                                   // how far the lip drops, how long the tongue is, where the corners are
  const lip=new THREE.CatmullRomCurve3([onM(0,my),onM(.07,my-.035),onM(.14,my-.02),onM(.2,my+.04,0)].map(p=>new V(...p))),open=t=>Math.pow(Math.max(0,1-Math.pow(t/CW,2.6)),.62);
  const LX=[];for(let i=0;i<=40;i++){const p=lip.getPoint(i/40);LX.push([p.x,p.y,p.z,open(i/40)]);}
  // the smile at a given distance from the middle: [height, depth, how far this bit of lip drops]
  const lipAt=x=>{x=Math.abs(x);for(let i=1;i<LX.length;i++)if(x<=LX[i][0]){const a=LX[i-1],b=LX[i],k=(x-a[0])/Math.max(1e-6,b[0]-a[0]);return [a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k,a[3]+(b[3]-a[3])*k];}const e=LX[LX.length-1];return [e[1],e[2],0];};
  const grinAt=x=>{const w=Math.max(0,(Math.abs(x)-.05)/.15),y=lipAt(x)[0],X=x+Math.sign(x)*.012*w,Y=y+.05*w;return [X-x,Y-y,onM(X,Y,0)[2]-onM(x,y,0)[2]+.006*w,9];};      // the corners slide up over the cheek, never into it
  P.forEach(g=>{const n=g.userData.n;if(n==='mouth')g.userData.face=q=>[grinAt(q.x),[0,0,0,0]];
    else if(n==='muzzle')g.userData.face=q=>{const [ly,,o]=lipAt(q.x),k=Math.max(0,Math.min(1,(ly+.005-q.y)/.03)),f=Math.max(0,Math.min(1,(q.z-M.z+.05)/.1));return [[0,-DROP*Math.max(o,.0)*k*f,-.015*k*f,4],[0,0,0,0]];};});
  const flap=(n,nu,nv,fn,ring)=>{const pos=[],A=[],Bb=[],id=[];for(let i=0;i<=nv;i++)for(let j=0;j<=nu;j++){const [p,a,b]=fn(j/nu,i/nv);pos.push(...p);A.push(...a,4);Bb.push(...b);}
    for(let i=0;i<nv;i++)for(let j=0;j<nu;j++){const a=i*(nu+1)+j,b=a+1,c=a+nu+1,d=c+1;id.push(a,c,b,b,c,d);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('fA',new THREE.Float32BufferAttribute(A,4));g.setAttribute('fB',new THREE.Float32BufferAttribute(Bb,4));g.setIndex(id);push(prep(g),n);};
  // inside of the mouth: shut, it's folded flat behind the smile
  const cx=lip.getPoint(CW).x;
  flap('maw',28,5,(u,v)=>{const x=(u*2-1)*cx,[y,z,o]=lipAt(x);return [[x,y,z-.004],[0,-DROP*o*v,.007-.004*Math.sin(Math.PI*v)],grinAt(x)];});
  // lower lip: lies on the smile until the mouth opens
  {const N=36,R=6,r=.0115;flap('mouth',R,N,(u,v)=>{const x=(v*2-1)*cx,e=.004,[y,z,o]=lipAt(x),a=u*TAU,h=lipAt(x+e),l=lipAt(x-e),t=new V(2*e,h[0]-l[0],0).normalize();return [[x-t.y*Math.cos(a)*r,y+t.x*Math.cos(a)*r,z-.003+Math.sin(a)*r],[0,-DROP*o,.004],grinAt(x)];});}
  // tongue: root inside the mouth, over the lower lip and down. Tucked in, it hides behind the smile
  {const W=.066,th=.024;flap('tongue',18,12,(u,v)=>{const a=-u*TAU,c=Math.cos(a),q=Math.sin(a),w=v<.5?.86+.28*v:Math.sqrt(Math.max(0,1-((v-.5)/.5)**2)),x=W*w*c,y=lipAt(.045)[0]+.004,z=onM(x,y,0)[2],t=th*(.35+.65*Math.sin(Math.PI*Math.min(1,.15+v*.8)))*q*w;
    return [[x,y,z-.016],[0,-DROP*(.5+.42*v),lipAt(x)[1]-z+.054+t*.55],[0,-TL*v,.018+.016*Math.sin(Math.PI*v*.8)+t,10]];});}
  // a crease down the tongue, and a pair of little fangs that only show when the mouth opens
  {const W=.007;flap('tongueL',2,8,(u,v)=>{const x=(u*2-1)*W*(1-v*.5),V=.06+v*.72,y=lipAt(.045)[0]+.004,z=onM(x,y,0)[2],t=.024*(.35+.65*Math.sin(Math.PI*Math.min(1,.15+V*.8)));return [[x,y,z-.0165],[0,-DROP*(.5+.42*V),lipAt(x)[1]-z+.054+t*.55+.0025],[0,-TL*V,.018+.016*Math.sin(Math.PI*V*.8)+t+.0025,10]];});}
  for(const s of[-1,1])flap('tooth',10,4,(u,v)=>{const a=-u*TAU,r=.017*(1-v*.92),x=s*.082+Math.cos(a)*r,[y,z]=lipAt(s*.082);return [[x,y+.004,z-.014],[0,-.055*v,.026+Math.sin(a)*r],grinAt(s*.082)];});
  // whisker spots
  if(!B.poodle)for(const s of[-1,1])for(const [x,y] of[[.105,.03],[.15,.012],[.125,-.022]]){const q=onM(s*x*hw,M.y+y,0),n=new V(q[0]/M.rx**2,(q[1]-M.y)/M.ry**2,(q[2]-M.z)/M.rz**2).normalize();blob('dot',0,[q[0]-n.x*.004,q[1]-n.y*.004,q[2]-n.z*.004],[.0095,.0095,.0095]);}
  ex([0,my-.05,M.z+M.rz*.8],.13);for(const s of[-1,1])ex(onM(s*.1,my-.06),.09);
  if(B.jowls)for(const s of[-1,1]){blob('jowl',1,[s*.17*hw,M.y-.09,M.z+.02],[.14,.12,.12]);P[P.length-1].userData.face=q=>[[0,-.05*Math.max(0,Math.min(1,(M.y-.04-q.y)/.1)),0,4],[0,0,0,0]];}
  const onHead=(x,y,o=.004)=>{const k=1-(x/(.56*hw))**2-((y-head)/.5)**2;return [x,y,.5*Math.sqrt(Math.max(0,k))+o];};
  if(B.wrinkle){const rows=B.jowls?[.24,.31]:[.2,.27,.34];
    for(const r of rows){const w=.16;tube('wrinkle',[onHead(-w,head+r-.03),onHead(-w/2,head+r),onHead(0,head+r-.015),onHead(w/2,head+r),onHead(w,head+r-.03)],.011);}
    tube('wrinkle',[onHead(-.09,head+.12),onHead(0,head+.17),onHead(.09,head+.12)],.01);}
  const flopEar=(s,x0,y0,len,w0,w1,splay)=>{const g=prep(new THREE.IcosahedronGeometry(1,3)),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),t=(1-y)/2,w=(w0+(w1-w0)*Math.sin(Math.min(1,t*1.25)*Math.PI/2))*(y>-.2?1:1),hang=Math.sin(Math.min(1,t*2.2)*Math.PI/2);
      const F=.75*hang,dx=x*s*.062*(1-.3*t),dz=z*w;p.setXYZ(i,s*(x0+.1*hang+splay*.45*t-.1*t*t+dx*Math.cos(F)-dz*Math.sin(F)),y0-len*(t-.05*(1-hang))+.03*Math.cos(z*2)*t,.0+dz*Math.cos(F)+dx*Math.sin(F)*.5+.05*t*t);}push(g,'ear');};
  for(const s of[-1,1]){
    const ex=s*.19*hw;
    // eyes are shallow domes laid on the skull itself, so they follow its curve and never stick out like a ball on a hoop
    const ey=head+.075,RX=.08,RY=.094,nrm=(x,y)=>{const z=onHead(x,y,0)[2];return new V(x/(.56*hw)**2,(y-head)/.25,z/.25).normalize();};
    // a point on the eye: u,v run -1..1 across it, lift is the height above the skin along the skull's own normal
    const on=(u,v,lift)=>{const x=ex+u*RX,y=ey+v*RY,n=nrm(x,y),q=onHead(x,y,0);return [q[0]+n.x*lift,q[1]+n.y*lift,q[2]+n.z*lift];};
    const dome=(u,v)=>.03*Math.sqrt(Math.max(0,1-u*u-v*v))-.002;
    const disc=(n,cu,cv,ru,rv,extra,bulge=0)=>{const R=5,G=24,pos=[],id=[];for(let i=0;i<=R;i++)for(let j=0;j<G;j++){const t=i/R,a=j/G*TAU,u=cu+Math.cos(a)*ru*t,v=cv+Math.sin(a)*rv*t;pos.push(...on(u,v,dome(u,v)+(i===R?-.002:extra+bulge*Math.sqrt(1-t*t))));}
      for(let i=0;i<R;i++)for(let j=0;j<G;j++){const a=i*G+j,b=i*G+(j+1)%G,c=a+G,d=b+G;if(i)id.push(a,c,b);id.push(b,c,d);}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(id);g.computeVertexNormals();push(prep(g),n);};
    EX.push([...on(0,0,.02),.13]);
    disc('eye',0,0,1,1,0);
    const du=k=>{const a=on(.5,0,0),b=on(-.5,0,0);return [(a[0]-b[0])*k,(a[1]-b[1])*k,(a[2]-b[2])*k];},dv=k=>{const a=on(0,.5,0),b=on(0,-.5,0);return [(a[0]-b[0])*k,(a[1]-b[1])*k,(a[2]-b[2])*k];},look=k=>()=>[[...du(.36*k),5],[...dv(.3*k),6]];
    disc('iris',-s*.05,-.02,.78,.8,.0035);P[P.length-1].userData.face=look(.8);disc('iris2',-s*.05,-.2,.62,.5,.0052);P[P.length-1].userData.face=look(.8);
    disc('pupil',-s*.06,-.0,.47,.52,.0085);P[P.length-1].userData.face=look(1);
    disc('shine',.27,.34,.25,.23,.0135,.003);P[P.length-1].userData.face=look(.45);
    disc('shine',-.27,-.33,.11,.1,.0135,.002);P[P.length-1].userData.face=look(.45);
    // eyelids: a curved shutter folded up under the rim, with a dark lash edge; it swings out over the eyeball as it closes
    const shut=(n,s0,s1,open,closed,ch,bch)=>{const NU=14,NV=n==='lid'?1:5,pos=[],A=[],Bb=[],id=[];for(let i=0;i<=NV;i++)for(let j=0;j<=NU;j++){const u=-1+2*j/NU,t=s0+(s1-s0)*i/NV,r=Math.sqrt(Math.max(0,1-u*u)),uu=u*1.07,vo=open(r,t),vc=closed(r,t),L=n==='lid'?.022:.018,o=on(uu,vo,dome(u,Math.max(-r,Math.min(r,vo)))+L),c=on(uu,vc,dome(u,Math.max(-r,Math.min(r,vc)))+L),vm=(vo+vc)/2,m=on(uu,vm,dome(u,Math.max(-r,Math.min(r,vm)))+L+.004);pos.push(...o);A.push(c[0]-o[0],c[1]-o[1],c[2]-o[2],ch);Bb.push(m[0]-(o[0]+c[0])/2,m[1]-(o[1]+c[1])/2,m[2]-(o[2]+c[2])/2,bch);}
      for(let i=0;i<NV;i++)for(let j=0;j<NU;j++){const a=i*(NU+1)+j,b=a+1,c=a+NU+1,d=c+1;id.push(...(ch===3?[a,b,c,b,d,c]:[a,c,b,b,c,d]));}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('fA',new THREE.Float32BufferAttribute(A,4));g.setAttribute('fB',new THREE.Float32BufferAttribute(Bb,4));g.setIndex(id);g.computeVertexNormals();push(prep(g),n);};
    const cu=s<0?1:2,uo=(r,t)=>r*(1.08-t*.2),uc=(r,t)=>r*(1.08-t*2.02),lo=(r,t)=>-r*(1.08-t*.12),lc=(r,t)=>-r*1.08+t*(r*1.02);
    shut('lidU',0,.93,uo,uc,cu,cu+10);shut('lid',.9,1,uo,uc,cu,cu+10);shut('lidU',0,1,lo,lc,3,13);
    // brows
    {const bp=[-.95,-.35,.3,.95].map((u,i)=>{const q=on(u,[1.42,1.66,1.66,1.4][i],.012);return new V(...q);}),g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bp),14,.019,7,false),p=g.attributes.position,cv=new THREE.CatmullRomCurve3(bp),c=new V();
      for(let i=0;i<=14;i++){cv.getPointAt(i/14,c);const w=.45+.75*Math.sin(Math.PI*Math.min(1,.12+i/14*.8));for(let j=0;j<=7;j++){const k=i*8+j;p.setXYZ(k,c.x+(p.getX(k)-c.x)*w,c.y+(p.getY(k)-c.y)*w*1.25,c.z+(p.getZ(k)-c.z)*w);}}
      push(prep(g),'brow',q=>{const k=Math.max(-1,Math.min(1,(q.x*s-.19*hw)/RX));return [[...dv(.42),7],[...dv(.5*k),8]];});}
    {const c=[];for(let j=0;j<20;j++){const a=j/20*TAU;c.push(new V(...on(Math.cos(a)*1.02,Math.sin(a)*1.02,.002)));}push(prep(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c,true),32,.0105,6,true)),'lid');}
    switch(B.ears){
      case 'pointy':cone('ear',[s*.3,head+.42+.04*es,-.02],.18*es,.42*es,[0,0,-s*.3]);cone('earIn',[s*.29,head+.4+.04*es,.04],.12*es,.3*es,[0,0,-s*.3]);break;
      case 'floppy':flopEar(s,.47,head+.2,.58,.115,.185,.2);break;
      case 'long':flopEar(s,.47,head+.18,.9,.105,.215,.12);break;
      case 'rose':{const pug=B.mz<.48,w=pug?.15:.14,l=pug?.3:.25,g=prep(new THREE.IcosahedronGeometry(1,3)),p=g.attributes.position;   // one soft triangle per side, hinged on top of the skull and folded over
        for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),t=(1-y)/2,wd=w*(1-.42*t);p.setXYZ(i,x*wd,-t*l+.02*Math.sin(t*3),z*.034+.1*t*t-.03*t);}
        g.applyMatrix4(new THREE.Matrix4().compose(new V(s*(pug?.355:.39)*hw,head+(pug?.385:.375),pug?.13:.07),new THREE.Quaternion().setFromEuler(new THREE.Euler(pug?-.7:-.55,s*(pug?.55:.75),s*(pug?.34:.55),'YXZ')),new V(1,1,1)));push(g,'ear');break;}
      case 'puff':blob('ear',1,[s*.56,head-.22,-.02],[.16,.36,.17],[0,0,s*.1]);break;
    }
  }
  const lock=(n,p,dir,out,len,w)=>{const g=prep(new THREE.IcosahedronGeometry(1,2)),a=g.attributes.position,D=new V(...dir).normalize(),O=new V(...out).normalize(),X=new V().crossVectors(D,O).normalize();O.crossVectors(X,D);
    for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),t=(y+1)/2,k=w*Math.pow(1-t,.55)*(1.15-.15*t)+.002;const q=new V(...p).addScaledVector(D,t*len).addScaledVector(X,x*k*1.0).addScaledVector(O,z*k*.55+Math.sin(t*2.6)*len*.12-t*t*len*.05);a.setXYZ(i,q.x,q.y,q.z);}push(g,n);};
  const coat={double:1,medium:1,long:1.15}[B.fur];
  if(coat){const tz=y=>.36*fl*Math.sqrt(Math.max(0,1-((y-torso)/(.58*bh))**2)),tx=.42*bw*fl;
    for(const [x,dy,l,w] of[[-.2,.0,.2,.075],[.2,.0,.2,.075],[-.105,-.03,.25,.08],[.105,-.03,.25,.08],[0,-.045,.29,.088],[-.055,.05,.2,.075],[.055,.05,.2,.075]]){const y=shoulder+.0+dy*bh,z=tz(y)*Math.sqrt(Math.max(0,1-(x/tx)**2));lock('ruff',[x,y,z-.035],[x*.5,-1,.16],[x*1.2,.1,1],l*coat,w);}
    if(B.ears==='pointy')for(const s of[-1,1])for(const [y,z,l,a,w] of[[-.1,.06,.27,1.02,.13],[-.2,.1,.24,1.2,.12]]){const k=Math.sqrt(Math.max(0,1-(y/.5)**2-(z/.5)**2));lock('cheek',[s*.56*hw*k*.84,head+y,z],[s*Math.cos(a),-Math.sin(a),-.1],[s*.6,.2,1],l,w);}}
  if(B.poodle)blob('pom',1,[0,head+.46,-.03],[.44,.3,.42]);
  const y=hip;
  switch(B.tail){
    case 'bushy':sweep([[0,y+.14,-.27],[0,y+.26,-.47],[0,y+.5,-.62],[.01,y+.76,-.66],[.03,y+.96,-.57],[.05,y+1.0,-.42],[.06,y+.93,-.33]],[.085,.125,.165,.18,.165,.12,.03]);break;
    case 'curl':chain([[0,y+.18,-.32],[0,y+.38,-.5],[0,y+.6,-.52],[.02,y+.74,-.4],[.05,y+.72,-.26],[.08,y+.6,-.22]],.09,.06);break;
    case 'plume':sweep([[0,y+.16,-.29],[.06,y+.26,-.5],[.15,y+.4,-.69],[.25,y+.58,-.82],[.34,y+.76,-.87],[.4,y+.9,-.84]],[.08,.1,.135,.15,.115,.02]);break;
    case 'stub':chain([[0,y+.16,-.33],[0,y+.22,-.42]],.09,.08);break;
    case 'thin':chain([[0,y+.15,-.32],[.15,y+.2,-.5],[.32,y+.26,-.64],[.5,y+.34,-.72],[.64,y+.44,-.74]],.08,.025);break;
    case 'pom':chain([[0,y+.18,-.32],[0,y+.36,-.46],[0,y+.52,-.54]],.05,.04);blob('pom',1,[0,y+.6,-.57],[.16,.16,.16]);break;
  }
  // weld, colour, fur mask, rigid skin weights
  const col=new THREE.Color(),v=new V(),box=new THREE.Box3(),cen=new V();
  for(let gi=0;gi<P.length;gi++){
    const n=P[gi].userData.n,F=P[gi].userData.face;P[gi].deleteAttribute('normal');
    const g=mergeVertices(P[gi],1e-4),p=g.attributes.position,N=p.count;
    g.computeBoundingBox();g.boundingBox.getCenter(cen);const bone=boneOf(n,cen,H);
    if(!g.attributes.fA){const a=new Float32Array(N*4),b=new Float32Array(N*4),ear=n==='ear'||n==='earIn',up=B.ears==='pointy'||B.ears==='rose';for(let i=0;i<N;i++){let f=null;if(F){v.fromBufferAttribute(p,i);f=F(v);}else if(ear){v.fromBufferAttribute(p,i);const s=Math.sign(v.x)||1,w=up?Math.max(0,(v.y-(H.head+.24))/.5):Math.max(0,(H.head+.12-v.y)/.5);f=up?[[s*.1*w,-.08*w,-.2*w,14],[0,0,0,0]]:[[s*.1*w,.05*w,-.12*w,14],[0,0,0,0]];}if(f){a.set(f[0],i*4);b.set(f[1],i*4);}}g.setAttribute('fA',new THREE.BufferAttribute(a,4));g.setAttribute('fB',new THREE.BufferAttribute(b,4));}
    const ca=new Float32Array(N*3),si=new Uint16Array(N*4),sw=new Float32Array(N*4);
    for(let i=0;i<N;i++){v.fromBufferAttribute(p,i);col.setHex(colorFor(B,n,v,H));ca.set([col.r,col.g,col.b],i*3);si[i*4]=bone;sw[i*4]=1;}
    const fm={eye:0,pupil:0,shine:0,nose:0,nostril:0,lid:0,lidU:0,jaw:.4,maw:0,brow:0,tongue:0,mouth:0,wrinkle:0,toe:0,earIn:.25,muzzle:.55,jowl:.55,paw:.7,iris:0,iris2:0,dot:0,tongueL:0,tooth:0,claw:0,pad:0}[n]??1;
    g.setAttribute('color',new THREE.BufferAttribute(ca,3));
    g.setAttribute('gloss',new THREE.BufferAttribute(new Float32Array(N).fill({eye:.95,iris:.95,iris2:.95,tongueL:.5,tooth:.8,claw:.6,pad:.3,pupil:.95,shine:1,nose:.6,nostril:.3,tongue:.55,lid:.3,maw:.5}[n]??0),1));
    g.setAttribute('furMask',new THREE.BufferAttribute(new Float32Array(N).fill(fm),1));
    g.setAttribute('pt',new THREE.BufferAttribute(new Float32Array(N).fill((n==='ear'||n==='earIn')?(cen.x>0?8:9):bone),1));
    g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));
    g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));
    g.userData.n=n;P[gi]=g;
  }
  const geo=mergeGeometries(P);geo.computeVertexNormals();
  // the folded-away parts of the mouth are lit by the shape they have when open
  {let off=0;const nn=geo.attributes.normal;for(const g of P){const n=g.attributes.position.count;if(['maw','tongue','tongueL','tooth'].includes(g.userData.n)){const c=new THREE.BufferGeometry(),p=g.attributes.position.array.slice(),a=g.attributes.fA.array,b=g.attributes.fB.array,k=g.userData.n[0]==='m'||g.userData.n==='tooth'?0:1;for(let i=0;i<n;i++)for(let j=0;j<3;j++)p[i*3+j]+=a[i*4+j]+b[i*4+j]*k;c.setAttribute('position',new THREE.BufferAttribute(p,3));c.setIndex(g.index);c.computeVertexNormals();for(let i=0;i<n;i++)nn.setXYZ(off+i,c.attributes.normal.getX(i),c.attributes.normal.getY(i),c.attributes.normal.getZ(i));}off+=n;}}
  {const a=geo.attributes.fA.array,pp=geo.attributes.position,nn=geo.attributes.normal,t=new V();for(let i=0;i<pp.count;i++){const c=a[i*4+3];if(c>=1&&c<=3){t.set(pp.getX(i)/(.56*hw)**2,(pp.getY(i)-head)/.25,pp.getZ(i)/.25).normalize();nn.setXYZ(i,t.x,t.y,t.z);}}}      // folded eyelids have no shape of their own to light, so they borrow the skull's
  {const pp=geo.attributes.position,fm=geo.attributes.furMask,t=new V();
   for(let i=0;i<pp.count;i++){t.fromBufferAttribute(pp,i);for(const e of EX)if(Math.hypot(t.x-e[0],t.y-e[1],t.z-e[2])<e[3]){fm.setX(i,0);break;}}}
  // box-projected UVs (used by exported fur layers)
  const pp=geo.attributes.position,nn=geo.attributes.normal,uv=new Float32Array(pp.count*2);
  for(let i=0;i<pp.count;i++){const ax=Math.abs(nn.getX(i)),ay=Math.abs(nn.getY(i)),az=Math.abs(nn.getZ(i));
    const X=pp.getX(i),Y=pp.getY(i),Z=pp.getZ(i);let a,b;
    if(ax>=ay&&ax>=az){a=Z;b=Y;}else if(ay>=az){a=X;b=Z;}else{a=X;b=Y;}uv[i*2]=a*2;uv[i*2+1]=b*2;}
  geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  // skeleton pivots
  const piv=[[0,hip,0],[0,hip+.1,0],[0,shoulder+.05,0],[(B.poodle?.43:.36)*bw,shoulder,.08],[-(B.poodle?.43:.36)*bw,shoulder,.08],[.2*bw,hip,0],[-.2*bw,hip,0],[0,hip+.18,-.32]];
  const parent=[-1,0,1,1,1,0,0,0];
  return {geo,H,piv,parent,EX};
}

// ---------- animations ----------
function clips(pre,H){
  const q=(x,y,z)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z)).toArray();
  const R=(b,t,e)=>new THREE.QuaternionKeyframeTrack(pre+b+'.quaternion',t,e.flatMap(a=>q(...a)));
  const P=(b,t,p)=>new THREE.VectorKeyframeTrack(pre+b+'.position',t,p.flat());
  const h=H.hip,wag=(T,a)=>R('tail',[0,T/4,T/2,3*T/4,T],[[0,0,0],[0,a,0],[0,0,0],[0,-a,0],[0,0,0]]);
  return [
    new THREE.AnimationClip(pre+'idle',2,[R('spine',[0,1,2],[[0,0,0],[.04,0,0],[0,0,0]]),R('head',[0,.5,1,1.5,2],[[0,0,0],[0,0,.06],[0,0,0],[0,0,-.06],[0,0,0]]),wag(1,.45),P('root',[0,1,2],[[0,h,0],[0,h-.015,0],[0,h,0]])]),
    new THREE.AnimationClip(pre+'run',.6,[R('legL',[0,.3,.6],[[.75,0,0],[-.75,0,0],[.75,0,0]]),R('legR',[0,.3,.6],[[-.75,0,0],[.75,0,0],[-.75,0,0]]),
      R('armL',[0,.3,.6],[[-.15,0,0],[.15,0,0],[-.15,0,0]]),R('armR',[0,.3,.6],[[.15,0,0],[-.15,0,0],[.15,0,0]]),
      R('spine',[0,.3,.6],[[.12,0,.04],[.12,0,-.04],[.12,0,.04]]),P('root',[0,.15,.3,.45,.6],[[0,h,0],[0,h+.08,0],[0,h,0],[0,h+.08,0],[0,h,0]]),wag(.3,.6)]),
    new THREE.AnimationClip(pre+'shoot',.45,[R('armL',[0,.06,.45],[[-.85,0,0],[-1.05,0,0],[-.85,0,0]]),R('armR',[0,.06,.45],[[-.85,0,0],[-1.05,0,0],[-.85,0,0]]),
      R('spine',[0,.06,.45],[[0,0,0],[-.08,0,0],[0,0,0]]),R('head',[0,.06,.45],[[0,0,0],[-.06,0,0],[0,0,0]]),wag(.45,.3)]),
    new THREE.AnimationClip(pre+'hit',.5,[R('spine',[0,.1,.5],[[0,0,0],[-.35,0,.1],[0,0,0]]),R('head',[0,.1,.5],[[0,0,0],[-.3,0,-.15],[0,0,0]]),
      R('armL',[0,.1,.5],[[0,0,0],[-.4,0,.3],[0,0,0]]),R('armR',[0,.1,.5],[[0,0,0],[-.4,0,-.3],[0,0,0]])]),
    new THREE.AnimationClip(pre+'death',1.2,[R('root',[0,.9,1.2],[[0,0,0],[-1.5,0,0],[-1.45,0,0]]),P('root',[0,.9,1.2],[[0,h,0],[0,.38,-.1],[0,.36,-.1]]),
      R('legL',[0,.9],[[0,0,0],[.5,0,.3]]),R('legR',[0,.9],[[0,0,0],[.4,0,-.3]]),R('armL',[0,.9],[[0,0,0],[-1.2,0,.6]]),R('armR',[0,.9],[[0,0,0],[-1.1,0,-.6]]),
      R('head',[0,.9],[[0,0,0],[.3,.4,0]]),R('tail',[0,.9],[[0,0,0],[.6,0,0]])])
  ];
}

// ---------- materials ----------
const baseMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92});
baseMat.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float gloss;varying float vGloss;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGloss=gloss;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vGloss;')
    .replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=mix(.8,1.,step(.5,vGloss));')
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.12,vGloss);');};
function shellMat(st,h,EX){
  const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95});
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,{excl:{value:Array.from({length:32},(_,i)=>new THREE.Vector4(...(EX[i]??[0,0,0,0])))},nEx:{value:Math.min(32,EX.length)},shellH:{value:h},furLen:{value:st.len},dens:{value:st.dens},droop:{value:st.droop},curl:{value:st.curl}});
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float furMask;uniform float shellH,furLen,droop;varying vec3 vOP;varying float vMask;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vOP=position;vMask=furMask;
        transformed+=normalize(normal)*furLen*shellH*furMask;
        transformed.y-=droop*furLen*shellH*shellH*furMask;`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
      uniform float shellH,dens,curl;uniform vec4 excl[32];uniform int nEx;varying vec3 vOP;varying float vMask;
      float h3(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        if(vMask<.5)discard;
        for(int i=0;i<32;i++){if(i>=nEx)break;if(distance(vOP,excl[i].xyz)<excl[i].w)discard;}
        vec3 q=vOP*dens;
        if(curl>.5)q+=vec3(sin(shellH*9.+vOP.y*30.),cos(shellH*9.+vOP.x*30.),0.)*.45;
        vec3 c=floor(q);vec3 l=fract(q)-.5;float h=h3(c);
        if(h<.08||length(l)*2.>(1.-shellH)*(.55+.65*h))discard;
        diffuseColor.rgb*=mix(.62,1.1,shellH)*(.9+.2*h);`);
  };
  m.customProgramCacheKey=()=>'shellfur';
  return m;
}
//const wireMat=new THREE.MeshBasicMaterial({color:0x1b4f8f,wireframe:true,transparent:true,opacity:.9});
//const ghostMat=new THREE.MeshBasicMaterial({color:0xeaf3fb,transparent:true,opacity:.35,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});


return { BREEDS, QUAL, FUR, buildDog, shellMat, baseMat };
})();

const BD_KEY = { Corgi: 'corgi', Shiba: 'shiba', Pug: 'pug', Golden: 'golden', Dachshund: 'dachshund', Husky: 'husky', Bulldog: 'bulldog', Poodle: 'poodle' };
const BD_SIZE = { Corgi: 0.95, Shiba: 0.98, Pug: 0.9, Golden: 1.08, Dachshund: 0.95, Husky: 1.05, Bulldog: 1.0, Poodle: 1.02 };
const BD_CACHE = {};
// one arm in two halves that share a round elbow of the same width, so it bends without a gap or a bulge
function bdArm(B, half, like) {
  const thin = B.poodle ? 0.9 : 1, rS = 0.158 * thin, rE = 0.128 * thin, rW = 0.108 * thin, base = new THREE.Color(B.base), acc = new THREE.Color(B.acc ?? B.base), paw = B.paw ? acc : base, line = paw.clone().multiplyScalar(0.3);
  const limb = (r0, r1, len, col) => {      // round cap, gentle taper, round cap
    const pts = [], N = 7; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI / 2; pts.push(new THREE.Vector2(Math.sin(a) * r0 + 1e-4, Math.cos(a) * r0)); }
    for (let i = 1; i < 6; i++) { const t = i / 6; pts.push(new THREE.Vector2(r0 + (r1 - r0) * t * t * (3 - 2 * t), -len * t)); }
    for (let i = 0; i <= N; i++) { const a = i / N * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * r1 + 1e-4, -len - Math.sin(a) * r1)); }
    return paint(new THREE.LatheGeometry(pts.reverse(), 20), col);
  };
  const paint = (g, col, gl = 0) => { const p = g.attributes.position, n = p.count, c = new Float32Array(n * 3), t = new THREE.Color(); for (let i = 0; i < n; i++) { (typeof col === 'function' ? col(t, p.getY(i)) : t.copy(col)); c.set([t.r, t.g, t.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('gloss', new THREE.BufferAttribute(new Float32Array(n).fill(gl), 1)); g.setAttribute('furMask', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1)); g.setAttribute('pt', new THREE.BufferAttribute(new Float32Array(n), 1)); return g; };
  const ball = (x, y, z, sx, sy, sz, col) => { const g = new THREE.SphereGeometry(1, 18, 12); g.scale(sx, sy, sz); g.translate(x, y, z); return paint(g, col); };
  const upper = limb(rS, rE, half, base);
  const start = B.lowerArm ? 0.1 : half * 0.72, fade = (t, y) => t.copy(base).lerp(paw, B.lowerArm || B.paw ? THREE.MathUtils.smoothstep(-y, start, start + 0.12) : 0);
  const py = -half, k = 1.12 * thin + (B.poodle ? 0.14 : 0), lo = [limb(rE, rW, half - 0.02, fade), ball(0, py, 0, 0.13 * k, 0.115 * k, 0.12 * k, paw)];
  for (const t of [-1, 0, 1]) lo.push(ball(t * 0.078 * k, py - (0.108 - Math.abs(t) * 0.018) * k, 0.012, 0.052 * k, 0.062 * k, 0.072 * k, paw));   // three toes at the tip
  for (const t of [-1, 1]) lo.push(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-20, 10, 40, 70, 90, 110, 140, 170, 200].map(d => { const a = d * Math.PI / 180; return new THREE.Vector3(t * 0.0385 * k, py - (0.099 + 0.0465 * Math.sin(a)) * k, 0.012 + 0.0545 * k * Math.cos(a)); })), 16, 0.0065, 5, false), line));
  if (B.poodle) lo.push(ball(0, py + 0.17, 0, 0.17, 0.155, 0.17, base));
  const lower = mergeGeometries(lo); for (const g of [upper, lower]) { for (const a in like.attributes) if (!g.attributes[a] && a !== 'skinIndex' && a !== 'skinWeight') g.setAttribute(a, new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * like.attributes[a].itemSize), like.attributes[a].itemSize)); g.computeBoundingSphere(); }
  return { upper, lower };
}
function bdParts(name, coat = 0) {
  const ck = name + '#' + coat; if (BD_CACHE[ck]) return BD_CACHE[ck];
  const key = BD_KEY[name] || 'husky', R = BAD.BREEDS[key], B = { ...R, ...(R.variants[coat] || R.variants[0]) }, q = BAD.QUAL.game;
  const { geo, H, piv, EX } = BAD.buildDog(B, q), S = 1.25;
  const pt = geo.attributes.pt.array, idx = geo.index.array, groups = {};
  for (let i = 0; i < idx.length; i += 3) { const k = pt[idx[i]]; (groups[k] = groups[k] || []).push(idx[i], idx[i + 1], idx[i + 2]); }
  const hand = s => [s * .2, H.shoulder - .55, .36];
  const pivOf = { 0: piv[0], 1: piv[0], 2: piv[2], 3: piv[3], 4: piv[4], 5: piv[5], 6: piv[6], 7: piv[7], 8: piv[2], 9: piv[2] };
  const out = {};
  for (const k in groups) {
    const g = geo.clone(); g.setIndex(groups[+k]); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight');
    const pv = pivOf[k], M = new THREE.Matrix4().makeScale(S, S, S).multiply(new THREE.Matrix4().makeTranslation(-pv[0], -pv[1], -pv[2]));
    if (k == 3 || k == 4) { // arms hang straight down from the shoulder at rest; the game swings them to the gun
      const sgn = k == 3 ? 1 : -1, hv = hand(sgn), d = new THREE.Vector3(hv[0] - pv[0], hv[1] - pv[1], hv[2] - pv[2]).normalize();
      M.premultiply(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(d, new THREE.Vector3(0, -1, 0))));
    }
    g.applyMatrix4(M); g.computeBoundingSphere(); for (const n of ['fA', 'fB']) { const a = g.attributes[n].array; for (let i = 0; i < a.length; i++) if (i % 4 !== 3) a[i] *= S; }
    if (k == 3 || k == 4) {
      const sgn = k == 3 ? 1 : -1, hv = hand(sgn), L = Math.hypot(hv[0] - pv[0], hv[1] - pv[1], hv[2] - pv[2]) * S * 1.14, arm = bdArm(B, L / 2, geo);
      out[k + 'f'] = { geo: arm.lower, ex: [] }; out[k + 'L'] = L; out[k] = { geo: arm.upper, ex: [] }; continue;
    }
    const ex = (k == 2 || k == 8 || k == 9) ? EX.map(e => [(e[0] - pv[0]) * S, (e[1] - pv[1]) * S, (e[2] - pv[2]) * S, e[3] * S]) : [];
    out[k] = { geo: g, ex };
  }
  const st = BAD.FUR[B.fur === 'long' ? 'double' : B.fur];   // long coat read as a fuzzy halo in game; use the same coat as the others
  const res = { out, H, piv, S, B, hand, fur: { len: st.len * S, dens: st.dens / S, droop: st.droop, curl: st.curl }, shells: Math.max(3, Math.round(st.shells * q.shellMul)) };
  BD_CACHE[ck] = res; return res;
}

// painted fur: soft strand streaks and a matching bumpy normal, coarse enough to read at play distance with no fizzing
function furStrands(sh) {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFurP;').replace('#include <project_vertex>', '#include <project_vertex>\nvFurP = position;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vFurP;
    float fh(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    float fn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(mix(fh(i), fh(i + vec3(1,0,0)), f.x), mix(fh(i + vec3(0,1,0)), fh(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(fh(i + vec3(0,0,1)), fh(i + vec3(1,0,1)), f.x), mix(fh(i + vec3(0,1,1)), fh(i + vec3(1,1,1)), f.x), f.y), f.z); }
    float furN(vec3 p){ vec3 q = p * vec3(34., 10., 34.); return fn(q) * 0.7 + fn(q * 2.1 + 7.) * 0.3; }`)
  .replace('#include <color_fragment>', `#include <color_fragment>
    float furV = furN(vFurP);
    diffuseColor.rgb *= 0.88 + 0.2 * furV;`)
  .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    { float fx = dFdx(furV), fy = dFdy(furV); normal = normalize(normal - vec3(fx, fy, 0.) * 1.1); }`);
}
function bdBuildDog(cfg, collarColor) {
  const name = cfg.name, D = bdParts(name, cfg.coat | 0), { out, H, piv, S } = D;
  const g = new THREE.Group();
  // soft fur: a velvet sheen catches the light along the edges, with no speckled layers
  const lite = settings.quality === 'low' || window.__autoLow;
  const skinM = lite ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }) : new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.82, sheen: 1, sheenRoughness: 0.55, sheenColor: new THREE.Color(0.6, 0.6, 0.6) });
  const faceU = new Float32Array(16); skinM.onBeforeCompile = sh => { BAD.baseMat.onBeforeCompile(sh); furStrands(sh); sh.uniforms.fU = { value: faceU };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 fA, fB; uniform float fU[16];').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += fA.xyz * fU[int(fA.w + 0.5)] + fB.xyz * fU[int(fB.w + 0.5)];'); }; skinM.customProgramCacheKey = () => 'bdskinG' + (lite ? 'l' : 'p');
  const shellMs = [];
  const addPart = (parent, k) => {
    const P = out[k]; if (!P) return null;
    const m = new THREE.Mesh(P.geo, skinM); m.castShadow = true; m.receiveShadow = true; parent.add(m);
    for (const i of shellMs) { const sm = new THREE.Mesh(P.geo, BAD.shellMat(D.fur, i / D.shells, P.ex)); sm.raycast = () => {}; m.add(sm); }
    return m;
  };
  const at = (pv) => [pv[0] * S, pv[1] * S, pv[2] * S];
  const hipY = H.hip * S;
  const torso = new THREE.Group(); torso.position.y = hipY; g.add(torso); addPart(torso, 0); addPart(torso, 1);
  const hp = at(piv[2]), head = new THREE.Group(); head.position.set(0, hp[1], hp[2]); g.add(head); addPart(head, 2);
  const ears = []; for (const k of [8, 9]) { const e = new THREE.Group(); head.add(e); addPart(e, k); ears.push(e); }
  const legs = [5, 6].map(k => { const pv = at(piv[k]), l = new THREE.Group(); l.position.set(pv[0], pv[1], pv[2]); g.add(l); addPart(l, k); const knee = new THREE.Group(); knee.position.y = -pv[1] * 0.5; l.add(knee); l.userData.knee = knee; return l; });
  const arms = [4, 3].map(k => { const pv = at(piv[k]), a = new THREE.Group(); a.position.set(pv[0], pv[1], pv[2]); g.add(a); addPart(a, k); const L = out[k + 'L'], el = new THREE.Group(); el.position.y = -L / 2; a.add(el); addPart(el, k + 'f'); a.userData.elbow = el; a.userData.ik = { a: L / 2 }; return a; });
  const tp = at(piv[7]), tail = new THREE.Group(); tail.position.set(tp[0], tp[1], tp[2]); g.add(tail); addPart(tail, 7);
  const parts = { legs, arms, torso, head, tail, ears, eyes: [], brows: [], mouth: new THREE.Group(), cos: new THREE.Group() };
  head.add(parts.mouth); head.add(parts.cos);

  parts.neckCos = new THREE.Group(); parts.neckCos.position.set(0, (H.shoulder - 0.03) * S, 0.02); parts.neckCos.scale.set(0.97, 1, 0.8); g.add(parts.neckCos);
  const holder = new THREE.Group(); holder.position.set(0, hipY + 0.75, 0.5); g.add(holder); parts.holder = holder;
  const bombHand = buildBomb(0.75); bombHand.visible = false; g.add(bombHand); parts.bombHand = bombHand;
  const ring = new THREE.Mesh(cachedGeo('ring1.25, 1.5, 48', () => new THREE.RingGeometry(1.25, 1.5, 48)), new THREE.MeshBasicMaterial({ color: cfg.color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; g.add(ring);
  const ptr = mk(coneG(0.3, 0.6, 4), basicM(0xffffff), 0, 0.06, 1.85, g, false); ptr.rotation.x = Math.PI / 2;
  const base = BD_SIZE[name] || 1; g.scale.setScalar(base);
  const sh = piv[3], hv = D.hand(1), armLen = Math.hypot(hv[0] - sh[0], hv[1] - sh[1], hv[2] - sh[2]) * S;
  const hw = D.B.wideHead || 1, headTop = D.B.poodle ? (H.head + 0.46 - piv[2][1]) * S + 0.15 * S : (H.head - piv[2][1]) * S + 0.48 * 0.5 * S, eyeY = (H.head + 0.075 - piv[2][1]) * S, eyeZ = 0.62;
  return { group: g, parts, mats: [skinM, skinM], ring, ptr, hipY, armLen, baseScale: base, blinkT: 99999, breed: name, meshDog: true, faceU, blep: { Pug: 0.42, Bulldog: 0.34, Golden: 0.38, Husky: 0.32 }[name] || 0,
    headY: hp[1] - hipY, hatY: headTop, hatS: D.B.poodle ? 0.44 * S / 0.5 : 0.56 * hw * S * 0.877 / 0.5, hatYHead: D.B.poodle ? (H.head - piv[2][1]) * S + 0.48 * 0.5 * S : undefined, hatSHead: 0.56 * hw * S * 0.877 / 0.5, eyeY, eyeZ, faceS: 1.03 * hw, widthS: 1.015 * hw, holdZ: 0.57 };
}

// ---------- skies: a gradient dome per arena with sun glow, drifting clouds, and stars at night ----------
const SKIES = {
  park:    { top: 0x3d8ee6, hor: 0xc4e7ff, bot: 0x7fb07a, clouds: 0.55, sun: [20, 38, 14] },
  yard:    { top: 0x3f92e6, hor: 0xc8ebff, bot: 0x86b56f, clouds: 0.35, sun: [22, 34, 10] },
  snow:    { top: 0x8eb2d4, hor: 0xf0f5fa, bot: 0xdde7f0, clouds: 0.85, sun: [16, 30, 20], cloudCol: 0xf4f7fb },
  beach:   { top: 0x1a8fe8, hor: 0xb4f2ff, bot: 0x9fd8e8, clouds: 0.3, sun: [24, 40, 8] },
  night:   { top: 0x03060f, hor: 0x1b2540, bot: 0x0a0d16, clouds: 0.15, stars: 1, moon: 1, sun: [-18, 30, -22], cloudCol: 0x2a3350 },
  vet:     { top: 0x4f9ae2, hor: 0xcfeaf2, bot: 0xa9c9cc, clouds: 0.22, sun: [20, 38, 14] },
  kitchen: { top: 0x5aa4e8, hor: 0xffe6c0, bot: 0xd9c9a8, clouds: 0.22, sun: [18, 34, 18] },
  show:    { top: 0x0d0818, hor: 0x3a2a58, bot: 0x140e22, clouds: 0, stars: 0.6, sun: [12, 40, 16] },
  rooftop: { top: 0x2d356e, hor: 0xffa060, bot: 0x5a3a48, clouds: 0.5, sun: [-26, 14, -32], glow: 3.0, cloudCol: 0xffb0a0 },
};
const skyDome = (() => {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color(1, 0.95, 0.8) },
      glow: { value: 1 }, clouds: { value: 0.5 }, cloudCol: { value: new THREE.Color(1, 1, 1) }, stars: { value: 0 }, moon: { value: 0 }, time: { value: 0 }, sunK: { value: 0 }, moonK: { value: 0 }, moonDir: { value: new THREE.Vector3(0, 1, 0) }, over: { value: 0 }, flat_: { value: 0 }, overCol: { value: new THREE.Color() }, bolt: { value: 0 }, boltDir: { value: new THREE.Vector3(0, 1, 0) } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 top,hor,bot,sunCol,cloudCol,sunDir,moonDir,overCol,boltDir; uniform float glow,clouds,stars,moon,time,sunK,moonK,over,flat_,bolt; varying vec3 vDir;
      float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float a=0.5, s=0.0; for(int i=0;i<5;i++){ s+=a*n2(p); p=mat2(0.8,0.6,-0.6,0.8)*p*2.03; a*=0.5; } return s; }
      float fb3(vec2 p){ return n2(p)*0.55+n2(p*2.1+3.0)*0.3+n2(p*4.3+9.0)*0.15; }
      vec3 starry(vec2 p, float keep){ vec2 g=floor(p), f=fract(p)-0.5; float r=h2(g); if (r<keep) return vec3(0.0); vec2 o=(vec2(h2(g+3.1),h2(g+7.7))-0.5)*0.6; float m=h2(g+11.3), tw=0.65+0.35*sin(time*(1.5+m*3.0)+m*40.0); return mix(vec3(0.7,0.82,1.0),vec3(1.0,0.86,0.68),h2(g+5.0))*smoothstep(0.10+0.16*m*m,0.0,length(f-o))*(0.35+1.7*m*m)*tw; }
      // the moon: a lit ball with dark seas, craters and a shadowed edge
      vec4 moonAt(vec3 d){ vec3 m=normalize(moonDir), x=normalize(cross(vec3(0.0,1.0,0.0),m)), y=cross(m,x); vec2 p=vec2(dot(d,x),dot(d,y))/0.062; float r=dot(p,p); if (dot(d,m)<0.0||r>1.0) return vec4(0.0); vec3 N=vec3(p,sqrt(1.0-r)); vec2 q=N.xy/(0.62+0.38*N.z); float sea=smoothstep(0.42,0.62,fb3(q*1.7+vec2(4.0,1.3))), al=0.95-0.42*sea+0.14*(fb3(q*9.0)-0.5); vec3 L=normalize(vec3(0.62,0.3,0.72)), B=N;
        for (int k=0;k<2;k++){ float s=k==0?3.2:6.5; vec2 c=floor(q*s), f=fract(q*s); for (int j=0;j<2;j++) for (int i=0;i<2;i++){ vec2 g=c+vec2(float(i),float(j))-step(f,vec2(0.5)); if (h2(g+float(k)*9.0)<0.5) continue; vec2 o=g+0.5+(vec2(h2(g+1.7),h2(g+4.4))-0.5)*0.6-q*s; float R=0.16+0.2*h2(g+8.0), e=length(o)/R; float rim=smoothstep(1.35,1.0,e)*smoothstep(0.7,1.0,e); al+=rim*0.16-smoothstep(0.95,0.5,e)*0.1; B.xy+=o/R*smoothstep(1.2,0.8,e)*0.3; } }
        float lit=smoothstep(-0.08,0.5,dot(normalize(B),L)); return vec4(vec3(1.0,0.97,0.9)*al*(0.035+lit),smoothstep(1.0,0.93,r)); }
      void main(){ vec3 d=normalize(vDir); float h=d.y, open=1.0-over; vec3 sD=normalize(sunDir);
        vec3 c = h>0.0 ? mix(hor, top, pow(clamp(h,0.0,1.0),0.55)) : mix(hor, bot, clamp(-h*4.0,0.0,1.0));
        float sd = max(dot(d, sD), 0.0), ang = acos(min(sd, 1.0));
        c += sunCol * (pow(sd, 10.0) * 0.22 + pow(sd, 3.0) * 0.06) * glow * open * (moon > 0.5 ? 0.35 : 1.0);
        if (h > 0.0 && stars > 0.0 && open > 0.02) { vec2 u=d.xz/(h+0.25); vec3 pole=normalize(vec3(0.55,0.5,-0.67)); float mw=exp(-pow(dot(d,pole)*3.4,2.0)), dust=fbm(u*2.3+5.0); vec3 S=starry(u*46.0,0.945)+starry(u*85.0+7.0,0.93-0.14*mw)*0.6; c+=S*stars*open*smoothstep(0.0,0.22,h)*1.25; c+=mix(vec3(0.16,0.2,0.36),vec3(0.34,0.26,0.32),dust)*mw*smoothstep(0.3,0.75,dust)*stars*open*0.34*smoothstep(0.02,0.4,h); }
        if (sunK > 0.0) { float R=0.036, m=smoothstep(R,R*0.9,ang), limb=sqrt(max(0.0,1.0-pow(ang/R,2.0))); c += sunCol*sunK*open*(m*(9.0+7.0*limb)+exp(-ang*26.0)*1.5+exp(-ang*8.0)*0.32); }
        if (moonK > 0.0) { vec3 mD=normalize(moonDir); float ma=acos(clamp(dot(d,mD),-1.0,1.0)); vec4 m=moonAt(d); float day=1.0-moon; c = mix(c, mix(m.rgb*2.6, c+m.rgb*0.45, day), m.a*open*min(1.0,moonK*2.5)); c += vec3(0.5,0.62,0.95)*(exp(-ma*9.0)*0.22+exp(-ma*30.0)*0.3)*moon*open; }
        if (clouds > 0.0 && h > 0.0 && open > 0.02) { vec2 uv = d.xz / (h + 0.18) * 1.6 + vec2(time * 0.01, time * 0.004), to = sD.xz * 0.16; float f = fbm(uv), g = fbm(uv + to), m = smoothstep(0.52 - clouds * 0.22, 0.78, f), lit = clamp(0.62 + (f - g) * 2.6, 0.0, 1.0), edge = m * (1.0 - m) * 4.0;
          vec3 shade = mix(hor, top, 0.45) * 0.72 + cloudCol * 0.16, cl = mix(shade, cloudCol * 1.04, lit) + sunCol * (pow(sd, 6.0) * 0.28 + edge * pow(sd, 14.0) * 1.3) * (moon > 0.5 ? 0.25 : 1.0); c = mix(c, cl, m * smoothstep(0.0, 0.18, h) * 0.94 * open);
          float ci = smoothstep(0.5, 0.95, fb3(vec2(uv.x * 0.7 + uv.y * 0.35, uv.y * 3.1 - uv.x) + 11.0)); c = mix(c, cloudCol + sunCol * pow(sd, 8.0) * 0.3, ci * (1.0 - m) * smoothstep(0.08, 0.4, h) * 0.26 * open); }
        if (over > 0.0) { vec2 uv = d.xz / (max(h, 0.0) + 0.2) * 1.25 + vec2(time * 0.024, time * 0.011); float f = fbm(uv), g = fbm(uv * 2.1 - time * 0.02 + 4.0), b = 0.62 + 0.62 * (f * 0.7 + g * 0.3); vec3 o = overCol * mix(b, 1.0, max(flat_, smoothstep(0.22, 0.0, h))); o += sunCol * overCol * pow(sd, 4.0) * 0.5 * (1.0 - flat_) * step(0.5, sunK); float bd = max(dot(d, normalize(boltDir)), 0.0); o += vec3(0.62, 0.74, 1.0) * bolt * (0.1 + pow(bd, 5.0) * (0.35 + 1.6 * f * f)); c = mix(c, o, over); }
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
      `,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(250, 48, 24), mat); m.frustumCulled = false; m.renderOrder = -10; scene.add(m);
  window.__skyDome = m;
  const loop = t => { mat.uniforms.time.value = t / 1000; m.position.copy(camera.position); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  return m;
})();
// a cool fill light from the opposite side so shaded sides of dogs and props aren't flat
const fillLight = new THREE.DirectionalLight(0xbfd4ff, 0.55); fillLight.position.set(-18, 14, -10); scene.add(fillLight);
function applySky(key) {
  const th = THEMES[key] || {}, S = SKIES[key] || { top: new THREE.Color(th.sky || 0x9fd3ff).multiplyScalar(0.6).getHex(), hor: th.sky || 0x9fd3ff, bot: th.sky || 0x9fd3ff, clouds: 0.4, sun: [20, 38, 14] };
  const u = skyDome.material.uniforms;
  u.top.value.set(S.top); u.hor.value.set(S.hor); u.bot.value.set(S.bot); u.clouds.value = S.clouds; u.stars.value = S.stars || 0; u.moon.value = S.moon || 0; u.glow.value = S.glow || 1;
  if (settings.quality === 'low' || window.__autoLow) u.clouds.value = 0;
  u.cloudCol.value.set(S.cloudCol || 0xffffff); u.sunCol.value.set(th.sun || 0xfff2d6);
  sun.position.set(...S.sun); u.sunDir.value.set(...S.sun).normalize();
  skyDome.visible = true; scene.background = null;
  scene.fog.color.set(S.hor);                                  // fog fades into the horizon colour, so the ground meets the sky
  fillLight.color.set(S.stars ? 0x7f8fd0 : 0xbfd4ff); fillLight.intensity = S.stars ? 0.3 : 0.55;
}
{
  const baseBuild = buildArena;
  buildArena = function (key, layout) { const r = baseBuild(key, layout); applySky(key); return r; };
}
if (themeKey) applySky(themeKey);

// ---------- the area outside the ring burns: charred ground with flames, and a wall of fire at the edge ----------
const FIRE_NOISE = `float fh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float fn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(fh(i),fh(i+vec2(1,0)),f.x),mix(fh(i+vec2(0,1)),fh(i+vec2(1,1)),f.x),f.y); }
  float ff(vec2 p){ float a=0.5, s=0.0; for(int i=0;i<5;i++){ s+=a*fn(p); p*=2.07; a*=0.5; } return s; }`;
const fireU = { zr: { value: 100 }, time: { value: 0 }, zc: { value: new THREE.Vector2() }, halfA: { value: 22 } };
const fireGroundMat = new THREE.ShaderMaterial({ uniforms: fireU, transparent: true, depthWrite: false, fog: false,
  vertexShader: 'varying vec2 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform float zr, time, halfA; uniform vec2 zc; varying vec2 vW; ${FIRE_NOISE}
    void main(){ if (abs(vW.x) > halfA || abs(vW.y) > halfA) discard; float r = length(vW - zc); float edge = r - zr; if (edge < 0.0) discard;
      float n = ff(vW * 0.55 + vec2(0.0, -time * 1.6)), n2 = ff(vW * 1.3 + vec2(time * 0.7, -time * 2.4));
      float flame = smoothstep(0.47, 0.9, n * 0.65 + n2 * 0.55);
      vec3 coal = mix(vec3(0.08,0.03,0.02), vec3(0.35,0.08,0.02), smoothstep(0.3,0.7,n2));
      vec3 fire = mix(vec3(1.0,0.32,0.04), vec3(1.0,0.85,0.3), smoothstep(0.65,1.0,n * 0.6 + n2 * 0.6));
      vec3 c = mix(coal, fire * 1.35, flame);
      float near = 1.0 - smoothstep(0.0, 3.0, edge);            // brightest right at the ring
      c += vec3(1.0,0.45,0.08) * near * 0.55;
      float a = clamp(0.72 + flame * 0.28 + near * 0.2, 0.0, 0.97) * smoothstep(0.0, 0.35, edge);
      gl_FragColor = vec4(c, a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
const fireWallMat = new THREE.ShaderMaterial({ uniforms: fireU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
  vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform float zr, time, halfA; uniform vec2 zc; varying vec2 vUv; varying vec3 vW; ${FIRE_NOISE}
    void main(){ if (abs(vW.x) > halfA || abs(vW.z) > halfA) discard; float ang = atan(vW.z - zc.y, vW.x - zc.x) * zr * 0.9; float y = vUv.y;
      float n = ff(vec2(ang * 0.5, y * 2.2 - time * 2.8)) * 0.7 + ff(vec2(ang * 1.4 + 9.0, y * 4.0 - time * 4.2)) * 0.5;
      float tongue = smoothstep(0.0, 1.0, n - y * 1.05 + 0.25);
      vec3 c = mix(vec3(1.0,0.25,0.03), vec3(1.0,0.9,0.45), smoothstep(0.35, 0.9, tongue));
      gl_FragColor = vec4(c * tongue * 2.2, tongue);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
let fireGround = null, fireWall = null, crackleT = 0, emberT = 0;
function crackle(vol) {
  if (!audioCtx || audioCtx.state !== 'running' || vol <= 0.01) return;
  const t = audioCtx.currentTime;
  for (let i = 0; i < 3; i++) { const src = audioCtx.createBufferSource(), f = audioCtx.createBiquadFilter(), g = audioCtx.createGain(); src.buffer = noiseBuf;
    f.type = 'bandpass'; f.frequency.value = 900 + dice() * 2600; f.Q.value = 1.5; const st = t + dice() * 0.25, d = 0.02 + dice() * 0.05;
    g.gain.setValueAtTime(0, st); g.gain.linearRampToValueAtTime(vol * (0.4 + dice() * 0.6), st + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, st + d);
    src.connect(f); f.connect(g); g.connect(sfxGain); src.start(st, dice() * 0.8, d + 0.02); }
  const r = audioCtx.createBufferSource(), lf = audioCtx.createBiquadFilter(), lg = audioCtx.createGain(); r.buffer = noiseBuf; lf.type = 'lowpass'; lf.frequency.value = 380;
  lg.gain.setValueAtTime(vol * 0.35, t); lg.gain.linearRampToValueAtTime(0.0001, t + 0.3); r.connect(lf); lf.connect(lg); lg.connect(sfxGain); r.start(t, dice() * 0.6, 0.32);
}
let roar = null;
function fireRoar(level) {
  if (!audioCtx || audioCtx.state !== 'running') return;
  if (!roar) { const src = audioCtx.createBufferSource(), f = audioCtx.createBiquadFilter(), g = audioCtx.createGain(); src.buffer = noiseBuf; src.loop = true; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0; src.connect(f); f.connect(g); g.connect(sfxGain); src.start(); roar = { g, f }; }
  roar.g.gain.setTargetAtTime(Math.min(0.22, level * 0.16), audioCtx.currentTime, 0.25); roar.f.frequency.setTargetAtTime(300 + level * 500, audioCtx.currentTime, 0.3);
}
function fireFx(t) {
  const lite = settings.quality === 'low' || window.__autoLow;
  // embers drifting up off the flames
  emberT -= 1; if (emberT <= 0) { emberT = lite ? 6 : 2;
    const a = dice() * 6.283, r = zoneR + dice() * 3, ex = zoneCX + Math.cos(a) * r, ez = zoneCZ + Math.sin(a) * r;
    if (Math.abs(ex) < HALF - 0.5 && Math.abs(ez) < HALF - 0.5) addSprite({ x: zoneCX + Math.cos(a) * r, y: 0.4 + dice() * 1.6, z: zoneCZ + Math.sin(a) * r, vx: (dice() - 0.5) * 0.02, vy: 0.03 + dice() * 0.03, vz: (dice() - 0.5) * 0.02, color: dice() < 0.5 ? 0xffb030 : 0xff6a10, size: 0.12 + dice() * 0.12, life: 70, opacity: 1, add: true }); }
  // dogs standing in the fire smoke and glow orange
  for (const p of players) {
    if (!p.alive || !p.model || !zoneOut(p.x, p.z)) continue;

    if (dice() < 0.35) addSprite({ x: p.x + (dice() - 0.5) * 0.8, y: 1.2 + dice(), z: p.z + (dice() - 0.5) * 0.8, vx: 0, vy: 0.035, vz: 0, color: 0x3a3a3a, size: 0.6, grow: 0.03, life: 50, opacity: 0.5 });
    if (dice() < 0.25) addSprite({ x: p.x + (dice() - 0.5) * 0.6, y: 0.3 + dice() * 0.6, z: p.z + (dice() - 0.5) * 0.6, vx: 0, vy: 0.05, vz: 0, color: 0xff7a18, size: 0.35, life: 22, opacity: 0.9, add: true });
  }
  // crackle, louder the closer you are to the fire
  // sound follows the fire: nothing until flames are inside the walls, then louder as they grow and as you get close
  const me = players[netRole === 'client' ? mySlot : hostSlot], amt = clamp((HALF * 1.41 - zoneR) / (HALF * 0.9), 0, 1);
  let near = 0, inFire = false;
  if (me && me.alive && amt > 0) { const edge = zoneR - Math.hypot(me.x - zoneCX, me.z - zoneCZ); inFire = edge < 0; near = inFire ? 1 : Math.max(0, 1 - edge / 9); }
  fireRoar(amt * (0.25 + 0.75 * near) + (inFire ? 0.4 : 0));
  crackleT -= 1; if (crackleT <= 0 && amt > 0) { crackleT = (6 + dice() * 10) * (2.2 - amt - near); crackle(amt * (0.03 + 0.14 * near) + (inFire ? 0.12 : 0)); }
}
function buildFire() {
  if (!arenaGroup) return;
  fireGround = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fireGroundMat); fireGround.rotation.x = -Math.PI / 2; fireGround.position.y = 0.07; fireGround.renderOrder = 2; fireGround.visible = false; arenaGroup.add(fireGround);
  fireWall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 128, 1, true), fireWallMat); fireWall.renderOrder = 3; fireWall.visible = false; arenaGroup.add(fireWall);
}
{
  const baseBuild2 = buildArena;
  buildArena = function (key, layout) { const r = baseBuild2(key, layout); buildFire(); return r; };
  const baseZone = updateZoneVisual;
  updateZoneVisual = function (t) {
    baseZone(t);
    if (!zoneMesh || !fireGround) return;
    const vis = zoneMesh.visible;
    zoneMesh.visible = false;                                    // the old red curtain is replaced by real flames
    if (zoneRing) zoneRing.material.color.set(0xffa13a);
    fireGround.visible = fireWall.visible = vis;
    if (!vis) { if (roar) fireRoar(0); return; }
    fireU.zr.value = zoneR; fireU.time.value = t / 1000; fireU.zc.value.set(zoneCX, zoneCZ); fireU.halfA.value = HALF - 0.4;
    const size = (HALF + 6) * 2; fireGround.scale.set(size, size, 1);
    fireWall.scale.set(zoneR, 3.2, zoneR); fireWall.position.set(zoneCX, 1.6, zoneCZ);
    fireFx(t);
  };
}
if (arenaGroup && !fireGround) buildFire();

// ---------- reactions: flinch when hit, tumble over when knocked out ----------
{
  const baseAnimR = animateDog;
  animateDog = function (p, dt) {
    baseAnimR(p, dt);
    const m = p.model; if (!m || !m.parts) return;
    const P = m.parts, prev = m._fl || 0, h = Math.min(1, (p.hurtT || 0) / 18), k = h > 0 ? Math.sin(h * Math.PI) * (0.6 + 0.4 * h) : 0;
    // undo last frame's flinch, then apply this frame's (so it never builds up)
    P.torso.rotation.x += prev * 0.32; P.head.rotation.x += prev * 0.5; P.head.rotation.z -= prev * 0.18 * (m._fs || 1);
    if (h > 0.95) m._fs = dice() < 0.5 ? -1 : 1;
    P.torso.rotation.x -= k * 0.32; P.head.rotation.x -= k * 0.5; P.head.rotation.z += k * 0.18 * (m._fs || 1);
    if (P.ears) P.ears.forEach((e, i) => { e.rotation.z = (i ? -1 : 1) * k * 0.5; });
    m._fl = k;
    // soft paw steps for your own dog, in time with the walk
    if (p.alive && p.id === (netRole === 'client' ? mySlot : hostSlot) && (p.speedAmt || 0) > 0.25 && audioCtx && audioCtx.state === 'running') {
      const ph = Math.floor((p.walk || 0) * 1.6 / Math.PI);
      if (ph !== m._step) { m._step = ph; const src = audioCtx.createBufferSource(), f = audioCtx.createBiquadFilter(), g = audioCtx.createGain(), t0 = audioCtx.currentTime;
        src.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = themeKey === 'snow' ? 1800 : themeKey === 'beach' ? 1300 : 700;
        g.gain.setValueAtTime(0.05 * Math.min(1, p.speedAmt), t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.07);
        src.connect(f); f.connect(g); g.connect(sfxGain); src.start(t0, dice() * 0.8, 0.08); }
    }
    if (p.alive && MODES[mode] && MODES[mode].zone && state === 'playing' && zoneOut(p.x, p.z)) {     // scorching in the fire
      const glow = 0.3 + 0.22 * Math.sin(performance.now() * 0.02 + p.id);
      m.mats.forEach(mt => { if (mt.emissive) mt.emissive.setRGB(Math.max(mt.emissive.r, glow), Math.max(mt.emissive.g, glow * 0.32), mt.emissive.b); });
    }
  };
}
const tumbles = [];
{
  const baseDis = dismember;
  dismember = function (p, dx, dz) {
    const m = p.model, L = Math.hypot(dx, dz);
    if (!m || L > 1.3 || !m.meshDog) return baseDis(p, dx, dz);           // explosions still blow dogs apart
    // whole body topples over away from the hit, slides a little and settles
    const d = L > 0.05 ? [dx / L, dz / L] : [Math.sin(m.group.rotation.y + Math.PI), Math.cos(m.group.rotation.y + Math.PI)];
    m.ring.visible = false; m.ptr.visible = false; m.parts.holder.visible = false; m.parts.bombHand.visible = false;
    const piv = new THREE.Group(); piv.position.copy(m.group.position); scene.add(piv);
    piv.rotation.y = Math.atan2(d[0], d[1]); scene.attach(m.group); piv.attach(m.group);
    tumbles.push({ piv, g: m.group, t: 0, side: dice() < 0.5 ? -1 : 1, x0: piv.position.x, z0: piv.position.z, d, p });
  };
  onFrame(function (dt, t) {
    
    for (let i = tumbles.length - 1; i >= 0; i--) {
      const u = tumbles[i]; u.t += dt / 60;
      const a = Math.min(1, u.t / 0.45), fall = a < 1 ? a * a : 1, bounce = u.t > 0.45 && u.t < 0.75 ? Math.sin((u.t - 0.45) / 0.3 * Math.PI) * 0.12 : 0;
      u.piv.rotation.x = fall * Math.PI / 2 * 0.96 - bounce;          // tips over backwards along the hit direction
      u.piv.rotation.z = fall * 0.25 * u.side;
      const slide = Math.min(1, u.t / 0.6), sd = (1 - (1 - slide) * (1 - slide)) * 1.4;
      u.piv.position.x = clamp(u.x0 + u.d[0] * sd, -(HALF - 1), HALF - 1); u.piv.position.z = clamp(u.z0 + u.d[1] * sd, -(HALF - 1), HALF - 1);
      if (u.t > 0.5 && !u.splat) { u.splat = true; if (gore === 'full') addDecal(u.piv.position.x, u.piv.position.z, 1.4); puff(u.piv.position.x, u.piv.position.z, 6); }
      // the body is cleared with the player's model (respawn or new round)
      if (!u.p.model || u.p.model.group !== u.g || u.t > 30) { scene.remove(u.piv); tumbles.splice(i, 1); }
    }
  });
}

// ---------- fill the space outside every arena: textured ground and themed scenery ----------
const OUTER_TEX = {
  park: ['#4f8f3c', ['rgba(90,160,60,0.5)', 'rgba(30,80,30,0.4)']], yard: ['#5a9d43', ['rgba(110,175,70,0.5)', 'rgba(35,85,30,0.4)']],
  snow: ['#c4ccd6', ['rgba(226,234,243,0.7)', 'rgba(140,160,186,0.4)']], beach: ['#e9d39c', ['rgba(255,245,210,0.6)', 'rgba(185,150,90,0.35)']],
  night: ['#4a4239', ['rgba(122,108,90,0.45)', 'rgba(24,20,17,0.5)']], vet: ['#dfe9ea', ['rgba(255,255,255,0.6)', 'rgba(170,195,200,0.4)']],
  kitchen: ['#c9b89a', ['rgba(230,215,185,0.5)', 'rgba(120,100,70,0.35)']],
};
function outerTex(key) {
  const d = OUTER_TEX[key]; if (!d) return null;
  const t = canvasTex('outer_' + key, 512, 512, (c, w, h) => { c.fillStyle = d[0]; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { c.fillStyle = d[1][i % 2]; const r = dice() * 3 + 0.5; c.beginPath(); c.arc(dice() * w, dice() * h, r, 0, 7); c.fill(); }
    if (key === 'night') { const r = mkRng(9); for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h, q = 20 + r() * 70; for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, q); g.addColorStop(0, i % 3 ? 'rgba(28,23,19,0.35)' : 'rgba(140,118,92,0.28)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } } for (let i = 0; i < 650; i++) { const x = r() * w, y = r() * h, q = 1 + r() * 2.6; c.fillStyle = 'rgba(0,0,0,0.45)'; c.beginPath(); c.arc(x + 1, y + 1.4, q, 0, 7); c.fill(); c.fillStyle = ['#6a6156', '#574f46', '#7d7466', '#4b443c'][i % 4]; c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); } }
    if (key === 'vet' || key === 'kitchen') { c.strokeStyle = 'rgba(0,0,0,0.12)'; c.lineWidth = 2; for (let i = 0; i <= w; i += 64) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); } } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(26, 26); return t;
}
const SC = {
  rock(g, x, z, s = 1) { FIN.boulder(g, x, z, s); },
  pine(g, x, z, s = 1) { SW.pine(g, x, z, s * 0.95).traverse(o => { o.castShadow = false; }); },
  palm(g, x, z, s = 1) { palm2(g, x, z, s); },
};
const FILL = {
  snow: [['pine', 62], ['rock', 18]],
  beach: [['palm', 30], ['umbrella', 22], ['towel', 26], ['rock', 14]],
  show: [],
  night: [],
};
let fillGroup = null;
function fillOuter(key) {
  if (fillGroup && fillGroup.parent) fillGroup.parent.remove(fillGroup);
  fillGroup = null;
  if (!arenaGroup) return;
  const tex = outerTex(key);
  arenaGroup.children.forEach(o => { if (o.geometry && o.geometry.type === 'PlaneGeometry' && o.geometry.parameters.width === 260 && key !== 'rooftop' && tex) { o.material = new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }); } });
  const list = FILL[key]; if (!list) return;
  fillGroup = new THREE.Group(); arenaGroup.add(fillGroup);
  const placed = [], lite = settings.quality === 'low' || window.__autoLow, wallOut = HALF + 2.5;
  // keep clear of anything already standing out here (houses, paths, stands, roads)
  const box = new THREE.Box3(), others = [];
  arenaGroup.traverse(o => { if (o.isMesh && o !== fillGroup && o.geometry && o.geometry.type !== 'PlaneGeometry') { box.setFromObject(o); if (Math.max(Math.abs(box.min.x), Math.abs(box.max.x), Math.abs(box.min.z), Math.abs(box.max.z)) > wallOut && box.max.y - box.min.y < 30 && Math.min(box.max.x - box.min.x, box.max.z - box.min.z) < 30) others.push(box.clone()); } });
  const clear = (x, z, r) => { if (placed.some(([px, pz, pr]) => Math.hypot(px - x, pz - z) < pr + r)) return false; for (const b of others) if (x > b.min.x - r && x < b.max.x + r && z > b.min.z - r && z < b.max.z + r) return false; return true; };
  for (const [kind, n0, arg] of list) {
    const n = Math.round(n0 * (lite ? 0.5 : 1));
    for (let i = 0, tries = 0; i < n && tries < n * 30; tries++) {
      const tall = ['tree', 'pine', 'palm', 'shed', 'junkcar'].includes(kind), side = Math.floor(dice() * 4), along = (dice() * 2 - 1) * (HALF + 60), out = wallOut + (tall ? 4 : 0.5) + Math.pow(dice(), 0.8) * 58;
      const x = side < 2 ? along : (side === 2 ? out : -out), z = side < 2 ? (side ? out : -out) : along;
      const r = { tree: 1.8, pine: 1.6, palm: 1.8, junkcar: 2.4, shed: 2.4, cupboard: 1.6, chairs: 1.4, umbrella: 1.6, towel: 1.3 }[kind] || 1;
      if (key === 'beach' && (z < -HALF - 12 + (kind === 'umbrella' || kind === 'towel' ? 6.6 : 2.5) + r || z + r > HALF + 22 || Math.abs(x) + r > HALF + 40 || beachSpots.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + r))) continue;           // that's the sea
      if (!clear(x, z, r)) continue;
      placed.push([x, z, r]); i++;
      const rot = Math.round(Math.atan2(x, z) / (Math.PI / 2)) * (Math.PI / 2);
      SC[kind](fillGroup, x, z, kind === 'lamp' ? arg : (['tree', 'pine', 'palm', 'rock'].includes(kind) ? 0.8 + dice() * 0.5 : rot));
    }
  }
  // ground runs on to the horizon so distant things never stand on nothing
  arenaGroup.children.forEach(o => { if (o.geometry && o.geometry.type === 'PlaneGeometry' && o.geometry.parameters.width === 260 && key !== 'rooftop' && !o.userData.wide) { o.userData.wide = 1; o.scale.set(3, 3, 1); if (o.material.map) { o.material.map = o.material.map.clone(); o.material.map.repeat.multiplyScalar(3); o.material.map.needsUpdate = true; } } });
  // the beach stops at the waterline: no sand running on under the waves
  if (key === 'beach') { const edge = -HALF - 12 - 16;   /* it slips under the shallows */ arenaGroup.traverse(o => { if (o.geometry && o.geometry.type === 'PlaneGeometry' && o.geometry.parameters.width === 260) { const h = o.geometry.parameters.height; if (h > 100) { o.scale.set(3, 2, 1); o.position.z = edge + h; o.material.color.setRGB(1.06, 0.97, 0.9); if (o.material.map) { o.material.map = o.material.map.clone(); o.material.map.repeat.set(78, 26 * 2 * h / 260); o.material.map.needsUpdate = true; } } } }); }
  // the show hall gets walls, banners and roof beams behind the stands instead of a void
  if (key === 'show') grandHall(fillGroup);

}
{
  const baseBuildF = buildArena;
  buildArena = function (key, layout) { const r = baseBuildF(key, layout); try { fillOuter(key); } catch (e) { console.warn('scenery', e); } return r; };
}

// ---------- score cards get out of the way when your cursor or your dog is under them ----------
{
  const st = document.createElement('style');
  st.textContent = '#cards{transition:opacity .18s, transform .18s}#cards.peek{opacity:.14}body.inMatch #cards{pointer-events:none}';
  document.head.appendChild(st);
  let mx = -9999, my = -9999; addEventListener('mousemove', e => { if (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return; mx = e.clientX; my = e.clientY; }, { passive: true });
  const v = new THREE.Vector3();
  onFrame(function (dt, t) {
    
    const cards = $('cards'); if (!cards) return;
    const playing = state === 'playing' || state === 'countdown' || state === 'roundEnd';
    document.body.classList.toggle('inMatch', playing); document.body.classList.toggle('onMenu', state === 'menu' && !watchMode); document.body.classList.toggle('atEnd', state === 'matchEnd');
    if (!playing) { cards.classList.remove('peek'); return; }
    const r = cards.getBoundingClientRect(), pad = 36;
    const over = (x, y) => x > r.left - pad && x < r.right + pad && y > r.top - pad && y < r.bottom + pad;
    let hide = over(mx, my);
    const me = players[netRole === 'client' ? mySlot : hostSlot];
    if (!hide && me && me.alive && me.model) { me.model.group.getWorldPosition(v); v.y += 2.4; v.project(camera); hide = over((v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight); }
    cards.classList.toggle('peek', hide);
  });
}

// ---------- settings layout ----------
(function remakeSettings() {
  const panel = document.querySelector('#settings .panel'); if (!panel || panel.classList.contains('sx')) return;
  panel.classList.add('sx');
  const kids = [...panel.children], h2 = kids.shift(), grid = document.createElement('div'); grid.className = 'sxGrid';
  const foot = document.createElement('div'); foot.className = 'sxFoot';
  let cur = null;
  for (const k of kids) {
    if (k.querySelector && (k.querySelector('#closeSettings') || k.querySelector('#resetKeys'))) { foot.append(...k.children); continue; }
    if (k.classList.contains('label')) { cur = document.createElement('div'); cur.className = 'sxItem'; if (/keys/i.test(k.textContent)) cur.classList.add('wide'); grid.appendChild(cur); }
    (cur || grid).appendChild(k);
  }
  panel.textContent = ''; panel.append(h2, grid, foot);
  const close = document.getElementById('closeSettings'); if (close) close.style.marginTop = '0';
})();

// ---------- name tags + rings that match the score cards ----------
function tagTex(text, color) {
  return canvasTex('tag_' + text + color, 256, 48, (ctx, w, h) => {
    ctx.font = '800 30px Segoe UI, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(0,0,0,0.9)'; ctx.strokeText(text, w / 2, h / 2 + 1);
    ctx.fillStyle = color; ctx.fillText(text, w / 2, h / 2 + 1);
  });
}
const tagName = p => p.netName ? p.netName.slice(0, 12) : localHuman(p) ? (players.filter(localHuman).length > 1 ? 'P' + (p.id + 1) : 'You') : p.isBot ? 'AI' : 'P' + (p.id + 1);
function nameTags() {
  for (const p of players) {
    const show = state === 'playing' || state === 'roundEnd' || state === 'countdown';
    if (p.model && p.model.ring) { const r = p.model.ring, c = ringColor(p); if (!r.userData.tuned) { r.userData.tuned = 1; r.material.opacity = 0.95; r.material.toneMapped = false; } r.material.color.set(c); }
    const want = tagName(p) + '|' + ringHex(p);
    if (!p._tag) { p._tag = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, depthWrite: false, transparent: true, toneMapped: false })); p._tag.renderOrder = 20; p._tag.scale.set(4.2, 0.79, 1); scene.add(p._tag); }
    if (p._tagKey !== want) { p._tagKey = want; p._tag.material.map = tagTex(tagName(p), ringHex(p)); p._tag.material.needsUpdate = true; }
    if (!p._tag.parent) scene.add(p._tag);
    p._tag.visible = !!(show && p.alive && p.model && players.indexOf(p) < cfg.players);
    if (p._tag.visible) p._tag.position.set(p.x, 0.3, p.z + 2.05);
  }
}
onFrame(function (dt, t) { try { nameTags(); } catch (e) {} });

// ================= batch: relay keys, arrows, coloured hits, next ring, names, quick host, spectate killer, weapon stats =================
