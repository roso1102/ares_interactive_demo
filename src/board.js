import { layoutBalloons } from './presentation.js';
import { ensurePhysicalMask } from './free-placement.js';
import {viewportScale,overviewZoom,coverZoom,pinchCamera} from './map-camera.js';
import {landscapeMapZoom} from './viewport-layout.js';
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Board {
  constructor(canvas, data, imagery, art, hooks = {}) {
    Object.assign(this, { canvas, data, imagery, art, hooks, zoom:1, center:[0,0], set:[], selected:-1, counts:null,detected:null, interactive:false, cursor:[0,0], keyboard:false, births:new Map(), pointer:null,showPeople:false,showHazard:true });
    this.ctx = canvas.getContext('2d');
    this.guesses=hooks.kind==='guesses';
    this.maskImages = new Map();
    this.touches=new Map();this.pinch=null;this.covering=true;this.overviewing=false;
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
    canvas.addEventListener('pointerdown', e => this.down(e));
    canvas.addEventListener('pointermove', e => this.move(e));
    canvas.addEventListener('pointerup', e => this.up(e));
    canvas.addEventListener('pointercancel', e => { this.touches.delete(e.pointerId);this.pointer=null;this.pinch=null; });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('wheel', e => { e.preventDefault(); this.zoomBy(e.deltaY < 0 ? 1.2 : 1/1.2); }, { passive:false });
    canvas.addEventListener('keydown', e => this.key(e));
    canvas.addEventListener('blur', () => { this.keyboard=false; });
    const frame = now => { this.draw(now); this.frame = requestAnimationFrame(frame); };
    this.frame = requestAnimationFrame(frame);
  }
  resize() {
    const r = this.canvas.getBoundingClientRect();
    this.w=r.width; this.h=r.height;
    if(this.covering&&this.w&&this.h)this.zoom=this.defaultZoom();
    if(this.overviewing&&this.w&&this.h)this.zoom=overviewZoom(this.w,this.h);
    this.dpr = Math.min(devicePixelRatio || 1, 2);
    this.canvas.width=Math.round(r.width*this.dpr); this.canvas.height=Math.round(r.height*this.dpr);
    this.ctx.setTransform(this.dpr,0,0,this.dpr,0,0);
    this.clampCenter();
  }
  get scale() { return viewportScale(this.w||1,this.data.S,this.zoom); }
  get areaRadius(){return this.guesses?this.data.guessRadius:this.data.radius;}
  point(x,y) { return [this.w/2+(x-this.center[0])*this.scale,this.h/2-(y-this.center[1])*this.scale]; }
  world(x,y) { return [(x-this.w/2)/this.scale+this.center[0],(this.h/2-y)/this.scale+this.center[1]]; }
  xy(e) { const r=this.canvas.getBoundingClientRect(); return [e.clientX-r.left,e.clientY-r.top]; }
  inside(x,y) { return Math.abs(x)<=this.data.S/2 && Math.abs(y)<=this.data.S/2; }
  clampCenter() {
    const bounds=[Math.max(0,(this.data.S-this.w/this.scale)/2),Math.max(0,(this.data.S-this.h/this.scale)/2)];
    for(let a=0;a<2;a++) this.center[a]=Math.max(-bounds[a],Math.min(bounds[a],this.center[a]));
  }
  zoomBy(f) { this.covering=this.overviewing=false;this.zoom=Math.max(overviewZoom(this.w,this.h),Math.min(8,this.zoom*f));this.clampCenter(); }
  fit() { this.covering=false;this.overviewing=true;this.zoom=overviewZoom(this.w||1,this.h||1);this.center=[0,0]; }
  defaultZoom(){return document.documentElement.classList.contains('tablet-landscape')?landscapeMapZoom(this.w||1,this.h||1,this.data.S):coverZoom(this.w||1,this.h||1);}
  fill(){this.covering=true;this.overviewing=false;this.zoom=this.defaultZoom();this.center=[0,-100];this.clampCenter();}
  setSites(set) {
    for(const site of set) if(!this.set.includes(site))this.births.set(site,performance.now());
    this.set=[...set];
    if(!set.includes(this.selected))this.selected=-1;
  }
  hit(x,y) {
    if(this.guesses){
      for(const site of [...this.set].reverse()){
        const [ax,ay]=this.point(...this.data.sites[site]),distance=Math.hypot(x-ax,y-ay);
        if(distance<14||Math.abs(distance-this.areaRadius*this.scale)<6)return site;
      }
      return -1;
    }
    const layout=this.artPositions();
    for(let i=this.set.length-1;i>=0;i--) {
      const site=this.set[i], [ax,ay]=this.point(...this.data.sites[site]), sz=this.unitSize();
      if(!layout[i])continue;
      const [bx,by]=layout[i];
      if(Math.hypot(x-ax,y-ay)<(this.interactive?7:18) || (Math.abs(x-bx)<sz*.54 && y>by-sz*.5 && y<by+sz*.05))return site;
    }
    return -1;
  }
  down(e) {
    if(e.pointerType==='touch'){
      this.touches.set(e.pointerId,this.xy(e));this.canvas.setPointerCapture(e.pointerId);
      if(this.touches.size===2){
        const [a,b]=[...this.touches.values()],midpoint=[(a[0]+b[0])/2,(a[1]+b[1])/2];
        this.pinch={startDistance:Math.hypot(a[0]-b[0],a[1]-b[1]),startZoom:this.zoom,anchor:this.world(...midpoint)};this.pointer=null;this.covering=this.overviewing=false;return;
      }
      if(this.touches.size>2){this.touches.delete(e.pointerId);return;}
    }
    if(this.pointer || ![0,2].includes(e.button))return;
    const p=this.xy(e),site=this.hit(...p);
    this.keyboard=false;
    this.canvas.focus({preventScroll:true});
    this.canvas.setPointerCapture(e.pointerId);
    const anchor=site>=0?this.point(...this.data.sites[site]):p;
    const display=site>=0?this.artPositions()[this.set.indexOf(site)]:p;
    this.pointer={id:e.pointerId,start:p,last:p,world:this.world(...p),center:[...this.center],grab:[anchor[0]-p[0],anchor[1]-p[1]],displayOffset:[display[0]-anchor[0],display[1]-anchor[1]],site,drag:false,pan:site<0||!this.interactive};
  }
  move(e) {
    const p=this.xy(e);
    if(this.touches.has(e.pointerId))this.touches.set(e.pointerId,p);
    if(this.pinch&&this.touches.size>=2){
      const [a,b]=[...this.touches.values()];Object.assign(this,pinchCamera({...this.pinch,width:this.w,height:this.h,S:this.data.S,distance:Math.hypot(a[0]-b[0],a[1]-b[1]),midpoint:[(a[0]+b[0])/2,(a[1]+b[1])/2]}));this.clampCenter();return;
    }
    if(!this.pointer) { this.canvas.style.cursor=this.hit(...p)>=0?'pointer':this.interactive?'crosshair':'grab';return; }
    if(e.pointerId!==this.pointer.id)return;
    const q=this.pointer;
    if(Math.hypot(p[0]-q.start[0],p[1]-q.start[1])>7)q.drag=true;
    q.last=p;
    if(q.drag&&q.pan){this.covering=this.overviewing=false;this.center=[q.center[0]-(p[0]-q.start[0])/this.scale,q.center[1]+(p[1]-q.start[1])/this.scale];this.clampCenter();}
  }
  up(e) {
    this.touches.delete(e.pointerId);
    if(this.pinch){if(this.touches.size===0)this.pinch=null;this.pointer=null;if(this.canvas.hasPointerCapture(e.pointerId))this.canvas.releasePointerCapture(e.pointerId);return;}
    const q=this.pointer;if(!q||q.id!==e.pointerId)return;
    this.pointer=null;
    if(this.canvas.hasPointerCapture(e.pointerId))this.canvas.releasePointerCapture(e.pointerId);
    const p=this.xy(e), world=this.world(p[0]+(q.drag&&!q.pan?q.grab[0]:0),p[1]+(q.drag&&!q.pan?q.grab[1]:0));
    if(q.drag&&q.pan)return;
    if(!this.interactive) { if(q.site>=0&&!q.drag)this.hooks.inspect?.(q.site);return; }
    if(q.site>=0&&!q.drag){this.selected=q.site;return;}
    this.hooks.place?.(world[0],world[1],q.site>=0?q.site:null);
  }
  key(e) {
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter',' ','Delete','Backspace','+','-','Home'].includes(e.key))e.preventDefault();else return;
    if(e.key==='+'){this.zoomBy(1.3);return;}if(e.key==='-'){this.zoomBy(1/1.3);return;}if(e.key==='Home'){this.fit();return;}
    if(!this.interactive) {
      if(e.key==='Enter'||e.key===' '){let n=this.set.indexOf(this.selected);this.hooks.inspect?.(this.set[(n+1)%this.set.length]);}return;
    }
    this.keyboard=true;
    const step=this.data.S/100/this.zoom*(e.shiftKey?4:1);
    if(e.key.startsWith('Arrow')) {
      if(e.key==='ArrowLeft')this.cursor[0]-=step;if(e.key==='ArrowRight')this.cursor[0]+=step;
      if(e.key==='ArrowUp')this.cursor[1]+=step;if(e.key==='ArrowDown')this.cursor[1]-=step;
      this.cursor=this.cursor.map(v=>Math.max(-this.data.S/2+1,Math.min(this.data.S/2-1,v)));
      const [x,y]=this.point(...this.cursor);
      if(x<50||x>this.w-50||y<50||y>this.h-50)this.center=[...this.cursor];
    } else if(e.key==='Enter'||e.key===' ') {
      this.hooks.place?.(this.cursor[0],this.cursor[1],null);
    } else if(e.key==='Delete'||e.key==='Backspace') {
      const closest=[...this.set].sort((a,b)=>Math.hypot(this.data.sites[a][0]-this.cursor[0],this.data.sites[a][1]-this.cursor[1])-Math.hypot(this.data.sites[b][0]-this.cursor[0],this.data.sites[b][1]-this.cursor[1]))[0];
      if(closest!==undefined)this.hooks.remove?.(closest);
    }
  }
  unitSize(){return this.w<500?60:80;}
  rise(){return this.w<500?48:65;}
  artPositions(){
    const anchors=this.set.map(site=>this.point(...this.data.sites[site]));
    if(this.guesses)return anchors;
    const visible=anchors.map((p,i)=>({p,i})).filter(({p})=>p[0]>-40&&p[0]<this.w+40&&p[1]>-20&&p[1]<this.h+40);
    const layout=layoutBalloons(visible.map(({p})=>p),this.w,this.h,this.unitSize(),this.rise()),result=Array(anchors.length).fill(null);
    visible.forEach(({i},j)=>result[i]=layout[j]);return result;
  }
  flyTo(center,zoom,duration=1100){this.flight={from:[...this.center],fromZoom:this.zoom,center,zoom,time:performance.now(),duration:reduceMotion?1:duration};}
  disaster(now,left,top,side){
    const ctx=this.ctx,hazard=this.data.hazard;if(!hazard)return;
    if(!this.hazardImage){
      const g=hazard.G,c=document.createElement('canvas');c.width=c.height=g;const draw=c.getContext('2d'),im=draw.createImageData(g,g);
      for(const k of hazard.cells){const dest=((g-1-Math.floor(k/g))*g+k%g)*4;im.data[dest]=255;im.data[dest+1]=113;im.data[dest+2]=53;im.data[dest+3]=210;}
      draw.putImageData(im,0,0);this.hazardImage=c;
      const path=hazard.flow;this.flowLengths=[0];for(let i=1;i<path.length;i++)this.flowLengths.push(this.flowLengths[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
    }
    ctx.save();ctx.globalAlpha=reduceMotion?.27:.24+Math.sin(now/900)*.06;ctx.drawImage(this.hazardImage,left,top,side,side);ctx.restore();
    const path=hazard.flow,total=this.flowLengths.at(-1);if(!total)return;
    ctx.save();ctx.strokeStyle='#ffc48c';ctx.lineWidth=2;ctx.lineCap='round';ctx.shadowColor='#f16938';ctx.shadowBlur=6;
    for(let i=0;i<13;i++){
      const f=reduceMotion?i/13:((now/12500+i/13)%1),distance=f*total;
      let k=1;while(k<this.flowLengths.length-1&&this.flowLengths[k]<distance)k++;
      const a=path[k-1],b=path[k],t=(distance-this.flowLengths[k-1])/(this.flowLengths[k]-this.flowLengths[k-1]||1);
      const [x,y]=this.point(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t),angle=Math.atan2(-(b[1]-a[1]),b[0]-a[0]);
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.beginPath();ctx.moveTo(-4,-3);ctx.lineTo(1,0);ctx.lineTo(-4,3);ctx.stroke();ctx.restore();
    }
    ctx.restore();
    const [ox,oy]=this.point(...hazard.origin),pulse=reduceMotion?.4:(now%2200)/2200;
    ctx.save();ctx.strokeStyle=`rgba(255,184,113,${1-pulse})`;ctx.lineWidth=2;ctx.beginPath();ctx.arc(ox,oy,8+pulse*23,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#ff9257';ctx.beginPath();ctx.arc(ox,oy,5,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  people(now){
    const ctx=this.ctx,P=this.data.people;if(!P)return;
    const points=[];
    for(let i=0;i<P.n;i++){
      const [x,y]=this.point(P.x[i],P.y[i]);if(x<4||x>this.w-4||y<5||y>this.h-5)continue;
      const found=!!this.detected?.[i];if(this.response&&!this.response.revealTruth&&!found)continue;points.push({i,x,y,found});
      ctx.beginPath();ctx.arc(x,y,found?2.7:2,0,Math.PI*2);ctx.fillStyle=found?(this.guesses?'#83e7ff':'#9eecb3'):'#ffe8bc';ctx.strokeStyle='#12313a';ctx.lineWidth=1;ctx.fill();ctx.stroke();
      if(found){ctx.beginPath();ctx.moveTo(x-1.2,y);ctx.lineTo(x,y+1.1);ctx.lineTo(x+1.5,y-1.5);ctx.strokeStyle='#18593b';ctx.lineWidth=.8;ctx.stroke();}
    }
    // All dots stay at their exact fixed locations. Larger figures highlight
    // well-separated dots so the overview remains readable at phone sizes.
    const drawn=[];points.sort((a,b)=>Number(b.found)-Number(a.found));
    for(const p of points){
      if(drawn.length>=65||drawn.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<12))continue;drawn.push(p);
      const size=this.w<500?.58:.7;
      ctx.save();ctx.translate(p.x,p.y);ctx.scale(size,size);ctx.shadowColor='#0b2530';ctx.shadowBlur=3;ctx.strokeStyle=p.found?(this.guesses?'#a7edff':'#b6ffd0'):'#fff0cf';ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=2.5;ctx.lineCap='round';
      ctx.beginPath();ctx.arc(0,-9,2.8,0,Math.PI*2);ctx.fill();const wave=reduceMotion?0:Math.sin(now/500+p.i)*1.3;
      ctx.beginPath();ctx.moveTo(0,-4);ctx.lineTo(0,3);ctx.moveTo(-5,0);ctx.lineTo(0,-3);ctx.lineTo(5,-4+wave);ctx.moveTo(0,3);ctx.lineTo(-3,8);ctx.moveTo(0,3);ctx.lineTo(3,8);ctx.stroke();ctx.restore();
    }
    for(const cluster of P.clusters||[]){
      const ids=[];for(let i=0;i<P.n;i++)if(P.group[i]===cluster.id&&this.detected?.[i])ids.push(i);
      if(!this.response?.revealTruth&&!ids.length)continue;
      const [x,y]=this.point(cluster.x,cluster.y),text=this.response?.revealTruth?`${ids.length} / ${cluster.count} ${this.guesses?'found':'detected'}`:`${ids.length} detected`;
      if(x<20||x>this.w-20||y<20||y>this.h-20)continue;
      ctx.save();ctx.font='bold 12px Trebuchet MS,Arial';const width=ctx.measureText(text).width+16,below=y+Math.max(18,cluster.radius*this.scale+8),top=below+24>this.h-8?Math.max(6,y-cluster.radius*this.scale-32):below;
      ctx.fillStyle='#102c3fef';ctx.strokeStyle='#d4bf9377';ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(x-width/2,top,width,24,6);ctx.fill();ctx.stroke();ctx.fillStyle='#fff0d2';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,x,top+12);ctx.restore();
    }
  }
  mask(site) {
    if(this.maskImages.has(site))return this.maskImages.get(site);
    ensurePhysicalMask(this.data,site);
    const n=this.data.maskN, c=document.createElement('canvas');c.width=c.height=n;
    const ctx=c.getContext('2d'), im=ctx.createImageData(n,n), m=this.data.masks[site];
    for(let k=0;k<m.length;k++){if(m[k]===0||m[k]===255)continue;const dest=((n-1-Math.floor(k/n))*n+k%n)*4;im.data[dest]=11;im.data[dest+1]=17;im.data[dest+2]=29;im.data[dest+3]=205;}
    ctx.putImageData(im,0,0);this.maskImages.set(site,c);return c;
  }
  responseMap(now){
    const ctx=this.ctx,network=this.data.response;if(!network||!this.showHubs)return;
    const op=this.response?.operation,minute=this.response?.minute??-1,snapshot=this.response?.snapshot;
    ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
    for(const access of snapshot?.access||[]){
      ctx.beginPath();access.path.forEach((p,i)=>{const [x,y]=this.point(...p);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});
      ctx.strokeStyle='#102b36';ctx.lineWidth=6;ctx.stroke();ctx.setLineDash([7,5]);ctx.strokeStyle='#ffd277';ctx.lineWidth=2.5;ctx.stroke();ctx.setLineDash([]);
      const [x,y]=this.point(...access.point);ctx.fillStyle='#ffd277';ctx.beginPath();ctx.moveTo(x,y-11);ctx.lineTo(x+10,y);ctx.lineTo(x,y+11);ctx.lineTo(x-10,y);ctx.closePath();ctx.fill();
      ctx.fillStyle='#16323f';ctx.font='bold 10px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(access.id,x,y);
    }
    if(snapshot?.access.length)for(const p of network.crossings){const [x,y]=this.point(...p);ctx.beginPath();ctx.moveTo(x-4,y-4);ctx.lineTo(x+4,y+4);ctx.moveTo(x+4,y-4);ctx.lineTo(x-4,y+4);ctx.strokeStyle='#ff876d';ctx.lineWidth=2;ctx.stroke();}
    if(!this.guesses)for(const deployment of op?.deployments||[]){
      if(minute<deployment.depart||minute>=deployment.ready)continue;
      const from=this.point(...deployment.from),to=this.point(...deployment.to),t=Math.min(1,(minute-deployment.depart)/(deployment.arrive-deployment.depart||1));
      ctx.beginPath();ctx.moveTo(...from);ctx.lineTo(...to);ctx.setLineDash([3,7]);ctx.strokeStyle='#fda26799';ctx.lineWidth=1.5;ctx.stroke();ctx.setLineDash([]);
      const x=from[0]+(to[0]-from[0])*t,y=from[1]+(to[1]-from[1])*t;ctx.fillStyle='#ffc37e';ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fill();
    }
    for(const hub of network.hubs){
      const [x,y]=this.point(hub.x,hub.y);ctx.save();ctx.translate(x,y);ctx.beginPath();
      for(let i=0;i<6;i++){const a=i*Math.PI/3;const px=Math.cos(a)*15,py=Math.sin(a)*15;i?ctx.lineTo(px,py):ctx.moveTo(px,py);}ctx.closePath();
      ctx.fillStyle=minute>=2?'#f6d7a4':'#c3dfe3';ctx.strokeStyle='#173342';ctx.lineWidth=3;ctx.fill();ctx.stroke();ctx.fillStyle='#1b3c49';ctx.font='900 11px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(hub.id,0,1);
      ctx.font='bold 11px Trebuchet MS,Arial';ctx.strokeStyle='#102c38';ctx.lineWidth=4;ctx.strokeText(hub.label,0,27);ctx.fillStyle='#ffe8c2';ctx.fillText(hub.label,0,27);ctx.restore();
    }
    if(!this.guesses)for(const [i,priority] of (snapshot?.priorities||[]).entries()){
      const [x,y]=this.point(...this.data.sites[priority.site]);ctx.fillStyle='#ffb86c';ctx.strokeStyle='#193442';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x+18,y+16,12,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#203442';ctx.font='900 10px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(`P${i+1}`,x+18,y+16);
    }
    ctx.restore();
  }
  draw(now) {
    if(!this.w||!this.h)return;
    if(this.flight){const q=this.flight,t=Math.min(1,(now-q.time)/q.duration),e=1-(1-t)**3;this.zoom=q.fromZoom+(q.zoom-q.fromZoom)*e;this.center=q.from.map((v,i)=>v+(q.center[i]-v)*e);this.clampCenter();if(t===1)this.flight=null;}
    const ctx=this.ctx,d=this.data,s=this.scale,[left,top]=this.point(-d.S/2,d.S/2),side=d.S*s;
    ctx.clearRect(0,0,this.w,this.h);
    ctx.save();ctx.shadowColor='#0009';ctx.shadowBlur=30;ctx.drawImage(this.imagery,left,top,side,side);ctx.restore();
    ctx.save();ctx.beginPath();ctx.rect(left,top,side,side);ctx.clip();
    ctx.fillStyle='rgba(5,24,29,.07)';ctx.fillRect(left,top,side,side);
    if(this.showHazard)this.disaster(now,left,top,side);
    if(this.selected>=0&&!this.interactive) {
      const [sx,sy]=this.point(...d.sites[this.selected]),r=this.areaRadius*s;
      ctx.save();ctx.fillStyle='rgba(5,15,24,.35)';ctx.beginPath();ctx.rect(left,top,side,side);ctx.arc(sx,sy,r,0,Math.PI*2,true);ctx.fill('evenodd');ctx.restore();
    }
    for(let i=0;i<this.set.length;i++) {
      const site=this.set[i],p=d.sites[site],r=this.areaRadius*s;
      const deployment=this.response?.operation.deployments.find(v=>v.site===site);
      if(!this.guesses&&deployment&&this.response.minute<deployment.ready)continue;
      let [x,y]=this.point(...p);
      if(this.guesses&&this.pointer?.drag&&!this.pointer.pan&&this.pointer.site===site)[x,y]=[this.pointer.last[0]+this.pointer.grab[0],this.pointer.last[1]+this.pointer.grab[1]];
      const selected=site===this.selected&&!this.interactive;
      ctx.save();if(this.guesses)ctx.setLineDash([6,4]);
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=selected?'#76e6ed26':'#76e6ed12';ctx.fill();ctx.strokeStyle=selected?'#b2faff':'#83e7f4d9';ctx.lineWidth=selected?2.5:1.5;ctx.stroke();
      ctx.restore();
      if(!this.guesses&&deployment&&this.response.minute<deployment.ready+this.response.operation.assumptions.scanMinutes){
        const angle=(this.response.minute-deployment.ready)/this.response.operation.assumptions.scanMinutes*Math.PI*2;
        ctx.save();ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,r,Math.PI-angle,Math.PI-angle+.6);ctx.closePath();ctx.fillStyle='#a5ffcf44';ctx.fill();ctx.restore();
      }
      if(selected&&!this.guesses){ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.clip();ctx.imageSmoothingEnabled=false;ctx.drawImage(this.mask(site),x-r,y-r,2*r,2*r);ctx.restore();ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.strokeStyle='#c8f4f6';ctx.lineWidth=2;ctx.stroke();}
      const age=now-(this.births.get(site)||0);
      if(age<1000&&!reduceMotion){ctx.beginPath();ctx.arc(x,y,r*(.8+age/3000),0,Math.PI*2);ctx.strokeStyle=`rgba(168,246,245,${(1-age/1000)*.7})`;ctx.lineWidth=2;ctx.stroke();}
    }
    if(this.showPeople)this.people(now);
    this.responseMap(now);
    ctx.font=`600 ${this.w<500?10:12}px Trebuchet MS,Arial`;
    ctx.textAlign='center';ctx.lineJoin='round';
    for(const l of d.labels) {
      if(!['Mundakai','Mundakkai','Chooralmala','Chooralmalai','Punchiri Mattam Colony','Ambedkar Colony'].some(n=>l.t?.includes(n)))continue;
      const [x,y]=this.point(l.x,l.y);if(x<40||x>this.w-40||y<30||y>this.h-30)continue;
      ctx.strokeStyle='#0b2229e0';ctx.lineWidth=4;ctx.strokeText(l.t,x,y-10);ctx.fillStyle='#fff3d5';ctx.fillText(l.t,x,y-10);
    }
    ctx.restore();
    const ordered=this.set.map((site,i)=>({site,i})).sort((a,b)=>d.sites[b.site][1]-d.sites[a.site][1]);
    const layout=this.artPositions();
    for(const {site,i} of ordered) {
      const deployment=this.response?.operation.deployments.find(v=>v.site===site);
      if(!this.guesses&&deployment&&this.response.minute<deployment.arrive)continue;
      let [x,y]=this.point(...d.sites[site]);
      let display=layout[i];
      if(!display)continue;
      if(this.pointer?.drag&&!this.pointer.pan&&this.pointer.site===site){[x,y]=[this.pointer.last[0]+this.pointer.grab[0],this.pointer.last[1]+this.pointer.grab[1]];display=[x+this.pointer.displayOffset[0],y+this.pointer.displayOffset[1]];}
      if(this.guesses){
        ctx.save();ctx.beginPath();ctx.arc(x,y,11,0,Math.PI*2);ctx.fillStyle='#174e65';ctx.strokeStyle='#a7edff';ctx.lineWidth=2;ctx.fill();ctx.stroke();ctx.fillStyle='#e5faff';ctx.font='900 12px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(i+1,x,y+.5);ctx.restore();
      }else this.unit(x,y,i+1,site,now,display);
    }
    if(this.keyboard&&this.interactive){const [x,y]=this.point(...this.cursor);ctx.save();ctx.strokeStyle='#fff6d4';ctx.lineWidth=2;ctx.shadowBlur=4;ctx.shadowColor='#081d28';ctx.beginPath();ctx.arc(x,y,12,0,Math.PI*2);ctx.moveTo(x-20,y);ctx.lineTo(x-7,y);ctx.moveTo(x+7,y);ctx.lineTo(x+20,y);ctx.moveTo(x,y-20);ctx.lineTo(x,y-7);ctx.moveTo(x,y+7);ctx.lineTo(x,y+20);ctx.stroke();ctx.restore();}
    const caption=this.canvas.parentElement.querySelector('.scale-bar');if(caption){const metres=this.zoom>=3?250:1000;caption.style.width=`${metres*s}px`;this.canvas.parentElement.querySelector('.scale-label').textContent=metres===1000?'1 km':'250 m';}
  }
  unit(x,y,number,site,now,display) {
    const ctx=this.ctx,sz=this.unitSize(),age=now-(this.births.get(site)||0),birth=reduceMotion?1:Math.min(1,age/600);
    const ease=1-Math.pow(1-birth,3),bob=reduceMotion?0:Math.sin(now/1000+number)*2;
    const cx=display[0],cy=display[1]+this.rise()*.6*(1-ease)+bob;
    ctx.save();
    ctx.fillStyle='#051e2c66';ctx.beginPath();ctx.ellipse(x+5,y+2,sz*.25,sz*.06,0,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.setLineDash([3,3]);ctx.moveTo(x,y-3);ctx.quadraticCurveTo((x+cx)/2+6,cy+20,cx+sz*.1,cy);ctx.strokeStyle='#fff0cc';ctx.lineWidth=1.4;ctx.stroke();ctx.setLineDash([]);
    ctx.drawImage(this.art,640,450,235,190,x-13,y-19,28,23);
    ctx.translate(cx,cy);const b=reduceMotion?1:1+Math.sin(Math.min(1,age/550)*Math.PI*3)*.07*(1-birth);ctx.scale(b,b);
    ctx.save();ctx.beginPath();ctx.moveTo(-sz*.5,-sz*.49);ctx.lineTo(sz*.5,-sz*.49);ctx.lineTo(sz*.5,-sz*.06);ctx.lineTo(sz*.05,-sz*.06);ctx.lineTo(sz*.05,sz*.01);ctx.lineTo(-sz*.5,sz*.01);ctx.closePath();ctx.clip();ctx.drawImage(this.art,0,0,960,475,-sz*.5,-sz*.49,sz,sz*.495);ctx.restore();
    ctx.beginPath();ctx.arc(-sz*.36,-sz*.47,10,0,Math.PI*2);ctx.fillStyle=site===this.selected?'#bdf1ef':'#e56c2c';ctx.strokeStyle='#ffebc6';ctx.lineWidth=2;ctx.fill();ctx.stroke();ctx.fillStyle=site===this.selected?'#203f48':'#fff8e3';ctx.font='900 12px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(number,-sz*.36,-sz*.47+.5);
    ctx.restore();
  }
}
