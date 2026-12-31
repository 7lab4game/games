// Directly migrated from v3: stadium, lane sprites, referee, lettering, race animation.
import {laneAt} from './lanes.js';
import {poseAt,noises} from './rules.js';
const v3Art={};

// Three lanes on a summer school track. Quiet sky behind the starter.
(()=>{
 let cache,cacheKey;
 function landscape(w,h,left,top){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  const g=cv.getContext('2d');g.translate(-left,-top);
  const rect=(x,y,l,b,col)=>{g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),Math.round(l),b)};
  const band=(y,ht,col)=>rect(left,y,w,ht,col);
  const fade=(y,end,a,b)=>{let v=g.createLinearGradient(0,y,0,end);v.addColorStop(0,a);v.addColorStop(1,b);band(y,end-y,v)};
  fade(top,230,'#55BCFA','#BCF3FF');
  function cloud(x,y,s){
   function block(a,b,w,h,col){rect(x+a*s,y+b*s,w*s,Math.round(h*s),col)}
   const white='#F4FFFF',shadow='#D6F3FF';
   for(const [a,b,w] of [[-45,0,89],[-39,-4,76],[-33,-9,48],[-25,-14,33],[-20,-19,21],[-14,-22,10],[11,-7,18],[15,-10,9]])
    block(a,b,w,3-b,white);
   block(-43,3,79,3,shadow);block(-35,5,50,3,shadow);block(-4,0,26,3,shadow);
   block(30,9,15,2,white);
  }
  for(let x=-118;x>left-55;x-=279)cloud(x,121,1.08);
  for(let x=124;x<w+left+60;x+=263)cloud(x,174,.83);
  if(w>330){cloud(213,53,.68);cloud(-233,178,.65)}
  // Single, low hedge with two-tone stepped crowns.
  const shrub=(x,y,r,col)=>{for(let j=0;j<r;j+=4){const n=Math.round(Math.sqrt(r*r-(r-j)*(r-j))/3)*3;rect(x-n,y+j,n*2,240-y-j,col)}};
  band(222,36,'#73D5A4');
  for(let x=-Math.ceil(w/134)*67;x<=w/2+60;x+=67){
   let d=1-Math.exp(-Math.abs(x)/100);
   shrub(x-17,218-Math.round(24*d),28,'#79D9AF');shrub(x+11,219-Math.round(15*d),32,'#79D9AF');
   shrub(x+25,224-Math.round(19*d),24,'#48BE91');shrub(x,225-Math.round(13*d),22,'#48BE91')
  }
  band(231,3,'#E6FEE1');band(234,3,'#66BC88');
  band(237,26,'#AFE669');band(248,7,'#9CDC58');band(255,7,'#8CCD51');
  band(262,3,'#F8F8C5');
  fade(265,top+h,'#FF9063','#EF4C41');
  // Two subtle lane dividers. Fade below the start, leaving the thumb area clear.
  for(let j=265;j<top+h;j++){
    let k=(j-265)/77;
    for(let side of [-1,1]){
      const line=(x,alpha)=>{let e=Math.round(x*(.68+.32*k)),n=Math.max(2,Math.round(1.4+k*1.1));rect(side===1?e:-e-n,j,n,1,alpha)};
      line(38,'#FFE3BD');line(115,'#FFE3BD')
    }
  }
  band(338,5,'#FFF1CF');band(343,1,'#DA5947');
  return cv
 }
 v3Art.paintStadium=(ctx,left,right,top,bottom)=>{
  let k=[left,right,top,bottom].join('/');
  if(cacheKey!==k){cache=landscape(right-left,bottom-top,left,top);cacheKey=k}
  ctx.drawImage(cache,left,top)
 }
})();

;

