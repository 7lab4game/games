// Browser-only bridge to the supplied MP3 clips. No network outside this package.
let ctx,muted=false;
const files=new Map();
export function unlock(){
 try{ctx??=new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume().catch(()=>{})}catch{}
}
export function audioVoice(){
 let source,volume=1,buffer,active,err=()=>{},ok=()=>{},version=0;
 const stop=()=>{version++;try{active?.stop()}catch{}active=null};
 return {
  set src(path){source=path;if(!files.has(path))files.set(path,fetch(path).then(r=>r.arrayBuffer()).catch(()=>null)); if(ctx)decode()},
  set volume(x){volume=x},onPlay(f){ok=f},onError(f){err=f},seek(){},stop,destroy:stop,
  async play(){
   unlock();if(!ctx){err({errMsg:'暂不支持声音'});return}
   const stamp=++version,t=performance.now();
   try{
    const b=await decode();
    if(!b||stamp!==version||document.hidden||performance.now()-t>130||ctx.state!=='running')return;
    const g=ctx.createGain();g.gain.value=volume;g.connect(ctx.destination);
    active=ctx.createBufferSource();active.buffer=b;active.connect(g);active.start();ok()
   }catch{err({errMsg:'音频未就绪'})}
  }
 };
 function decode(){return buffer??=files.get(source).then(bytes=>bytes&&ctx.decodeAudioData(bytes.slice(0))).catch(()=>null)}
}
export function vibrate(){if(navigator.vibrate)try{navigator.vibrate(18)}catch{}}
