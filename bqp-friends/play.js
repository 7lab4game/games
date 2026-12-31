(function(){
'use strict';
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
const images=[], audio={}, asset=path=>files[path]||'bqp-friends/'+path;
let sprites, muted=false, ac=null;
const sounds='click shot boing splat pop can camera sneeze balloon whistle duck dash cheer'.split(' ');
const pool=[];
for(const name of sounds){
 const a=new Audio();a.src=asset('media/'+name+'.mp3');a.preload='auto';audio[name]=a;
}
function warm(){
 try{
 if(!ac){
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 ac=new AC();
 for(const name of sounds){
 const a=audio[name];
 const decode=buf=>ac.decodeAudioData(buf,b=>{a.sample=b},()=>{});
 const raw=atob(a.src.split(',')[1]);const u=new Uint8Array(raw.length);
 for(let j=0;j<raw.length;j++)u[j]=raw.charCodeAt(j);decode(u.buffer);
 }
 }
 if(ac.state!=='running')ac.resume().catch(()=>{});
 }catch(e){}
}
function beep(name){
 if(muted||document.hidden)return;
 const a=audio[name];if(!a)return;
 try{
 if(ac&&ac.state==='running'&&a.sample){
 const play=ac.createBufferSource();play.feint=name==="camera"||name==="sneeze";play.buffer=a.sample;play.connect(ac.destination);pool.push(play);
 play.onended=()=>{const i=pool.indexOf(play);if(i>=0)pool.splice(i,1)};play.start();
 }else{a.currentTime=0;const res=a.play();if(res)res.catch(()=>{});}
 }catch(e){}
}
function quiet(){
 pool.splice(0).forEach(p=>{try{p.stop()}catch(e){}});
 sounds.forEach(n=>audio[n].pause());
}
const now=()=>performance.now(), pause=n=>new Promise(r=>setTimeout(r,n));
let seat=null,state=null,race=null,busy=false,w=0,top=0,noteTimer,frames=0;
const name=id=>id+' 号', iam=id=>seat.id===id?'你':name(id),me=()=>state?.players.find(p=>p.id===seat.id);
function text(id,v){if($(id).textContent!==v)$(id).textContent=v}
function note(msg,ms=2500){
 clearTimeout(noteTimer);$('toast').hidden=!msg;text('toast',msg);
 if(msg&&ms)noteTimer=setTimeout(()=>note(''),ms);
}
function show(panel){
 for(const s of document.querySelectorAll('section'))s.hidden=s.id!==panel;
 $('leave').hidden=panel==='home'
}
function save(clear=false){
 try{const k='bqp-ref8-'+seat.code;if(clear)sessionStorage.removeItem(k);else sessionStorage.setItem(k,JSON.stringify(seat))}catch{}
}
function soundIcon(){ $('waves').setAttribute('d',muted?'M17 9l5 6m0-6l-5 6':'M16 9q3 3 0 6M19 6q6 6 0 12') }
$('sound').onclick=()=>{muted=!muted;soundIcon();if(muted)quiet();else{warm();beep('click')}};
async function call(op,fields={},keepalive=false){
 const resp=await fetch(window.BQP_API+'ref',{credentials:'omit',referrerPolicy:'no-referrer',method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({op,key:seat?.key,code:seat?.code,...fields}),keepalive,
   signal:typeof AbortSignal!=='undefined'?AbortSignal.timeout?.(5000):undefined});
 const reply=await resp.json();if(!resp.ok)throw Error(reply.error||'网络连接失败');return reply
}
function resize(){
 const a=canvas.clientWidth,b=canvas.clientHeight;if(a<=0||b<=0)return;
 const d=Math.min(2,window.devicePixelRatio||1);
 canvas.width=Math.round(a*d);canvas.height=Math.round(b*d);
 const k=Math.min(canvas.width/302,canvas.height/373);
 w=Math.ceil(canvas.width/k/2)*2;
 top=368-Math.ceil(canvas.height/k);
 ctx.setTransform(k,0,0,k,canvas.width/2,-top*k);ctx.imageSmoothingEnabled=false
}
new ResizeObserver(resize).observe(canvas);
function displayScore(){
 const {stage,ref,players,host,round:h}=state,done=!!h?.result,end=stage==='final',people=players.filter(x=>!x.watch);
 const own=me(),watch=own.watch,isHost=host===seat.id,n=people.length;
 const wait=people.filter(p=>p.id!==host&&(!p.online||!p.ready)).length;
 show('room');
 text('badge',name(seat.id)+' · '+(watch?'观战':isHost?'房主':'我'));text('sub',end?'本轮结束':done?'第 '+state.number+' / '+state.count+' 枪':n+' / 8 人');
 text('number','房间 '+seat.code);
 let label=n<3?'还差 '+(3-n)+' 人':iam(ref)+' 先当裁判';
 if(done)label=h.result.reason;
 if(end){
  const best=Math.max(...people.map(x=>x.score)),leaders=people.filter(p=>p.score===best);
  label=state.ended||(leaders.length===1?iam(leaders[0].id)+' 拿下这轮！':leaders.length===n?'全员打平！':leaders.map(x=>x.id).join('、')+' 号并列第一')
 }
 text('headline',label);
 const seats=$('seats');seats.replaceChildren();seats.style.gridTemplateColumns='repeat('+Math.max(3,Math.min(4,n))+',minmax(0,1fr))';
 for(let i=0;i<Math.max(3,n);i++){
  const p=people[i],box=document.createElement('div');box.className='seat';seats.append(box);
  if(!p){box.classList.add('empty');box.textContent='等人来';continue}
  const id=p.id,item=p.fresh?null:h?.rows.find(x=>x.id===id),isRef=!p.fresh&&(done?h.ref:ref)===id;
  if(isRef)box.classList.add('isref');if(id===seat.id)box.classList.add('mine');
  const title=document.createElement('b'),s=document.createElement('em'),sub=document.createElement('small');
  title.textContent=id+'号'+(id===seat.id?'·我':id===host?'·房主':'')+(p.ready?' ✓':'');
  s.textContent=p.score+'分';
  sub.textContent=done?(isRef?'裁判':({valid:item?.ms+'ms',early:'抢跑',offline:'离线',stall:'卡顿',miss:'没按'})[item?.status]||'新加入'):isRef?'裁判':p.ready?'已准备':'选手';
  if(!p.fresh&&h?.result?.winner===id){sub.textContent+=' +1';box.classList.add('won')}
  if(!p.online)title.textContent=id+'号·离线';
  box.append(title,s,sub)
 }
 const nxt=iam(ref)+' 发令',tip=watch?'观战中，下一轮可参赛':end?h.result.reason+' · '+nxt:done?(h.auto?'系统补枪 · ':'')+'下一枪 '+nxt:n<3?'把链接或二维码发给朋友':isHost?'等人到齐再开，最快的选手得 1 分':'认准金色火花，最快得 1 分';
 text('tip',tip+(players.length>n&&!watch?' · '+(players.length-n)+'人观战':''));
 text('ready',watch?(end?'加入下一轮':'观战中'):isHost?(n<3?'等朋友加入':wait?'等 '+wait+' 人准备':end?'再来一轮':done?'开始下一枪':'开始比赛'):own.ready?'已准备 · 取消':end?'再来一轮':done?'准备下一枪':'准备');
 $('ready').disabled=busy||(watch?!end:isHost&&(n<3||wait>0));resize()
}

function sync(s){
 if(!seat||state&&s.v<=state.v)return;
 state=s;
 if(!me()){save(true);race=null;state=null;seat=null;location.replace(location.pathname);return}
 if(s.stage!=='race'){
  if(race){quiet();if(!race.blocked)beep(s.round.result?.winner===seat.id?'cheer':s.round.result?.winner===s.round.ref?'duck':'click');race=null}
  displayScore();return
 }
 const h=s.round;
 $('invite').hidden=true;
 if(!race||race.id!==h.id){
  const ref=seat.id===h.ref,watch=me().watch,recovered=seat.played===h.id;
  race={id:h.id,ref,h,origin:h.start-seat.delta,frame:null,hit:null,cursor:0,pending:false,
   falls:new Map(),watch,blocked:watch||recovered};
  if(recovered&&!watch)call('away',{round:h.id}).catch(()=>{});
  seat.played=h.id;save();quiet();note('');
  show(ref?'ref':'player');text('badge','第 '+s.number+' / '+s.count+' 枪');text('sub',watch?'观战':ref?'你是裁判':name(seat.id)+' · 我');
  text('signal','只看金色枪火');text('hint',watch?'本轮结束后可以加入':recovered?'本枪已开始，等下一枪':name(h.ref)+' 发令，别上当！');
  $('dash').classList.remove('down');$('dash').disabled=race.blocked;text('dash',watch?'观战中':race.blocked?'本枪已锁定':'起跑');
  resize()
 }
 race.h=h;
 for(const row of h.rows)if(!race.falls.has(row.id)){
  race.falls.set(row.id,now());
  if(race.ref&&!race.blocked&&row.status==='early')beep('splat')
 }
 if(race.ref)updateDesk(race,now())
}
function updateDesk(r,t){
 const h=r.h,u=t+seat.delta,remaining=h.deadline-u;
 const n=3-h.plan.steps.filter(s=>s.kind!=='shot').length;
 const early=h.rows.filter(p=>p.status==='early');
 const done=h.plan.go!=null||early.length===h.ids.length, lock=r.pending||done||u<h.nextCue||u<h.start||r.blocked;
 $('camera').disabled=$('sneeze').disabled=lock||n<=0||remaining<1320;
 $('shot').disabled=r.pending||done||r.blocked||u<h.start||remaining<720;
 $('meter').firstElementChild.style.transform='scaleX('+Math.min(1,Math.max(0,remaining/(h.deadline-h.start)))+')';
 text('feed',early.length===h.ids.length?'一骗一个准！':early.length?early.length+' 人抢跑！':u<h.start?'各就各位…':done?'枪响了！':'骗他们抢跑！');
 text('ammo',done?'等这一枪结算':u<h.start?'拍照和喷嚏都能骗他们':!n||remaining<1320?'该来真的了！':'还能骗 '+n+' 次，随时能开枪')
}
async function poll(){
 let error=false;
 while(seat){
  if(document.hidden){await pause(350);continue}
  try{const sent=now(),s=await call('poll',{v:state?.v??0});if(seat&&!state&&s.stamp!=null)seat.delta=s.stamp-(sent+now())/2;if(error)note('已重新连接');error=false;sync(s)}
  catch(e){
   if(!seat)return;
   if(/房间不存在|座位/.test(e.message)){save(true);race=null;state=null;seat=null;note('房间已关闭');setTimeout(()=>location.replace(location.pathname),1400);return}
   error=true;note('正在重连…',0);await pause(500)
  }
 }
}
function link(){return location.origin+location.pathname+'?room='+seat.code}
async function join(code){
 if(busy||seat)return;
 if(code&&Number(code)>=700000){location.assign('bqp-friends/cpu.html?room='+code);return}
 busy=true;warm();beep('click');
 try{
  const t0=now(),data=await call(code?'join':'create',{code});
  seat={id:data.id,code:data.code,key:data.key,played:0,delta:data.stamp-(t0+now())/2};
  history.replaceState(null,'',link());save();busy=false;sync(data.state);poll()
 }catch(e){note(e.message)}finally{busy=false}
}
$('create').onclick=()=>join();
$('join').onsubmit=e=>{e.preventDefault();join($('code').value)};
$('qr').onclick=()=>drawRoomCode(link());
$('copy').onclick=async()=>{
 const v=link();
 try{await navigator.clipboard.writeText(v);note('已复制，发给朋友吧')}
 catch{
  const node=document.createElement('textarea');node.value=v;document.body.appendChild(node);node.select();node.setSelectionRange(0,v.length);
  let ok=false;try{ok=document.execCommand('copy')}catch{}node.remove();
  if(ok)note('邀请链接已复制');else window.prompt('复制邀请链接',v)
 }
};
$('leave').onclick=async()=>{
 if(!seat)return;save(true);const pending=call('leave',{},true).catch(()=>{});race=null;state=null;seat=null;quiet();await Promise.race([pending,pause(500)]);location.replace(location.pathname)
};
$('ready').onclick=async()=>{
 if(busy||!me()||race)return;
 warm();beep('click');busy=true;$('ready').disabled=true;
 try{
  if(me().watch){await call('participate');return}
  const value=!me().ready,round=state.round?.id||0;let best;
  if(value){
   for(let i=0;i<5;i++){
    const c0=now(),{tag,s1,s2}=await call('clock'),c3=now(),rtt=c3-c0-(s2-s1);
    if(!best||rtt<best.rtt)best={c0,c3,tag,rtt,delta:(s1-c0+s2-c3)/2}
   }
   if(!seat)return;seat.delta=best.delta;save()
  }
  await call('ready',{value,round,tag:best?.tag,c0:best?.c0,c3:best?.c3})
 }catch(e){note(e.message)}finally{busy=false;if(seat&&!race)displayScore()}
};
async function cue(kind){
 const r=race;if(!r?.ref||r.blocked||r.pending||$(kind).disabled||r.h.go!=null||document.hidden)return;
 warm();r.pending=true;
 // No audible tap: a player sitting next to the referee should see the same wind-up.
 try{const d=await call('cue',{round:r.id,kind});if(!d.ok&&race===r&&!r.h.go)note('等裁判放下手再来',650)}
 catch{note('发令未确认，等一下再试')}
 finally{r.pending=false}
}
for(const kind of ['camera','sneeze','shot']){
 $(kind).addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();cue(kind)});
 $(kind).onclick=e=>{if(e.detail===0&&e.pointerType!=='touch')cue(kind)}
}
async function report(r,op,at){
 const data={round:r.id,frame:r.frame,at};
 try{
  const reply=await call(op,data);
  if(!reply.ok&&race===r&&op==='tap')note('本次起跑没有确认')
 }catch{
  if(r===race&&op==='tap')try{await call(op,data)}catch{note('起跑未送达')}
 }
}
function tap(e){
 const r=race;if(!r||r.ref||r.blocked||r.hit||document.hidden)return;
 if(e.button!=null&&e.button!==0)return;
 e.preventDefault();
 const t=now(),a=e.timeStamp,at=a>1e12?t+(a-Date.now()):Math.min(a||t,t);
 if(at<r.origin-1150)return;
 const early=r.frame==null||at<r.frame;
 const ms=early?null:Math.round(at-r.frame);
 r.hit={id:seat.id,status:early?'early':ms>1150?'miss':'valid',ms};
 r.falls.set(seat.id,t);
 report(r,'tap',at);warm();beep(early?'splat':'dash');
 try{navigator.vibrate?.(14)}catch{}
 $('dash').classList.add('down');setTimeout(()=>$('dash').classList.remove('down'),148);
 text('signal',early?'抢跑了！':ms>1150?'晚了！':ms+' ms');
 text('hint',early?'还没开枪呢。':'等这一枪结算')
}
$('dash').addEventListener('pointerdown',tap);
canvas.addEventListener('pointerdown',tap);
$('dash').onclick=e=>{if(e.detail===0&&e.pointerType!=='touch')tap(e)};
addEventListener('keydown',e=>{
 if(!race||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.code==='Space'&&!race.ref)tap(e);
 else if(race.ref){
  const c={KeyA:'camera',KeyS:'sneeze',Space:'shot'}[e.code];
  if(c){e.preventDefault();cue(c)}
 }
});
function draw(t){
 const r=race,active=!!r,dt=active?t-r.origin:0,stage=state?.stage;
 const title=!state||stage==='lobby',plan=r?.h.plan;
 const time=t/1000;
 paintStadium(ctx,-w/2,w/2,top,368);
 let event=null;
 if(active){
  if(r.ref)updateDesk(r,t);
  if(plan.steps[r.cursor]?.at<=dt){
   event=plan.steps[r.cursor++];
   if(dt-event.at>170&&!r.ref&&!r.hit&&!r.blocked){
    r.blocked=true;call('abort',{round:r.id}).catch(()=>{});text('signal','画面延迟');text('hint','等下一枪');
   }
  }
 }
 // Both players use the same animation and see exactly one control, before and after the flash.
 const ev=active?poseAt(plan,Math.min(dt,(plan.steps[r.cursor]?.at??Infinity)-.0001)):{kind:'shot',lift:1,dt:-9};
 if(active&&ev.dt<0&&ev.kind!=='none')ev.kind='shot';
 const zoom=Math.min(1.32,Math.max(.42,(235-top-44)/207));
 sprites.referee(time,ev,!active?'idle':dt<0?'call':'set',zoom,235);
 const textY=top+Math.max(34,(235-top-140*zoom)*.47);
 if(title)sprites.drawText(ctx,'别抢跑！',0,textY,242,66,'gold',1);
 else if(active&&dt<0)sprites.drawText(ctx,'预备…',0,textY,155,42,'gold',1);
 else if(active&&r.hit?.status==='early')sprites.drawText(ctx,'抢跑！',0,textY,142,40,'gold',1);
 else if(active&&r.hit?.status==='valid')sprites.drawText(ctx,r.hit.ms+'ms',0,textY,142,39,'gold',1);
 else if(!active&&state?.round?.result?.winner===state?.round?.ref)sprites.drawText(ctx,'抢跑！',0,textY,162,43,'gold',1);
 const ids=r?.h.ids||[1,2],n=ids.length;
 for(let i=0;i<n;i++){
  const x=(i-(n-1)/2)*Math.min(166,(w-26)/n),id=ids[i];
  const row=active?(id===seat.id&&r.hit?r.hit:r.h.rows.find(x=>x.id===id)):null;
  let y=334,s=Math.min(1.32,(w-25)/n/90),pose=active?'set':'idle',p=0;
  if(row){
   const age=Math.max(0,t-(r.falls.get(id)??t));
   if(row.status==='early'){pose='oops';p=Math.min(1,age/460);y-=24*Math.sin(p*Math.PI)}
   if(row.status==='valid'){pose='run';p=Math.min(1,age/480);y+=50*p;s*=1+.25*p}
  }
  sprites.player(i%2+1,time,pose,p,x,y,s);
  if(active){
   ctx.save();ctx.fillStyle=id===seat.id?'#ffdb3c':'#20243e';ctx.fillRect(x-14,338,28,19);
   ctx.fillStyle=id===seat.id?'#191932':'#fff';ctx.textAlign='center';ctx.font='bold 13px sans-serif';
   ctx.fillText(id===seat.id?'我':String(id),x,352);ctx.restore();
  }
 }
 if(event){
  if(event.kind==='shot'&&r.frame==null){
   r.frame=now();if(location.hostname==='127.0.0.1')console.info('REF_FRAME '+JSON.stringify({round:r.id,frame:r.frame,late:r.frame-r.origin-r.h.plan.go}));
   if(!r.ref&&!r.blocked&&!r.hit)report(r,'frame',r.frame)
  }
  for(const source of pool)if(source.feint)try{source.stop()}catch{}
  audio.sneeze.pause();audio.camera.pause();
  if(!r.hit&&(!r.blocked||r.watch)&&dt-event.at<175)beep(event.kind)
 }
}
function animate(){
 const t=now();
 if(!document.hidden&&(race||t-frames>32)){draw(t);frames=t}
 requestAnimationFrame(animate)
}
function away(){
 quiet();if(!seat)return;
 if(race){race.blocked=true;$('dash').disabled=true;text('dash',race.watch?'观战中':'本枪已锁定');}
 if(state&&(race||me()?.ready))call('away',{round:state?.round?.id||0},true).catch(()=>{})
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)away()});
window.addEventListener('pagehide',away);
document.addEventListener('contextmenu',e=>{if(e.target.tagName!=='INPUT')e.preventDefault()});
Promise.all(['track','athletes','effects'].map((id,i)=>new Promise((ok,fail)=>{
 const a=new Image();a.onload=()=>{images[i]=a;ok()};a.onerror=fail;a.src=asset('media/'+id+'-v004.png')
}))).then(()=>{
 sprites=createSprites(ctx,images);resize();requestAnimationFrame(animate);
 $('create').disabled=$('enter').disabled=false;
 const code=new URL(location.href).searchParams.get('room');
 if(!/^\d{6}$/.test(code))return;
 $('code').value=code;
 try{seat=JSON.parse(sessionStorage.getItem('bqp-ref8-'+code)||'null')}catch{}
 if(seat?.code===code)poll();else{seat=null;join(code)}
}).catch(()=>note('加载失败，刷新后重试',0));
})();
