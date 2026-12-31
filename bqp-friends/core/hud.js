import {resolveSafeRegions,centeredBand} from './safe-layout.js';
const ink='#191a38',cream='#fffced',navy='#193658',yellow='#ffdf36';
const min=Math.min,max=Math.max,round=Math.round;
function box(x,y,w,h){return {x,y,w,h}}
function inRect(p,b){return Math.abs(p.x-b.x)<=b.w/2&&Math.abs(p.y-b.y)<=b.h/2}
export function arrange(w,h,dpr,snapshot,scene){
 const feed=scene==='feed',axis=w/2;
 const regions=resolveSafeRegions({left:0,right:w,top:0,bottom:h},snapshot,scene);
 const {safe}=regions;
 const band=(a,b)=>centeredBand(a,b,regions,null,scene,{gap:4}).width;
 const span=safe.bottom-safe.top,unit=min(w/256,span/405),hitSize=max(36,w*88/720);
 const buttonH=max(hitSize,min(86,54*unit)),row=hitSize+2;
 const y=min(h*(feed?.78:.83),safe.bottom-buttonH/2-(feed?w*.055:10));
 const bottomW=band(y-buttonH/2-32,y+buttonH/2+5);
 const bw=min(174*unit,bottomW-6),both=min(209*unit,bottomW-6);
 const main=box(axis,y,bw,buttonH),gap=8;
 const narrow=(both-gap)*.35;
 const play=box(axis+(narrow+gap)/2,y,both-gap-narrow,buttonH);
 const replay=box(axis-(both-narrow)/2,y,narrow,buttonH);
 const barY=safe.top+row/2+4,barW=band(barY-row/2,barY+row/2)-4;
 const right=axis+barW/2-row/2;
 const icons={sound:box(right-(feed?1:2)*row,barY,row,row),buzz:box(right-(feed?0:1)*row,barY,row,row)};
 if(!feed)icons.help=box(right,barY,row,row);
 const left=axis-barW/2,scoreBox=box((left+icons.sound.x-row/2)/2,barY,icons.sound.x-row/2-left-6,row);
 const floorY=y-buttonH/2-((scene==='feed'?23:25)*unit)-9;
 const from=barY+row/2+4;
 const scale=max(.3,min(w/248,(floorY-from)/322,band(from,floorY+6)/211));
 const top=floorY-336*scale,extra=(floorY-from)/scale-322;
 const mid=round(50-min(37,extra*.51));
 const cy=(safe.top+safe.bottom)/2;
 const card=box(axis,cy,min(335,band(cy-145,cy+145)-8),min(284,span-12));
 const resume=box(axis,cy+card.h*.16,card.w*.78,min(58,card.h*.21));
 const reset=box(axis,cy+card.h*.39,card.w*.76,card.h*.16);
 return {w,h,dpr,regions,feed,axis,scale,top,mid,extra,unit,main,play,replay,icons,scoreBox,card,resume,reset,bottomW}
}
function buttons(l,v){
 if(v.modal)return ['sound','buzz'];
 if(v.mode==='title')return Object.keys(l.icons);
 return ['help']
}
function resultBox(l){
 const s=l.scale;
 return box(l.axis,l.top+(l.mid+31)*s,min(202*s,l.bottomW-10),108*s)
}
export function hit(l,v,p){
 if(v.report)return 'closeReport';
 for(const k of buttons(l,v))if(inRect(p,l.icons[k]))return k;
 if(v.modal)return inRect(p,l.resume)?'continue':v.mode!=='title'&&inRect(p,l.reset)?'reset':'';
 if(v.mode==='end'&&inRect(p,resultBox(l)))return 'report';
 if(v.mode==='end'&&inRect(p,l.replay))return 'replay';
 if(inRect(p,v.mode==='end'?l.play:l.main))return 'start';
 return ''
}
function roundBox(c,b,r,col){
 const {w,h}=b,x=b.x-w/2,y=b.y-h/2;
 r=max(0,min(w/2,h/2,r));
 c.fillStyle=col;c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);
 c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);c.lineTo(x+r,y+h);
 c.quadraticCurveTo(x,y+h,x,y+h-r);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.fill()
}
function text(c,t,x,y,size,col,w,outline=0){
 if(!t||w<=0)return;
 c.textAlign='center';c.textBaseline='middle';
 c.font='bold '+round(size)+'px sans-serif';
 const width=c.measureText(t).width;
 if(width>w)c.font='bold '+Math.max(8,Math.floor(size*w/width))+'px sans-serif';
 if(outline){c.lineJoin='round';c.lineWidth=outline;c.strokeStyle=ink;c.strokeText(t,x,y)}
 c.fillStyle=col;c.fillText(t,x,y)
}
function key(c,b,title,down,dark=false,flag=false){
 const u=b.h/54,depth=7.5*u,r=13*u,stroke=max(2,2.2*u);
 const cap=box(b.x,b.y-depth/2+down*depth,b.w,b.h-depth);
 const inset=(b,d)=>box(b.x,b.y,b.w-2*d,b.h-2*d);
 roundBox(c,box(b.x,b.y+u*3,b.w,b.h),r,'#a33c35');roundBox(c,b,r,ink);
 roundBox(c,inset(b,stroke),r-stroke,dark?'#20223e':'#ef8412');
 roundBox(c,cap,r,ink);
 const face=inset(cap,stroke);
 roundBox(c,face,r-stroke,dark?'#526e98':'#fff797');
 roundBox(c,box(face.x,face.y+1.5*u,face.w,face.h-3*u),r-stroke,dark?'#263451':'#ffb017');
 roundBox(c,box(face.x,face.y,face.w,face.h-6*u),r-stroke,dark?'#2d4368':'#ffdf36');
 roundBox(c,box(face.x-face.w/2+13*u,face.y-face.h/2+4*u,10*u,2*u),u,'#fff9b9');
 const dx=flag?min(14*u,b.w*.1):0;
 if(flag){
  c.save();c.translate(b.x-min(53*u,b.w*.35),cap.y-10*u);c.scale(u,u);
  c.fillStyle=ink;c.fillRect(0,0,3,19);c.fillRect(3,1,14,12);
  c.fillStyle=cream;
  for(let x=0;x<4;x++)for(let y=0;y<3;y++)if((x+y)%2===0)c.fillRect(4+x*3,2+y*3,3,3);
  c.restore()
 }
 text(c,title,b.x+dx,cap.y,18*u,dark?cream:ink,b.w-2*dx-16*u)
}
function icon(c,b,k,off,unavailable){
 const u=b.h/34;
 roundBox(c,box(b.x,b.y,b.w-5,b.h-5),7*u,navy);
 c.save();c.translate(b.x,b.y);c.scale(u,u);c.fillStyle=cream;
 if(k==='pause'){c.fillRect(-6,-7,4,14);c.fillRect(2,-7,4,14)}
 else if(k==='help')text(c,'?',0,1,19,cream,18);
 else if(k==='buzz'){
  roundBox(c,box(0,0,10,16),2,cream);c.fillStyle=navy;c.fillRect(-3,-6,6,10);
  c.fillStyle=cream;for(const side of [-1,1]){c.fillRect(side*8-1,-5,2,10);c.fillRect(side*11-1,-3,2,6)}
 }else{
  c.fillRect(-9,-3,6,6);c.beginPath();c.moveTo(-6,0);c.lineTo(-1,-8);c.lineTo(-1,8);c.fill();
  if(!off)for(const r of [5,9]){c.lineWidth=2;c.strokeStyle=cream;c.beginPath();c.arc(-1,0,r,-.8,.8);c.stroke()}
 }
 if(off){c.beginPath();c.moveTo(-8,8);c.lineTo(8,-8);c.strokeStyle=unavailable?'#97a4bb':'#ff816d';c.lineWidth=3;c.stroke()}
 c.restore()
}
// One live score, with a brief result on the same line. No timing bar.
function crown(c,x,y,u,col){
 c.fillStyle=col;
 for(const [i,row] of ['100010001','110111011','111111111','011111110','000000000','011111110'].entries()){
  for(let j=0;j<row.length;j++)if(row[j]==='1')c.fillRect(x+(j-4.5)*u,y+(i-3)*u,u+.2,u+.2)
 }
}
function stats(c,l,v,profile){
 if(v.mode==='end')return;
 const b=l.scoreBox,u=l.unit,home=v.mode==='title',left=b.x-b.w/2;
 const width=home?min(b.w*.68,89*u):min(b.w,64*u);
 const chip=box(left+width/2,b.y,width,b.h-6);
 roundBox(c,chip,7*u,ink);
 roundBox(c,box(chip.x,chip.y,width-3,chip.h-3),6*u,yellow);
 if(home){
  const z=min(1.45*u,width/15);
  crown(c,left+width*.15,b.y,z,ink);
  text(c,'最高 '+profile.pointsBest+' 分',left+width*.59,b.y,12*u,ink,width*.73);
  if(v.buildLabel)text(c,v.buildLabel,left+width+(b.w-width)*.5,b.y,9*u,navy,b.w-width-6)
 }else{
  text(c,v.score+' 分',chip.x,b.y,16*u,ink,width-12);
  if(v.mode==='out'&&v.summary){
   const x=left+width+9*u;
   const w=min(94*u,l.icons.help.x-l.icons.help.w/2-x-5);
   text(c,v.summary,x+w/2,b.y,16*u,cream,w,3.4*u)
  }
 }
}
function totals(c,l,v,profile){
 const s=l.scale,x=l.axis;
 const {w,h}=resultBox(l),y=l.top+(l.mid-23)*s;
 const center=y+h/2;
 roundBox(c,box(x,center+3*s,w,h),11*s,ink);
 roundBox(c,box(x,center,w,h),11*s,ink);
 roundBox(c,box(x,center,w-5*s,h-5*s),9*s,cream);
 const r=v.result;
 const reason=r.kind==='last'?'第三名，慢了 '+r.gap+' ms':r.kind==='miss'?'没起跑，两边都跑了。':r.culprit?r.reason:'抢跑了！';
 text(c,reason,x,y+19*s,13*s,'#ac3624',w-18*s);
 text(c,v.score+' 分',x,y+53*s,32*s,ink,w-20*s);
 const pb=profile.pointsBest;
 const best='最高 '+pb+' 分';
 crown(c,x-w*.388,y+87*s,1.42*s,'#b0670a');
 text(c,best,x-w*.176,y+87*s,12*s,navy,w*.32);
 const link=box(x+w*.242,y+87*s,w*.38,24*s);
 roundBox(c,link,12*s,navy);
 text(c,'成绩单 ›',link.x,link.y,12*s,cream,link.w-8*s)
}
// The same end scene switches typography in place. No dialog or export API.
function receipt(c,l,v,profile){
 const s=l.scale,x=l.axis,y=l.top,w=min(204*s,l.bottomW-6);
 const r=v.result;
 text(c,v.score+' 分',x,y+83*s,36*s,yellow,w,5*s);
 const a=box(x,y+122*s,w,27*s);
 roundBox(c,a,14*s,navy);
 text(c,'过 '+v.streak+' 枪   ·   第一 '+v.firsts+' 次',x,a.y,13*s,cream,w-13*s);
 text(c,'个人最高 '+profile.pointsBest+' 分',x,y+154*s,14*s,cream,w,3*s);
 const reason=r.kind==='last'?'慢了 '+r.gap+' ms，第三名。':r.reason;
 text(c,reason,x,y+331*s,14*s,cream,w,3.5*s);
 text(c,'轻点返回',x,l.main.y,11*l.unit,cream,w,2*l.unit)
}
export function controls(c,l,v,profile,canBuzz,now,failed){
 const {axis,unit:u,icons,main,card}=l;
 c.setTransform(l.dpr,0,0,l.dpr,0,0);
 if(v.report){receipt(c,l,v,profile);return}
 for(const k of buttons(l,v)){
  const show=k==='help'&&v.mode!=='title'&&v.mode!=='end'?'pause':k;
  icon(c,icons[k],show,k==='sound'?profile.muted:k==='buzz'?(!profile.buzz||!canBuzz):false,!canBuzz&&k==='buzz')
 }
 stats(c,l,v,profile);
 if(!v.modal){
 const d=now-v.pressedAt;
 const punch=d<0||d>240?0:d<58?.91:d<132?.91-1.12*(d-58)/74:d<187?-.21+.32*(d-132)/55:.11*(240-d)/53;
 if(v.mode==='end'){
  key(c,l.replay,'回放',0,true);key(c,l.play,v.verb,0);
  totals(c,l,v,profile);
 }else key(c,main,failed?'点此重试':v.verb,punch,v.mode==='watch',v.mode==='title'&&!failed);
 const tipY=main.y-main.h/2-13*u;
 if(v.mode==='title'){
  text(c,'看见火花就点，别垫底！',axis,tipY,11.5*u,cream,l.bottomW-6,2.5*u)
 }else if(v.mode==='watch')text(c,v.summary,axis,tipY,12*u,cream,l.bottomW-4,2.5*u);
 return
 }
 const s=card.h/284,y=card.y;
 const sheet=v.mode==='title'?box(axis,y-22*s,card.w,card.h-44*s):card;
 roundBox(c,sheet,18,ink);roundBox(c,box(axis,sheet.y,sheet.w-7,sheet.h-7),15,cream);
 text(c,v.pausedRace?'已暂停':'怎么玩？',axis,y-111*s,23*s,ink,card.w-22);
 const lines=['你是中间的小黄鸭。','看见金色火花就点。','第一名加 2 分，第二名加 1 分。','抢跑、垫底或没点就结束。'];
 lines.forEach((t,i)=>text(c,t,axis,y+(-78+22*i)*s,15*s,ink,card.w-22));
 key(c,l.resume,v.pausedRace?'继续挑战':'知道了',0);
 if(v.mode!=='title')text(c,'回到起点',axis,l.reset.y,15*s,ink,l.reset.w)
}

