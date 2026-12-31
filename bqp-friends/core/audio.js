import {audioVoice} from "./media.js";
// All pitch variants are offline conversions of the embedded v3 WAVs.
export function createSound(profile) {
  const voices=new Map(), pending=new Set();
  let blockedClick=false,clickTime=-1e6;
  let suspended=false, generation=0, warned=false;
  function warn(key) {
    if (!warned) console.warn('音效暂不可用',key);
    warned=true;
  }
  function open() {
    if (profile.muted || suspended) return;
    // InnerAudio starts in the touch callback. Never replay a key on release.
    prepare('click');
  }
  function prepare(id) {
    if(voices.has(id))return voices.get(id);
    try {
      const player=audioVoice();
      player.autoplay=false;
      player.onError(err=>{
        if(id==='click'&&/NotAllowed|gesture|autoplay|用户交互/i.test(String(err?.errMsg||'')))blockedClick=true;
        else warn(id);
      });
      if(id==='click')player.onPlay(()=>{blockedClick=false});
      player.src=id==='click'?'assets/sfx-v004/click.mp3':'detail/assets/sfx-v004/'+id+'.mp3';
      const slot={player,used:false};
      voices.set(id,slot);
      return slot;
    } catch(err) {warn(id);return null}
  }
  // No speculative playback or vibration. Move decoder creation away from the cues.
  let lastPlan=null,preload=[],nextWarm=0;
  function warm(plan,elapsed){
    if(suspended||profile.muted||elapsed<70||elapsed>970)return;
    if(plan!==lastPlan){
      lastPlan=plan;nextWarm=70;
      const clips={glove:['boing','splat-138'],umbrella:['pop'],flag:['pop-155'],rival:['dash-124','fall-145']};
      preload=['splat','dash','duck-143','cheer-108'];
      for(const step of plan.steps)if(step.kind!=='shot')preload.push(...(clips[step.kind]||[step.kind]))
    }
    if(elapsed<nextWarm)return;
    while(preload.length){
      const id=preload.shift();
      if(!voices.has(id)){prepare(id);nextWarm=elapsed+80;break}
    }
  }
  function play(key,pitch=1,gain=1,delay=0) {
    if(suspended||profile.muted)return;
    const id=key+(pitch===1?'':'-'+Math.round(pitch*100));
    const epoch=generation;
    function fire(){
      if(epoch!==generation||suspended||profile.muted)return;
      const slot=prepare(id);
      if(!slot)return;
      try{
        const p=slot.player;
        if(slot.used){p.stop();p.seek(0)}
        slot.used=true;
        p.volume=Math.min(1,.82*gain);
        p.play();
      }catch(err){warn(id)}
    }
    if(!delay){fire();return}
    const handle=setTimeout(()=>{pending.delete(handle);fire()},delay*1000);
    pending.add(handle);
  }
  function quiet(keepButton=false){
    generation++;blockedClick=false;
    for(const h of pending)clearTimeout(h);
    pending.clear();
    for(const [id,slot] of voices){
      if(!slot.used||(keepButton&&id==='click'))continue;
      try{slot.player.stop();slot.used=false}catch(err){warn(id)}
    }
  }
  function effect(kind){
    // Stop any lingering tail, including delayed audio on a slow device.
    quiet(true);
    switch(kind){
      case 'shot':play('shot',1,1);break;
      case 'glove':play('boing',1,.92);play('splat',1.38,.35,.15);break;
      case 'umbrella':play('pop',1,.94);break;
      case 'flag':play('pop',1.55,.83);break;
      case 'rival':play('dash',1.24,.78);play('fall',1.45,.57,.36);break;
      default:play(kind,1,.87)
    }
  }
  function button(){blockedClick=false;clickTime=performance.now();open();play('click',1,.79)}
  function releaseGesture(){
    if(suspended||profile.muted)return;
    open();
    if(!blockedClick||performance.now()-clickTime>250)return;
    blockedClick=false;
    play('click',1,.79);
  }
  function release(detailOnly=false){
    quiet();
    for(const [id,slot] of voices){
      if(detailOnly&&id==='click')continue;
      try{slot.player.destroy()}catch(err){warn(id)}
      voices.delete(id);
    }
  }
  return {warm,open,releaseGesture,play,quiet,effect,button,prepare,release,
    suspend(v){suspended=v;if(v)quiet()},
    mute(v){if(v)quiet();else button()}
  };
}
