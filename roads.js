// Roads drawn in the World Builder: their shape, their surface, and how they join.
import * as THREE from './vendor/three.module.js';

// A road is a strip along its route, wide enough to hold the rounded corners of a junction, with a fan at each end.
// Every vertex knows its distance to the edge-to-edge outline of ALL the roads there (reach), and the material draws the
// asphalt, edge line and shoulder from that. Crossing roads therefore agree on one outline, however they meet.
const WIDTHS=[-7,-5.6,-4.6,-3.8,-3.24,-2.4,-1.2,0,1.2,2.4,3.24,3.8,4.6,5.6,7], FAN=12, NONE=99;
const crown=w=>.105-.012*Math.min(4.6,Math.abs(w));   // how far above the ground its surface is, this far from its middle
function pavement(pts,surface){
  const n=pts.length-1,pos=[],index=[],line=[],W=WIDTHS.length;
  const put=(x,z,w)=>pos.push(x,surface(x,z)+crown(w),z);
  const tangents=pts.map((p,i)=>pts[Math.min(n,i+1)].clone().sub(pts[Math.max(0,i-1)]).normalize());
  pts.forEach((p,i)=>{
    const t=tangents[i];
    for(const w of WIDTHS){put(p.x+w*t.z,p.z-w*t.x,w);line.push(w,i);}
    if(i)for(let j=0;j<W-1;j++){const k=(i-1)*W+j;index.push(k,k+W,k+1,k+1,k+W,k+W+1);}
  });
  const ends=[];
  for(const [i,way] of [[0,-1],[n,1]]){
    const start=pos.length/3,t=tangents[i],radii=[0,...WIDTHS.filter(w=>w>0)],R=radii.length;
    ends.push([start,(FAN+1)*R]);
    for(let f=0;f<=FAN;f++)for(const r of radii){
      const a=Math.PI*(f/FAN-.5),u=r*Math.cos(a)*way,v=r*Math.sin(a);
      put(pts[i].x+u*t.x+v*t.z,pts[i].z+u*t.z-v*t.x,r);line.push(NONE,0);
    }
    for(let f=0;f<FAN;f++)for(let j=0;j<R-1;j++){
      const k=start+f*R+j,q=k+R;
      if(way<0)index.push(k,q,k+1,k+1,q,q+1);else index.push(k,k+1,q,k+1,q+1,q);
    }
  }
  const geometry=new THREE.BufferGeometry(),count=pos.length/3;
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('line',new THREE.Float32BufferAttribute(line,2));      // across and along this road, for its centre dashes
  geometry.setAttribute('reach',new THREE.Float32BufferAttribute(new Float32Array(count*2),2));   // outline distance; nearest other road
  geometry.setIndex(index);geometry.computeVertexNormals();
  const up=geometry.attributes.normal;   // (the middle of a fan can be left without one)
  for(let i=0;i<count;i++)if(!up.getY(i))up.setY(i,1);
  geometry.userData.route=pts;geometry.userData.ends=ends;
  junctions([{geometry}]);
  return geometry;
}

