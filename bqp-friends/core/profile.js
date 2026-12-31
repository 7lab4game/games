// Preserve the original best (milliseconds), including the -1 sentinel. Streaks have their own unit.
export function createProfile(){
 const data={best:-1,muted:false,buzz:true,streakBest:0,podiumBest:0,pointsBest:0};
 let touchedSound=false,touchedBuzz=false,prior={};
 function restore(record){
  if(!record||typeof record!=='object'||Array.isArray(record))throw Error('无效存档');
  // A corrupt archive must not enable saving over the original. v0.0.2 has no streakBest.
  const validBest=Number.isSafeInteger(record.best)&&record.best>=-1&&record.best<=2000;
  const validStreak=record.streakBest===undefined||(Number.isSafeInteger(record.streakBest)&&record.streakBest>=0);
  const validPodium=record.podiumBest===undefined||(Number.isSafeInteger(record.podiumBest)&&record.podiumBest>=0);
  const validPoints=record.pointsBest===undefined||(Number.isSafeInteger(record.pointsBest)&&record.pointsBest>=0);
  if(!validPoints||!validBest||!validStreak||!validPodium||typeof record.muted!=='boolean'||typeof record.buzz!=='boolean'){
   throw Error('旧纪录或设置字段损坏，本次保留原云档')
  }
  prior=record;
  data.best=record.best;
  data.streakBest=Math.max(data.streakBest,record.streakBest??0);
  data.podiumBest=Math.max(data.podiumBest,record.podiumBest??0);
  // The two previous streaks and fastest milliseconds keep their original units.
  data.pointsBest=Math.max(data.pointsBest,record.pointsBest??0);
  if(!touchedSound)data.muted=record.muted;
  if(!touchedBuzz)data.buzz=record.buzz
 }
 function toggle(key){
  if(key==='sound'){touchedSound=true;data.muted=!data.muted}
  if(key==='buzz'){touchedBuzz=true;data.buzz=!data.buzz}
 }
 return {data,restore,toggle,snapshot:()=>({...prior,...data})}
}
