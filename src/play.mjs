import {makeCeramics} from './ceramic.mjs';
import {makePet} from './pets.mjs';
import {makeFountains} from './fountain.mjs';
import {makeEffort} from './effort.mjs';
import * as T from 'three';
import {makeSim,carryRate} from './sim.mjs';
import {makeTown} from './town.mjs';
import {pose} from './motion.mjs';
import {shadow} from './scene.mjs';

import {makeFixtures} from './fixtures.mjs';
import {makeCords} from './cords.mjs';
const {sin,cos,PI,min,max}=Math;
export function playScene({scene,actors,prop,sound,route,assist,theme}){
 const sim=makeSim(route,{duo:actors.length>1,assist,sound});
 const place=makeTown({scene,prop,route,theme}),root=new T.Group();scene.add(root);
 const furnishings=makeFixtures({scene,prop,route,sim}),cords=makeCords({scene,sim});
 const ceramics=makeCeramics(scene,sim);
 const fountains=makeFountains(scene,sim);
 const pet=sim.pet?makePet(sim.pet.kind):null;if(pet)root.add(pet.root);
 const owned=[],colors=[0x224acd,0xcc4076];
 const add=(o)=>{root.add(o);owned.push(o);return o};
 function ring(r,c){
   const a=add(new T.Mesh(new T.RingGeometry(r-.068,r,42),new T.MeshBasicMaterial({color:c,depthWrite:false,side:T.DoubleSide})));
   a.rotation.x=-PI/2;return a
 }
 function bubble(label,color,size,grip=false){
  const paper=document.createElement('canvas');paper.width=paper.height=144;
  const ctx=paper.getContext('2d');ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(72,65,60,0,PI*2);ctx.fill();
  ctx.beginPath();ctx.moveTo(45,109);ctx.lineTo(72,142);ctx.lineTo(99,109);ctx.fill();
  ctx.beginPath();ctx.arc(72,65,52,0,PI*2);ctx.fillStyle='#'+color.toString(16).padStart(6,'0');ctx.fill();
  ctx.fillStyle=label.length===1?'#142849':'white';ctx.font='900 '+(label.length===1?76:54)+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,72,69);
  if(grip){
    ctx.clearRect(0,0,144,144);
    const green=label==='light',gold=label==='extra';
    const sheen=ctx.createLinearGradient(40,0,104,144);
    sheen.addColorStop(0,gold?'#fff8a1':green?'#14ff87':'#e06aff');
    sheen.addColorStop(.48,gold?'#ffcd15':green?'#00ea58':'#b02dff');
    sheen.addColorStop(1,gold?'#ff8d00':green?'#009b36':'#7010c9');
    ctx.fillStyle=sheen;
    ctx.shadowColor=gold?'#8a490dcc':green?'#0c693b99':'#612582aa';ctx.shadowBlur=8;ctx.shadowOffsetY=3;
    const star=new Path2D('M72 5 C80 51 94 64 138 72 C94 80 80 93 72 139 C64 93 50 80 6 72 C50 64 64 51 72 5Z');
    ctx.fill(star)
  }
  const tex=new T.CanvasTexture(paper);tex.colorSpace=T.SRGBColorSpace;
  const sprite=add(new T.Sprite(new T.SpriteMaterial({map:tex,depthWrite:false,depthTest:false})));
  sprite.scale.set(size,size,1);sprite.renderOrder=9;return sprite
 }
 // Draw the warning once. Its curved stem and separate dot stay distinct even
 // when the orthographic camera pulls back to include a distant teammate.
 function warning(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=144;
  const c=canvas.getContext('2d');
  const mark=new Path2D('M49 33 C45 5 99 5 95 33 L87 78 C85 93 59 93 57 78 Z M88 114 A16 16 0 1 1 56 114 A16 16 0 1 1 88 114 Z');
  const shine=c.createLinearGradient(0,13,0,128);
  shine.addColorStop(0,'#ffaf22');shine.addColorStop(.5,'#ff571e');shine.addColorStop(1,'#ed3733');
  c.lineCap=c.lineJoin='round';
  for(const [width,col] of [[22,'#77302a'],[15,'#fff9da']]){
   c.lineWidth=width;c.strokeStyle=col;c.stroke(mark);
  }
  c.fillStyle=shine;c.fill(mark);
  c.strokeStyle='#ffedac';c.lineWidth=5;c.beginPath();c.moveTo(62,38);c.quadraticCurveTo(60,27,70,26);c.stroke();
  for(const sign of [-1,1]){
   c.beginPath();c.moveTo(72+sign*42,39);c.lineTo(72+sign*54,24);
   c.moveTo(72+sign*45,55);c.lineTo(72+sign*60,51);
   c.strokeStyle='#fff8d7';c.lineWidth=12;c.stroke();
   c.strokeStyle='#ff701b';c.lineWidth=6;c.stroke();
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const sprite=add(new T.Sprite(new T.SpriteMaterial({map:tex,depthWrite:false,depthTest:false})));
  sprite.renderOrder=10;sprite.visible=false;
  return sprite
 }
 const petAlert=pet?warning():null;
 const bumpers=sim.devices.flatMap((d,i)=>d.type==='bumper'?[{i,icon:warning()}]:[]);
 function alertAt(icon,target,mode,dt){
  icon.visible=!!mode;
  if(!mode){icon.userData.age=0;return}
  const age=icon.userData.age=(icon.userData.age||0)+dt;
  const warn=mode==='warn',bite=mode==='bite',machine=mode==='bumper';
  const pulse=sin(age*(warn?21:9)),shake=warn?.15:machine?.041:.081;
  const size=(machine?.71:bite?.91:.82)*(1+.056*pulse+.16*Math.exp(-age*9));
  icon.scale.set(size,size,1);icon.material.rotation=shake*pulse;
  // Nudge the sign sideways when the mover's silhouette crosses it.
  const height=(machine?1.54:1.68)+.067*sin(age*10);
  let shift=0;
  for(const p of sim.players){
   const dx=target.x-p.x,dz=target.z-p.z;
   const screenX=.983*dx-.184*dz,screenY=.686*(height-1.35)-.728*(.184*dx+.983*dz);
   if(Math.abs(screenY)<1.03&&Math.abs(screenX)<.75){
    shift=(screenX<0?-1:1)*(.75-Math.abs(screenX));break
   }
  }
  const u=icon.userData.offset=(icon.userData.offset||0)+(shift-(icon.userData.offset||0))*min(1,dt*17);
  icon.position.set(target.x+.983*u,height,target.z-.184*u);
 }
 const people=actors.map((a,i)=>{
  a.rig.visible=true;a.rig.rotation.set(0,0,0);a.rig.scale.setScalar(.89);root.add(a.rig);
  const sh=add(shadow());sh.material.opacity=.46;
  const r=ring(.593,colors[i]);const label=bubble('P'+(i+1),colors[i],.69);
  let slow;
  if(pet){
   slow=add(new T.Mesh(new T.RingGeometry(.642,.71,34,1,0,PI*1.45),new T.MeshBasicMaterial({color:0xff8433,transparent:true,depthWrite:false,side:T.DoubleSide})));
   slow.rotation.x=-PI*.5;slow.visible=false;
  }
  const cue=add(new T.Mesh(new T.RingGeometry(.688,.748,18,1,-.56,1.12),
   new T.MeshBasicMaterial({color:colors[i],transparent:true,depthWrite:false,side:T.DoubleSide})));
  cue.visible=false;
  return {a,r,sh,label,slow,cue,extension:0,embrace:0,sweat:makeEffort(scene)}
 });
 const renderPieces=[...sim.pieces,...(sim.inert||[])],gripScale=1.70;
 const objects=renderPieces.map(o=>{
  if(o.id==='monitor'){
   const table=prop('readingTable');table.scale.set(.63,.88,.79);table.position.set(o.x0,.02,o.z0);root.add(table)
  }
  const m=prop(o.optional?'bonusVase':o.id);root.add(m);
  // Collision bounds grow and shrink as a box turns. Visual dimensions stay
  // in the original cargo frame, with the bed mesh's long Z aligned to X.
  const rx=o.rx??o.hx,rz=o.rz??o.hz,size=m.geometry.boundingBox.getSize(new T.Vector3());
  const scale=o.id==='bed'?min(rx*2/size.z,rz*2/size.x):min(1,rx*2/size.x,rz*2/size.z);
  const sh=add(shadow());sh.scale.set(rx*2.5,rz*3,1);sh.material.opacity=.54;
  const icon=bubble(o.optional?'extra':o.large?'team':'light',0,.32*gripScale,true),other=o.large?bubble('team',0,.32*gripScale,true):null;
  const box=m.geometry.boundingBox;
  function anchor(sign){
   if(!sign)return new T.Vector3(0,box.max.y+.09/scale,0);
   if(o.id==='sofa')return new T.Vector3(sign*1.12,.88,.016);
   if(o.id==='bed')return new T.Vector3(0,.42,sign*size.z*.49);
   const lift=o.id==='bench'?.50:o.id==='workstation'?.49:.86;
   return new T.Vector3(sign*size.x*.483,box.max.y*lift,0)
  }
  const grips=o.large?[anchor(-1),anchor(1)]:[anchor(0)];
  const half=size.multiplyScalar(.5*scale);
  o.height=2*half.y; return {m,scale,grips,icon,other,sh,half,height:o.height}
 });
 const dots=add(new T.InstancedMesh(new T.SphereGeometry(.052,8,6),new T.MeshBasicMaterial({color:0xffffff}),17));
 dots.frustumCulled=false;
 const aimSpot=ring(.325,0xffc21e);
 const truckPin=bubble('↓',0x6affda,1.10);

 // The cue sits on a horizontal plane. Down on its canvas points along +Z,
 // so the same yaw works at every camera zoom, including the overhead view.
 function swingCue(ready){
  const paper=document.createElement('canvas');paper.width=paper.height=160;
  const c=paper.getContext('2d'),shape=new Path2D();
  if(ready){
   shape.moveTo(62,19);shape.lineTo(98,19);shape.lineTo(98,72);
   shape.lineTo(137,72);shape.lineTo(80,139);shape.lineTo(23,72);shape.lineTo(62,72);shape.closePath();
  }else shape.arc(80,80,48,0,PI*2);
  c.lineJoin=c.lineCap='round';
  c.save();c.translate(0,3);c.lineWidth=24;c.strokeStyle='#14324b';c.stroke(shape);c.restore();
  c.lineWidth=15;c.strokeStyle='#fffde5';c.stroke(shape);
  const fill=c.createLinearGradient(0,20,0,139);
  fill.addColorStop(0,ready?'#8affad':'#ffe9a4');fill.addColorStop(1,ready?'#08dbaa':'#e89c44');
  c.fillStyle=fill;c.fill(shape);
  c.lineWidth=6;c.strokeStyle='#ffffffac';
  c.beginPath();
  if(ready){c.moveTo(71,32);c.lineTo(71,79);c.lineTo(45,79)}
  else c.arc(80,80,31,PI*1.15,PI*1.6);
  c.stroke();
  const tex=new T.CanvasTexture(paper);tex.colorSpace=T.SRGBColorSpace;
  const mark=add(new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
   map:tex,transparent:true,depthWrite:false,depthTest:false
  })));
  mark.name=ready?'Swing_direction':'Swing_neutral';mark.visible=false;mark.renderOrder=11;
  return mark
 }
 const swingArrow=actors.length>1?swingCue(true):null;
 const swingWait=actors.length>1?swingCue(false):null;
 // A tap has no aiming phase. Leave a short-lived arrow at the actual
 // launch point, even if the mover turns or picks up another item.
 const throwMarks=actors.map(()=>{
   const mark=swingCue(true);mark.name='Throw_direction';return mark
 });
 function showThrows(preview){
   let visible=false;
   for(const [i,p] of sim.players.entries()){
     const mark=throwMarks[i];
     mark.visible=!preview&&p.throwFlash>0;
     if(!mark.visible)continue;
     visible=true;
     const remaining=min(1,p.throwFlash/.42),yaw=p.throwYaw;
     const distance=.14+.56*(1-remaining*remaining);
     mark.position.set(p.throwX+distance*sin(yaw),p.throwY+.29,p.throwZ+distance*cos(yaw));
     mark.rotation.set(-PI/2,yaw,0,'YXZ');
     mark.scale.setScalar(1.04+.25*(1-remaining));
     const alpha=min(1,remaining*2.45);
     mark.material.opacity=alpha*alpha*(3-2*alpha)
   }
   return visible
 }
 const inclineAxis=new T.Vector3(0,0,1),incline=new T.Quaternion();
 const inclineAngle=Math.atan(sim.truck.deck/sim.truck.ramp);
 const slopeAt=(x,z)=>x<sim.truck.rear&&sim.ground(x,z)>0?inclineAngle:0;
 const bedAxes=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),PI/2);
 const centre=new T.Vector3(),normal=new T.Vector3(),inversePose=new T.Quaternion();
 function orientCargo(o,m,half,floor,slope,lean){
  // Use the same physical orientation during flight, contact and settling.
  // The bed's model is long in Z, while its collision shape is long in X.
  const pitch=(o.tip||0)*PI/2+(o.pitch||0),roll=o.roll||0;
  m.rotation.set(pitch,o.rot||0,roll,'YXZ');
  if(o.id==='bed')m.quaternion.multiply(bedAxes);
  if(lean)m.quaternion.premultiply(incline.setFromAxisAngle(inclineAxis,lean));
  if(!pitch&&!roll)return;

  // All cargo meshes are based at y=0. Rotate about the visual centre,
  // keeping the upright ramp pose as the reference when a parcel slides.
  const centreY=o.tip?half.z:half.y;
  const cx=-centreY*sin(lean),cy=m.position.y+centreY*cos(lean);
  centre.set(0,half.y,0).applyQuaternion(m.quaternion);
  // Project the tilted box onto the support normal in model coordinates.
  // Its unnormalised Y is 1 so clearance is a vertical displacement.
  const grade=slope?sim.truck.deck/sim.truck.ramp:0;
  normal.set(-grade,1,0).applyQuaternion(inversePose.copy(m.quaternion).invert());
  const span=Math.abs(normal.x)*half.x+Math.abs(normal.y)*half.y+Math.abs(normal.z)*half.z;
  const support=o.tip||o.inBay&&(o.delivered||o.rest>0)?max(floor,o.y):floor;
  m.position.set(o.x+cx,max(cy,support+grade*cx+span),o.z).sub(centre);
 }
 const axis=new T.Vector3(),tilt=new T.Quaternion(),down=new T.Vector3(0,-1,0);
 const inverse=new T.Matrix4(),reach=new T.Vector3(),elbow=new T.Vector3(),pole=new T.Vector3(),undo=new T.Quaternion();
 const targetRotation=new T.Quaternion();
 // 'reach' starts at the shoulder in chest space. Keep both arm segments
 // at rig length even if the second mover is just outside the hand span.
 function reachHand(B,tag,sign,weight=1,outward=.41){
  const length=min(.625,max(.098,reach.length()));
  reach.normalize();
  pole.set(sign*outward,-1,-.19);
  pole.addScaledVector(reach,-pole.dot(reach)).normalize();
  const extension=(length*length+.31**2-.323**2)/(2*length);
  elbow.copy(reach).multiplyScalar(extension).addScaledVector(pole,Math.sqrt(max(0,.31**2-extension**2)));
  reach.multiplyScalar(length).sub(elbow).normalize();
  targetRotation.setFromUnitVectors(down,elbow.normalize());
  B['Arm_'+tag].quaternion.slerp(targetRotation,weight);
  reach.applyQuaternion(undo.copy(targetRotation).invert());
  B['Forearm_'+tag].quaternion.slerp(targetRotation.setFromUnitVectors(down,reach),weight);
 }
 function openHands(rec,p,other){
  const B=rec.a.B,t=rec.extension,w=t*t*(3-2*t),h=rec.embrace;
  const breath=sin(clock*4.6+p.i),stride=p.walking?sin(p.phase*2*PI):0;
  const gap=other?Math.hypot(other.x-p.x,other.z-p.z):0;
  // Shift the shoulders forward slightly. Walking still drives the hips,
  // knees and feet. Never move the other player's rig or lift them.
  B.Chest.rotation.x+=(.18+.025*breath-B.Chest.rotation.x)*w;
  B.Chest.rotation.y*=1-.78*w;
  B.Head.rotation.x+=(-.24+.084*h-B.Head.rotation.x)*w;
  B.Head.rotation.z+=w*h*(.114+.019*breath);
  B.Chest.updateWorldMatrix(true,false);inverse.copy(B.Chest.matrixWorld).invert();
  const x=sin(p.yaw),z=cos(p.yaw);
  for(const sign of [-1,1]){
   const tag=sign===1?'L':'R';
   const side=sign*(.395+.023*breath-.142*h);
   const forward=.608+.028*sign*stride*(1-h)+(gap-.222-.608)*h;
   const y=p.y+1.017+.021*breath+.028*sign*stride-.151*h;
   reach.set(p.x+x*forward+z*side,y,p.z+z*forward-x*side)
    .applyMatrix4(inverse).sub(B['Arm_'+tag].position);
   reachHand(B,tag,sign,w,.78+1.33*h);
   B['Hand_'+tag].rotation.y=-sign*w*(.17+.33*h);
  }
 }
 const gripHeight={sofa:.58,bed:.56,table:.91,bench:.446,workstation:.488,bookcase:.51,sideboard:.491};
 function brace(actor,p,o,swing,lift,roll){
  const rot=o.rot||0,wave=swing?.wave||0,B=actor.B;
  // The transverse axis may be reversed by the swing, so choose the nearer
  // end in the same coordinate frame we use to tilt the object.
  const dx=swing?.dx??sin(rot),dz=swing?.dz??cos(rot);
  const solo=o.large&&!o.mate,planted=solo||!!swing;
  // Opposite carriers have opposite local right axes. Both transfer their
  // weight to the same world side while their feet stay on the ground.
  const right=dx*cos(p.yaw)-dz*sin(p.yaw),side=wave*right;
  // On a solo pull, sit back against the grip. The leg solver keeps
  // each foot planted, and both hands still reach the actual end cap.
  const exert=solo&&p.straining?.72+.22*sin(clock*10)+.06*sin(clock*39):0;
  const hip=solo?.498+.007*sin(clock*4)-.048*exert:.584+.092*wave*wave;
  const forward=solo?.074-.104*exert:.022;
  if(planted){
   B.Hips.position.set(side*.073,hip,forward);
   B.Chest.rotation.set(solo?.376-.142*exert:.182-.164*wave*wave,.227*side,-.196*side,'YXZ');
   B.Head.rotation.set(-.111-.103*wave*wave+.18*exert,.16*side,.123*side+.045*exert*sin(24*clock),'YXZ');
  }
  B.Chest.updateWorldMatrix(true,false);inverse.copy(B.Chest.matrixWorld).invert();
  const long=o.rx??o.hx,short=o.rz??o.hz;
  const along=Math.sign((p.x-o.x)*dz-(p.z-o.z)*dx)*(long+.02);
  for(const sign of [-1,1]){
   const tag=sign===1?'L':'R';
   if(planted){
    const legX=sign*.072-side*.073,legY=hip-.134,legZ=-forward;
    const knee=Math.acos(min(1,max(-1,(legX*legX+legY*legY+legZ*legZ-.282**2-.274**2)/(2*.282*.274))));
    const thigh=-Math.atan2(legZ,legY)-Math.atan2(.274*sin(knee),.282+.274*cos(knee));
    const spread=Math.atan2(legX,legY);
    B['Thigh_'+tag].rotation.set(thigh,0,spread);
    B['Shin_'+tag].rotation.x=knee;
    B['Foot_'+tag].rotation.set(-thigh-knee,sign*.104,-spread);
   }
   // Aim each two-link arm at its own contact point on the tilted end cap.
   // All offsets are converted into chest space, including the actor's scale.
   const arm=B['Arm_'+tag];
   const h=o.height*(gripHeight[o.id]??.5);
   if(o.large){
    const palm=sign*Math.sign(right)*min(.267,short*.737);
    const across=palm*cos(roll)+h*sin(roll);
    reach.set(o.x+along*dz+across*dx,lift+h*cos(roll)-palm*sin(roll),o.z-along*dx+across*dz);
   }else{
    // Light cargo can be shared from adjacent faces. Cast from the centre
    // towards each hand and stop on its own face of the rotated box.
    const x=p.x-o.x,z=p.z-o.z,d=Math.hypot(x,z),offset=sign*min(.73,.21/min(long,short))*d;
    const ax=x+cos(p.yaw)*offset,az=z-sin(p.yaw)*offset;
    const scale=1/max(1,Math.abs(ax*cos(rot)-az*sin(rot))/long,Math.abs(ax*sin(rot)+az*cos(rot))/short);
    reach.set(ax*scale,h,az*scale);
    if(roll)reach.applyAxisAngle(axis.set(dz,0,-dx),roll);
    reach.x+=o.x;reach.y+=lift;reach.z+=o.z;
   }
   reach.applyMatrix4(inverse).sub(arm.position);
   reachHand(B,tag,sign);
  }
 }

 const box=new T.BoxGeometry(.095,.18,.05),burst=add(new T.InstancedMesh(box,new T.MeshBasicMaterial(),50)),dummy=new T.Object3D();
 burst.frustumCulled=false;
 for(let i=0;i<50;i++)burst.setColorAt(i,new T.Color([0xffaa1a,0xffffff,0x336ced,0xfa5e6e,0x12c197][i%5]));
 let clock=0,lastSeq=0,age=10,spot;
 function draw(dt,controls,preview=false,remote=false){
  clock+=dt;if(!remote)sim.step(dt,controls);furnishings.update(clock);cords.update(clock);
  const swing=sim.swing?.active&&!sim.finished?sim.swing:null;
  const swingHeight=swing?max(.035,.811-swing.piece.height*.5+.208*swing.wave**2)+max(0,swing.piece.y-.578):0;
  const swingTilt=swing?-.152*swing.wave:0;
  if(swingArrow){
   swingArrow.visible=swingWait.visible=false;
   if(swing&&!preview){
    const {piece:o,dx,dz,sign,wave}=swing,mark=sign?swingArrow:swingWait;
    const radius=sign?.975+.079*Math.abs(wave):.462+.038*sin(clock*8);
    mark.visible=true;mark.scale.setScalar(radius);
    const lead=.182+.161*dx*dx;
    mark.position.set(o.x+lead*dx*sign,swingHeight+o.height+.25,o.z+lead*dz*sign);
    mark.rotation.set(-PI/2,sign?Math.atan2(dx*sign,dz*sign):0,0,'YXZ');
   }
  }
  const showingThrow=showThrows(preview);
  const shooter=swing?sim.players[swing.first]:
   sim.players.find(p=>p.hold&&p.aim!=null)||sim.players.find(p=>p.hold?.id==='fragile'&&sim.inRange(p.i));
  truckPin.position.set(sim.truck.x-sim.truck.hx-.45,2.18+.16*sin(clock*3),sim.truck.z);
  const nearRamp=sim.pieces.some(b=>!b.delivered&&b.x>sim.truck.rear-sim.truck.ramp-.58&&b.x<sim.truck.rear+1.36&&Math.abs(b.z-sim.truck.z)<sim.truck.hz+.25);
  truckPin.visible=!preview&&!sim.swing&&!shooter&&!showingThrow&&!sim.finished&&!nearRamp;
  dots.visible=aimSpot.visible=false;
  const arc=shooter?.hold&&shooter.hold.id!=='fragile'&&(!shooter.hold.large||swing?.sign)
   ?sim.trajectory(shooter):null;
  if(shooter?.hold?.id==='fragile'){
   const target=sim.canPlace(shooter.i)&&sim.placement(shooter.i);
   if(target){
    aimSpot.visible=true;
    aimSpot.material.color.setHex(0x23ffe2);
    aimSpot.position.set(target.x,target.y+.049,target.z);
   }
  }else if(arc){
   // The ring shows predicted first contact. The cargo may still slide or rebound.
   const a=arc;
   dots.visible=aimSpot.visible=true;
   aimSpot.material.color.setHex(a.atTruck?0x83eaff:0xffd651);
   for(let j=0;j<17;j++){
    const f=(j+1)/18;
    dummy.position.set(a.x+f*a.dx,.19+a.y+(a.dy??-a.y)*f+8.7*a.t*a.t*f*(1-f),a.z+f*a.dz);
    dummy.scale.setScalar(1);dummy.updateMatrix();dots.setMatrixAt(j,dummy.matrix)
   }
   aimSpot.position.set(a.x+a.dx,.153+a.y+(a.dy??-a.y),a.z+a.dz);dots.instanceMatrix.needsUpdate=true
  }
  let active=sim.players.find(p=>p.hold)?.hold;
  const nearest=people.map((_,i)=>sim.near(i));
  if(!active)active=nearest.find(o=>o);
  place.update(clock,sim);fountains.update(clock);ceramics.update(clock);
  const showHazards=!preview&&!sim.finished;
  if(pet){
   const q=sim.pet;pet.root.position.set(q.x,.02+sim.ground(q.x,q.z),q.z);pet.root.rotation.y=q.yaw;pet.update(clock,q.running,q.resting,q.mode,q.stage);
   alertAt(petAlert,q,showHazards&&(q.mode==='warn'||q.mode==='chase'||q.mode==='bite')&&q.mode,dt);
  }
  for(const {i,icon} of bumpers){
   const d=sim.devices[i],range=icon.visible?2.85:2.53;
   const close=showHazards&&sim.started&&d.active!==false&&(d.dx||d.dz)&&
    sim.players.some(p=>Math.hypot(max(0,Math.abs(p.x-d.x)-d.hx),max(0,Math.abs(p.z-d.z)-d.hz))<range);
   alertAt(icon,d,close&&'bumper',dt);
  }
  for(const [i,{a,r,sh,label,slow,cue}] of people.entries()){
   const p=sim.players[i],o=p.hold,rec=people[i];
   const free=!o&&!p.air&&!p.anim&&!sim.finished;
   const hug=free&&p.hug&&sim.players[1-i];
   rec.extension=free?max(0,min(1,rec.extension+dt*(p.reaching||hug?7:-8))):0;
   rec.embrace=rec.extension?max(0,min(1,rec.embrace+dt*(hug?8:-8))):0;
   cue.visible=!!(free&&p.reaching&&!hug&&!preview);
   if(cue.visible){
    const pulse=.5+.5*sin(clock*6.2);
    cue.position.set(p.x,p.y+.135,p.z);cue.rotation.set(-PI/2,p.yaw-PI/2,0,'YXZ');
    cue.scale.setScalar(1+.065*pulse);cue.material.opacity=rec.extension*(.70+.25*pulse);
   }
   a.rig.position.set(p.x,0,p.z);a.rig.rotation.y=p.yaw;
   let clip=p.walking?(o?'carry':'run'):(o?'hold':'idle'),u=p.walking?p.phase:clock*.385%1;
   if(p.anim){clip=p.anim.id;u=min(1,p.anim.t)}
   if(sim.finished){clip=sim.timedOut?'idle':'win';u=sim.finishAge/1.42%1}
   const heavy=o&&carryRate(o)<=.65;
   if(heavy&&p.walking&&!p.anim){clip='heavy';u=p.phase}
   if(o?.plug?.state==='taut'){clip='tug';u=o.plug.progress*.68;a.rig.position.y=.021*sin(clock*47)}
   else if(o?.plug?.state==='released'&&o.plug.age<.187){clip='tug';u=.68+.32*o.plug.age/.187}
   else a.rig.position.y=0;
   a.rig.position.y+=p.y;
   const bracing=swing&&swing.piece===o;
   pose(a.B,bracing?'hold':clip,u);
   if(bracing)brace(a,p,o,swing,swingHeight,swingTilt);
   else if(o&&!p.air&&!p.anim){
    const lift=o.mate?max(.017,.82-o.height*.5+max(0,o.y-.578)+.022*sin(clock*9)):o.y+.022;
    brace(a,p,o,null,lift,0);
   }else if(rec.extension)openHands(rec,p,sim.players[1-i]);
   people[i].sweat.update(clock,a.rig,heavy?(bracing||p.walking||p.straining||o.plug?.state==='taut'?1:.44):0);
   if(!bracing&&o&&p.air){
    for(const s of ['L','R']){a.B['Arm_'+s].rotation.set(-.72,0,0);a.B['Forearm_'+s].rotation.set(-1.06,0,0)}
   }
   const slope=slopeAt(p.x,p.z);
   sh.position.set(p.x,p.y+.128,p.z);r.position.set(p.x,p.y+.134,p.z);
   for(const disc of [sh,r]){
    disc.rotation.set(-PI*.5,0,0);
    if(slope)disc.quaternion.premultiply(incline.setFromAxisAngle(inclineAxis,slope))
   }
   if(slow){
    slow.visible=showHazards&&p.slow>0;
    if(slow.visible){
     slow.position.set(p.x,p.y+.141,p.z);slow.rotation.z=-clock*4.6;
     slow.material.opacity=min(1,p.slow*6)*(.84+.13*sin(clock*11));
    }
   }
   label.position.set(p.x,p.y+2.56+max(0,a.B.Hips.position.y-.68),p.z);
   label.visible=actors.length>1&&!preview;r.visible=!preview;
   // Seen end-on, the front mover's name can cover the opposite grip or
   // the timing cue. Tuck it beside that mover until the ends separate.
   const partner=sim.players[1-i];
   const across=o?.large||o?.mate?o:p.hug||partner?.hug?partner:null;
   if(label.visible&&across){
    const dx=p.x-across.x,dz=p.z-across.z;
    const lateral=.983*dx-.184*dz,front=.184*dx+.983*dz;
    if(front>.39){
     const amount=min(1,max(0,(.94-Math.abs(lateral))/.41));
     if(!amount)label.userData.side=0;
     else{
      const side=label.userData.side||(label.userData.side=lateral<0?-1:1);
      const u=amount*amount*(3-2*amount);
      const shift=(1.06*side-lateral)*u;
      label.position.x+=.983*shift;label.position.z-=.184*shift;
      label.position.y-=.648*u;
     }
    }
   }else label.userData.side=0;
  }
  for(const [i,{m,scale,height,half,grips,icon,other,sh}] of objects.entries()){
   const o=renderPieces[i],hot=nearest.includes(o);
   if(o.shattered){m.visible=sh.visible=icon.visible=false;if(other)other.visible=false;continue}
   m.visible=true;sh.visible=!o.delivered&&!o.inBay;
   m.scale.setScalar(scale);
   const hand=o.owner&&(!o.large||actors.length===1||o.mate)?o.owner:null;
   const heightOff=hand?(.82-height*.5)+max(0,o.y-.578)+.022*sin(clock*9):o.y+.022;
   const start=hand?.anim?.id==='pickup'?Math.min(1,hand.anim.t*1.48):1;
   m.position.set(o.x,!hand&&(o.inBay||o.delivered||o.tip)?o.y:max(.017,heightOff*start+sim.ground(o.x,o.z)*(1-start)),o.z);
   if(o.id==='monitor'&&!o.delivered){
    if(!o.detached)m.position.y=.68;
    else if(o.lifting)m.position.y=max(.69,m.position.y);
   }
   const floor=sim.ground(o.x,o.z),slope=slopeAt(o.x,o.z);
   const lean=slope&&!hand&&!o.inBay&&!o.shot?slope*min(1,max(0,1-(o.y-floor)/.17)):0;
   orientCargo(o,m,half,floor,slope,lean);
   sh.scale.set(o.rx*2.5,o.rz*3,1);
   sh.rotation.set(-PI/2,o.rot||0,0,'YXZ');
   if(slope)sh.quaternion.premultiply(incline.setFromAxisAngle(inclineAxis,slope));
   if(swing?.piece===o){
    m.position.y=swingHeight;
    axis.set(swing.dz,0,-swing.dx);
    m.quaternion.premultiply(tilt.setFromAxisAngle(axis,swingTilt));
   }
   const active=!o.inert&&!o.delivered&&!o.inBay&&!preview&&!o.shot&&!sim.finished;
   if(active){
    m.updateMatrix();
    for(let gi=0;gi<grips.length;gi++){
     const marker=gi?other:icon;
     if(o.tip)marker.position.set(o.x,o.y+o.height+.105,o.z);
     else marker.position.copy(grips[gi]).applyMatrix4(m.matrix);
     // Grip anchors are stored in local -X / +X order, even for the bed.
     const side=gi?1:-1;
     const waiting=actors.length>1&&o.large&&o.owner&&!o.mate&&o.owner.gripSide!==side;
     marker.visible=!!(!o.owner||waiting);
     const wave=.5+.5*cos(clock*4.15+i*1.28+gi*.51),pulse=wave**4;
     const sz=gripScale*((hot||waiting?.339:.302)+.066*pulse);
     marker.scale.set(sz,sz,1);marker.material.opacity=.82+.18*wave;
     marker.material.rotation=.12*sin(clock*2+i);
    }
   }else{icon.visible=false;if(other)other.visible=false}
   sh.position.set(o.x,floor+.122,o.z);sh.material.opacity=hand?.25:.47;
  }
  if(sim.seq>lastSeq){
   lastSeq=sim.seq;age=0;
   const last=sim.pieces.filter(o=>o.delivered).sort((a,b)=>a.age-b.age)[0];
   spot=last||sim.truck;burst.count=sim.finished?50:22;
  }
  burst.visible=age<1.18;
  if(burst.visible){
   for(let i=0;i<burst.count;i++){
    const ang=i*2.42,spd=1+i*.043;
    dummy.position.set(spot.x+sin(ang)*age*spd,.88+(spot.y||0)+age*(3.1+(i%11)*.52)-6.73*age*age,spot.z+cos(ang)*age*spd);
    dummy.rotation.set(i+age*5,i-age*7,age*6);dummy.scale.setScalar(max(0,1-age*.67));dummy.updateMatrix();burst.setMatrixAt(i,dummy.matrix)
   }
   burst.instanceMatrix.needsUpdate=true
  }
  age+=dt;
 }
 function dispose(){
  ceramics.dispose();fountains.dispose();pet?.dispose();cords.dispose();furnishings.dispose();place.dispose();root.removeFromParent();
  for(const {a,sweat} of people){sweat.dispose();a.rig.removeFromParent();a.rig.scale.setScalar(1);a.rig.position.set(0,0,0);a.rig.rotation.set(0,0,0)}
  for(const o of owned){if(o.isInstancedMesh)o.dispose();if(!o.isSprite)o.geometry.dispose();o.material.map?.dispose();o.material.dispose()}
 }
 function swap(newActors){
  for(const {a} of people){a.rig.removeFromParent();a.rig.scale.setScalar(1);a.rig.position.set(0,0,0)}
  people.forEach((rec,i)=>{const a=newActors[i];rec.a=a;a.rig.visible=true;a.rig.scale.setScalar(.89);root.add(a.rig)})
  draw(0,[])
 }
 draw(0,[]);return {draw,sim,dispose,swap}
}