// Old blacktop: laid in patches of four greys, with stains, potholes and cracks, its paint scuffed away.
export const roadMat=new THREE.MeshLambertMaterial({polygonOffset:true,polygonOffsetFactor:-1});
roadMat.onBeforeCompile=sh=>{
  sh.vertexShader='attribute vec2 line,reach;varying vec2 vLine,vReach,vRoad;\n'+sh.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nvLine=line;vReach=reach;vRoad=(modelMatrix*vec4(position,1.)).xz;');
  const c=hex=>{const k=new THREE.Color(hex);return `vec3(${k.r.toFixed(4)},${k.g.toFixed(4)},${k.b.toFixed(4)})`;};
  sh.fragmentShader=`varying vec2 vLine,vReach,vRoad;
    float rHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float rNoise(vec2 p){vec2 i=floor(p),f=fract(p);return mix(mix(rHash(i),rHash(i+vec2(1,0)),f.x),mix(rHash(i+vec2(0,1)),rHash(i+vec2(1,1)),f.x),f.y);}
    // how far inside a blot p is (over 0: in it): at most one in each square of this size, some squares without
    float rBlot(vec2 p,float size,float some,float r0,float r1){
      vec2 i=floor(p/size),h=vec2(rHash(i+7.3),rHash(i+19.1));
      if(rHash(i+3.7)>some)return -1.;
      float r=mix(r0,r1,rHash(i+41.9));vec2 d=p-(i+.5)*size-(h-.5)*(size-2.6*r);
      return r*(.7+.6*rNoise(p/r*1.3+i))-length(d*vec2(1.,.75+.6*h.x));
    }
    // cracks: stretches of the contour lines of a noise. Gives the distance to the nearest, in metres
    float rBumps(vec2 p){return rNoise(p*.27)+.2*rNoise(p*1.3+5.);}
    float rCrack(vec2 p){float n=rBumps(p);vec2 g=vec2(rBumps(p+vec2(.06,0))-n,rBumps(p+vec2(0,.06))-n)/.06;return abs(n-.6)/max(length(g),.06);}
  `+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float edge=vReach.x,ragged=rNoise(vRoad/1.15),px=length(fwidth(vRoad));
    if(edge>4.23+.74*ragged)discard;
    vec2 cell=floor((vRoad+.7*vec2(ragged,rNoise(vRoad/1.3+60.)))/2.2);
    float pick=rHash(cell)*4.;
    vec3 paving=pick<1.?${c(0x6b6760)}:pick<2.?${c(0x716c64)}:pick<3.?${c(0x66625b)}:${c(0x77726a)};
    paving*=.95+.1*rHash(floor(vRoad/.74));
    if(rBlot(vRoad,7.,.5,.6,1.5)>0.)paving=rHash(floor(vRoad/7.))<.5?${c(0x57534d)}:${c(0x5d5851)};
    if(rBlot(vRoad+31.,3.7,.28,.18,.42)>0.)paving=${c(0x4d4943)};
    // paint: gone altogether in places, thin in others
    float worn=rHash(floor(vRoad/.62)+11.),scuff=rNoise(vRoad/2.3+90.);
    bool paint=worn>.1+.45*smoothstep(.55,.85,scuff);
    if(paint&&vLine.y>-1.&&edge>3.18&&edge<3.3)paving=${c(0xd0c9b8)}*(.72+.3*worn);
    if(paint&&abs(vLine.x)<.08&&vLine.y>-1.&&fract(vLine.y/8.)<.5&&vReach.y>4.)paving=${c(0xcfa95c)}*(.74+.3*worn);
    // (cracks thin out with distance, where they'd be too fine to draw)
    float open=smoothstep(.42,.62,rNoise(vRoad/4.1+17.));
    if(open>0.)paving=mix(paving,rHash(floor(vRoad/1.1)+5.)>.8?${c(0x6f7044)}:${c(0x2d2a27)},step(rCrack(vRoad),max(.034*open,px*.5))*min(1.,.075*open/max(px,.001)));
    if(edge>3.42+.4*ragged)paving=mix(${c(0x7b6b56)},${c(0x897451)},smoothstep(3.7,4.5,edge));
    diffuseColor.rgb=paving;`);
};
roadMat.customProgramCacheKey=()=>'road3';

function route(item){
  const curve=new THREE.CatmullRomCurve3(item.points.map(([x,z])=>new THREE.Vector3(x,0,z)));
  curve.arcLengthDivisions=Math.max(200,item.points.length*16);
  return curve.getSpacedPoints(Math.max(2,Math.ceil(curve.getLength()/1.15)));
}
export function roadGeometry(item,surface){
  const geometry=pavement(route(item),surface);
  if(item.plain){const line=geometry.attributes.line;for(let i=0;i<line.count;i++)line.setY(i,-3);}   // (which the material takes as no lines at all)
  return geometry;
}

// How far above the ground the asphalt is at (x, z), for standing on: 0 off the road. Corners are filled in where two meet, as below.
export function roadSurface(items){
  const roads=items.map(item=>{const p=route(item),xs=p.map(q=>q.x),zs=p.map(q=>q.z);return {p,x0:Math.min(...xs)-7,x1:Math.max(...xs)+7,z0:Math.min(...zs)-7,z1:Math.max(...zs)+7};});
  return (x,z)=>{
    let a=Infinity,b=Infinity;
    for(const {p,x0,x1,z0,z1} of roads){
      if(x<x0||x>x1||z<z0||z>z1)continue;
      let d=Infinity;
      for(let i=1;i<p.length;i++){
        const q=p[i-1],X=p[i].x-q.x,Z=p[i].z-q.z,t=Math.min(1,Math.max(0,((x-q.x)*X+(z-q.z)*Z)/(X*X+Z*Z||1)));
        d=Math.min(d,Math.hypot(x-q.x-X*t,z-q.z-Z*t));
      }
      if(d<a){b=a;a=d;}else b=Math.min(b,d);
    }
    const h=b<Infinity?Math.max(0,FILLET-(b-a)):0;
    return a-h*h/(4*FILLET)<4.6?crown(a):0;
  };
}

// Work out the shared outline wherever roads meet. The distance to it is the distance to the nearest road, rounded off in
// the corners between two roads and filled where three close off a scrap of ground too small to leave.
const NEAR=12, FILLET=5;
export function junctions(meshes){
  const cells=new Map(),key=(x,z)=>Math.floor(x/NEAR)*10000+Math.floor(z/NEAR);
  meshes.forEach(({geometry:{userData:{route}}},m)=>route.forEach((p,i)=>{
    const k=key(p.x,p.z);if(!cells.has(k))cells.set(k,[]);cells.get(k).push({m,i,p,route});
  }));
  // nearest point of every road around (x, z). at: the vertex's own place on its road, so a road can also meet itself
  function around(x,z,own,at){
    const best=new Map();
    for(let u=-1;u<=1;u++)for(let w=-1;w<=1;w++)for(const q of cells.get(key(x,z)+u*10000+w)||[]){
      const id=q.m!==own?q.m:Math.abs(q.i-at)<16?-1:-2,d=(q.p.x-x)**2+(q.p.z-z)**2,b=best.get(id);
      if(d<(NEAR+1)**2&&(!b||d<b.d))best.set(id,{...q,id,d});
    }
    for(const b of best.values()){
      let d=Infinity,bx,bz;
      for(const i of [b.i-1,b.i]){
        const a=b.route[i],c=b.route[i+1];if(!a||!c)continue;
        const X=c.x-a.x,Z=c.z-a.z,t=Math.min(1,Math.max(0,((x-a.x)*X+(z-a.z)*Z)/(X*X+Z*Z||1)));
        const gx=x-a.x-X*t,gz=z-a.z-Z*t,e=Math.hypot(gx,gz);
        if(e<d){d=e;bx=gx/(e||1);bz=gz/(e||1);}
      }
      Object.assign(b,{d,gx:bx,gz:bz});
    }
    return [...best.values()].sort((a,b)=>a.d-b.d).slice(0,5);
  }
  meshes.forEach(({geometry:{attributes:{position:v,line,reach},userData:{route,ends}}},m)=>{
    const W=WIDTHS.length,last=route.length-1,busy=route.map((p,i)=>around(p.x,p.z,m,i).some(r=>r.id!==-1));
    const set=(k,at,joined)=>{
      const near=busy[at]?around(v.getX(k),v.getZ(k),m,at):[];
      const own=near.find(r=>r.id===-1),others=near.filter(r=>r!==own);
      if(!others.length||!own){reach.setXY(k,joined===undefined?Math.abs(line.getX(k)):NONE,NONE);return;}
      let edge=near[0].d;
      for(let a=0;a<near.length;a++)for(let b=a+1;b<near.length;b++){
        const p=near[a],q=near[b],dot=p.gx*q.gx+p.gz*q.gz;
        const f=FILLET*Math.min(1,1-dot)*(dot<0?1+.6*dot:1),h=Math.max(0,f-Math.abs(p.d-q.d));
        if(f>0)edge=Math.min(edge,Math.min(p.d,q.d)-h*h/(4*f));
        for(let c=b+1;c<near.length;c++){
          // weights from the angles between three roads give the radius of the triangle they enclose
          const r=near[c],A=q.gx*r.gz-q.gz*r.gx,B=r.gx*p.gz-r.gz*p.gx,C=p.gx*q.gz-p.gz*q.gx;
          if(A*B>0&&B*C>0&&(A*p.d+B*q.d+C*r.d)/(A+B+C)<6)edge=Math.min(edge,2);
        }
      }
      // where two roads just carry on end to end, the dashes run through the join
      const o=others[0],through=(o.i<2||o.i>o.route.length-3)&&(at<8||at>last-8)&&Math.min(
        o.p.distanceTo(route[0]),o.p.distanceTo(route[last]))<2.5&&others.length===1;
      reach.setXY(k,joined===false?NONE:edge,through?NONE:o.d);
    };
    for(let i=0;i<=last;i++)for(let j=0;j<W;j++)set(i*W+j,i);
    ends.forEach(([start,count],e)=>{
      const at=e?last:0,p=route[at];
      const joined=around(p.x,p.z,m,at).some(r=>r.id!==-1&&r.d<6);
      for(let k=start;k<start+count;k++)set(k,at,joined);
    });
    reach.needsUpdate=true;
  });
}
