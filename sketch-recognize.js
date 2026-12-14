/* Absolute Garage Builders — Sketch Drawing: stroke recognition + snapping (no DOM). 2026-12-14 */
(function(root){
'use strict';
const D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const DEG=Math.PI/180;
function pathLen(p){let L=0;for(let i=1;i<p.length;i++)L+=D(p[i-1],p[i]);return L}
function bbox(p){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const q of p){if(q[0]<x0)x0=q[0];if(q[1]<y0)y0=q[1];if(q[0]>x1)x1=q[0];if(q[1]>y1)y1=q[1]}return{x0,y0,x1,y1,w:x1-x0,h:y1-y0}}
function segDist(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],l2=dx*dx+dy*dy;let t=l2?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l2:0;t=Math.max(0,Math.min(1,t));return{d:Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy),t,pt:[a[0]+t*dx,a[1]+t*dy]}}
function rdp(p,eps){if(p.length<3)return p.slice();let md=0,mi=0;for(let i=1;i<p.length-1;i++){const d=segDist(p[i],p[0],p[p.length-1]).d;if(d>md){md=d;mi=i}}if(md>eps){const a=rdp(p.slice(0,mi+1),eps),b=rdp(p.slice(mi),eps);return a.slice(0,-1).concat(b)}return[p[0],p[p.length-1]]}
function resample(p,step){if(p.length<2)return p.slice();const out=[p[0].slice()];let acc=0;for(let i=1;i<p.length;i++){let a=p[i-1],b=p[i],d=D(a,b);while(acc+d>=step&&d>0){const t=(step-acc)/d;const q=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];out.push(q);a=q;d=D(a,b);acc=0}acc+=d}const last=p[p.length-1];if(D(out[out.length-1],last)>step*.3)out.push(last.slice());return out}
function smooth(p,k){if(p.length<3)return p;const out=[];for(let i=0;i<p.length;i++){let sx=0,sy=0,n=0;for(let j=Math.max(0,i-k);j<=Math.min(p.length-1,i+k);j++){sx+=p[j][0];sy+=p[j][1];n++}out.push([sx/n,sy/n])}out[0]=p[0].slice();out[out.length-1]=p[p.length-1].slice();return out}
function ang(a,b){return Math.atan2(b[1]-a[1],b[0]-a[0])}
function normA(a){while(a<=-Math.PI)a+=2*Math.PI;while(a>Math.PI)a-=2*Math.PI;return a}
/* remove near-collinear interior vertices and tiny segments */
function cleanVerts(v,closed,minSeg,angTol){
  let pts=v.map(q=>q.slice());let changed=true;
  while(changed&&pts.length>(closed?3:2)){changed=false;
    const n=pts.length;
    for(let i=closed?0:1;i<(closed?n:n-1);i++){const a=pts[(i-1+n)%n],b=pts[i],c=pts[(i+1)%n];
      const t=Math.abs(normA(ang(b,c)-ang(a,b)));
      if(t<angTol||D(a,b)<minSeg&&(closed||i>0)&&Math.abs(normA(ang(a,c)-ang(a,b)))<0.6){pts.splice(i,1);changed=true;break}}
  }
  return pts;
}
/* snap a direction to 0/45/90… within tolerance; returns snapped angle or null */
function snapAngle(a,tolHV,tol45){const q=[0,90,180,-90,-180];for(const d of q){if(Math.abs(normA(a-d*DEG))<tolHV*DEG)return d*DEG}if(tol45>0)for(const d of[45,135,-45,-135]){if(Math.abs(normA(a-d*DEG))<tol45*DEG)return d*DEG}return null}
function orientOf(a,b){const t=ang(a,b);if(Math.abs(Math.sin(t))<1e-6)return'h';if(Math.abs(Math.cos(t))<1e-6)return'v';return null}
/* straighten each segment in place: sequential, keeps segment length along the snapped direction */
function straighten(v,closed,o){
  const tolHV=o.tolHV==null?7:o.tolHV,tol45=o.tol45==null?5:o.tol45;
  const p=v.map(q=>q.slice()),n=p.length;
  const segs=closed?n:n-1;
  for(let i=0;i<segs;i++){const a=p[i],b=p[(i+1)%n];if(closed&&i===segs-1)break;
    const t=ang(a,b),s=snapAngle(t,tolHV,tol45);if(s==null)continue;
    const L=D(a,b)*Math.cos(normA(t-s));const nb=[a[0]+L*Math.cos(s),a[1]+L*Math.sin(s)];
    if(Math.abs(Math.cos(s))<1e-9)nb[0]=a[0];if(Math.abs(Math.sin(s))<1e-9)nb[1]=a[1];
    p[(i+1)%n]=nb;}
  if(closed&&n>=3){ /* close: fix last vertex so the closing edge and the edge before it are snapped too */
    const a=p[n-2],z=p[n-1],f=p[0];
    const s1=snapAngle(ang(a,z),tolHV,tol45),s2=snapAngle(ang(z,f),tolHV,tol45);
    if(s1!=null&&s2!=null&&Math.abs(Math.sin(s1-s2))>0.2){ /* intersect ray from a (dir s1) with ray into f (dir s2) */
      const d1=[Math.cos(s1),Math.sin(s1)],d2=[Math.cos(s2),Math.sin(s2)];const den=d1[0]*d2[1]-d1[1]*d2[0];
      const t=((f[0]-a[0])*d2[1]-(f[1]-a[1])*d2[0])/den;const q=[a[0]+t*d1[0],a[1]+t*d1[1]];
      if(Math.abs(d1[0])<1e-9)q[0]=a[0];if(Math.abs(d1[1])<1e-9)q[1]=a[1];if(Math.abs(d2[0])<1e-9)q[0]=f[0];if(Math.abs(d2[1])<1e-9)q[1]=f[1];
      p[n-1]=q;}
  }
  return p;
}
function rot(p,c,a){const s=Math.sin(a),k=Math.cos(a),x=p[0]-c[0],y=p[1]-c[1];return[c[0]+x*k-y*s,c[1]+x*s+y*k]}
/* oriented box of points at angle a */
function orientedBox(p,a){let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;const s=Math.sin(-a),k=Math.cos(-a);for(const q of p){const u=q[0]*k-q[1]*s,v=q[0]*s+q[1]*k;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}const cu=(u0+u1)/2,cv=(v0+v1)/2;const c=[cu*Math.cos(a)-cv*Math.sin(a),cu*Math.sin(a)+cv*Math.cos(a)];return{cx:c[0],cy:c[1],w:u1-u0,h:v1-v0,rot:a}}
function boxCorners(b){const c=[b.cx,b.cy];return[[-1,-1],[1,-1],[1,1],[-1,1]].map(([sx,sy])=>rot([b.cx+sx*b.w/2,b.cy+sy*b.h/2],c,b.rot||0))}
function rectErr(p,b){const cs=boxCorners(b);let e=0;for(const q of p){let m=1e9;for(let i=0;i<4;i++)m=Math.min(m,segDist(q,cs[i],cs[(i+1)%4]).d);e+=m}return e/p.length/Math.max(1,Math.min(b.w,b.h))}
function ellipseFit(p){let cx=0,cy=0;for(const q of p){cx+=q[0];cy+=q[1]}cx/=p.length;cy/=p.length;let sxx=0,syy=0,sxy=0;for(const q of p){const x=q[0]-cx,y=q[1]-cy;sxx+=x*x;syy+=y*y;sxy+=x*y}const a=0.5*Math.atan2(2*sxy,sxx-syy);const b=orientedBox(p,a);let e=0;const rx=b.w/2,ry=b.h/2;for(const q of p){const r=rot(q,[b.cx,b.cy],-a);const u=(r[0]-b.cx)/Math.max(1,rx),v=(r[1]-b.cy)/Math.max(1,ry);e+=Math.abs(Math.hypot(u,v)-1)}return{cx:b.cx,cy:b.cy,w:b.w,h:b.h,rot:a,err:e/p.length}}
function polyErr(p,v){let e=0;for(const q of p){let m=1e9;for(let i=0;i<v.length;i++)m=Math.min(m,segDist(q,v[i],v[(i+1)%v.length]).d);e+=m}const b=bbox(v);return e/p.length/Math.max(1,Math.min(b.w,b.h))}
function polyArea(v){let a=0;for(let i=0;i<v.length;i++){const p=v[i],q=v[(i+1)%v.length];a+=p[0]*q[1]-q[0]*p[1]}return Math.abs(a)/2}
/* main entry. raw: [[x,y]…] in sheet units. o.unit = sheet units per screen px (1/zoom). o.want: 'auto'|'rect'|'rectpoly'|'line'|'poly'|'ellipse'|'circle'|'free'|'seg'
   returns {g:'tap'} | {g:'pts',pts,closed,shape} | {g:'box',form:'rect'|'ellipse',cx,cy,w,h,rot,shape} */
