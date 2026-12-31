import {build,judge} from './rules.js';
const runOut=590,impactMS=304;
const absent=()=>({kind:'miss',ms:null,place:3,reason:'两边都跑了，你还没起跑。'});
export function createRace(sound,profile,save,haptic,nowMs=()=>performance.now(),random=Math.random){
 const trial=build(random);
 let mode='title',plan=null,origin=0,goAt=null,cursor=0,stop=0,finishTime=0,result=null;
 let score=0,streak=0,totalMS=0,lastMS=null,lastPlace=0,personal=false;
 let report=false,modal=false,pausedAt=0,pausedRace=false,watchStart=0,watchFrom=0,watchCursor=0,watchEnd=0;
 let contact=false,replayDown=false,pressedAt=-1e6,restartAfter=0,shown=0,cutoff=0;
 function press(){pressedAt=nowMs();sound.button();haptic()}
 function begin(now){
  if(mode!=='out')sound.quiet();
  plan=trial(streak);origin=now;goAt=null;cursor=0;
  report=false;mode='heat';stop=finishTime=shown=cutoff=0;result=null;contact=false;pressedAt=-1e6
 }
 function clear(){
  sound.quiet();plan=result=goAt=null;shown=cutoff=stop=0;mode='title';report=false;modal=pausedRace=false;
  score=streak=totalMS=lastPlace=0;lastMS=null;personal=false;pressedAt=-1e6
 }
 function settle(now,silent=false){
  if(!result){result=absent();stop=goAt+plan.slow}
  mode='end';report=false;finishTime=now;restartAfter=now+225;cutoff=now;
  if(silent){contact=true;pressedAt=-1e6;sound.quiet()}
  else if(result.kind==='miss')sound.play('duck',.7,.75)
 }
 function finish(ms,now){
  stop=ms;result=judge(plan,ms,goAt);contact=false;finishTime=now;
  if(result.kind==='oops'){
   goAt=null;sound.quiet();settle(now);press();return
  }
  stop=goAt+result.ms;mode='out';
  press();sound.play('dash',1,.73,.035);
  if(result.kind==='win'){
   streak++;lastMS=result.ms;lastPlace=result.place;totalMS+=lastMS;
   result.points=lastPlace===1?2:1;
   score+=result.points;
   if(score>profile.pointsBest){profile.pointsBest=score;personal=true;save()}
   if(streak===1||streak%5===0)sound.play('cheer',1.08,.58,.155)
  }
 }
 function showEnd(now){
  sound.quiet();contact=true;replayDown=true;report=false;mode='end';restartAfter=now+140;
  pressedAt=-1e6;finishTime=now-1200;
  shown=goAt===null?stop+1200:goAt+Math.max(plan.slow+runOut,(result.ms??0)+385)
 }
 function replay(now){
  sound.quiet();sound.button();mode='watch';
  watchStart=now;watchFrom=Math.max(0,goAt===null?stop-1250:goAt-520);
  watchEnd=goAt===null?stop+820:goAt+Math.max(plan.slow+runOut,(result.ms??0)+385);
  watchCursor=0;
  while(watchCursor<plan.steps.length&&plan.steps[watchCursor].at<watchFrom)watchCursor++;
  contact=false;replayDown=false;shown=watchFrom
 }
 function impact(f,live){
  if(!contact&&result.kind==='oops'&&f>=impactMS){
   contact=true;
   if(f<impactMS+230){
    sound.play('splat',live?1:.79,.93);sound.play('duck',1.43,.46,.136);
    if(live)haptic()
   }
  }
 }
 // One shared animation timeline. A stall cannot jump over both launches into
 // a score card. This bound only affects drawing, never the input deadline.
 function present(target){
  if(goAt===null||target<=goAt+plan.fast)shown=target;
  else shown=Math.min(target,Math.max(shown,goAt+plan.fast-35)+78)
 }
 function advance(now){
  if(modal)return;
  if(mode==='heat'||mode==='out'){
   const elapsed=now-origin;
   if(cursor<plan.steps.length&&plan.steps[cursor].at<=elapsed){
    const s=plan.steps[cursor++],late=elapsed-s.at;
    // A late frame starts ONE cue. Preserve every subsequent safe interval,
    // including the next wind-up, instead of firing a backlog on this frame.
    for(let i=cursor;i<plan.steps.length;i++){
     plan.steps[i].at+=late;plan.steps[i].liftAt+=late
    }
    s.at=s.shownAt=elapsed;plan.go=plan.steps[plan.steps.length-1].at;
    if(s.kind==='shot')goAt=elapsed;
    sound.effect(s.kind)
   }
   present(elapsed);
   if(goAt===null)return;
   const passed=shown-goAt;
   if(result?.kind==='win'){
    if(passed>=Math.max(result.ms+plan.recovery,plan.slow+plan.runOut))begin(now)
   }else if(passed>=Math.max(plan.slow+runOut,(result?.ms??0)+345)){
    settle(now)
   }
  }else if(mode==='end'){
   if(result.kind==='oops')shown=stop+now-finishTime;
   impact(now-finishTime,true)
  }else if(mode==='watch'){
   const target=watchFrom+(now-watchStart)/2;
   present(target);
   if(shown>watchEnd+100){showEnd(now);return}
   while(watchCursor<plan.steps.length&&plan.steps[watchCursor].at<=shown){
    const s=plan.steps[watchCursor++];
    if(s.shownAt!==undefined&&s.shownAt<=stop&&shown-s.at<=180)sound.effect(s.kind)
   }
   if(shown>=stop&&!replayDown){
    replayDown=true;
    if(result.kind!=='miss')sound.play('click',.86,.67);
    if(result.kind==='last')sound.play('dash',.84,.71,.04)
   }
   impact(shown-stop,false)
  }
 }
 function pause(hidden=false){
  if(modal)return;
  const now=nowMs();
  if(mode==='end'||mode==='watch'){showEnd(now);if(hidden)return}
  // A pause cannot rescue a lost race, or replay pending effects on resume.
  if((mode==='out'&&result.kind==='last')||
     (mode==='heat'&&goAt!==null&&Math.round(now-origin-goAt)>plan.slow)){
   shown=goAt+Math.max(plan.slow+runOut,(result?.ms??0)+345);
   settle(now,true);if(hidden)return
  }
  pausedAt=now;pausedRace=mode==='heat'||mode==='out';modal=hidden?'pause':'help';sound.quiet()
 }
 function leave(){
  sound.quiet();pressedAt=-1e6;
  if(!modal&&mode!=='title')pause(true)
 }
 function eventTime(stamp,now){
  if(!Number.isFinite(stamp)||stamp<=0)return now;
  if(stamp>1e12)stamp=now+(stamp-Date.now());
  return stamp<=now+10?Math.min(stamp,now):now
 }
 function act(action,stamp){
  const now=nowMs(),at=eventTime(stamp,now);
  if(modal){
   if(action!=='continue'&&action!=='reset')return;
   modal=false;
   if(action==='reset'){clear();sound.button();return}
   if(pausedRace){pausedRace=false;begin(now);press()}
   else sound.button();
   return
  }
  if(report){
   if(action==='closeReport'&&at>=restartAfter){report=false;restartAfter=now+165}
   return
  }
  if(action==='help'){pause();sound.button();return}
  // Events queued before the first passive result frame belong to that race,
  // including a valid tap delivered after a stalled draw. Never turn it into a restart.
  if(mode==='end'&&at<=cutoff){
   if(result.kind==='miss'&&at>=origin+120&&at<cutoff){
    finish(at-origin,now)
   }
   return
  }
  if(mode==='end'&&at<restartAfter)return;
  if(action==='report'&&mode==='end'){
   report=true;restartAfter=now+165;return
  }
  if(action==='replay'&&mode==='end'){replay(now);return}
  if(action!=='start')return;
  if(mode==='heat'){
   const ms=at-origin;
   if(ms<120)return;
   finish(ms,now);return
  }
  if(mode==='title'||mode==='end'){clear();begin(now);press()}
  else if(mode==='watch'){showEnd(now);sound.button()}
 }
 function view(){
  const verb=mode==='title'?'开始':mode==='watch'?'结束回放':mode==='end'?'再来一局':'起跑';
  const summary=mode==='watch'?'回放  0.5×':mode==='out'&&result.kind==='win'?
   (result.place===1?'第一  +2':'第二  +1'):'';
  return {mode,report,firsts:score-streak,plan,origin,goAt,stop,finishTime,result,score,streak,average:streak?Math.round(totalMS/streak):null,lastMS,personal,
   modal,pausedAt,pausedRace,watchStart,watchFrom,watchEnd,cutoff,pressedAt,summary,verb,impactMS,shown}
 }
 return {act,advance,leave,view}
}
