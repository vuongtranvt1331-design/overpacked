// The map bundle is local-file compatible, including on GitHub Pages.
// Do not keep a factory, house geometry or a hidden renderer between visits.
let loading;
export function street(){
 if(loading)return loading;
 loading=new Promise((resolve,reject)=>{
  const el=document.createElement('script');
  const clear=()=>{el.remove();delete globalThis.overpackedDistrict;loading=null};
  globalThis.overpackedDistrict=factory=>{clear();resolve(factory)};
  el.src='./assets/district.js?v=11';
  el.onerror=()=>{clear();reject(Error('Không tải được khu phố 3D'))};
  document.head.append(el)
 });
 return loading
}