function recognize(raw,o){
  o=o||{};const u=o.unit||1,want=o.want||'auto';
  let p=raw.filter((q,i)=>i===0||D(q,raw[i-1])>0.2*u);
  if(p.length<2)return{g:'tap',at:raw[0]};
  const L=pathLen(p),bb0=bbox(p);
  if(L<8*u||Math.max(bb0.w,bb0.h)<6*u)return{g:'tap',at:p[0]};
  if(want==='free')return{g:'pts',pts:smooth(resample(p,2*u),2),closed:false,shape:'free'};
  const rp=smooth(resample(p,Math.max(1.5*u,L/220)),2);
  const Ls=pathLen(rp); /* length after smoothing: jitter must not make a stroke look longer */
  const gap=D(rp[0],rp[rp.length-1]);
  const closed=gap<Math.max(14*u,0.16*Ls)&&L>40*u&&Math.max(bb0.w,bb0.h)>12*u;
  const bb=bbox(rp),diag=Math.hypot(bb.w,bb.h);
  if(want==='seg')return{g:'pts',pts:straightLine(rp,rp[0],rp[rp.length-1],o),closed:false,shape:'line'};
  if(want==='circle'||want==='ellipse'){
    const e=ellipseFit(closed?rp:rp.concat([rp[0]]));
    if(want==='circle'||Math.min(e.w,e.h)/Math.max(e.w,e.h)>0.82){const r=(e.w+e.h)/2;return{g:'box',form:'ellipse',cx:e.cx,cy:e.cy,w:r,h:r,rot:0,shape:'circle'}}
    return{g:'box',form:'ellipse',cx:e.cx,cy:e.cy,w:e.w,h:e.h,rot:Math.abs(normA(e.rot))<8*DEG?0:e.rot,shape:'ellipse'};
  }
  if(!closed){
    if(want==='rect'||want==='rectpoly'){ /* an open stroke for a box item = drag a corner to corner, or an L/U of 2-3 sides */
      const v=cleanVerts(rdp(rp,Math.max(5*u,0.05*diag)),false,0.08*L,14*DEG);
      const a0=v.length>=2?longestEdgeAngle(v,false):0;const sa=snapAxis(a0);const b=orientedBox(rp,sa);
      if(Math.min(b.w,b.h)<6*u){/* a flat drag: treat as diagonal */const bx=bbox([rp[0],rp[rp.length-1]]);return{g:'box',form:'rect',cx:bx.x0+bx.w/2,cy:bx.y0+bx.h/2,w:Math.max(bx.w,4*u),h:Math.max(bx.h,4*u),rot:0,shape:'rect'}}
      return{g:'box',form:'rect',cx:b.cx,cy:b.cy,w:b.w,h:b.h,rot:sa,shape:'rect'};
    }
    /* shaky fingers: straight unless the direction clearly changes by more than 30 degrees */
    const rq=smooth(resample(rp,Math.max(2*u,Ls/150)),3);rq[0]=rp[0].slice();rq[rq.length-1]=rp[rp.length-1].slice();
    const lineOut=()=>({g:'pts',pts:straightLine(rq,rq[0],rq[rq.length-1],o),closed:false,shape:'line'});
    /* wobble only: every point stays close to one straight line */
    {const f=lineFit(rq,rq[0],rq[rq.length-1]);const d=[Math.cos(f.a),Math.sin(f.a)];let m=0;for(const q of rq){const r=Math.abs((q[0]-f.c[0])*d[1]-(q[1]-f.c[1])*d[0]);if(r>m)m=r}if(m<Math.max(7*u,0.05*Ls))return lineOut();}
    const v=openCorners(rq,u,Ls);
    const curveOut=()=>({g:'pts',pts:smooth(resample(rq,Math.max(3*u,Ls/60)),2),closed:false,shape:'curve'});
    const fitTol=Math.max(4*u,0.018*Ls);
    if(v.length>2){if(polyDev(rq,v)>2*fitTol&&curveLike(rq))return curveOut();return{g:'pts',pts:straighten(v,false,o),closed:false,shape:'polyline'};}
    /* no sharp corner: one kink of 30 degrees or less stays straight; only a smooth bulge is a curve */
    const two=bestTwoLines(rq);
    if(two.err<fitTol){const A=rq.slice(0,two.i+1),B=rq.slice(two.i);const fa=lineFit(A,A[0],A[A.length-1]),fb=lineFit(B,B[0],B[B.length-1]);
      let t=Math.abs(fb.a-fa.a)%Math.PI;if(t>Math.PI/2)t=Math.PI-t;
      if(t>BEND){const v2=openCornersFrom(rq,[two.i],Ls);if(v2.length>2)return{g:'pts',pts:straighten(v2,false,o),closed:false,shape:'polyline'}}
      return lineOut();}
    if(curveLike(rq))return curveOut();
    return lineOut();
  }
  /* closed stroke */
  const cl=rp.slice();if(D(cl[0],cl[cl.length-1])>0)cl.push(cl[0].slice());
  const e=ellipseFit(rp);
  let v=rdp(cl,Math.max(5*u,0.06*Math.min(Math.max(bb.w,bb.h),diag)));v=v.slice(0,-1);
  v=cleanVerts(v,true,0.06*L,30*DEG);
  const a0=longestEdgeAngle(v,true),sa=snapAxis(a0);
  const rb=orientedBox(rp,sa);const rE=rectErr(rp,rb);
  const pE=v.length>=3?polyErr(rp,v):9;
  const eE=e.err*0.75; /* ellipse error is in radius units; scale to compare */
  if(want==='line'||want==='poly'){let s=straighten(v,true,o);return{g:'pts',pts:s,closed:true,shape:'polygon'}}
  let kind;
  if(want==='rect')kind='rect';
  else if(want==='rectpoly')kind=(rE<0.06&&rE<=pE*1.5+0.01)?'rect':'poly';
  else{
    const best=Math.min(eE,rE,pE+0.012);
    if(v.length>=5&&eE<=best+0.005&&eE<0.08)kind='ellipse';
    else if(eE===best&&v.length>4)kind='ellipse';
    else if(rE<=best+0.008&&(v.length===4||v.length===5||rE<0.05))kind='rect';
    else if(v.length<=2)kind='ellipse';
    else kind='poly';
  }
  if(kind==='ellipse'){const ratio=Math.min(e.w,e.h)/Math.max(e.w,e.h);if(ratio>0.82){const r=(e.w+e.h)/2;return{g:'box',form:'ellipse',cx:e.cx,cy:e.cy,w:r,h:r,rot:0,shape:'circle'}}return{g:'box',form:'ellipse',cx:e.cx,cy:e.cy,w:e.w,h:e.h,rot:Math.abs(normA(e.rot))<8*DEG?0:snap90(e.rot),shape:'ellipse'}}
  if(kind==='rect')return{g:'box',form:'rect',cx:rb.cx,cy:rb.cy,w:rb.w,h:rb.h,rot:sa,shape:'rect'};
  const s=straighten(v,true,o);return{g:'pts',pts:s,closed:true,shape:'polygon'};
}
const BEND=31.5*DEG; /* 'anything past 30 degrees is bent' (1.5 degrees allowed for finger noise) */
function fitDir(pts){const f=lineFit(pts,pts[0],pts[pts.length-1]);return f.a}
function turnAt(rp,i,k){return Math.abs(normA(fitDir(rp.slice(i,i+k+1))-fitDir(rp.slice(i-k,i+1))))}
/* corners of an open stroke: only where the smoothed direction turns by more than 30 degrees */
function openCorners(rp,u,L){const n=rp.length;if(n<5)return[rp[0],rp[n-1]];const sp=pathLen(rp)/(n-1);
  const k=Math.max(3,Math.ceil(Math.max(25*u,0.12*L)/sp));
  const turn=new Array(n).fill(0);for(let i=k;i<=n-1-k;i++)turn[i]=turnAt(rp,i,k);
  let cs=[];const used=new Array(n).fill(false);
  for(;;){let bi=-1,bt=BEND;for(let i=k;i<=n-1-k;i++)if(!used[i]&&turn[i]>bt){bt=turn[i];bi=i}if(bi<0)break;cs.push(bi);for(let j=Math.max(0,bi-k);j<=Math.min(n-1,bi+k);j++)used[j]=true}
  cs.sort((a,b)=>a-b);
  /* little hooks at the start or end are not bends: drop them */
  const arcLen=(i0,i1)=>{let s=0;for(let i=i0+1;i<=i1;i++)s+=D(rp[i-1],rp[i]);return s};const hook=Math.min(Math.max(0.1*L,25*u),40*u);
  let i0=0,i1=n-1;if(cs.length&&arcLen(0,cs[0])<hook){i0=cs.shift()}if(cs.length&&arcLen(cs[cs.length-1],n-1)<hook){i1=cs.pop()}
  if(i0>0||i1<n-1){const off=i0;rp=rp.slice(i0,i1+1);cs=cs.map(c=>c-off);return openCornersFrom(rp,cs,L)}
  return openCornersFrom(rp,cs,L)}
