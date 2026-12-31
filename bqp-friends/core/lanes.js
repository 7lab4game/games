// Distances are measured along the track, not animation frames. Every runner
// uses the same push, acceleration and stride. X only diverges with perspective.
export function distanceAt(age){
 const t=Math.max(0,age);
 return .205*(t-44*(1-Math.exp(-t/44)))
}
export function split(v,id){
 if(v.goAt===null||v.result?.kind==='oops'||v.shown<v.goAt)return null;
 const when=id===1?v.plan.left:id===2?v.plan.right:v.result?.ms;
 return when!=null&&Math.round(v.shown-v.goAt)>=when?when:null
}
export function laneAt(v,id){
 const start=split(v,id),side=id===1?-1:id===2?1:0;
 const age=start===null?0:Math.max(0,v.shown-v.goAt-start);
 const d=distanceAt(age);
 const x=side*(76+d*(.34+.0058*d)),y=260+d*(1+.0009*d);
 const base=side?.98:1.14;
 if(start===null){
  const phase=v.shown*.007+id*2.1;
  const bob=Math.sin(phase)*.023+Math.sin(phase*.37)*.012;
  return {start,x,y,age,d,sx:base-bob*.62,sy:base+bob,pose:'set'}
 }
 const spring=Math.sin(Math.PI*Math.min(age/148,1));
 const size=base*(1+Math.min(d,165)*.0038);
 return {start,x,y,age,d,sx:size*(1-.055*spring),sy:size*(1+.075*spring),pose:'run'}
}
