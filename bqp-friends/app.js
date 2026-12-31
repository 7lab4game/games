import {loadPage,sheets} from './core/sprites.js';
import {createTrack} from './core/track.js';
import {resolution} from './core/hud.js';
import {createSound} from './core/audio.js';
import {unlock,vibrate} from './core/media.js';
import {judge} from './core/rules.js';
const el=id=>document.getElementById(id),canvas=el('track'),ctx=canvas.getContext('2d');
const url=new URL(location.href),now=()=>performance.now();
let prefs={buzz:true,muted:false},state,seat,run=null,screen,working=false,retrying=false;
try{Object.assign(prefs,JSON.parse(localStorage.getItem('room-prefs')||'{}'))}catch{}
const sound=createSound(prefs),paint=createTrack(ctx,sheets);
function buzz(){if(prefs.buzz)vibrate()}
function switches(){
 el('buzz').hidden=!navigator.vibrate;el('buzz').textContent='震动 '+(prefs.buzz?'开':'关');
 el('mute').textContent='音效 '+(prefs.muted?'关':'开');
 try{localStorage.setItem('room-prefs',JSON.stringify(prefs))}catch{}
}
el('buzz').onclick=()=>{prefs.buzz=!prefs.buzz;buzz();switches()};
el('mute').onclick=()=>{unlock();prefs.muted=!prefs.muted;sound.mute(prefs.muted);switches()};
switches();
function size(){
 const w=canvas.clientWidth,h=canvas.clientHeight,dpr=resolution(w,h,devicePixelRatio);
 canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
 const active=!!run;
 const scale=Math.min(w/242,h/(active?427:580));
 const top=active?h*.17:h*.58-scale*336;
 screen={w,h,dpr,axis:w/2,scale,top,mid:active?14:Math.max(27,(h*.135-top)/scale),extra:10};
}
addEventListener('resize',size);size();
function note(s,ms=3500){
 const e=el('err');e.textContent=s;e.hidden=!s;
 clearTimeout(note.timer);if(s&&ms)note.timer=setTimeout(()=>note(''),ms)
}
const home=()=>{location.replace(location.pathname)};
function remember(){try{sessionStorage.setItem('bqp-'+seat.code,JSON.stringify(seat))}catch{}}
function forget(){try{sessionStorage.removeItem('bqp-'+seat.code)}catch{}}
async function call(op,more={},keepalive=false){
 const resp=await fetch(window.BQP_API+'cpu',{credentials:'omit',referrerPolicy:'no-referrer',method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,code:seat?.code,key:seat?.key,...more}),keepalive,signal:AbortSignal.timeout?.(5200)});
 const d=await resp.json();if(!resp.ok)throw Error(d.error||'连接失败');return d
}
function row(name,info,kind){
 const div=document.createElement('div');div.className='lane '+kind;
 const b=document.createElement('b'),s=document.createElement('span');b.textContent=name;s.textContent=info;
 div.append(b,s);el('list').append(div)
}
const name=id=>id+' 号'+(seat.id===id?' · 我':'');
function render(){
 const me=state.players.find(p=>p.id===seat.id);
 if(!me){forget();home();return}
 el('home').hidden=true;el('back').hidden=false;
 const playing=state.stage==='race';
 el('box').hidden=playing;el('lobby').hidden=playing;el('go').hidden=!playing;
 el('badge').textContent=playing?'第 '+state.number+' 枪 · '+seat.id+' 号':'好友赛 · '+state.players.length+' 人';
 el('roomNo').textContent='房间 '+seat.code;
 const h=state.round;
 if(playing){
  if(!run||run.id!==h.id){
   const active=h.ids.includes(seat.id);
   const recovered=seat.played===h.id;
   const center=active?seat.id:h.ids[0];
   run={...h,center,origin:h.start-seat.delta,plan:{...h.plan,left:null,right:null},peers:h.ids.filter(id=>id!==center).slice(0,2),active,locked:!active||recovered,cursor:0,frame:null,pressed:-1e6,hit:null};
   if(active&&recovered)call('away').catch(()=>{});
   seat.played=h.id;remember();
   el('status').textContent=!active?'观战中 · 中间是 '+center+' 号':recovered?'已回房，本枪观战':'金色火花出现再点';
   el('run').hidden=run.locked;el('run').classList.remove('pressed');
   sound.quiet();size();sound.prepare('shot');sound.warm(run.plan,75)
  }
  run.rows=h.rows;
  if(!run.active){
   const focus=h.rows.find(r=>r.id===run.center);
   if(focus){run.hit={kind:'win',ms:focus.ms};run.stop=run.plan.go+focus.ms}
  }
  for(const [i,id] of run.peers.entries()){
   const timing=h.rows.find(x=>x.id===id)?.ms;
   if(timing!=null)run.plan[i?'right':'left']=timing
  }
  return
 }
 if(run){run=null;sound.quiet();size()}
 const final=state.stage==='final',res=h?.result;
 const win=res?.winner;
 el('copy').hidden=state.stage==='between';el('address').hidden=true;
 el('list').replaceChildren();
 const list=h?.rows||[];
 if(list.length){
  for(const p of [...list].sort((a,b)=>(a.ms??1e6)-(b.ms??1e6))){
   const player=state.players.find(x=>x.id===p.id);
   const outcome={early:'抢跑',miss:'未起跑',offline:'离线',stall:'画面延迟',valid:p.ms+' ms'}[p.status];
   row(name(p.id),outcome+(win===p.id?' · 冠军':res.out.includes(p.id)?' · 出局':player?.ready?' · 已准备':''),
       (p.id===seat.id?'me ':'')+(res.out.includes(p.id)?'out':win===p.id?'win':''))
  }
 }
 for(const p of state.players)if(!list.some(x=>x.id===p.id)){
  row(name(p.id),!p.online?'暂离':!p.active?'观战':p.ready?'已准备':'待准备',p.id===seat.id?'me':'')
 }
 el('headline').textContent=win?(win===seat.id?'你赢了！':name(win)+' 赢了！'):res?res.reason:state.players.length===1?'等好友来上跑道':'人到齐就准备';
 const athletes=state.players.filter(p=>p.active),n=athletes.filter(p=>p.ready).length;
 el('note').textContent=!me.active?'已淘汰，留下看决赛':state.players.length===1?'好友打开链接或输入房间码加入':(final?'全员再准备就能重开':'抢跑出局，无人抢跑时淘汰最慢一位')+' · '+n+'/'+athletes.length;
 el('ready').hidden=!me.active;
 el('ready').textContent=me.ready?'已准备 · 点此取消':final?'再来一局':res?'准备下一枪':'准备';
 el('ready').disabled=working;
}
function sync(s){
 if(s.stage==='race')el('invite').hidden=true;if(!state||s.v>state.v){state=s;render()}}
