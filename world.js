// ---------- The ground: one flat, blank square, and everything the World Builder's brushes do to it ----------
// (North is -z, east is +x. Units are metres.)
import * as THREE from './vendor/three.module.js';
import { SHAPERS, reachOf, shape, erode } from './sculpt.js';

export const SIZE = 800, CELL = 4;   // the map's width, and the ground's grid. (The paint covers 1,024 m: see mw, mh below.)
export const BOUNDS = { x0: -SIZE / 2, x1: SIZE / 2, z0: -SIZE / 2, z1: SIZE / 2 };

const smooth = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const fract = (v) => v - Math.floor(v);
const hash2 = (x, z) => fract(Math.sin(x * 127.1 + z * 311.7) * 43758.5453);
// smooth value noise, 0..1
const corners = new Float64Array(8192 * 6).fill(NaN);
function noise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  // (neighbouring spots share the same four corners, so the last ones worked out are kept)
  const k = (Math.imul(xi, 73856093) ^ Math.imul(zi, 19349663)) & 8191, at = k * 6;
  if (corners[at] !== xi || corners[at + 1] !== zi) {
    corners[at] = xi; corners[at + 1] = zi;
    corners[at + 2] = hash2(xi, zi); corners[at + 3] = hash2(xi + 1, zi); corners[at + 4] = hash2(xi, zi + 1); corners[at + 5] = hash2(xi + 1, zi + 1);
  }
  const a = corners[at + 2], b = corners[at + 3], c = corners[at + 4], d = corners[at + 5];
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
// The ground before anything is done to it.
const baseHeight = () => 0;
let editedHeight = null;
export function heightAt(x, z) { return editedHeight?.(x, z) ?? baseHeight(x, z); }

const _c = new THREE.Color(), _c2 = new THREE.Color();
const groundColour = (x, z) => _c.setHex(0x687055).lerp(_c2.setHex(0x7b7f63), noise(x / 37, z / 37) * .7 + noise(x / 9, z / 9) * .3);
// the "Hills" paint: dry and mossy grass, browner higher up
const WOOD = [0xa09a58, 0x8a8a4e, 0x8e8452, 0x84784a].map((h) => new THREE.Color(h));
function woodlandColour(x, z, h) {
  const warp = noise(x / 31, z / 31) - .5;
  const shade = noise((x + 9 * warp) / 19, (z - 7 * warp) / 23) * .68 + noise(x / 8, z / 11) * .32;
  const moss = smooth(shade, .28, .78), high = smooth(h * 4 + warp * 5, 9, 20);
  _c.copy(WOOD[0]).lerp(WOOD[1], moss);
  return _c.lerp(_c2.copy(WOOD[2]).lerp(WOOD[3], moss), high);
}
const plainsKind = 1, plainsColour = () => 0xc9a85a;

function gridMesh(xs, zs, material, surfaces) {
  const nx = xs.length, nz = zs.length, hs = new Float32Array(nx * nz), pos = [], col = [];
  const surface = { xs, zs, hs }; surfaces.push(surface);
  const put = (i, j) => { pos.push(xs[i], hs[j * nx + i], zs[j]); const c = groundColour(xs[i], zs[j]); col.push(c.r, c.g, c.b); };
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {   // (writeCell counts on this order)
    put(i, j); put(i, j + 1); put(i + 1, j);
    put(i, j + 1); put(i + 1, j + 1); put(i + 1, j);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('landKind', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3), 1));
  geo.computeVertexNormals(); geo.computeBoundingSphere();
  surface.geo = geo; return new THREE.Mesh(geo, material);
}
const range = (a, b, step) => { const out = []; for (let v = a; v <= b + 1e-6; v += step) out.push(v); return out; };

