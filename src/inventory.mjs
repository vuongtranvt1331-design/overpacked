const districts=['Hẻm Sữa Đá','Bến Dừa Nước','Chợ Đèn Giấy','Xưởng Gió Mùa','Ga Mây Hồng','Hội Trăng Rằm'];
const routes=[];
globalThis.overpackedLevel=level=>routes.push(level);
for(let i=1;i<=10;i++)await import('./levels/'+String(i).padStart(2,'0')+'.js');
delete globalThis.overpackedLevel;
import fs from 'node:fs';
import {crew} from './rig.mjs';
import {catalog} from './props.mjs';
import {moves,categories} from './motion.mjs';
import {soundNames} from './sound.mjs';
const file=name=>new URL('./'+name,import.meta.url);
function meta(folder,id) {
 const path=folder+'/'+id+'.glb',bytes=fs.readFileSync(file('dist/'+path));
 const obj=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
 const prim=obj.meshes[0].primitives[0],pos=obj.accessors[prim.attributes.POSITION];
 return {id,path,triangles:obj.accessors[prim.indices].count/3,dimensionsXYZ:pos.max.map((v,j)=>+(v-pos.min[j]).toFixed(4)),joints:obj.skins?.[0].joints.length||0,clips:obj.animations?.length||0};
}
const result={routes,districts,title:'Overpacked 3D',version:'13.0.0',unit:'m',up:'+Y',forward:'+Z',characters:crew.map(({id,name,species})=>({...meta('characters',id),name,species})),props:catalog.map(p=>({...meta('props',p.id),...p})),scenes:[meta('scenes','dock')],animations:moves.map(({id,name,seconds,group,sound,trigger})=>({id,name,seconds,category:categories[group],sound,soundAtFraction:trigger})),audio:soundNames.map(id=>({id,path:'audio/'+id+'.wav'}))};
fs.writeFileSync(file('dist/manifest.json'),JSON.stringify(result,null,2));
console.log(result.characters.map(c=>[c.name,c.clips]),result.props.length,result.audio.length)