async function poll(){
 while(seat){
  try{
   const s=await call('poll',{v:state?.v||0});
   if(retrying){note('已重新连接');retrying=false}
   sync(s)
  }catch(e){
   if(e.message.includes('座位')){forget();note(e.message);setTimeout(home,1500);return}
   retrying=true;note('连接中断，正在重连…',0);
   await new Promise(ok=>setTimeout(ok,500))
  }
 }
}
function roomUrl(code){return location.origin+location.pathname+'?room='+code}
async function join(code){
 if(working)return;if(code&&Number(code)<700000){location.assign('../bqp-friends.html?room='+code);return}working=true;unlock();sound.button();
 try{
  const data=await call(code?'join':'create',{code});
  seat={code:data.code,key:data.key,id:data.id,delta:0,played:0};
  history.replaceState(null,'',roomUrl(seat.code));remember();working=false;sync(data.state);poll()
 }catch(e){note(e.message)}finally{working=false}
}
el('create').onclick=()=>join();
el('join').onsubmit=e=>{e.preventDefault();join(el('code').value)};
el('qr').onclick=()=>drawRoomCode(roomUrl(seat.code));
el('copy').onclick=async()=>{
 const value=roomUrl(seat.code);
 try{await navigator.clipboard.writeText(value);note('链接已复制，发给好友吧')}catch{el('address').hidden=false;el('address').value=value;el('address').focus();el('address').select()}
};
el('back').onclick=async()=>{
 if(!seat)return home();
 forget();try{await call('leave',{},true)}catch{}home()
};
el('ready').onclick=async()=>{
 if(working)return;working=true;el('ready').disabled=true;
 unlock();sound.button();sound.prepare('shot');
 try{
  const value=!state.players.find(p=>p.id===seat.id).ready;
  const round=state.round?.id||0;let best;
  if(value){
   for(let i=0;i<5;i++){
    const c0=now(),{tag,s1,s2}=await call('clock'),c3=now(),rtt=c3-c0-(s2-s1);
    if(!best||rtt<best.rtt)best={c0,c3,tag,rtt,delta:(s1-c0+s2-c3)/2}
   }
   seat.delta=best.delta;remember()
  }
  await call('ready',{value,round,tag:best?.tag,c0:best?.c0,c3:best?.c3})
 }catch(e){note(e.message)}finally{working=false;render()}
};
function event(op,x,at){
 const body={round:x.id,frame:x.frame,at};
 call(op,body).then(ok=>{if(!ok.ok&&run===x&&op==='tap')note('未能确认这一枪')}).catch(()=>{if(run===x&&op==='tap')call(op,body).catch(()=>{})})
}
function tap(e){
 const x=run;if(!x||x.locked||x.hit||!e.isPrimary||e.button!==0||e.target.closest('nav'))return;
 const t=now(),at=e.timeStamp>1e12?t+(e.timeStamp-Date.now()):Math.min(e.timeStamp||t,t);
 if(at<x.origin-1150)return;
 e.preventDefault();
 x.hit=judge({...x.plan,left:Infinity,right:Infinity},at-x.origin,x.frame==null?null:x.frame-x.origin);
 x.pressed=t;x.stop=at-x.origin;
 event('tap',x,at);sound.button();buzz();el('run').classList.add('pressed');
 el('status').textContent=x.hit.kind==='oops'?(x.hit.reason||'抢跑！'):x.hit.ms>1150?'未及时起跑':x.hit.ms+' ms';
 if(x.hit.kind!=='oops')sound.play('dash',1,.73,.035);
}
el('shell').addEventListener('pointerdown',tap);
function draw(t){
 if(!run){paint(t,{mode:'title'},screen);return}
 const x=run,ms=Math.max(0,t-x.origin),p=x.plan;
 const oops=x.hit?.kind==='oops';
 let cue=null;
 if(!oops&&p.steps[x.cursor]?.at<=ms){
  cue=p.steps[x.cursor++];
  if(ms-cue.at>170&&x.active&&!x.locked){
   x.locked=true;call('abort').catch(()=>{});el('status').textContent='画面延迟，本枪重赛';
  }
  cue.shownAt=ms;
 }
 if(oops&&!x.impact&&t-x.pressed>304){x.impact=true;sound.effect('splat');buzz()}
 if(!oops&&ms<900)sound.warm(p,ms);
 if(t-x.pressed>165)el('run').classList.remove('pressed');
 const first=cue?.kind==='shot'&&x.frame===null;
 // Draw only the cue reached on this frame. Never synthesize rival split times.
 const shown=oops?ms:Math.min(ms,(p.steps[x.cursor]?.at??Infinity)-.001);
 paint(t,{mode:'heat',plan:p,shown,origin:x.origin,goAt:first?ms:x.frame==null?null:x.frame-x.origin,stop:x.stop,
           result:x.hit,peers:x.peers.length,streak:state.number-1,impactMS:304},screen);
 if(first){
  x.frame=now();
  if(!x.locked)event('frame',x,x.frame);
  console.info('BQP_FRAME '+JSON.stringify({round:x.id,frame:x.frame,afterSchedule:x.frame-x.origin-p.go,interval:x.last?t-x.last:null,queued:x.frame-t}))
 }
 if(cue&&!document.hidden&&ms-cue.at<175)sound.effect(cue.kind);
 x.last=t
}
let last=0;
function frame(){
 const t=now();if(!document.hidden&&(run||t-last>=32)){draw(t);last=t}
 requestAnimationFrame(frame)
}
function hidden(){
 sound.suspend(document.hidden);
 if(document.hidden&&seat){
  if(run){run.locked=true;el('run').hidden=true;el('status').textContent='本枪已离场 · 观战中'}
  call('away',{},true).catch(()=>{})
 }
}
document.addEventListener('visibilitychange',hidden);
addEventListener('pagehide',()=>{sound.suspend(true);if(seat&&run)call('away',{},true).catch(()=>{})});
addEventListener('pageshow',()=>sound.suspend(document.hidden));
async function init(){
 await Promise.all([0,1,2].map(loadPage));
 el('create').disabled=false;
 const code=url.searchParams.get('room');
 if(code&&/^\d{6}$/.test(code)){
  el('code').value=code;
  try{seat=JSON.parse(sessionStorage.getItem('bqp-'+code))}catch{}
  if(seat?.code===code)poll();else join(code)
 }
 frame()
}
el('create').disabled=true;
init().catch(()=>note('跑道载入失败，请刷新',0));
