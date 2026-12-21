// The pets share the crew's one-mesh rigging pipeline. The simulation owns
// translation and yaw of root, the animator owns only the skeleton below it.
import * as T from 'three';
import {kit} from './extra-decor.mjs';
import {flatten,material} from './rig.mjs';

const {PI,sin,cos,max,min}=Math,both=[-1,1];

export function makePet(kind){
  const dog=kind==='dog',root=new T.Group(),bones=[],feet=[],ears=[];
  root.name=dog?'Biscuit':'Pepper';
  function bone(parent,name,x,y,z){
    const joint=new T.Bone();joint.name=name;
    joint.position.set(x,y,z);parent.add(joint);bones.push(joint);
    return joint;
  }
  const body=bone(root,'Back',0,.392,-.04),b=kit(body);
  const neck=bone(body,'Neck',0,.107,.249),n=kit(neck);
  const tail=bone(body,'Tail',0,.037,-.318),t=kit(tail);
  const fur=dog?0xeb873a:0x6982a9,tip=dog?0x7b3a29:0x33436d,
    chest=0xfff2d5,pink=0xff8698,ink=0x201f33,tag=dog?0x18bdbe:0xff534c;
  b.rb(fur,0,0,0,.447,.409,.682,.174);
  b.o(chest,0,-.029,.227,.209,.192,.171);
  b.o(chest,0,-.137,.007,.169,.078,.259);
  if(dog)b.o(tip,-.053,.129,-.087,.168,.108,.152);
  else for(let j=-1;j<=1;j++)b.o(tip,0,.119,-.066+.124*j,.192,.092,.035);
  b.cyl(tag,0,.056,.222,.227,.085,-.257);
  b.o(0xffcc3b,0,.01,.439,.065,.066,.03);
  b.o(chest,.017,.037,.46,.022,.022,.008);
  if(!dog)b.b(ink,0,-.01,.465,.035,.012,.009);

  n.rb(fur,0,.122,.046,dog?.564:.608,.438,.454,.176);
  n.o(chest,0,.021,.053,.261,.137,.221);
  if(dog){
    n.o(chest,0,.173,.217,.077,.167,.065);
    n.o(0xb7562f,.143,.137,.212,.12,.124,.073);
    n.o(ink,0,-.014,.273,.09,.067,.049);
    const tongue=bone(neck,'Tongue',0,-.026,.315);
    kit(tongue).o(0xff6087,0,-.044,.004,.051,.069,.028);
  }else{
    for(let i=-1;i<=1;i++)n.o(tip,i*.079,.283,.135,.029,.062,.119,0,-i*.255);
    n.o(chest,0,.103,.232,.055,.064,.053);
    n.o(ink,0,.009,.287,.044,.032,.025);
  }
  const eyes=bone(neck,'Eyes',0,.133,0),e=kit(eyes);
  for(const s of both){
    const ear=bone(neck,'Ear'+s,s*(dog?.208:.19),.258,.004),a=kit(ear);
    ears.push({ear,s});
    if(dog){
      a.o(tip,s*.062,-.117,.018,.095,.203,.108,0,.329*s);
      a.o(0x9a5034,s*.041,.005,.006,.093,.086,.121);
      n.o(chest,s*.136,.229,.235,.046,.018,.036,0,s*.15);
    }else{
      // Tapered ears, tipped slightly outwards with a rose-coloured inset.
      a.mesh(new T.ConeGeometry(1,1,6),tip,0,.058,0,.123,.314,.124,0,-s*.361);
      a.mesh(new T.ConeGeometry(1,1,6),pink,.008*s,.071,.048,.079,.197,.08,0,-s*.361);
      for(const j of both)n.o(tip,s*.26,.081+j*.046,.162,.042,.016,.058,s*.358);
      for(const j of both)n.rod(0x30344e,[s*.162,.032+j*.013,.26],[s*.35,.034+j*.044,.24],.007);
    }
    n.o(chest,s*.057,.044,.267,.095,.074,.067);
    n.o(0xf79c86,s*.183,.051,.244,.044,.028,.018,s*.496);
    if(!dog)e.o(0x71d7bd,s*.13,0,.265,.063,.069,.029);
    e.o(ink,s*.13,0,.28,.049,.06,.027);
    e.o(0xffffff,s*.13+.013,.018,.301,.016,.019,.01);
    for(const f of both){
      const leg=bone(body,'Paw'+s+'_'+f,s*.134,-.095,f*.203),l=kit(leg);
      l.o(fur,0,-.07,0,.09,.15,.103);
      l.o(chest,0,-.214,.018,.088,.084,.112);
      l.o(0xde9d85,0,-.264,.027,.055,.029,.063);
      feet.push({leg,s,f});
    }
  }
  n.o(dog?ink:0xdb687b,0,.095,.328,.054,.04,.034);
  n.o(dog?0x706768:0xffb6b4,.011,.111,.352,.016,.009,.009);
  if(dog){
    t.rod(fur,[0,0,0],[0,.152,-.219],.069);
    t.o(fur,0,.146,-.209,.075,.114,.076,0,0,-.758);
    t.o(chest,0,.212,-.262,.07,.098,.073,0,0,-.756);
  }else{
    t.rod(fur,[0,0,0],[0,.12,-.153],.057);
    t.o(fur,0,.118,-.153,.058,.058,.058);
    for(let i=0;i<4;i++)t.cyl(i%2?tip:fur,0,.158+.08*i,-.153,.057,.081);
    t.o(tip,0,.434,-.153,.057,.058,.057);
    t.rod(tip,[0,.434,-.153],[0,.498,-.08],.057);
    t.o(chest,0,.498,-.08,.061,.068,.059);
  }

  const geo=flatten(root,bones),mat=material(),skin=new T.SkinnedMesh(geo,mat);
  for(const joint of bones)for(const child of joint.children.slice())if(!child.isBone)joint.remove(child);
  const skeleton=new T.Skeleton(bones);
  root.add(skin);skin.bind(skeleton);skin.castShadow=skin.receiveShadow=true;skin.frustumCulled=false;
  if(dog)body.scale.x=.942;
  let last=null,phase=0,speed=0,rest=0;
  const tongue=dog?bones.find(b=>b.name==='Tongue'):null;
  function update(clock,running=false,resting=false,mode='idle',stage=0){
    const dt=last==null?.12:max(0,min(.18,clock-last));last=clock;
    rest+=((resting?1:0)-rest)*(1-Math.exp(-dt*10));
    speed+=((!resting&&running?1:0)-speed)*(1-Math.exp(-dt*15));
    phase+=dt*(dog?20.7:23.2);
    const hop=Math.abs(sin(phase)),idle=sin(clock*3.8),breath=.009*idle*(1-speed);
    body.position.y=.392+hop*.057*speed+breath-rest*.174;
    body.rotation.x=-.04*speed*cos(phase*2)+.036*rest;
    body.rotation.z=.057*sin(phase)*speed;
    neck.position.y=.107+breath+.012*cos(phase*2)*speed-.058*rest;
    neck.rotation.x=-.153+.078*cos(phase*2)*speed+.233*rest;
    neck.rotation.z=.09*sin(clock*2.42)*(1-speed)+rest*.19;
    neck.rotation.y=.113*sin(clock*2.31)*(1-speed);
    if(mode==='warn'){neck.rotation.z+=.185;body.position.y+=.017*sin(clock*23)}
    if(mode==='bite'){
      const reach=sin(Math.PI*(1-min(1,stage/.25)));
      body.position.y+=.108*reach;body.rotation.x+=.24*reach;neck.rotation.x-=.34*reach
    }
    eyes.scale.y=max(.09,1-rest*.9-12*max(0,sin(clock*2.137)-.924));
    if(tongue)tongue.rotation.x=-(.43+speed*(.44+.345*hop)+idle*.103);
    tail.rotation.y=(dog?.898:.646)*(1-rest*.69)*sin(clock*(dog?12.6:5.24));
    tail.rotation.x=dog?.18*idle-.473*rest:.156*idle-.941*rest;
    tail.rotation.z=.359*sin(clock*4.66);
    for(const {leg,s,f} of feet){
      const stride=phase+((s===f)?0:PI);
      const lift=max(0,sin(stride));
      leg.rotation.x=cos(stride)*.798*speed-f*1.266*rest;
      leg.position.y=-.095+lift*.081*speed-.008*rest;
      leg.position.z=.203*f+.023*speed*cos(stride);
    }
    for(const {ear,s} of ears){
      ear.rotation.z=s*speed*(dog?.317*hop:.088*cos(phase));
      ear.rotation.x=dog?.339*speed*(1+cos(phase*2)):.083*idle;
    }
  }
  function dispose(){root.removeFromParent();skeleton.dispose();geo.dispose();mat.dispose()}
  return {root,update,dispose};
}
