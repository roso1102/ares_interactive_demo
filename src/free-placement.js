import {peopleCoverage} from './detection.js';
export async function attachTerrain(data, bytes, core = globalThis.ARES.core, model = globalThis.ARES.model) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const buffer = await new Response(stream).arrayBuffer();
  return attachRawTerrain(data, buffer, core, model);
}

export function attachRawTerrain(data, buffer, core = globalThis.ARES.core, model = globalThis.ARES.model) {
  const n=data.terrainG**2;
  data.terrain={S:data.S,G:data.terrainG,cell:data.S/(data.terrainG-1),elev:new Float32Array(buffer,0,n),bldg:new Float32Array(buffer,n*4,n),cls:new Uint8Array(buffer,n*8,n)};
  data.belief={N:data.N,CB:data.CB,cs:data.cs,cx:Float32Array.from(data.cx),cy:Float32Array.from(data.cy),cz:Float32Array.from(data.cz),ccls:Uint8Array.from(data.ccls),lam:data.lam};
  data.shadow=model.makeShadow(data.S,data.parameters.corr,data.parameters.seed);
  data.environment=core.ENV[data.parameters.env];
  data.baseSiteCount=data.sites.length;
  return data;
}

export function resetFreePlacements(data) {
  for(const name of ['sites','sp','masks','reasons','blocked'])data[name].length=data.baseSiteCount;
  if(data.peopleSp)data.peopleSp.length=data.baseSiteCount;
}

// Launch safety restrictions are deliberately omitted in this exhibition mode.
// Evaluate the exact tapped coordinates with the original physical model.
export function addFreePlacement(data,x,y,core=globalThis.ARES.core,model=globalThis.ARES.model) {
  const h=data.S/2-.01;
  x=Math.max(-h,Math.min(h,x));y=Math.max(-h,Math.min(h,y));
  const site={x,y,z0:core.elevAt(data.terrain,x,y)},index=data.sites.length;
  const coverage=model.coverCells(data.terrain,data.belief,[site],data.parameters,data.environment,data.shadow).sp[0];
  data.sites.push([x,y]);data.sp.push(coverage);data.masks.push(null);data.reasons.push(null);data.blocked.push([]);
  if(data.people)data.peopleSp.push(peopleCoverage(data,site,model));
  return index;
}

export function ensurePhysicalMask(data,index,core=globalThis.ARES.core,model=globalThis.ARES.model) {
  if(data.masks[index])return;
  const [sx,sy]=data.sites[index],T=data.terrain,p=data.parameters,hz=core.elevAt(T,sx,sy)+p.h,n=data.maskN,r=data.radius;
  const mask=new Uint8Array(n*n),counts=[0,0,0,0,0];
  for(let iy=0;iy<n;iy++)for(let ix=0;ix<n;ix++){
    const dx=((ix+.5)/n*2-1)*r,dy=((iy+.5)/n*2-1)*r,k=iy*n+ix,d=Math.hypot(dx,dy);
    if(d>r){mask[k]=255;continue;}
    const x=sx+dx,y=sy+dy,z=core.elevAt(T,x,y)+1,cls=T.cls[core.idxAt(T,x,y)];let reason=0;
    if(d>model.footR(p,hz-z))reason=4;
    else if(model.losObs(T,sx,sy,hz,x,y,z,24)>2)reason=1;
    else if(p.P0*model.camPd(p,Math.hypot(dx,dy,hz-z))*model.attOf(cls,0,p)<p.pThr*.6)reason=2;
    else if(model.uplink(T,p,data.environment,sx,sy,hz,x,y,z,data.shadow(x,y)*p.sigma).rx-p.sens<p.fade)reason=3;
    mask[k]=reason;counts[reason]++;
  }
  data.masks[index]=mask;data.reasons[index]=counts;
}
