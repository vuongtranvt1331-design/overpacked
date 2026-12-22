import {layouts} from './round-layouts.mjs';
import {shapes} from './sim.mjs';

const names=['Chuyển nhà','Dọn kỹ','Tổng dọn'];
// First visit quota and bronze deadline in seconds. Longer carries, gates,
// animals, and the big pieces in later districts cost additional time.
const schedule=[[15,300],[25,315],[25,330],[25,360],[25,375],[26,390],[27,420],[28,450],[29,480],[30,510]];
const goals=['throwTwo','plantFirst','useDevice','jumpOnce','fragileFirst','useDevice','throwThree','throwTwo','boxLast','throwThree'];
export const tiers=[1,2,3];
export function bestAt(score,tier){
 return score?.rounds?.[tier]||(!score?.rounds&&tier===1?score:null)
}
export function nextTier(score){
 return bestAt(score,3)||bestAt(score,2)?3:bestAt(score,1)?2:1
}
export function win(score,tier,stars,time){
 const old=bestAt(score,tier);
 const rounds=score?.rounds?{...score.rounds}:score?{1:{stars:score.stars,time:score.time}}:{};
 rounds[tier]={stars:Math.max(stars,old?.stars||0),time:Math.min(time,old?.time??Infinity)};
 return {rounds,stars:Math.max(stars,score?.stars||0),time:rounds[1]?.time??time}
}
// Shared by the street, briefing and actual level. Never mutate the base file.
// Optional vases are appended last and do not increase the delivery quota.
export function contract(base,tier=1,duo=false){
 const {second,third,solo,vases,plus}=layouts[base.id-1];
 const source=base.items||base.cargo.map(a=>a[0]);
 const [initial,limit]=schedule[base.id-1],quota=initial+5*(tier-1);
 const required=duo?source:source.filter(id=>shapes[id][0]<=.7);
 const pool=[...second,...(duo?[]:solo),...third,...plus];
 const extra=pool.slice(0,quota-required.length);
 const items=required.concat(extra.map(a=>a[0]));
 if(items.length!==quota)throw Error('Invalid cargo count in house '+base.id);
 const par=Math.round(limit*.95**(tier-1));
 const brief=base.brief+(tier>1?' Lượt này có thêm 5 món. Xếp đồ lớn phía dưới để đỡ các kiện nhẹ.':'');
 const result={...base,timed:true,tier,tierName:names[tier-1],brief,items,par,side:vases.length,
   bonus:goals[base.id-1],difficulty:Math.min(5,(base.difficulty||1)+tier-1)};
 if(!base.cargo)return result;
 const added=extra.concat(vases),remove=new Set(added.map(a=>a[4]));
 result.cargo=base.cargo.concat(added.map(a=>a.slice(0,4)));
 result.fixtures=base.fixtures.filter((_,i)=>!remove.has(i));
 // Fixed van by district. Replaying a route never enlarges the cargo bed.
 // Leave the rear threshold in the same place when shortening the chassis.
 const [cols,rows]=base.id<=3?[2,1.75]:base.id<=8?[2.4,2]:[2.8,2.2];
 result.truck={...base.truck,x:base.truck.x-(base.truck.cols-cols)*.82,cols,rows};
 return result
}