// ---------- Building it ----------
export function buildLand(scene) {
  const surfaces=[];
  function interval(axis,v){
    let a=0,b=axis.length-1;
    while(b-a>1){
      const mid=(a+b)>>1;
      if(axis[mid]<=v)a=mid;else b=mid;
    }
    return a;
  }
  function surfaceY(x,z,raw=false){
    for(const {xs,zs,hs} of surfaces){
      if(x<xs[0]||x>xs[xs.length-1]||z<zs[0]||z>zs[zs.length-1])continue;
      const i=interval(xs,x), j=interval(zs,z), n=xs.length, k=i+j*n;
      const u=(x-xs[i])/(xs[i+1]-xs[i]), v=(z-zs[j])/(zs[j+1]-zs[j]);
      return u+v<=1 ? hs[k]*(1-u-v)+hs[k+1]*u+hs[k+n]*v :
        hs[k+n+1]*(u+v-1)+hs[k+1]*(1-v)+hs[k+n]*(1-u);
    }
    return raw?baseHeight(x,z):heightAt(x,z);
  }
  // Every point of a terrain triangle is at least as high as its lowest
  // corner. Bound the full footprint, including coarse distant cells.
  function surfaceFloor(x,z,rx,rz){
    let low=Infinity;
    for(const {xs,zs,hs} of surfaces){
      if(x+rx<xs[0]||x-rx>xs[xs.length-1]||z+rz<zs[0]||z-rz>zs[zs.length-1])continue;
      const i0=interval(xs,x-rx),i1=interval(xs,x+rx)+1;
      const j0=interval(zs,z-rz),j1=interval(zs,z+rz)+1;
      for(let j=j0;j<=j1;j++) for(let i=i0;i<=i1;i++)low=Math.min(low,hs[i+xs.length*j]);
    }
    return Number.isFinite(low)?low:surfaceY(x,z);
  }
  const groundMat = new THREE.MeshLambertMaterial({ vertexColors: true }), pits = { value: Array.from({ length: 8 }, () => new THREE.Vector4()) };   // pits: where there's no ground, as [x0, z0, x1, z1], for stairs that go down through it
  // Painted ground is laid over the ground's own colour, from the two paint maps below.
  groundMat.onBeforeCompile = (sh) => {
    sh.uniforms.uPits = pits; sh.uniforms.uPaint = weights; sh.uniforms.uHills = hills;
    sh.vertexShader = 'varying vec2 vAt;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vAt = position.xz;');
    sh.fragmentShader = `varying vec2 vAt; uniform sampler2D uPaint, uHills; uniform vec4 uPits[8];
      float gHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float gNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(gHash(i), gHash(i + vec2(1, 0)), f.x), mix(gHash(i + vec2(0, 1)), gHash(i + vec2(1, 1)), f.x), f.y); }
    ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      for (int i = 0; i < 8; i++) if (all(greaterThan(vAt, uPits[i].xy)) && all(lessThan(vAt, uPits[i].zw))) discard;
      vec4 paint = texture2D(uPaint, (vAt + 512.) / 1024.), hill = texture2D(uHills, (vAt + 512.) / 1024.);
      float coverage = dot(paint, vec4(1.)) + hill.a;
      if (coverage > 0.) {
        vec3 layer = hill.a * hill.rgb + paint.r * vec3(.584, .392, .102) + paint.g * vec3(.235, .296, .084) + paint.b * vec3(.25, .198, .162) + paint.a * vec3(.84, .862, .924);
        diffuseColor.rgb = mix(diffuseColor.rgb, layer / coverage, min(1., coverage));
      }
      float px = length(fwidth(vAt));   // (fine grain, evened out where it would be too small to see)
      diffuseColor.rgb *= 1. + (gNoise(vAt / 1.7) - .5) * .16 * (1. - smoothstep(.5, 2., px)) + (gNoise(vAt / .23) - .5) * .2 * (1. - smoothstep(.06, .25, px));`);
  };
  const tiles = [gridMesh(range(BOUNDS.x0, BOUNDS.x1, CELL), range(BOUNDS.z0, BOUNDS.z1, CELL), groundMat, surfaces)];
  tiles[0].receiveShadow = true; scene.add(tiles[0]);
  // Undo for brush strokes. Between begin() and end() everything a stroke is about to change is kept first, once each, so
  // revert() can put just that back: replaying every stroke on a big map takes seconds. Anything new that a stroke changes
  // has to be kept too. (The World Builder falls back on replay when it has no log for a stroke.)
  let log=null;
  function keep(owner,key,undo){   // undo(): notes how it is now, and returns what puts it back
    if(!log)return;
    let seen=log.seen.get(owner);if(!seen)log.seen.set(owner,seen=new Set());
    if(seen.has(key))return;
    seen.add(key);log.undo.push(undo());
  }
  const keepIn=(map,k)=>keep(map,k,()=>{const had=map.has(k),v=map.get(k);return()=>{had?map.set(k,v):map.delete(k)}});
  const keepSpot=(s,k)=>keep(s,k,()=>{const y=s.hs[k],w=s.wet.get(k);return()=>{s.hs[k]=y;w===undefined?s.wet.delete(k):s.wet.set(k,w)}});
  // The paint in 64-wide squares, as many as a brush touches.
  const TILE_PX=64;
  function keepPaint(data,left,right,top,bottom,texture,whole){
    if(!log)return;
    for(let v=Math.floor(top/TILE_PX);v*TILE_PX<bottom;v++)for(let u=Math.floor(left/TILE_PX);u*TILE_PX<right;u++)keep(data,u+v*mw,()=>{
      const rows=[];for(let j=0;j<TILE_PX;j++){const at=((v*TILE_PX+j)*mw+u*TILE_PX)*4;rows.push([at,data.slice(at,at+TILE_PX*4)]);}
      return()=>{for(const [at,row] of rows){data.set(row,at);if(!whole())texture.addUpdateRange(at,TILE_PX*4);}texture.needsUpdate=true;};
    });
  }
  function begin(){
    log={count:0,era:api.era,shaping,undo:[],seen:new Map(),spots:[]};
    for(const part of [api.stockCuts,api.ponds])if(part)log.undo.push(part.mark());
  }
  function end(){const done=log;log=null;return done?.count?done:null;}
  function revert(done){   // only ever the newest stroke still on the ground
    for(let i=done.undo.length-1;i>=0;i--)done.undo[i]();
    shaping=done.shaping;api.painted++;
    api.cover?.moved(done.spots);
    flush();
  }
  // Edit the existing triangle grid, including shared edge vertices on adjacent tiles.
  // Only touched triangles need new normals or a copy of their original paint.
  // A filtered RGBA weight map, independent of the ground triangulation.
  // Two samples per metre, origin (-512,-512). Only touched rows are uploaded.
  const emptyPaint=new THREE.DataTexture(new Uint8Array(4),1,1);emptyPaint.needsUpdate=true;
  const hills={value:emptyPaint};let hillMask=null,hillFull=false;
  const weights={value:emptyPaint},mw=2048,mh=2048;
  let mask=null,fullUpload=false;
  // The spots a run of 'hills' dabs has covered. Dabs overlap a lot, and a spot's colour takes a while to work out,
  // so each is coloured once, before the ground next changes shape (its colour goes by its height).
  let bare=null;const uncoloured=[];
  function colourHills(){
    for(const at of uncoloured){
      const u=(at%mw+.5)/2-512,v=(Math.floor(at/mw)+.5)/2-512,c=woodlandColour(u,v,surfaceY(u,v,true),47),k=at*4;
      hillMask[k]=Math.round(c.r*255);hillMask[k+1]=Math.round(c.g*255);hillMask[k+2]=Math.round(c.b*255);
      bare[at]=0;
    }
    uncoloured.length=0;
  }
  function paintWeights(tool,x,z,r,edge){
    if(!mask){
      if(tool==='restore')return;
      mask=new Uint8Array(mw*mh*4);
      const tex=weights.value=new THREE.DataTexture(mask,mw,mh);fullUpload=true;tex.onUpdate=()=>{fullUpload=false};
      tex.magFilter=tex.minFilter=THREE.LinearFilter;tex.needsUpdate=true;
    }
    if(tool==='hills'&&!hillMask){
      hillMask=new Uint8Array(mw*mh*4);bare=new Uint8Array(mw*mh);
      const tex=hills.value=new THREE.DataTexture(hillMask,mw,mh);
      tex.magFilter=tex.minFilter=THREE.LinearFilter;hillFull=true;
      tex.onUpdate=()=>{hillFull=false;};
    }
    const channel=['plains','grass','rock','snow'].indexOf(tool);
    const cx=(x+512)*2,cz=(z+512)*2,R=2*r;
    const left=Math.max(0,Math.floor(cx-R)),right=Math.min(mw,Math.ceil(cx+R));
    const top=Math.max(0,Math.floor(cz-R)),bottom=Math.min(mh,cz+R);
    keepPaint(mask,left,right,top,bottom,weights.value,()=>fullUpload);
    if(hillMask)keepPaint(hillMask,left,right,top,bottom,hills.value,()=>hillFull);
    for(let j=top;j<bottom;j++){
      for(let i=left;i<right;i++){
        const d=Math.hypot(i+.5-cx,j+.5-cz)/R;
        if(d>=1)continue;
        const alpha=edge>0?1-smooth(d,1-edge,1):1;
        const k=(i+j*mw)*4;
        if(hillMask){
          if(tool==='hills'&&!bare[k/4]){bare[k/4]=1;uncoloured.push(k/4);}
          hillMask[k+3]=Math.round(hillMask[k+3]*(1-alpha)+(tool==='hills'?255*alpha:0));
        }
        for(let q=0;q<4;q++)mask[k+q]=Math.round(mask[k+q]*(1-alpha)+(q===channel?255*alpha:0));
      }
      if(hillMask&&!hillFull)hills.value.addUpdateRange((j*mw+left)*4,(right-left)*4);
      if(!fullUpload)weights.value.addUpdateRange((j*mw+left)*4,(right-left)*4);
    }
    if(!later||surfaces.some(s=>s.wet?.size))colourHills();   // (painting live, or a lake's edge is about to be lifted)
    if(hillMask)hills.value.needsUpdate=true;
    weights.value.needsUpdate=true;
  }
  const palette={
    plains:[1,0xc9a85a],grass:[4.36,0x859452],hills:[4.5,0x958f53],rock:[5,0x897b70],snow:[6,0xe7eaef]
  };
  const water=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshLambertMaterial({
    vertexColors:true,side:THREE.DoubleSide   // (matte, like the ground: it's painted dirt; lakes and streams are drawn by api.ponds)
  }));
  water.visible=false;water.receiveShadow=true;scene.add(water);
  const changed=new Set();
  const key=(x,z)=>Math.floor(x/CELL)*10000+Math.floor(z/CELL);
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),tone=new THREE.Color();
  let later=null;
  function writeCell(s,i,j,paint,stroke){
    const {xs,zs,hs,geo}=s,n=xs.length,k=j*n+i,first=6*(j*(n-1)+i);
    const {position:p,normal,color,landKind}=geo.attributes;
    if(!s.before.has(first)){
      s.before.set(first,[normal.array.slice(first*3,first*3+18),color.array.slice(first*3,first*3+18),landKind.array.slice(first,first+6)]);
    }
    if(log)keep(s.before,first,()=>{
      const was=[[p,3],[normal,3],[color,3],[landKind,1]].map(([at,n])=>[at,first*n,at.array.slice(first*n,first*n+6*n)]);
      return()=>{for(const [at,from,v] of was){at.array.set(v,from);at.needsUpdate=true;}s.dirty=true;};
    });
    if(later&&!palette[paint]){   // replaying a whole map: each cell takes its final shape once, at the end
      if(paint==='restore'){const [,col,kinds]=s.before.get(first);color.array.set(col,first*3);landKind.array.set(kinds,first);}
      if(!later.has(s))later.set(s,new Set());
      later.get(s).add(k);return;
    }
    const ids=[k,k+n,k+1,k+n,k+n+1,k+1];
    const [norm,col,kinds]=s.before.get(first);
    const raised=ids.some(id=>hs[id]!==s.base[id]);
    if(raised)for(let u=Math.floor(xs[i]/CELL);u*CELL<xs[i+1]-1e-6;u++)for(let v=Math.floor(zs[j]/CELL);v*CELL<zs[j+1]-1e-6;v++){const id=u*10000+v;if(changed.has(id))continue;changed.add(id);log?.undo.push(()=>changed.delete(id));}   // (every square it covers: the far mountains' cells are bigger than one)
    for(let q=0;q<6;q++)p.setY(first+q,hs[ids[q]]);
    for(const t of [first,first+3]){
      if(raised){
        a.fromBufferAttribute(p,t);b.fromBufferAttribute(p,t+1);c.fromBufferAttribute(p,t+2);
        b.sub(a).cross(c.sub(a)).normalize();
        for(let q=t;q<t+3;q++)normal.setXYZ(q,b.x,b.y,b.z);
      }else normal.array.set(norm,first*3);
      if(paint==='restore'){
        color.array.set(col,first*3);landKind.array.set(kinds,first);
      }else if(palette[paint]){
        const [kind,hex]=palette[paint], [x,z,r,edge]=stroke;
        const cx=(p.getX(t)+p.getX(t+1)+p.getX(t+2))/3,cz=(p.getZ(t)+p.getZ(t+1)+p.getZ(t+2))/3;
        const jitter=hash2(Math.floor(cx*3),Math.floor(cz*3));
        const mix=edge?1-smooth(Math.hypot(cx-x,cz-z)/r,1-edge,1):1;
        if(paint==='plains')tone.setHex(plainsColour(cx,cz));
        else if(paint==='snow')tone.setHex(normal.getY(t)>.86?0xf2f2ee:0xdce3ec).multiplyScalar(.94+.06*jitter);
        else tone.setHex(hex).multiplyScalar(.91+.16*jitter);
        for(let q=t;q<t+3;q++){
          const v=new THREE.Color().fromBufferAttribute(color,q).lerp(tone,mix);
          color.setXYZ(q,v.r,v.g,v.b);if(jitter<mix)landKind.setX(q,paint==='plains'?plainsKind:kind);
        }
      }
    }
    for(const attr of [p,normal,color,landKind]){
      attr.needsUpdate=true;
    }
    s.dirty=true;
  }
  // A finer signed distance field keeps round banks and worn trail edges independent of terrain resolution.
  const detail=new Map();
  const address=(i,j)=>i*10000+j;
  // The ground as the current stroke of a shaping tool found it. Its dabs share a tool and a number.
  let shaping=null;
  function stamp(op){
    let [tool,x,z,r,strength,level,edge=.88,tint=0x425951,fx=0,fz=0]=op;
    api.painted++;
    if(log)log.count++;
    if(uncoloured.length&&!palette[tool])colourHills();
    const shaper=SHAPERS.includes(tool),brush=r;
    if(!shaper)shaping=null;
    else if(tool==='ramp'||shaping?.tool!==tool||shaping.level!==level)shaping={tool,level,held:new Map()};
    if(tool==='ramp'){x+=fx/2;z+=fz/2;r+=Math.hypot(fx,fz)/2;}   // (from here on, the circle round all of it)
    log?.spots.push([x,z,r]);
    api.cover?.stamp([tool,x,z,r,strength,tint]);
    if(api.useMask&&(palette[tool]||tool==='restore'))paintWeights(tool,x,z,r,tool==='restore'?0:edge);
    const fill=!!palette[tool]||tool==='dirt'||tool==='erase';
    if(fill){
      api.stockCuts?.cut(x,z,r);
      api.ponds?.stamp('restore',x,z,r,level,tint,0,0,false);
    }
    const stream=tool==='stream';if(stream)tool='lake';
    if(api.ponds&&(tool==='lake'||tool==='restore'))api.ponds.stamp(tool,x,z,r,level,tint,fx,fz,stream);
    if(!(api.ponds&&tool==='lake')&&['lake','dirt','restore','grass','hills','plains','rock','snow'].includes(tool)&&
       (detail.size||tool==='lake'||tool==='dirt')){
      for(let j=Math.floor(z-r-2);j<=z+r+2;j++)for(let i=Math.floor(x-r-2);i<=x+r+2;i++){
        const id=address(i,j),old=detail.get(id),d=r-Math.hypot(i-x,j-z);
        if(d< -2&&tool!=='dirt')continue;
        if(tool==='restore'||!['lake','dirt'].includes(tool)){
          if(d>=0&&(tool==='restore'||old?.tool==='dirt')){keepIn(detail,id);detail.delete(id);}
          continue;
        }
        if(tool==='dirt'&&old?.tool==='lake'&&old.d>0)continue;
        if(old&&old.tool!==tool&&d<0)continue;
        const depth=tool==='dirt'?d+(hash2(i,j)-.5)*(1+edge*3):d;
        const cross=Math.abs((i-x)*fz-(j-z)*fx),rut=Math.max(0,1-Math.abs(cross-Math.min(1.35,r*.44))/.8);
        if(!old||old.tool!==tool||depth>=old.d||!old.rut&&rut>0)keepIn(detail,id),detail.set(id,{tool,d:old?.tool===tool?Math.max(old.d,depth):depth,level,tint,rut});
      }
    }
    if(fill){
      // Lift only submerged vertices. The outer band supports the new shoreline.
      for(const s of surfaces){
        if(!s.wet?.size)continue;
        const {xs,zs,hs,wet}=s,n=xs.length;
        const touched=new Set();
        for(let j=interval(zs,z-r-5);j<=interval(zs,z+r+5)+1;j++)for(let i=interval(xs,x-r-5);i<=interval(xs,x+r+5)+1;i++){
          const k=i+j*n,y=wet.get(k),d=Math.hypot(xs[i]-x,zs[j]-z);
          if(y===undefined||d>r+5)continue;
          keepSpot(s,k);
          const rise=Math.min(1,Math.max(0,(r-d-1)/4));
          hs[k]=Math.max(hs[k],y-.015+rise*(tool==='erase'?Math.max(.015,s.base[k]-y+.015):.38));
          if(d<r-1)wet.delete(k);
          for(const u of [i-1,i])for(const v of [j-1,j])if(u>=0&&u<n-1&&v>=0&&v<zs.length-1)touched.add(u+v*n);
        }
        for(const k of touched)writeCell(s,k%n,Math.floor(k/n),null);
      }
      if(tool==='erase'||api.useMask&&palette[tool])return;
    }
    // A lake's bank wanders a metre or two either side of the brush's circle, and one ground cell spans the gap between
    // two heights: so the bed only drops where every corner of its cells is well under water, and the ground stands
    // level with the water for a cell beyond the bank. Otherwise the hole shows past the water's edge.
    const span=(a,i)=>Math.max(a[i]-(a[i-1]??a[i]),(a[i+1]??a[i])-a[i]);
    const reach=(s,i,j)=>Math.hypot(span(s.xs,i),span(s.zs,j));
    const radius=tool==='lake'?r+12:tool==='restore'?r+8:r;
    const smoothValues=[];

    for(const s of surfaces){
      const {xs,zs,hs}=s,n=xs.length;
      if(x+radius<xs[0]||x-radius>xs.at(-1)||z+radius<zs[0]||z-radius>zs.at(-1))continue;
      if(!s.base){s.base=hs.slice();s.before=new Map();s.wet=new Map();}
      const i0=interval(xs,x-radius),i1=interval(xs,x+radius),j0=interval(zs,z-radius),j1=interval(zs,z+radius);
      const sculpt=shaper||['raise','lower','lake','restore','smooth','erode'].includes(tool);
      if(sculpt)for(let j=j0;j<=j1+1;j++)for(let i=i0;i<=i1+1;i++){
        const k=i+j*n,d=Math.hypot(xs[i]-x,zs[j]-z);
        if(d>=radius)continue;
        keepSpot(s,k);
        if(shaper){
          if(reachOf(op,xs[i],zs[j])[0]>=brush)continue;
          let mine=shaping.held.get(s);if(!mine)shaping.held.set(s,mine=new Map());
          if(log&&shaping===log.shaping)keep(mine,k,()=>{const was=mine.get(k)?.slice();return()=>{was?mine.set(k,was):mine.delete(k)}});   // (carrying on from the stroke before)
          let held=mine.get(k);if(!held)mine.set(k,held=[hs[k],0]);
          const y=shape(op,xs[i],zs[j],held),wet=s.wet.get(k);
          if(y===null)continue;
          hs[k]=Math.max(hs[k]>=wet-.1?hs[k]:-100,Math.min(800,y));   // (a lake's bank can't be dug out from under it)
          if(hs[k]>=wet)s.wet.delete(k);
          continue;
        }
        const f=edge?1-smooth(d/r,1-edge,1):1;
        if(tool==='erode'){
          const near=[[4,0],[-4,0],[0,4],[0,-4]].map(([dx,dz])=>surfaceY(xs[i]+dx,zs[j]+dz,true));
          smoothValues.push([s,k,erode(xs[i],zs[j],hs[k],near,4,strength,f),i,j]);continue;
        }
        if(tool==='smooth'){
          let sum=0;
          for(const [dx,dz] of [[4,0],[-4,0],[0,4],[0,-4]])sum+=surfaceY(xs[i]+dx,zs[j]+dz,true);
          smoothValues.push([s,k,hs[k]+(sum/4-hs[k])*f*Math.min(.85,strength*.5),i,j]);continue;
        }
        if(tool==='restore'){
          if(d<r){hs[k]=s.base[k];s.wet.delete(k);}
          else if(s.wet.has(k)&&d<r+reach(s,i,j)+2)hs[k]=Math.max(hs[k],s.wet.get(k)-.04);
        }
        else if(tool==='lake'){
          const plane=level;
          const cell=reach(s,i,j),deep=r-cell-2;
          if(d<deep)hs[k]=Math.min(s.wet.has(k)?hs[k]:Infinity,plane-.09-strength*(1-smooth(d/deep,.24,1)));
          else if(d>=r+4+cell||d>=r+5&&s.wet.has(k))continue;
          else if(d>=r+5)hs[k]=Math.max(hs[k],plane-.04);   // (further out, only fill hollows)
          else{   // what an earlier dab only filled round its edge still has to go under when the brush reaches it
            const y=plane-(d<r-2?.09:.04);
            hs[k]=s.wet.has(k)?Math.min(hs[k],y):y;
          }
          s.wet.set(k,Math.min(plane,s.wet.get(k)??Infinity));
        }else{
          const held=tool==='lower'&&hs[k]>=s.wet.get(k)-.1;   // the ground that holds up a lake's bank can't be dug out from under it
          hs[k]=Math.max(held?hs[k]:-100,Math.min(800,hs[k]+(tool==='raise'?1:-1)*strength*f));
          if(hs[k]>=s.wet.get(k))s.wet.delete(k);
        }
      }
      for(let j=Math.max(0,j0-1);j<=Math.min(zs.length-2,j1+1);j++)
        for(let i=Math.max(0,i0-1);i<=Math.min(n-2,i1+1);i++){
          const inside=Math.hypot((xs[i]+xs[i+1])/2-x,(zs[j]+zs[j+1])/2-z)<=r;
          if(sculpt||inside)writeCell(s,i,j,inside?tool:null,[x,z,r,edge]);
        }
    }
    for(const [s,k,y] of smoothValues)s.hs[k]=s.hs[k]>=s.wet.get(k)-.1?Math.max(s.hs[k],y):y;
    for(const [s,k,y,i,j] of smoothValues)for(const u of [i-1,i])for(const v of [j-1,j])
      if(u>=0&&u<s.xs.length-1&&v>=0&&v<s.zs.length-1)writeCell(s,u,v,null);
  }
  function flush(live=false){   // live: mid-stroke, when the water's plants can wait
    api.stockCuts?.flush();api.ponds?.flush(live);
    const pos=[],col=[];
    for(const s of surfaces){
      if(!s.base)continue;
      if(s.dirty){
        // Allow for sculpting without scanning every vertex on each pointer move.
        s.geo.boundingSphere.radius=Math.max(s.geo.boundingSphere.radius,3000);
        s.dirty=false;
      }
    }
    // Clip each metre triangle at the zero contour. Mud runs up the bank.
    const sample=(i,j,p)=>{
      const v=detail.get(address(i,j)),h=surfaceY(i,j,true);
      let d=v?.tool===p.tool?v.d:-2;
      const lake=p.tool==='lake', y=v?.tool===p.tool?v.level:p.level;
      if(lake&&d>=0&&h>y+.05)d=Math.max(-2,-(h-y)*4);   // ground raised out of the water is dry
      const c=new THREE.Color();
      if(lake){
        if(d>=0)c.setHex(0x868356).lerp(deep.setHex(v?.tint??p.tint),Math.min(1,d*.55));
        else c.setHex(0x594b37).lerp(deep.setHex(0xa68a5a),Math.min(1,-d));
      }else c.setHex(hash2(i,j)<.2?0x95754e:0xae8b5e).multiplyScalar((.8+.36*hash2(j,i))*(1-.28*(v?.rut||0)));
      return [i,lake&&d>=0?Math.max(y,h)+.035:h+.04,j,d+(lake?1.25:0),c];
    };
    for(const [id,p] of detail){
      if(p.d< -1.99&&p.tool!=='dirt')continue;
      const i=Math.round(id/10000),j=id-i*10000;
      const A=sample(i,j,p),B=sample(i,j+1,p),C=sample(i+1,j,p),D=sample(i+1,j+1,p);
      for(const tri of [[A,B,C],[B,D,C]]){
        const poly=[];
        for(let k=0;k<3;k++){
          const a=tri[k],b=tri[(k+1)%3];
          if(a[3]>=0)poly.push(a);
          if((a[3]>=0)!==(b[3]>=0)){
            const t=a[3]/(a[3]-b[3]);
            poly.push([0,1,2].map(q=>a[q]+(b[q]-a[q])*t).concat([0,a[4].clone().lerp(b[4],t)]));
          }
        }
        for(let k=2;k<poly.length;k++)for(const [x,y,z,_,c] of [poly[0],poly[k-1],poly[k]]){
          pos.push(x,y,z);col.push(c.r,c.g,c.b);
        }
      }
    }
    water.visible=!!pos.length;
    water.geometry.dispose();water.geometry=new THREE.BufferGeometry();
    if(pos.length){
      water.geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      water.geometry.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
      water.geometry.computeVertexNormals();
    }
    editedHeight=changed.size?(x,z)=>changed.has(key(x,z))?surfaceY(x,z,true):undefined:null;
    api.cover?.flush();
  }
  const deep=new THREE.Color(0x285769);
  function lakeY(x,z){
    if(api.ponds)return api.ponds.level(x,z);
    if(!detail.size)return -Infinity;
    const p=detail.get(address(Math.round(x),Math.round(z)));
    return p?.tool==='lake'&&p.d>=0&&p.level>=surfaceY(x,z,true)?p.level:-Infinity;
  }
  function replay(stamps){
    api.painted++;api.era++;log=null;
    if(hillMask){hillMask.fill(0);hillFull=true;hills.value.clearUpdateRanges();hills.value.needsUpdate=true;}
    if(mask){mask.fill(0);fullUpload=true;weights.value.clearUpdateRanges();weights.value.needsUpdate=true;}
    api.cover?.reset();
    api.stockCuts?.reset();api.ponds?.reset();detail.clear();
    for(const s of surfaces)if(s.base){
      s.hs.set(s.base);
      const width=s.xs.length-1;
      for(const first of s.before.keys())writeCell(s,first/6%width,Math.floor(first/6/width),'restore');
      s.wet.clear();s.before.clear();
    }
    changed.clear();shaping=null;
    later=new Map();
    try{for(const op of stamps)stamp(op);}
    finally{
      colourHills();
      const cells=later;later=null;
      for(const [s,ks] of cells)for(const k of ks)writeCell(s,k%s.xs.length,Math.floor(k/s.xs.length),null);
    }
    flush();
  }

  weights.hills=hills;
  // era: goes up with every replay, which makes the logs from before it useless.
  // painted: goes up with every brush mark. eachDirt: every square metre of painted dirt (tracks and bare patches), for the maps
  const eachDirt=f=>{for(const [id,p] of detail)if(p.tool==='dirt'&&p.d>0){const j=((id+5000)%10000+10000)%10000-5000;f((id-j)/10000,j);}};
  const api={ dig(list){ pits.value.forEach((p,i)=>list[i]?p.set(list[i].x0,list[i].z0,list[i].x1,list[i].z1):p.set(0,0,0,0)); }, useMask:true,painted:0,era:0,begin,end,revert,keep,keepIn,eachDirt,weights,hillSample:(x,z)=>woodlandColour(x,z,0,47).getHexString(),stamp,flush,replay,lakeY,tiles, surfaceY, surfaceFloor };return api;
}

