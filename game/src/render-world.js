// Whole-depth stone walls, a remembered floor, and light held in a keeper's hand.
import { getMazeTransform, MAZE_PANEL, worldToScreen } from './view.js';
const TAU = Math.PI * 2;
let fogCanvas;
function disk(ctx,x,y,r,color) { ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill(); }
function rounded(ctx,x,y,w,h,r,color) { ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill(); }
function glow(ctx,x,y,r,color,middle) {
  const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);if(middle)g.addColorStop(.4,middle);g.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
}
function stroke(ctx,x1,y1,x2,y2,color,width) { ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke(); }
function diamond(ctx,x,y,rx,ry,color) {
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x,y-ry);ctx.lineTo(x+rx,y);ctx.lineTo(x,y+ry);ctx.lineTo(x-rx,y);ctx.closePath();ctx.fill();
}
function floor(ctx,run,t) {
  const {maze}=run,s=t.cell;
  for(let row=0;row<maze.height;row++)for(let col=0;col<maze.width;col++) {
    const x=t.x+col*s,y=t.y+row*s;
    ctx.fillStyle=(row+col)%2?'#131F1B':'#16241F';ctx.fillRect(x,y,s+.2,s+.2);
    if(run.depthIndex>=3){ctx.fillStyle='rgba(6,10,9,.06)';ctx.fillRect(x,y,s+.2,s+.2);}
    if(run.explored[row*maze.width+col]){ctx.fillStyle='rgba(255,190,90,.05)';ctx.fillRect(x,y,s+.2,s+.2);}
    const hash=(Math.imul(col,73856093)^Math.imul(row,19349663))>>>0;
    if(hash%10<3) {
      const nx=x+s*(.23+(hash%13)/45),ny=y+s*(.22+(hash%17)/50);
      if(hash%2){ctx.strokeStyle='rgba(0,0,0,.18)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(nx,ny);ctx.lineTo(nx+s*.18,ny+s*.07);ctx.lineTo(nx+s*.27,ny+s*.2);ctx.stroke();}
      else{ctx.fillStyle='rgba(242,232,207,.04)';ctx.fillRect(nx,ny,1.5,1.5);ctx.fillRect(nx+s*.2,ny+s*.13,2,1);}
    }
  }
}
function walls(ctx,run,t) {
  const {maze}=run,s=t.cell,segments=[],corners=new Set();
  const add=(a,b,c,d)=>{segments.push([t.x+a*s,t.y+b*s,t.x+c*s,t.y+d*s]);corners.add(`${a},${b}`);corners.add(`${c},${d}`);};
  for(let y=0;y<maze.height;y++)for(let x=0;x<maze.width;x++) {
    const mask=maze.walls?.[y*maze.width+x]??15;
    if(mask&1)add(x,y,x+1,y);if(mask&8)add(x,y,x,y+1);
    if(y===maze.height-1&&mask&4)add(x,y+1,x+1,y+1);
    if(x===maze.width-1&&mask&2)add(x+1,y,x+1,y+1);
  }
  const thickness=Math.max(5,s*7/36),body=run.config.wallColor??'#3D5C50';
  ctx.lineCap='round';ctx.lineJoin='round';
  for(const[offset,color,width]of[[3,'rgba(0,0,0,.35)',thickness+1],[0,body,thickness],[-2,'#5E8574',2]]) {
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
    for(const[a,b,c,d]of segments){ctx.moveTo(a,b+offset);ctx.lineTo(c,d+offset);}ctx.stroke();
    if(!offset)for(const corner of corners){const[x,y]=corner.split(',').map(Number);disk(ctx,t.x+x*s,t.y+y*s,thickness/2,body);}
  }
}
function entrance(ctx,run,t) {
  const p=worldToScreen(t,{x:run.maze.entrance.x+.5,y:run.maze.entrance.y+.5}),k=t.cell/36;
  ctx.save();ctx.translate(p.x,p.y);ctx.scale(k,k);ctx.fillStyle='#0E1714';ctx.strokeStyle='#5E8574';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(-9,10);ctx.lineTo(-9,-2);ctx.arc(0,-2,9,Math.PI,0);ctx.lineTo(9,10);ctx.closePath();ctx.fill();ctx.stroke();stroke(ctx,-12,11,12,11,'#5E8574',3);ctx.restore();
}
function gates(ctx,run,t) {
  for(const gate of run.maze.gates) {
    const p=worldToScreen(t,{x:gate.x+.5,y:gate.y+.5}),k=t.cell/36;
    ctx.save();ctx.translate(p.x,p.y);ctx.scale(k,k);
    const mask=run.maze.walls?.[gate.y*run.maze.width+gate.x]??0;
    if((mask&5)===5)ctx.rotate(Math.PI/2);
    if(gate.open){ctx.globalAlpha=.45;stroke(ctx,-13,-10,-13,9,'#6B4A2A',5);stroke(ctx,13,-10,13,9,'#6B4A2A',5);}
    else {
      rounded(ctx,-15,-6,30,12,2,'#6B4A2A');for(const x of[-10,0,10])stroke(ctx,x,-5,x,5,'#8A6540',2);
      stroke(ctx,-15,-7,15,-7,'#E8C84D',2.5);stroke(ctx,-15,7,15,7,'#E8C84D',2.5);rounded(ctx,-5,-6,10,12,2,'#E8C84D');disk(ctx,0,-1,2.1,'#3A2E1E');
      ctx.fillStyle='#3A2E1E';ctx.beginPath();ctx.moveTo(0,-1);ctx.lineTo(-2,4);ctx.lineTo(2,4);ctx.fill();
    }ctx.restore();
  }
}
function threadAndChalk(ctx,run,t,victory) {
  if(run.showThread&&run.thread.length>1) {
    ctx.strokeStyle=victory?'#D8C9A3':'rgba(216,201,163,.78)';ctx.lineWidth=victory?2.5:2;ctx.setLineDash(victory?[]:[6,5]);ctx.lineCap='round';ctx.beginPath();
    run.thread.forEach((point,i)=>{const p=worldToScreen(t,point);if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);});ctx.stroke();ctx.setLineDash([]);
  }
  for(const mark of run.marks) {
    const p=worldToScreen(t,{x:mark.x+.5,y:mark.y+.5}),r=Math.max(4,t.cell*.17);
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(-.12);stroke(ctx,-r,-r,r,r,'rgba(237,230,214,.85)',2.5);stroke(ctx,r,-r,-r,r,'rgba(237,230,214,.7)',2.5);ctx.restore();
  }
  if(run.previewPath?.length>1&&!run.photo) {
    ctx.strokeStyle='rgba(255,184,77,.5)';ctx.lineWidth=2;ctx.setLineDash([2,5]);ctx.beginPath();
    run.previewPath.forEach((point,i)=>{const p=worldToScreen(t,{x:point.x+.5,y:point.y+.5});if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);});ctx.stroke();ctx.setLineDash([]);
  }
}
function items(ctx,run,t) {
  for(const item of run.maze.items) {
    if(item.collected)continue;
    const p=worldToScreen(t,{x:item.x+.5,y:item.y+.5}),k=t.cell/36;
    ctx.save();ctx.translate(p.x,p.y);ctx.scale(k,k);
    if(item.type==='shard'){glow(ctx,0,0,15,'rgba(255,184,77,.26)');diamond(ctx,0,0,5,7,'#FFB84D');disk(ctx,0,-1,1.7,'#FFD98A');}
    else if(item.type==='key') {
      glow(ctx,0,0,25,'rgba(232,200,77,.4)');ctx.rotate(-Math.PI/4);ctx.strokeStyle='#E8C84D';ctx.lineWidth=3;
      ctx.beginPath();ctx.arc(-5,0,5,0,TAU);ctx.moveTo(0,0);ctx.lineTo(12,0);ctx.moveTo(8,0);ctx.lineTo(8,4);ctx.moveTo(12,0);ctx.lineTo(12,3);ctx.stroke();
    }else{rounded(ctx,-4,-5,8,12,2,'#5E8574');rounded(ctx,-2,-1,4,6,1,'#FFD98A');stroke(ctx,-2,-7,2,-7,'#8FB3A4',2);}
    ctx.restore();
  }
}
function facing(player) {const x=player.facingX??player.facing??1,y=player.facingY??0,l=Math.hypot(x,y)||1;return{x:x/l,y:y/l};}
function lanternPosition(run,t) {const p=worldToScreen(t,run.player),f=facing(run.player),k=t.cell/36;return{x:p.x+f.x*14*k,y:p.y+f.y*14*k-2*k};}
function lightRadius(run) {return(run.config.lightRadius??[170,160,150,130,110][run.depthIndex])*(run.oil>0?1:.68);}
function fog(ctx,run,t,lantern) {
  fogCanvas??=document.createElement('canvas');if(fogCanvas.width!==1280){fogCanvas.width=1280;fogCanvas.height=720;}
  const f=fogCanvas.getContext('2d');f.clearRect(0,0,1280,720);const radius=lightRadius(run),s=t.cell;
  for(let y=0;y<run.maze.height;y++)for(let x=0;x<run.maze.width;x++) {
    // Thumbnail-checked stone brightness takes precedence over deeper fog.
    const alpha=run.explored[y*run.maze.width+x] ? .18 : run.depthIndex===4 ? .52 : .48;
    f.fillStyle=`rgba(6,10,9,${alpha})`;f.fillRect(t.x+x*s,t.y+y*s,s+.4,s+.4);
  }
  f.globalCompositeOperation='destination-out';
  const reveal=(p,r)=>{const g=f.createRadialGradient(p.x,p.y,r*.3,p.x,p.y,r);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.65,'rgba(0,0,0,.9)');g.addColorStop(1,'rgba(0,0,0,0)');f.fillStyle=g;f.fillRect(p.x-r,p.y-r,r*2,r*2);};
  reveal(lantern,radius);if(run.flareTime>0)reveal(worldToScreen(t,run.flareSource??run.flarePosition??run.player),95);f.globalCompositeOperation='source-over';
  ctx.save();ctx.filter='blur(6px)';ctx.drawImage(fogCanvas,0,0);ctx.restore();
}
function exitBeacon(ctx,run,t,phase) {
  const p=worldToScreen(t,{x:run.maze.exit.x+.5,y:run.maze.exit.y+.5}),k=Math.max(.8,t.cell/36),pulse=run.photo?1:(Math.sin(phase*TAU/1.8)+1)/2;
  glow(ctx,p.x,p.y,44*k,'rgba(77,232,176,.19)');
  const g=ctx.createLinearGradient(p.x,p.y,p.x,p.y-64*k);g.addColorStop(0,'rgba(77,232,176,.25)');g.addColorStop(1,'rgba(77,232,176,0)');ctx.fillStyle=g;
  ctx.beginPath();ctx.moveTo(p.x-6*k,p.y);ctx.lineTo(p.x-12*k,p.y-64*k);ctx.lineTo(p.x+12*k,p.y-64*k);ctx.lineTo(p.x+6*k,p.y);ctx.fill();
  ctx.strokeStyle=`rgba(77,232,176,${.4-pulse*.15})`;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y+8*k,(15+pulse*8)*k,(8+pulse*4)*k,0,0,TAU);ctx.stroke();
  diamond(ctx,p.x,p.y,10*k,14*k,'#4DE8B0');diamond(ctx,p.x,p.y-k,4*k,7*k,'#C8FFE6');return p;
}
function lanternGlow(ctx,run,t,p,phase) {
  const pulse=run.photo?4:Math.sin(phase*TAU/2.4)*4,radius=lightRadius(run)+pulse;
  ctx.save();ctx.globalCompositeOperation='lighter';glow(ctx,p.x,p.y,radius,'rgba(255,160,60,.14)');glow(ctx,p.x,p.y,Math.min(96,radius*.72),'rgba(255,184,77,.28)');glow(ctx,p.x,p.y,Math.min(46,radius*.42),'rgba(255,217,138,.55)');ctx.restore();
  if(run.flareTime>0) {
    const f=worldToScreen(t,run.flareSource??run.flarePosition??run.player),r=95;
    ctx.save();ctx.globalCompositeOperation='lighter';glow(ctx,f.x,f.y,r,'rgba(255,243,214,.37)','rgba(255,243,214,.12)');glow(ctx,f.x,f.y,24,'rgba(255,243,214,.45)');ctx.restore();
    stroke(ctx,f.x-8,f.y,f.x+8,f.y,'#FFF3D6',2.5);stroke(ctx,f.x,f.y-8,f.x,f.y+8,'#FFF3D6',2.5);disk(ctx,f.x,f.y,3,'#FFF3D6');
  }
}
function wisps(ctx,run,t,phase) {
  for(const[i,wisp]of run.maze.wisps.entries()) {
    const p=worldToScreen(t,wisp),k=t.cell/36;let dx=wisp.vx??0,dy=wisp.vy??0;
    if(Math.hypot(dx,dy)<.01){dx=run.player.x-wisp.x;dy=run.player.y-wisp.y;}const length=Math.hypot(dx,dy)||1;dx/=length;dy/=length;
    for(let j=2;j>=0;j--){const q=wisp.trail?.[j]?worldToScreen(t,wisp.trail[j]):{x:p.x-dx*(12+j*9)*k,y:p.y-dy*(12+j*9)*k};disk(ctx,q.x,q.y,[6,4,2.5][j]*k,`rgba(122,208,255,${[.3,.18,.08][j]})`);}
    glow(ctx,p.x,p.y,34*k,'rgba(122,208,255,.16)');ctx.save();ctx.translate(p.x,p.y+(run.photo?0:Math.sin(phase*3+i)*1.4));ctx.scale(k,k);ctx.rotate(dx*.14);
    ctx.fillStyle='rgba(122,208,255,.85)';ctx.beginPath();ctx.moveTo(3,-15);ctx.bezierCurveTo(2,-6,12,-4,9,4);ctx.bezierCurveTo(7,15,-8,14,-9,4);ctx.bezierCurveTo(-11,-4,-2,-9,3,-15);ctx.fill();ctx.fillStyle='#FF7A5C';ctx.beginPath();ctx.ellipse(0,3,3,4.5,0,0,TAU);ctx.fill();ctx.restore();
  }
}
function keeper(ctx,run,t,phase) {
  const p=worldToScreen(t,run.player),f=facing(run.player),k=t.cell/36,l=lanternPosition(run,t);
  ctx.save();ctx.translate(p.x,p.y);ctx.scale(k,k);if(run.player.invulnerable>0&&!run.photo)ctx.globalAlpha=.65+Math.sin(phase*24)*.25;
  ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(0,9,10,4,0,0,TAU);ctx.fill();
  ctx.fillStyle='#8A4A2E';ctx.strokeStyle='rgba(0,0,0,.3)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-7,-4);ctx.quadraticCurveTo(-10,-1,-11,10);ctx.quadraticCurveTo(0,15,11,10);ctx.quadraticCurveTo(9,-1,7,-4);ctx.closePath();ctx.fill();ctx.stroke();
  stroke(ctx,0,-1,2,10,'rgba(232,163,61,.3)',2);disk(ctx,0,-6,8,'#6E3A24');disk(ctx,f.x*1.5,-5+f.y,5.6,'#E8C39A');ctx.strokeStyle='#8A4A2E';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-6,7.3,Math.PI*.85,Math.PI*2.1);ctx.stroke();
  stroke(ctx,f.x*6,1+f.y*3,f.x*12,-2+f.y*12,'#8A4A2E',4);disk(ctx,f.x*12,-2+f.y*12,2,'#E8C39A');ctx.restore();
  ctx.save();ctx.translate(l.x,l.y);ctx.scale(k,k);rounded(ctx,-4,-5,8,10,2,'#3A2E1E');rounded(ctx,-2.7,-3.8,5.4,7.6,1,'#FFD98A');ctx.strokeStyle='#E8C84D';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,-5,3,Math.PI,0);ctx.stroke();stroke(ctx,-4.3,5,4.3,5,'#E8C84D',1.5);ctx.restore();
}
function topLayer(ctx,run,t,exit) {
  for(const p of run.particles){const q=worldToScreen(t,p);disk(ctx,q.x,q.y,p.size,p.color);}
  for(const text of run.texts){const p=worldToScreen(t,text);ctx.font='bold 20px -apple-system, sans-serif';ctx.textAlign='center';ctx.strokeStyle='#101C19';ctx.lineWidth=4;ctx.strokeText(text.text,p.x,p.y);ctx.fillStyle=text.color??'#FF7A5C';ctx.fillText(text.text,p.x,p.y);}
  ctx.textAlign='left';rounded(ctx,exit.x-24,exit.y-41,48,19,4,'rgba(11,18,16,.78)');ctx.fillStyle='#4DE8B0';ctx.font='12px -apple-system, sans-serif';ctx.letterSpacing='2px';ctx.fillText('EXIT',exit.x-17,exit.y-27);ctx.letterSpacing='0px';
}
export function renderWorld(ctx,run,phase,options={}) {
  const panel=options.panel??MAZE_PANEL,t=getMazeTransform(run,options.area),victory=!!options.victory;
  ctx.save();ctx.shadowColor='rgba(0,0,0,.45)';ctx.shadowBlur=24;ctx.shadowOffsetY=12;rounded(ctx,panel.x,panel.y,panel.w,panel.h,16,'#101C19');ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  ctx.strokeStyle='#2A4038';ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(panel.x+.5,panel.y+.5,panel.w-1,panel.h-1,16);ctx.stroke();
  ctx.save();ctx.beginPath();ctx.roundRect(panel.x+.5,panel.y+.5,panel.w-1,panel.h-1,15);ctx.clip();floor(ctx,run,t);walls(ctx,run,t);entrance(ctx,run,t);gates(ctx,run,t);threadAndChalk(ctx,run,t,victory);items(ctx,run,t);
  const lantern=lanternPosition(run,t);if(!victory)fog(ctx,run,t,lantern);const exit=exitBeacon(ctx,run,t,phase);lanternGlow(ctx,run,t,lantern,phase);if(!victory)wisps(ctx,run,t,phase);keeper(ctx,run,t,phase);topLayer(ctx,run,t,exit);ctx.restore();
  ctx.fillStyle='#8FB3A4';ctx.font='14px Georgia, serif';ctx.textAlign='left';ctx.letterSpacing='2px';ctx.fillText(`DEPTH ${run.depthIndex+1} — ${victory?'CLEARED':run.config.name.toUpperCase()}`,panel.x+16,panel.y+16);ctx.letterSpacing='0px';ctx.restore();
}
