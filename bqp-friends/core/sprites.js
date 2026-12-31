import {opener} from './opener.js';
// The three sheets share original native pixel anchors. No texture writes during a race.
import {rects,groups} from './cels.js';
const paths=['assets/track-v004.png','detail/assets/athletes-v004.png','detail/assets/effects-v004.png'];
export const sheets=[];
const loading=[];
export function loadPage(n){
 if(sheets[n])return Promise.resolve();
 if(loading[n])return loading[n];
 const job=new Promise((resolve,reject)=>{
   const image=new Image();
   image.onload=()=>{image.onload=image.onerror=null;sheets[n]=image;resolve()};
   image.onerror=()=>{image.onload=image.onerror=null;reject(Error('无法读取比赛图集'))};
   image.src=paths[n]
 });
 loading[n]=job.then(()=>{loading[n]=null},err=>{loading[n]=null;throw err});
 return loading[n]
}
export function releaseRaces(){
 for(let i=1;i<=2;i++){
  const image=sheets[i];sheets[i]=null;
  if(image)try{image.src=''}catch{}
 }
}
const {sin,round,max,min,PI,abs,floor}=Math;
const tau=PI*2,cap=x=>min(1,max(0,x)),ease=x=>{const v=cap(x);return v*v*(3-2*v)};
function cel(key,j=0){
 const list=groups[key];return list[min(list.length-1,max(0,j))]
}
function loop(t,rate,count){return round(t*rate*count/tau)%count}
export function createSprites(c,pages){
 let instant=null;
 function source(page){
  if(pages[page]){
    if(instant){instant.width=0;instant.height=0;instant=null}
    return pages[page]
  }
  if(page!==0)throw Error('比赛图集未就绪');
  if(!instant)instant=opener();
  return instant
 }
 function stamp(cell,x,y,sx,sy){
  const [id,dx,dy]=cell,[p,u,v,w,h]=rects[id];
  c.drawImage(source(p),u,v,w,h,x+dx*sx,y+dy*sy,w*sx,h*sy)
 }
 function player(id,t,pose,p,x,y,sx=1,sy=sx){
  let step=0;
  if(!pages[0])pose='idle';
  else if(pose==='run')step=loop(t,21,24);
  else if(pose==='set')step=round(t*30)%60;
  else if(pose==='oops'&&p<1)step=p<.66?min(23,round(p*36)):max(24,min(35,round(p*36)));
  else if(pose==='idle'&&(t+id*1.72)%3.68>3.53)pose='blink';
  else{if(pose==='oops')pose='ground';step=loop(t,4,32)}
  const w=round(96*sx)/96,h=round(100*sy)/100;
  stamp(cel('p'+id+pose,step),round(x-48*sx)+48*w,round(y-86*sy)+86*h,w,h)
 }
 function referee(t,ev,pose,z,foot){
  const {kind,dt,lift}=ev,live=dt>=0,home=pose==='idle'&&kind==='shot'&&dt===-9;
  const hit=kind==='glove'?ease((dt-.12)/.04)*(1-ease((dt-.67)/.16)):0;
  const proud=kind==='umbrella'?ease((dt-.08)/.08)*(1-ease((dt-.65)/.15)):0;
  const recoil=kind==='sneeze'&&live?sin(PI*cap(dt/.64)):0;
  const bob=round(1.2*sin(3.8*t))-(pose==='set'?1:0)+round(4*recoil);
  const w=round(220*z)/220,h=round(218*z)/218;
  const x=round(-111*z)+110*w,y=round(foot-207*z)+64*h;
  stamp(cel(pose==='call'?'scall':'sset',pages[0]?1+round(sin(4*t)):1),x,y,w,h);
  let head;
  if(live&&((kind==='glove'&&dt<.84)||(kind==='umbrella'&&dt<.81)||(kind==='sneeze'&&dt<.64))){
   head=cel('f'+kind+(pose==='oops'?'oops':''),round(dt*30))
  }else if(pose==='call'||pose==='yell'||(kind==='duck'&&live&&dt<.44&&pose!=='oops')){
   head=cel('fcall',round(6*abs(sin(t*15))))
  }else head=cel(pose==='oops'?'foops':'fidle',round(6*cap((sin(t*2.5)-.78)/.22)));
  stamp(pages[0]?head:cel('fidle'),x+round(-1-8*hit)*w,y+round(bob-2*proud)*h,w,h);
  let arm;
  if(home)arm=cel('aliftshot',14);
  else if(kind==='none'||!lift)arm=cel('anone');
  // Same wind-up for every cue. Only reveal the prop on its own frame.
  else if(!live||kind==='point')arm=cel(kind==='point'?'aliftpoint':'aliftshot',round(14*lift));
  else{
   const hz=kind==='shot'||kind==='glove'||kind==='umbrella'?60:30;
   // Never round any pre-signal instant into the first flash cel.
   arm=cel('a'+kind,floor(dt*hz))
  }
  stamp(arm,x,y+(round(2*sin(3.8*t+.7))+(home?round(44*(1-lift)):0))*h,w,h)
 }
 function drawText(ctx,msg,x,y,mw,mh,theme,zoom){
  if(msg.endsWith('ms')){
   const digits=msg.slice(0,-2);let total=0;
   for(const n of digits)total+=rects[groups['t'+n][0][0]][3]-5;
   const tail=cel('tms'),tw=rects[tail[0]][3]*.58;
   const s=min(mw/(total+tw+6),mh/53)*zoom;
   let left=x-(total+tw+6)*s*.5;
   for(const n of digits){
    const [id]=cel('t'+n),r=rects[id];
    stamp([id,0,0],left,y-r[4]*s/2,s,s);left+=(r[3]-5)*s
   }
   stamp([tail[0],0,0],left+6*s,y+19*s-rects[tail[0]][4]*s*.58,s*.58,s*.58);return
  }
  const [id]=cel('t'+msg),[page,u,v,w,h]=rects[id];
  const s=min(mw/(w+6),mh/(h+4))*zoom,dw=round(w*s),dh=round(h*s);
  c.drawImage(source(page),u,v,w,h,round(x-dw/2),round(y-dh/2),dw,dh)
 }
 return {player,referee,drawText}
}
