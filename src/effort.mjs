import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// A tapered water bead with baked colour bands and three glints around the
// curved edge, so the shine reads from either side of the isometric camera.
function bead(){
  const profile=[[0,-.17],[.025,-.106],[.065,-.054],[.088,.004],
    [.09,.044],[.075,.083],[.042,.111],[0,.123]];
  const colors=[0x0756be,0x0875ee,0x088aff,0x10baff,0x39d5ff,0x76edff,0xc5ffff,0xf0ffff];
  const surface=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),16);
  const c=new T.Color(),rgb=[];
  for(let i=0;i<surface.attributes.position.count;i++){
    c.setHex(colors[i%profile.length]);rgb.push(c.r,c.g,c.b);
  }
  surface.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  const parts=[surface];
  for(let i=0;i<3;i++){
    const glint=new T.SphereGeometry(1,8,5).scale(.018,.028,.009)
      .rotateX(-.32).translate(0,.042,.088).rotateY(i*2*Math.PI/3);
    const n=glint.attributes.position.count;
    glint.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(n*3).fill(1),3));
    parts.push(glint);
  }
  const shape=mergeGeometries(parts);
  for(const g of parts)g.dispose();
  return shape;
}

export function makeEffort(scene){
  const root=new T.Group(),shape=bead(),up=new T.Vector3(0,1,0);
  root.name='Effort';root.matrixAutoUpdate=false;root.visible=false;scene.add(root);
  const body=new T.InstancedMesh(shape,new T.MeshBasicMaterial({vertexColors:true}),6);
  const outline=new T.InstancedMesh(shape,new T.MeshBasicMaterial({color:0x075398,side:T.BackSide}),6);
  for(const m of [body,outline]){
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;root.add(m);
  }
  const scratch=new T.Object3D(),inv=new T.Matrix4(),origin=new T.Vector3(),v=new T.Vector3();
  let actor=null,head=null,phase=0,prev=-1;
  function update(t,rig,intensity=0){
    if(!rig||!(intensity>0)||!Number.isFinite(t)){
      root.visible=false;prev=-1;return;
    }
    if(actor!==rig){actor=rig;head=rig.getObjectByName('Head');prev=-1}
    root.visible=true;
    const effort=Math.min(1,intensity);
    if(prev<0||t<prev)phase=.136;
    else phase=(phase+(t-prev)*(.77+1.196*effort))%1;
    prev=t;
    // Cancel the scene transform once. Preserve the complete live rig chain,
    // including scaled preview parents, root translation and character yaw.
    (head||rig).updateWorldMatrix(true,false);scene.updateWorldMatrix(true,false);
    root.matrix.copy(scene.matrixWorld).invert().multiply(rig.matrixWorld);
    root.matrixWorldNeedsUpdate=true;
    if(head){
      inv.copy(rig.matrixWorld).invert().multiply(head.matrixWorld);
      origin.set(0,.548,.082).applyMatrix4(inv);
    }else origin.set(0,1.88,0);
    let count=0;
    for(const side of [-1,1])for(let row=0;row<3;row++){
      const q=(phase+row/3+(side>0?.184:0))%1;
      const life=.695+.122*effort;
      if(q>=life)continue;
      const u=q/life,arc=.332+.19*effort+row*.087,range=.487+.325*effort+row*.103;
      const rear=.401+.23*effort-row*.26;
      const envelope=Math.min(1,u*7.8,(1-u)*4.35);
      const scale=envelope*(.515+.66*effort)*(row===1?1:row===0?.832:.645);
      scratch.position.set(origin.x+side*(.529+u*range),
        origin.y+.036+4*arc*u*(1-u)-.298*u,origin.z+.15-u*rear);
      v.set(side*range,4*arc*(1-2*u)-.298,-rear).normalize();
      scratch.quaternion.setFromUnitVectors(up,v);
      scratch.scale.set(scale,scale*(1.14+.2*Math.abs(2*u-1)),scale);
      scratch.updateMatrix();body.setMatrixAt(count,scratch.matrix);
      scratch.scale.multiplyScalar(1.108);scratch.updateMatrix();
      outline.setMatrixAt(count++,scratch.matrix);
    }
    body.count=outline.count=count;
    body.instanceMatrix.needsUpdate=outline.instanceMatrix.needsUpdate=true;
  }
  function dispose(){
    root.removeFromParent();actor=head=null;
    for(const mesh of [body,outline]){mesh.dispose();mesh.material.dispose()}
    shape.dispose();root.clear();
  }
  return {update,dispose};
}
