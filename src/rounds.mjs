import {layouts} from './round-layouts.mjs';
import {shapes} from './sim.mjs';

const names=['Chuyển nhà','Dọn kỹ','Tổng dọn'];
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
 const {second,third,solo,vases}=layouts[base.id-1];
 const extra=tier===1?[]:[...second,...(duo?[]:solo),...(tier===3?third:[])];
 const source=base.items||base.cargo.map(a=>a[0]);
 const all=source.concat(extra.map(a=>a[0]));
 const items=duo?all:all.filter(id=>shapes[id][0]<=.7);
 const seconds=base.par*(duo?1:.3+.7*items.length/all.length);
 const par=tier===1?seconds:base.id===1?(tier===2?240:480):Math.ceil(seconds*all.length/source.length/15)*15;
 const brief=base.brief+(tier===2?' Thu thêm đồ từng được để lại trong nhà và ngoài sân.':tier===3?' Ưu tiên kê đồ lớn vào sâu trong xe, chừa mặt phẳng để xếp đồ nhẹ lên trên.':'');
 const result={...base,stackThrow:true,tier,tierName:names[tier-1],brief,items,par,side:vases.length,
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