function openCornersFrom(rp,cs,L){const n=rp.length;
  /* fit a straight line to each piece; drop a corner whose two lines meet at 30 degrees or less */
  for(let guard=0;guard<10;guard++){const cut=[0].concat(cs,[n-1]);const lines=[];for(let i=0;i<cut.length-1;i++){const seg=rp.slice(cut[i],cut[i+1]+1);lines.push(lineFit(seg,seg[0],seg[seg.length-1]))}
    let drop=-1,dmin=1e9;for(let i=0;i<cs.length;i++){const t=Math.abs(normA(lines[i+1].a-lines[i].a));if(t<=BEND&&t<dmin){dmin=t;drop=i}}
    if(drop>=0){cs.splice(drop,1);continue}
    if(!cs.length)return[rp[0],rp[n-1]];
    const dir=f=>[Math.cos(f.a),Math.sin(f.a)];const proj=(p,f)=>{const d=dir(f);const t=(p[0]-f.c[0])*d[0]+(p[1]-f.c[1])*d[1];return[f.c[0]+t*d[0],f.c[1]+t*d[1]]};
    const out=[proj(rp[0],lines[0])];
    for(let i=0;i<cs.length;i++){const A=lines[i],B=lines[i+1],da=dir(A),db=dir(B);const den=da[0]*db[1]-da[1]*db[0];let q;
      if(Math.abs(den)<1e-6)q=rp[cs[i]].slice();else{const t=((B.c[0]-A.c[0])*db[1]-(B.c[1]-A.c[1])*db[0])/den;q=[A.c[0]+t*da[0],A.c[1]+t*da[1]];if(D(q,rp[cs[i]])>0.25*L)q=rp[cs[i]].slice()}
      out.push(q)}
    out.push(proj(rp[n-1],lines[lines.length-1]));return out}
  return[rp[0],rp[n-1]]}
