// Half-extents rx,rz belong to the object. hx,hz bound its projection on
// the world axes. Positive yaw follows THREE's Y convention in the XZ plane.
const {abs,cos,sin,min}=Math;
const eps=.00001;
export function orient(o,rot){
 const c=cos(rot),s=sin(rot);
 o.rot=rot;o.cx=c;o.sx=s;
 o.hx=abs(c)*o.rx+abs(s)*o.rz;
 o.hz=abs(s)*o.rx+abs(c)*o.rz;
 return o
}
function separates(a,b,dx,dz){
 const c=a.cx,s=a.sx,x=abs(c*dx-s*dz),z=abs(s*dx+c*dz);
 if(!b.rot)return x>=a.rx+abs(c)*b.hx+abs(s)*b.hz-eps||z>=a.rz+abs(s)*b.hx+abs(c)*b.hz-eps;
 const co=abs(c*b.cx+s*b.sx),si=abs(c*b.sx-s*b.cx);
 return x>=a.rx+co*b.rx+si*b.rz-eps||z>=a.rz+si*b.rx+co*b.rz-eps
}
export function overlaps(a,b,x=a.x,z=a.z){
 const dx=x-b.x,dz=z-b.z;
 if(abs(dx)>=a.hx+b.hx-eps||abs(dz)>=a.hz+b.hz-eps)return false;
 if(a.rot&&separates(a,b,dx,dz))return false;
 if(b.rot&&separates(b,a,dx,dz))return false;
 return true
}
// Distance along a ray at which a square mover just clears the rotated load.
export function radius(o,p,x,z){
 const c=o.cx,s=o.sx;
 return min((o.hx+p.hx)/Math.max(.000001,abs(x)),(o.hz+p.hz)/Math.max(.000001,abs(z)),
  (o.rx+abs(c)*p.hx+abs(s)*p.hz)/Math.max(.000001,abs(x*c-z*s)),
  (o.rz+abs(s)*p.hx+abs(c)*p.hz)/Math.max(.000001,abs(x*s+z*c)))
}
// Contact on a single substep. Conservative AABB contact would make a
// diagonal chair jump backwards when its corner brushes another load.
export function contact(a,b,k,pos){
 if(!a.rot&&!b.rot)return b[k]-Math.sign(b[k]-a[k]||pos-a[k])*(a['h'+k]+b['h'+k]);
 let free=a[k],hit=pos;
 for(let i=0;i<13;i++){
  const mid=(hit+free)/2;
  if(overlaps(a,b,k==='x'?mid:a.x,k==='z'?mid:a.z))hit=mid;else free=mid
 }
 return free
}