// Keep logical input and safe regions in CSS units even on a high-density screen.
export function resolution(w,h,device){
 return min(device||1,1.5,Math.sqrt(760000/(w*h)),2048/w,2048/h)
}
// Cache the text, paths and score row together. Only blit the occupied strips.
// While the cap is physically moving it is drawn directly at each animation frame.
export function createPanel(c,profile){
 const surface=document.createElement('canvas');
 let previous=null,lastKey='',w=0,h=0,q=null,strips=[];
 return function panel(v,l,available,now,failed){
  const pressed=now-v.pressedAt;
  if(v.mode!=='end'&&pressed>=0&&pressed<=240){controls(c,l,v,profile,available,now,failed);return}
  const key=[v.mode,v.buildLabel,v.modal,v.report,v.streak,v.score,v.verb,v.summary,v.result?.reason,profile.pointsBest,profile.muted,profile.buzz,available,failed].join('|');
  if(l!==previous||lastKey!==key){
   previous=l;lastKey=key;w=round(l.w*l.dpr);h=round(l.h*l.dpr);
   if(surface.width!==w)surface.width=w;
   if(surface.height!==h)surface.height=h;
   if(!q)q=surface.getContext('2d');
   q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,w,h);
   controls(q,l,v,profile,available,now,failed);
   const upper=v.mode==='end'?l.top+l.scale*(l.mid+93):l.scoreBox.y+l.scoreBox.h*.5+3;
   const bottom=l.main.y-l.main.h/2-32*l.unit;
   const a=min(h,Math.ceil(max(upper,l.scoreBox.y+l.scoreBox.h*.5+3)*l.dpr));
   const b=max(a,Math.floor(bottom*l.dpr));
   strips=v.modal||v.report?[[0,h]]:[[0,a],[b,h-b]]
  }
  c.setTransform(1,0,0,1,0,0);
  for(const [y,dh] of strips)if(dh>0)c.drawImage(surface,0,y,w,dh,0,y,w,dh)
 }
}