function polyDev(pts,v){let m=0;for(const q of pts){let b=1e9;for(let i=0;i<v.length-1;i++){const a=v[i],c=v[i+1],dx=c[0]-a[0],dy=c[1]-a[1],L2=dx*dx+dy*dy||1;let t=((q[0]-a[0])*dx+(q[1]-a[1])*dy)/L2;t=Math.max(0,Math.min(1,t));const d=Math.hypot(q[0]-a[0]-t*dx,q[1]-a[1]-t*dy);if(d<b)b=d}if(b>m)m=b}return m}
function maxDevLine(pts){if(pts.length<3)return 0;const f=lineFit(pts,pts[0],pts[pts.length-1]);const d=[Math.cos(f.a),Math.sin(f.a)];let m=0;for(const q of pts){const r=Math.abs((q[0]-f.c[0])*d[1]-(q[1]-f.c[1])*d[0]);if(r>m)m=r}return m}
function bestTwoLines(rq){const n=rq.length;let best={err:1e9,i:-1};const st=Math.max(1,Math.floor(n/40));for(let i=Math.floor(n*0.15);i<=Math.ceil(n*0.85);i+=st){const e=Math.max(maxDevLine(rq.slice(0,i+1)),maxDevLine(rq.slice(i)));if(e<best.err)best={err:e,i}}return best}
/* an obvious arc: bulges more than 15% of its chord and has no sharp corner */
function curveLike(rp){const a=rp[0],b=rp[rp.length-1],c=D(a,b);if(c<1)return false;let m=0;for(const q of rp){const r=segDist(q,a,b).d;if(r>m)m=r}return m/c>0.15}
/* one straight line: best-fit through every point, then square it up around its middle */
function straightLine(rp,a0,b0,o){const f=lineFit(rp,a0,b0);const s=snapAngle(f.a,o.tolHV==null?7:o.tolHV,o.tol45==null?5:o.tol45);const a=s==null?f.a:s;
  const h=f.len/2,c=f.c;const p0=[c[0]-h*Math.cos(a),c[1]-h*Math.sin(a)],p1=[c[0]+h*Math.cos(a),c[1]+h*Math.sin(a)];
  if(s!=null&&Math.abs(Math.sin(a))<1e-9){p0[1]=p1[1]=c[1]}if(s!=null&&Math.abs(Math.cos(a))<1e-9){p0[0]=p1[0]=c[0]}return[p0,p1]}
