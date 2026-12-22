import * as T from 'three';
const rows=[
 ['idle','Đứng chờ',2.8,0],['walk','Đi bộ',1,0,'step',.25],['run','Chạy',.68,0,'step',.23],
 ['back','Đi lùi',1.14,0,'step',.26],['sidestep','Bước ngang',1.24,0,'step',.24],['turn','Quay người',1.45,0],['jump','Bật nhảy',1.14,0,'jump',.18],['land','Tiếp đất',.93,0,'land',.30],['crouch','Ngồi thấp',1.48,0],['fall','Trượt ngã',1.68,0,'fall',.38],['getup','Đứng dậy',1.57,0,'step',.69],
 ['pickup','Nhặt thùng',1.63,1,'pickup',.42],['hold','Ôm thùng',2.2,1],['carry','Bê hàng',1.1,1,'step',.23],['drop','Đặt xuống',1.52,1,'drop',.61],
 ['throw','Ném đồ',1.42,1,'throw',.46],['catch','Bắt đồ',1.52,1,'catch',.42],['push','Đẩy hàng',1.25,1,'slide',.2],['pull','Kéo lùi',1.42,1,'slide',.2],['team','Khiêng đôi',1.33,1,'step',.26],['toss','Ném đôi',2.1,1,'throw',.64],['lever','Gạt cần',1.51,1,'switch',.48],
 ['slap','Vả tay',.84,2,'slap',.42],['stun','Choáng',1.65,2],
 ['wave','Vẫy chào',1.95,3,'wave',.2],['point','Chỉ hướng',1.74,3],['help','Gọi đồng đội',1.85,3,'wave',.32],['win','Ăn mừng',1.54,3,'success',.28],['sad','Tiếc nuối',2.22,3],['laugh','Cười',1.82,3],['dance','Nhún nhảy',2,3,'success',.14],
 ['heavy','Chạy gồng mình',.62,1,'step',.24],['tug','Giật dây điện',.59,1,'slide',.39]
];
export const categories=['Di chuyển','Chuyển đồ','Tương tác','Cử chỉ'];
export const moves=rows.map(([id,name,seconds,group,sound,trigger])=>({id,name,seconds,group,sound,trigger}));
export const actions=Object.fromEntries(moves.map(m=>[m.id,m]));
const {sin,cos,PI,max,min,acos,atan2,hypot}=Math,TAU=PI*2;
export const sat=x=>min(1,max(0,x));
export function ease(a,b,x){const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
export function pose(B,id,u){
 u=sat(u);
 const s=sin(u*TAU),c=cos(u*TAU),b=sin(2*TAU*u),p=sin(PI*u)**2;
 const E=(a,d)=>ease(a,d,u),P=(a,b,c,d)=>E(a,b)*(1-E(c,d));
 const A=[[-.06,.14,-.21,0],[-.06,.14,-.21,0]],L=[null,null],D=[0,0];
 let hip=.679+.009*s,tx=0,tz=0,rx=0,ry=0,rz=0,lean=.032,twist=.025*s,tilt=0,look=-.16+.033*s,gaze=.088*s,roll=.023*c,step=0,high=0,side=0,phase=u*TAU,base=0;
 const gait=(length=.236,height=.098,back=false)=>{
  step=length;high=height;phase=(back?-1:1)*TAU*u;hip=.634+.037*s*s;
  tx=.047*c;twist=.173*sin(phase);tilt=-.047*c;lean=.133;look=-.23;
  for(let j=0;j<2;j++){const d=j?1:-1;A[j]=[.56*d*sin(phase),.16,-.31-.13*cos(phase)*d,.05]}
 };
 function grip(k=1,a=-.72,e=-1.06,f=.03,y=-.02){
  for(let j=0;j<2;j++){const t=A[j];t[0]+=(a-t[0])*k;t[1]+=(f-t[1])*k;t[2]+=(e-t[2])*k;t[3]+=(y-t[3])*k}
 }
 // Planar two-link arm solver. Y/Z are the desired wrist position in actor space.
 const reach=(y,z)=>{
   const dy=hip+.2+.296*cos(lean)-y,dz=z-.296*sin(lean),a=.31,b=.285;
   const bend=acos(min(1,max(-1,(dy*dy+dz*dz-a*a-b*b)/(2*a*b))));
   return [-lean-atan2(dz,dy)+atan2(b*sin(bend),a+b*cos(bend)),-bend];
 };
 switch(id){
 case 'walk':gait();break;
 case 'run':
  gait(.345,.215);hip=.59+.102*s*s;lean=.305;look=-.345;tz=.02*b;
  for(let j=0;j<2;j++)A[j]=[.23+.87*(j?1:-1)*s,.19,-1.08,.06];break;
 case 'back':gait(.205,.089,true);lean=-.09;look=.01;gaze=-.67+.086*s;break;
 case 'sidestep':gait(.03,.083);side=.118;tx=.16*s;grip(1,-.065,-.48,.68);break;
 case 'turn':gait(.1,.073);ry=TAU*E(.06,.94);gaze+=.56*p;twist+=.24*p;break;
 case 'vault':{
   // Crouch, lead with both hands, tuck the knees over the sill and land.
   const fly=P(.08,.32,.64,.92),tuck=P(.10,.38,.68,.90),squash=P(0,.09,.10,.24)+P(.76,.90,.91,1);
   hip=.679+.52*fly-.20*squash;rx=.85*fly;lean=.24*fly+.42*squash;look=-.66*fly-.17;
   grip(fly,-2.68,-.26,-.21);
   for(let j=0;j<2;j++)L[j]=[-1.08*squash-(j?.81:.46)*tuck,2.05*squash+(j?1.59:1.76)*tuck,-.94*squash-.37*tuck,.08*fly];
   break}
 case 'jump':case 'land':case 'win':{
   const win=id==='win',land=id==='land',v=land?sat(.52+u*1.6):sat((u-.19)/.566),air=4*v*(1-v),squash=land?P(.19,.35,.40,.86):P(0,.135,.15,.29)+P(.685,.79,.815,.99);
   hip=.677-(win?.143:.216)*squash+air*(win?.534:.884);
   base=air*.125;lean=.43*squash-.115*air;look=-.11-.22*squash-.16*air;
   grip(squash,.615,-.32,.36);grip(air,-.26,-.38,win?2.53:1.26);
   if(win){grip(P(0,.24,.82,.99),-.175,-.31,2.62+.236*b);rz=.125*air;roll=.13*s}
   for(let j=0;j<2;j++)L[j]=[-1.02*squash-(j?.96:.39)*air,2.07*squash+(j?1.33:1.16)*air,-.98*squash-.32*air,.08*air];
   break}
 case 'crouch':hip-=.289*p;lean+=.62*p;look-=.42*p;grip(p,-.96,-.48,.266);break;
 case 'fall':case 'getup':{
   const k=id==='fall'?E(.139,.47):1-E(.14,.87);
   const q=id==='fall'?P(.03,.24,.29,.53):P(.15,.42,.55,.92);
   hip=.68-.42*k+.132*q;rx=-1.21*k;lean=.24*k+.56*q;look=-.095+.46*k;tz=-.34*k+.16*q;
   grip(k,-.37,-.37,1.21);grip(q,-1.4,-.1,.34);
   for(let j=0;j<2;j++)L[j]=[-.28*k-(j?.73:.35)*q,.39*k+.81*q,-.27*q,.15*k];
   break}
 case 'pickup':case 'drop':{
   const t=id==='drop'?1-u:u,r=ease(.03,.37,t)*(1-ease(.455,.89,t)),lift=ease(.41,.862,t);
   hip=.672-.302*r;lean=.057+.45*r;look=-.16+.12*r;twist=0;
   const [angle,bend]=reach(.376+.59*lift,.537-.049*lift);
   grip(ease(.005,.308,t),angle,bend,.052,.013);
   grip(ease(.745,.989,t));break}
 case 'hold':grip();lean=-.047;break;
 case 'carry':case 'team':
   gait(id==='team'?.162:.201,.093);twist*=.21;lean=-.052;look=-.085;grip(1,id==='team'?-.638:-.72,id==='team'?-.9:-1.06);break;
 case 'heavy':{
   // Two quick, short steps. Weight passes over the planted foot, elbows
   // counter-roll and a late head bob follows the bounce of the load.
   gait(.169,.143);side=.047;
   const rise=c*c, tremor=.011*sin(6*TAU*u);
   hip=.554+.065*rise-.012*b;tx=-.085*c;tz=.014*b;
   lean=-.246-.048*b-.021*rise;tilt=.127*c;twist=.072*s;
   look=.111+.053*cos(2*TAU*u-.69)+tremor;gaze=-.069*s;roll=-.082*cos(TAU*u-.32);
   for(let j=0;j<2;j++){
     const d=j?1:-1;
     const [a,e]=reach(.847+.057*rise-.337*d*tilt+tremor,.435-.023*b+.324*d*twist);
     A[j]=[a,.042,e,-.012];
   }
   break}
 case 'tug':{
   // Lean in, brace, stretch the lead, then bounce back as it comes free.
   const dip=P(0,.182,.211,.478),pull=P(.188,.468,.527,.698),
     release=P(.512,.636,.666,.863),catchStep=P(.704,.821,.874,1),
     shake=pull*sin(9*PI*u);
   hip=.633-.147*dip-.079*pull+.037*release-.099*catchStep;
   tx=.044*dip-.048*pull+.031*shake+.063*release;
   tz=.049*dip-.054*pull-.127*release+.021*catchStep;
   lean=-.085+.416*dip-.245*pull-.352*release+.148*catchStep+.039*shake;
   twist=.059*dip-.08*pull+.073*shake;tilt=-.038*dip+.044*pull+.047*shake;
   look=.015-.253*dip+.128*pull-.06*release-.106*catchStep;
   roll=-.055*shake+.113*release;gaze=-.067*pull;
   const [a,e]=reach(.832-.038*dip+.029*pull+.144*release-.047*catchStep,
     .431-tz-.254*release+.014*shake);
   grip(1,a,e,.054+.067*release,-.011);
   side=.105+.05*pull;step=.134*release;phase=PI*.5;
   break}
 case 'toss':{
   const wind=P(.25,.46,.5,.64),up=P(.5,.65,.69,.94);
   hip=.655-.137*wind;lean=.074+.16*wind;look=-.129-.14*wind;twist=0;
   const [a,e]=reach(.887-.107*wind+.398*up,.408+.032*up);
   grip(1-E(.707,1),a,e,.024,.03);
   tx=.135*sin(3*PI*u)*P(0,.17,.42,.59)-.193*up;tilt=.127*up;
   break}
 case 'throw':{
  const t=.46;
  const load=P(0,t-.175,t-.135,t),out=P(t-.145,t,t+.054,t+.39);
  hip=.666-.169*load+.013*out;lean=.46*load+.21*out-.051;look=-.1-.19*load-.19*out;
  grip(1-E(t+.035,1),-.706-.08*load-1.08*out,-1.15+.44*load+.972*out,.045);tz=.133*out-.086*load;break}
 case 'catch':{
   const a=P(.01,.25,.42,.61),absorb=P(.383,.526,.54,.88);
   hip-=.126*absorb;lean=.19*a-.26*absorb;look-=.23*a;
   grip(a,-1.39,-.38,.055);grip(E(.415,.584),-.72,-1.06-.31*absorb);break}
 case 'push':case 'pull':{
  const pull=id==='pull';gait(.17,.08,pull);twist=0;lean=pull?-.173:.421;look=-lean*.66;
  const [a,e]=reach(.816,pull?.439:.613);grip(1,a,e,.043);break}
 case 'lever':{
   const k=P(.018,.245,.706,.938),v=E(.294,.604),a=.695*v;
   hip-=.13*k;twist=0;lean+=(.21+.313*v)*k;
   const [pitch,bend]=reach(.22+.545*cos(a)+.18*sin(a),.51+.545*sin(a)-.18*cos(a));
   A[1]=[pitch*k,.14*(1-k),-.21*(1-k)+bend*k,.004];look+=.09*k;break}
 case 'slap':{
   const k=P(.01,.202,.468,.84),v=P(.19,.425,.487,.815);
   twist=.512*k-.97*v;gaze=-.56*twist;A[1]=[-1.52*k,.234+1.02*k-1.29*v,-.18-.13*v,1.38*k-2.0*v];lean=.22*v;tz=.105*v;break}
 case 'stun':gaze=.299*c;roll=.344*s;lean=.231;tilt=.19*c;tx=.082*s;hip-=.084+.043*b;grip(1,-.212,-.25,.52+.125*c);break;
 case 'wave':{const k=P(0,.207,.747,.976);A[1]=[-.30*k,.136+k*(2.06+.35*sin(6*PI*u)),-.22-.48*k,.48*k];tilt=.13*k;roll=-.13*k;break}
 case 'point':{const k=P(0,.249,.702,.96);A[1]=[-1.57*k,.158,-.21+.16*k,.92*k];twist=.3*k;gaze=.48*k;break}
 case 'help':{const k=P(0,.205,.76,1);grip(k,-.33,-.62,2.11+.363*sin(u*TAU*4));tilt=.126*b;look-=.26*k;break}
 case 'sad':lean+=.24*p;look+=.31*p;roll=.11*p;hip-=.091*p;grip(p,.16,-.15,.095);break;
 case 'laugh':lean=-.175*p+.125*sin(10*PI*u)*p;look-=.184*p;hip+=.024*sin(10*PI*u)*p;grip(p,-.37,-1.37,.18,-.74);break;
 case 'dance':hip=.579+.091*b*b;tx=.127*s;tilt=.172*s;twist=.28*c;roll=-.15*c;A[0]=[-.45-1.05*s,1.46-.78*s,-.72,.39];A[1]=[-.45+1.05*s,1.46+.78*s,-.72,.39];break;
 }
 B.Hips.position.set(tx,hip,tz);B.Hips.rotation.set(rx,ry,rz,'YXZ');
 B.Chest.rotation.set(lean,twist,tilt,'YXZ');B.Head.rotation.set(look,gaze,roll,'YXZ');B.Tail.rotation.set(.09*s,.342*s,.061*c);
 for(let j=0;j<2;j++){
  const d=j?1:-1,tag=j?'L':'R',a=A[j];
  B['Arm_'+tag].rotation.set(a[0],a[3]*d,a[1]*d,'YXZ');B['Forearm_'+tag].rotation.set(a[2],0,0);
  B['Hand_'+tag].rotation.set(-.069,0,0);
  if(!L[j]){
   const ang=phase+(j?0:PI),h=high*max(0,cos(ang))**1.55,dist=step*sin(ang),dy=max(.095,hip+.01-.144-h-base);
   const len=min(.55599,hypot(dy,dist)),k=acos(min(1,max(-1,(len*len-.282**2-.274**2)/(2*.282*.274))));
   const th=-atan2(dist,dy)-atan2(.274*sin(k),.282+.274*cos(k));
   L[j]=[th,k,-th-k+.116*max(0,-sin(ang))*(high>0?1:0),side?side*(1+.88*sin(ang)):0];
  }
  const [th,k,f,z]=L[j];B['Thigh_'+tag].rotation.set(th,0,z*d);B['Shin_'+tag].rotation.set(k,0,0);B['Foot_'+tag].rotation.set(f,d*.085,0);
 }
}
export function clipsFor(model){
 const {B,bones}=model,rest=bones.map(b=>[b.position.clone(),b.quaternion.clone()]);
 const clips=moves.map(({id,seconds})=>{
   const count=Math.ceil(seconds*24),t=[],q=bones.map(()=>[]),pos=[];
   for(let i=0;i<=count;i++){
    pose(B,id,i/count);t.push(i/count*seconds);pos.push(...B.Hips.position.toArray());
    bones.forEach((b,k)=>{let v=b.quaternion.toArray(),a=q[k];
     if(i&&v.reduce((r,x,h)=>r+x*a[a.length-4+h],0)<0)v=v.map(x=>-x);a.push(...v)});
   }
   const tracks=[new T.VectorKeyframeTrack('Hips.position',t,pos)];
   bones.forEach((b,k)=>tracks.push(new T.QuaternionKeyframeTrack(b.name+'.quaternion',t,q[k])));
   return new T.AnimationClip(id,seconds,tracks).optimize();
 });
 bones.forEach((b,i)=>{b.position.copy(rest[i][0]);b.quaternion.copy(rest[i][1])});return clips;
}
