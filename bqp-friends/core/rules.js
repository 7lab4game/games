// Every run uses the same single-life rules. Only the current heat is retained.
export const noises={
 glove:['咚！','你输给了弹簧拳套。'],
 umbrella:['唰！','你输给了一把雨伞。'],
 can:['呲——','你输给了一罐可乐。'],
 camera:['咔嚓！','你把快门当成了发令枪。'],
 sneeze:['阿嚏！','你输给了裁判的喷嚏。'],
 balloon:['啪！','气球炸了，枪还没响。'],
 whistle:['哔——','哨声骗你起跑了。'],
 duck:['嘎！','你输给了一声鸭叫。'],
 flag:['咔！','枪口弹出的是小旗。']
};
const kinds=Object.keys(noises);
const long=k=>k==='glove'||k==='umbrella';
// Gun numbers are one-based. Both rivals commit before any input.
const levels=[[2,420,540],[3,383,477],[5,341,414],[7,320,387],[8,300,363],[10,274,336],[14,260,324],[18,245,313]];
export function bandFor(gun){
 let [x,a,b]=levels[0];
 for(let i=1;i<levels.length;i++){
  const [y,c,d]=levels[i];
  if(gun<=y){
   const f=Math.max(0,(gun-x)/(y-x));
   return [Math.round(a+(c-a)*f),Math.round(b+(d-b)*f)]
  }
  x=y;a=c;b=d
 }
 return [a,b]
}
function opposition(streak,roll){
 const [lo,hi]=bandFor(streak+1),slow=roll(lo,hi);
 const gap=roll(86,Math.min(slow-150,Math.round(slow*.43)));
 const fast=slow-gap;
 return roll(0,1)?{left:fast,right:slow,fast,slow}:{left:slow,right:fast,fast,slow}
}
// Gun, P(>=1/2/3 feints) in permille, first onset bounds, animation speed,
// wind-up bounds, extra spacing, player feedback and last runner visibility (ms).
// Gun 1 teaches the flash, 2 allows one trick, 3 unlocks pairs, 5 triples.
// Interpolate on successful heats, saturating at 18. Never use points or input speed.
const cadence=[
 [ 1,  0,  0, 0,1220,1450,1.00,400,670,300,780,590],
 [ 2,275,  0,  0, 918,1150,1.13,231,352,212,693,505],
 [ 3,442,190,  0, 618, 874,1.32,167,252,164,602,444],
 [ 4,572,283,  0, 482, 701,1.45,153,214,142,557,414],
 [ 5,656,343, 35, 402, 622,1.54,140,193,129,516,395],
 [ 6,704,365, 57, 359, 570,1.60,131,186,120,490,382],
 [ 9,760,380, 83, 316, 505,1.67,123,172,114,463,363],
 [13,784,399, 97, 300, 478,1.71,119,164,107,451,350],
 [18,805,407,106, 289, 462,1.75,116,160,102,440,344]
];
function pace(gun){
 let i=1;
 while(i<cadence.length-1&&gun>cadence[i][0])i++;
 const a=cadence[i-1],b=cadence[i],t=Math.min(1,(gun-a[0])/(b[0]-a[0]));
 return b.map((v,j)=>j===6?a[j]+t*(v-a[j]):Math.round(a[j]+t*(v-a[j])))
}
// Original clip lengths rounded up, including the glove's delayed impact.
const short=['flag','camera','balloon','glove','umbrella'];
const tails={can:1000,whistle:992,duck:797,sneeze:825,glove:446,umbrella:191,flag:124,camera:318,balloon:370};
export function build(random=Math.random){
 const roll=(lo,hi)=>lo+Math.floor(random()*(hi-lo+1));
 let previous='';
 function trick(streak){
  // Later heats favor snappy props; retain all nine, and never trim long clips.
  const pool=random()<Math.max(0,Math.min(.80,(streak-1)*.152))?short:kinds;
  let i=roll(0,pool.length-1);
  if(pool[i]===previous)i=(i+1+roll(0,pool.length-2))%pool.length;
  return previous=pool[i]
 }
 return function next(streak){
  const steps=[];
  const [,one,two,three,lo,hi,speed,minLead,maxLead,spread,recovery,runOut]=pace(streak+1);
  const thresholds=[one,two,three,0];
  // Commit each clock before deciding what to reveal. Only the preceding cue
  // can constrain the next onset. Even the long breath can lead to either kind.
  for(let i=0;i<4;i++){
   const prev=steps[i-1],lead=roll(minLead,maxLead);
   const raise=Math.min(lead,Math.round(roll(145,205)/speed));
   const breath=streak&&random()<.115?roll(139,375):0;
   let at;
   if(!prev)at=roll(lo,hi)+breath;
   else{
    const reset=Math.ceil((long(prev.kind)?1050:695)/speed);
    const space=Math.max(reset+lead,tails[prev.kind])+44;
    at=prev.at+space+roll(0,spread)+breath
   }
   const fake=thresholds[i]>0&&random()<(thresholds[i]/(i?thresholds[i-1]:1000));
   steps.push({kind:fake?trick(streak):'shot',at,liftAt:at-lead,raise,speed:fake?speed:1});
   if(!fake)break
  }
  return {steps,go:steps[steps.length-1].at,recovery,runOut,...opposition(streak,roll)}
 }
}
export function poseAt(plan,ms){
 let event=null;
 for(const step of plan.steps)if(ms>=step.liftAt)event=step;
 if(!event)return {kind:'none',dt:-10,lift:0};
 const dt=(ms-event.at)/1000*(ms>=event.at?(event.speed||1):1),rise=Math.max(0,Math.min(1,(ms-event.liftAt)/event.raise));
 const drop=event.kind==='shot'?0:Math.min(1,Math.max(0,(dt-(long(event.kind)?.86:.505))/.19));
 const lift=rise*rise*(3-2*rise)-drop*drop*(3-2*drop);
 return {kind:lift<=0?'none':event.kind,lift,dt}
}
export function judge(plan,ms,goAt){
 if(goAt!==null&&ms>=goAt){
  const reaction=Math.round(ms-goAt);
  // Strict comparisons give the duck the tie, even at the last qualifying millisecond.
  const place=1+Number(plan.left<reaction)+Number(plan.right<reaction);
  if(place===3)return {kind:'last',ms:reaction,place,gap:reaction-plan.slow,reason:'比第二名慢了 '+(reaction-plan.slow)+' ms'};
  return {kind:'win',ms:reaction,place}
 }
 // Attribute only an effect that actually appeared and is still in view.
 const ev=poseAt(plan,ms);
 if(noises[ev.kind]&&ev.dt>=0&&ev.dt<(long(ev.kind)?.86:.56)){
  const cue=plan.steps.find(s=>s.at<=ms&&ms-s.at<=(long(ev.kind)?860:560)&&s.kind===ev.kind);
  if(cue&&cue.shownAt!==undefined&&cue.shownAt<=ms)return {kind:'oops',culprit:ev.kind,reason:noises[ev.kind][1]}
 }
 return {kind:'oops',reason:'你抢跑了，枪还没响。'}
}