function lineFit(p,a,b){let cx=0,cy=0;for(const q of p){cx+=q[0];cy+=q[1]}cx/=p.length;cy/=p.length;let sxx=0,syy=0,sxy=0;for(const q of p){const x=q[0]-cx,y=q[1]-cy;sxx+=x*x;syy+=y*y;sxy+=x*y}let t=0.5*Math.atan2(2*sxy,sxx-syy);const d=[Math.cos(t),Math.sin(t)];if((b[0]-a[0])*d[0]+(b[1]-a[1])*d[1]<0)t=normA(t+Math.PI);const k=[Math.cos(t),Math.sin(t)];const ta=(a[0]-cx)*k[0]+(a[1]-cy)*k[1],tb=(b[0]-cx)*k[0]+(b[1]-cy)*k[1];const m=(ta+tb)/2;return{a:t,len:tb-ta,c:[cx+m*k[0],cy+m*k[1]]}}
function snap90(a){a=normA(a);for(const d of[0,90,-90,180,-180])if(Math.abs(normA(a-d*DEG))<8*DEG)return d===0||Math.abs(d)===180?0:d*DEG;return a}
function longestEdgeAngle(v,closed){let best=0,bl=-1;const n=v.length;for(let i=0;i<(closed?n:n-1);i++){const a=v[i],b=v[(i+1)%n],l=D(a,b);if(l>bl){bl=l;best=ang(a,b)}}return best}
/* rectangle angle: reduce to (-45,45]; axis-aligned when within 10 degrees */
function snapAxis(a){a=normA(a);while(a>Math.PI/4)a-=Math.PI/2;while(a<=-Math.PI/4)a+=Math.PI/2;return Math.abs(a)<10*DEG?0:a}
/* ---- snapping to existing geometry ---- anchors:[[x,y]], segs:[[a,b]] ---- */
function nearestAnchor(p,anchors,tol){let best=null,bd=tol;for(const a of anchors){const d=D(p,a);if(d<=bd){bd=d;best=a}}return best}
function nearestOnSeg(p,segs,tol){let best=null,bd=tol;for(const s of segs){const r=segDist(p,s[0],s[1]);if(r.d<=bd){bd=r.d;best=r.pt}}return best}
/* line through a,b: project p onto it */
function projLine(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy||1;const t=((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L2;return[a[0]+t*dx,a[1]+t*dy,t]}
function lineDist(p,a,b){const q=projLine(p,a,b);return D(p,q)}
function angDiff(a,b){let d=Math.abs(normA(a)-normA(b))%Math.PI;return Math.min(d,Math.PI-d)}
/* flush: a new segment lying close and parallel to an existing line is moved onto that line */
function flushSeg(a,b,segs,tol){let best=null,bd=tol;const an=ang(a,b),La=D(a,b);if(La<tol)return null;
  for(const s of segs){const Ls=D(s[0],s[1]);if(Ls<tol)continue;if(angDiff(an,ang(s[0],s[1]))>10*DEG)continue;
    const pa=projLine(a,s[0],s[1]),pb=projLine(b,s[0],s[1]);const da=D(a,pa),db=D(b,pb);if(Math.max(da,db)>tol)continue;
    /* must overlap the existing segment (allowing a little past its ends) */
    const ext=tol/Ls;const t0=Math.min(pa[2],pb[2]),t1=Math.max(pa[2],pb[2]);if(t1<-ext||t0>1+ext)continue;
    const d=(da+db)/2;if(d<bd){bd=d;best=[[pa[0],pa[1]],[pb[0],pb[1]],s]}}
  return best}
function snapPts(shape,anchors,segs,tol){
  const p=shape.pts.map(q=>q.slice()),n=p.length;const ori=[];for(let i=0;i<n-1;i++)ori.push(orientOf(p[i],p[i+1]));
  const fixed=new Array(n).fill(false);let joins=0,flush=0;
  /* 1) flush: segments next to an existing line move onto it */
  const segN=shape.closed?n:n-1;const onLine=new Array(n).fill(null);
  for(let i=0;i<segN;i++){const j=(i+1)%n;const r=flushSeg(p[i],p[j],segs,tol*1.25);if(r){p[i]=r[0];p[j]=r[1];onLine[i]=r[2];onLine[j]=r[2];flush++}}
  /* 2) corners: ends (or every vertex of a closed shape) near a corner / end jump exactly onto it; else onto a line */
  const idx=shape.closed?p.map((_,i)=>i):[0,n-1];
  for(const i of idx){let a=nearestAnchor(p[i],anchors,tol*1.5);
    if(a&&onLine[i]&&lineDist(a,onLine[i][0],onLine[i][1])>2&&D(a,p[i])>tol*0.8)a=null;
    if(!a){const s=onLine[i];a=nearestOnSeg(p[i],s?segs.filter(x=>x!==s):segs,tol);if(a&&s){/* where the two lines meet */const q=projLine(a,s[0],s[1]);a=[q[0],q[1]]}}
    if(a){p[i]=a.slice(0,2);fixed[i]=true;joins++}else if(onLine[i])fixed[i]=true}
  if(!shape.closed&&n>=2){ /* keep horizontal / vertical segments true after an end moved */
    const prop=(from,to,o)=>{if(fixed[to])return;if(o==='h')p[to][1]=p[from][1];else if(o==='v')p[to][0]=p[from][0]};
    if(fixed[0])for(let i=0;i<n-1;i++){if(!ori[i])break;prop(i,i+1,ori[i]);if(i+1<n-1&&ori[i+1]===ori[i])continue;break}
    if(fixed[n-1])for(let i=n-2;i>=0;i--){if(!ori[i])break;prop(i+1,i,ori[i]);break}
  }
  return{shape:Object.assign({},shape,{pts:p}),joins,flush};
}
function snapBox(b,anchors,tol,segs){
  if(b.form!=='rect'&&b.form!=='symbol')return{box:b,joins:0};
  const cs=boxCorners(b);segs=segs||[];
  if(Math.abs(b.rot||0)>1e-6){let best=null,bd=tol*1.5;cs.forEach(c=>{const a=nearestAnchor(c,anchors,tol*1.5);if(a&&D(a,c)<bd){bd=D(a,c);best=[a[0]-c[0],a[1]-c[1]]}});if(best)return{box:Object.assign({},b,{cx:b.cx+best[0],cy:b.cy+best[1]}),joins:1};return{box:b,joins:0}}
  let x0=b.cx-b.w/2,x1=b.cx+b.w/2,y0=b.cy-b.h/2,y1=b.cy+b.h/2;const sn={};let joins=0;
  const sd={};const tryC=(x,y,kx,ky)=>{const a=nearestAnchor([x,y],anchors,tol*1.3);if(a){const d=D(a,[x,y]);if(sn[kx]==null||d<sd[kx]){sn[kx]=a[0];sd[kx]=d}if(sn[ky]==null||d<sd[ky]){sn[ky]=a[1];sd[ky]=d}joins++}};
  tryC(x0,y0,'x0','y0');tryC(x1,y0,'x1','y0');tryC(x1,y1,'x1','y1');tryC(x0,y1,'x0','y1');
  /* edges lying along an existing straight line become flush with it (apron against garage, slab against house) */
  const H=segs.filter(s=>Math.abs(s[0][1]-s[1][1])<1.5),V=segs.filter(s=>Math.abs(s[0][0]-s[1][0])<1.5);
  const ov=(a0,a1,b0,b1)=>Math.min(a1,b1)-Math.max(a0,b0)>-tol;
  const edge=(k,val,list,isY)=>{if(sn[k]!=null)return;let best=null,bd=tol*1.25;for(const s of list){const c=isY?s[0][1]:s[0][0];const r0=isY?Math.min(s[0][0],s[1][0]):Math.min(s[0][1],s[1][1]),r1=isY?Math.max(s[0][0],s[1][0]):Math.max(s[0][1],s[1][1]);
      if(!(isY?ov(x0,x1,r0,r1):ov(y0,y1,r0,r1)))continue;const d=Math.abs(c-val);if(d<bd){bd=d;best=c}}if(best!=null){sn[k]=best;sd[k]=bd;joins++}};
  edge('x0',x0,V,false);edge('x1',x1,V,false);edge('y0',y0,H,true);edge('y1',y1,H,true);
  if(!joins)return{box:b,joins:0};
  /* never let both opposite edges grab points that squash or stretch the shape: keep the closer one */
  const keep=(k0,k1,size)=>{if(sn[k0]!=null&&sn[k1]!=null){const ns=sn[k1]-sn[k0];if(ns<size*0.7||ns>size*1.4){if((sd[k0]==null?0:sd[k0])<=(sd[k1]==null?0:sd[k1]))delete sn[k1];else delete sn[k0]}}};
  keep('x0','x1',x1-x0);keep('y0','y1',y1-y0);
  if(sn.x0!=null&&sn.x1==null){const d=sn.x0-x0;x0+=d;x1+=d}else if(sn.x1!=null&&sn.x0==null){const d=sn.x1-x1;x0+=d;x1+=d}else if(sn.x0!=null){x0=sn.x0;x1=sn.x1}
  if(sn.y0!=null&&sn.y1==null){const d=sn.y0-y0;y0+=d;y1+=d}else if(sn.y1!=null&&sn.y0==null){const d=sn.y1-y1;y0+=d;y1+=d}else if(sn.y0!=null){y0=sn.y0;y1=sn.y1}
  if(x1-x0<2||y1-y0<2)return{box:b,joins:0};
  return{box:Object.assign({},b,{cx:(x0+x1)/2,cy:(y0+y1)/2,w:x1-x0,h:y1-y0}),joins};
}
const api={recognize,snapPts,snapBox,boxCorners,polyArea,pathLen,segDist,rot,bbox,rdp,straighten,ellipseFit,D};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SketchRec=api;
})(typeof window!=='undefined'?window:globalThis);