import {createSprites} from './sprites.js';
const {paintStadium}=v3Art;
const pi=Math.PI,round=Math.round,sin=Math.sin,min=Math.min,max=Math.max,clamp=x=>min(1,max(0,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const ink='#181937',ivory='#fff9e6',reduced=false;
export function createTrack(c,pages){
const {player,referee,drawText}=createSprites(c,pages);
let midY;
function rect(x,y,w,h,color){
 c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h))
}
function sparkle(x,y,s,col){
 if(s<1)return;
 const n=round(s);rect(x-n,y,n*2+1,1,col);rect(x,y-n,1,2*n+1,col);
 if(n>=3)rect(x-1,y-1,3,3,col)
}
function label(msg,theme,w=192,h=50,x=0,y=midY,zoom=1){
 return drawText(c,msg,x,y,w,h,theme,zoom)
}
function sweat(x,y){
 rect(x-1,y,3,3,ink);rect(x-2,y+3,5,5,ink);rect(x-1,y+3,3,3,'#47c6ff');rect(x,y+1,1,4,'#fff')
}
function speed(f){
 if(reduced||f<60||f>480)return;
 const p=(f-60)/420;
 c.save();c.globalAlpha=.78*sin(p*pi);
 for(let i=0;i<12;i++){
   let side=i%2?-1:1,y=round(261+((i*71)%94)),r=((i*5.7+p*1.25)%1);
   let x=side*(42+112*r*r);
   c.fillStyle=i%3?'#fff7c9':'white';
   c.beginPath();c.moveTo(x,y);c.lineTo(x+side*36,y+(y-290)*.32);c.lineTo(x+side*36,y+(y-290)*.32+4);c.fill()
 }
 c.restore()
}
function dust(f,y,hard=1){
 if(reduced||f<0||f>355)return;
 let p=f/355;
 for(let j=0;j<6;j++){
  let d=(j%2?-1:1),n=Math.max(1,round((7-(j%3))*sin((.18+p*.82)*pi)));
  let x=d*(19+(32+j*5)*p*hard),v=y-p*(8+j*4)+p*p*12;
  rect(x-n,v-n*.53,n*2,n,'#ffe4bb');rect(x-n/2,v-n*.9,n,n,ivory)
 }
}
function shoe(f,floor){
 if(reduced||f<105)return;
 let p=clamp((f-105)/655),settle=clamp((f-760)/285);
 let x=16+68*p-37*p*p,y=floor-12-328*p*(1-p)+7*p-12*sin(settle*pi);
 c.save();c.translate(round(x),round(y));c.rotate(pi*4*p+.31*sin(pi*settle));
 rect(-9,-5,10,9,ink);rect(-8,-7,8,4,ink);rect(-6,-2,16,7,ink);
 rect(-7,-5,5,5,'#52bcff');rect(-7,-1,14,4,'#377ef2');
 rect(-7,1,15,2,ivory);rect(-3,-2,3,2,ivory);
 c.restore()
}
function runner(v,id){
 const q=laneAt(v,id);
 if(id&&v.mode==='end'&&q.start!==null)return;
 if(q.d>198||Math.abs(q.x)>242)return;
 const sign=id===1?-1:id===2?1:0;
 if(q.start===null){
  const pose=v.result?.kind==='oops'&&v.shown>=v.stop?'look':!id&&v.mode==='end'?'sleep':'set';
  player(id,v.shown/1000+id*.63,pose,0,q.x,q.y,q.sx,q.sy);return
 }
 const t=q.age;
 if(t<370){
  c.save();c.translate(sign*76,0);dust(t,260,.52);c.restore()
 }
 if(t>38&&t<560){
  const col=id===1?'#fff4ec':id===2?'#d2ebff':'#fff488';
  for(let j=0;j<3;j++){
   const x=q.x+(j-1)*18*q.sx-sign*10,y=q.y-8-12*j;
   const len=5+(t/7+9*j)%21;
   c.fillStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(x-sign*len*.71,y-len);
   c.lineTo(x+2,y);c.fill()
  }
 }
 const bounce=Math.sin(Math.PI*Math.min(1,t/146))*5;
 player(id,t/1000,'run',0,q.x,q.y-bounce,q.sx,q.sy)
}
function cheers(f){
 if(f>1300||reduced)return;
 for(let i=0;i<18;i++){
   const v=i*47.7,a=clamp((f-i*9)/1100),x=(i%2?1:-1)*(43+(i%8)*9+sin(v+a*11)*8);
   if(a<=0||a>=1)continue;
   const y=176+80*sin(v+2)-108*sin(pi*a)+a*a*196;
   rect(x,y,2+(i%2),3+round(sin(v+a*11)*2),['#fffdd3','#ffb91a','#f94d54','#36dcc7'][i%4])
 }
}
return function draw(now,v,l){
 const {mode,plan,origin,goAt,stop,finishTime,result,watchStart,watchFrom,watchEnd,impactMS}=v;
 const {scale,dpr,w,h,axis,top}=l;
 if(v.modal&&v.pausedRace)now=v.pausedAt;
 midY=l.mid;
 const safeGuard=0,stretch=Math.max(0,l.extra);
 const sx=scale*dpr;
 const cx=Math.round(axis*dpr),offset=Math.round(top*dpr);
 const t=now/1000,timeMode=mode==='watch',home=mode==='title';
 const ms=home?0:v.shown;
 const after=!home&&!!result&&ms>=stop;
 const r=after?result:null,win=r?.kind==='win',oops=r?.kind==='oops',miss=r?.kind==='miss';
 const f=after?max(0,ms-stop):0,subT=home?t:ms/1000;
 let ev=home?{kind:'shot',dt:-9,lift:.976+.024*sin(t*4)}:poseAt(plan,result?.kind==='oops'?min(stop,ms,plan.go-.01):ms);
 if(oops){
   // Preserve the actual object long enough to see what you fell for.
   const item=plan.steps.find(s=>s.kind===r.culprit);
   if(item){
    const dt=min(.56,(ms-item.at)/1000);
    ev={kind:item.kind,dt,lift:1}
   }
   if(f>570)ev={kind:'point',dt:-10,lift:smooth((f-570)/176)}
 }
 if(miss&&mode==='end')ev={kind:'none',dt:-9,lift:0};
 const isShot=!home&&ev.kind==='shot'&&ev.dt>=0&&!oops;
 const fake=noises[ev.kind]&&ev.dt>0&&ev.dt<.82;
 c.setTransform(sx,0,0,sx,cx,offset);
 c.imageSmoothingEnabled=false;
 // One cached stadium for both views, with extra ground for the sprint.
 if(!home)c.translate(0,-76);
 paintStadium(c,-Math.ceil(axis/scale)-1,Math.ceil((w-axis)/scale)+1,-Math.ceil(top/scale)-1,Math.ceil((h-top)/scale)+77);
 if(!home)c.translate(0,76);
 if(v.report){
  label('别抢跑！','gold',158,43,0,29);
  sparkle(-88,33,3,ivory);sparkle(87,18,4,ivory);
  const prop=result.culprit;
  const face=prop?{kind:prop,dt:.31,lift:1}:{kind:'point',dt:-10,lift:1};
  referee(.48,face,'oops',.455,233);
  if(oops){
   player(1,.81,'look',0,-78,291,.94);player(2,.81,'look',0,78,291,.94);
   player(0,.64,'oops',1,0,303,1.4)
  }else{
   player(1,plan.left/1000,'run',0,-81,plan.left<plan.right?307:287,1.12);
   player(2,plan.right/1000,'run',0,81,plan.right<plan.left?307:287,1.12);
   player(0,.62,miss?'sleep':'run',0,0,298,1.20)
  }
  return
 }
 const floor=home?336:260;
 const foot=home?257:mode==='end'&&!oops?207:195;
 const active=home?0:(reduced?(after?0:1):smooth(ms/265)*(after?1-smooth((f-215)/370):1));
 const tall=clamp(stretch/95);
 const zoom=home?min(1.075+tall*.13,(foot-midY-37)/143):
  mode==='end'?(oops?.46:.38):min(.87+.08*active,(foot-midY-14)/143);
 let pose=home?'idle':!after?(ms<min(540,plan.steps[0].liftAt)?'call':'set'):oops?'oops':win&&f<530?'yell':'idle';
 const toss=oops&&f>impactMS&&!reduced?sin(pi*clamp((f-impactMS)/168))*4:0;
 referee(subT,ev,pose,zoom,foot-toss);
 if(v.modal){
   // The paused scene keeps the track, with only the active controls on top.
 }else if(home){
   let yy=midY+(reduced?0:round(sin(t*3)));
   label('别抢跑！','gold',206,60,0,yy);
   sparkle(92,yy-24,(sin(t*5)+1)*3,ivory);
   sparkle(-97,yy+10,(1+sin(t*5+2))*3,ivory)
 }else if(mode==='end'){
   // The results panel sits above the finish animation.
 }else if(after){
   if(oops)label('抢跑！','oops',163,37,0,midY-7)
 }else if(timeMode&&fake){
   label(isShot?'真枪！':noises[ev.kind][0],isShot?'go':'gold',147,38,0,midY-11)
 }else if(ms<min(v.streak===0?930:600,plan.steps[0].at-110)&&!timeMode){
   let a=ms<530?ms:ms-530;
   let size=reduced?1:(.95+.10*sin(pi*clamp(a/185)));
   label(ms<530?'各就各位':'预备…','white',148,38,0,midY-8,size)
 }
 if(home){
  player(1,t,'idle',0,-78,336,.88);player(2,t,'idle',0,78,336,.88);
  player(0,t,'idle',0,0,336,1.32);return
 }
 if(win){speed(f);if(v.streak===1||v.streak%5===0)cheers(f)}
 if(v.peers==null||v.peers>0)runner(v,1);if(v.peers==null||v.peers>1)runner(v,2);
 if(!oops){
   runner(v,0);
   if(mode==='heat'&&ms>1450&&goAt===null)sweat(30,205+round((ms/115)%13))
 }else if(oops){
   let p=clamp(f/(impactMS/.66)),fly=reduced?0:sin(pi*clamp(f/impactMS));
   const impact=reduced?0:sin(pi*clamp((f-impactMS)/155));
   const rebound=reduced?0:sin(pi*clamp((f-impactMS-120)/197));
   const sy=1.32+.12*fly-.42*impact+.12*rebound;
   const sx=1.32-.11*fly+.31*impact-.06*rebound;
   dust(f-impactMS,floor+3,1.2);
   player(0,subT,'oops',p,0,floor+3+smooth(f/impactMS)*4-5*fly-4*rebound,sx,sy);
   shoe(f,floor+4)
 }
 if(timeMode){
   const at=round(178*clamp((ms-watchFrom)/(watchEnd-watchFrom)));
   const level=round(midY+5);
   rect(-90,level,180,4,ink);rect(-89,level+1,at,2,'#ffdf4d');
   let marker=-89+178*(stop-watchFrom)/(watchEnd-watchFrom);
   if(result.kind!=='miss')rect(marker-1,level-2,3,8,'#f34b36')
 }
}

}
