// 骨つきモデル（tools/*.py で彫った .bin）を読みこむ
import * as T from './three.js';
export async function loadBin(url){
  const b=await (await fetch(url)).arrayBuffer(),n=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)));
  const TY={i2:Int16Array,i1:Int8Array,u1:Uint8Array,u2:Uint16Array,u4:Uint32Array,f4:Float32Array},at=(k,norm)=>{const[o,s,t,c]=h.a[k];return new T.BufferAttribute(new TY[t](b,4+n+o,s),c,norm)};
  const g=new T.BufferGeometry(),p=h.a.p,src=new Int16Array(b,4+n+p[0],p[1]),f=new Float32Array(p[1]);for(let i=0;i<f.length;i++)f[i]=src[i]*h.q;
  g.setAttribute('position',new T.BufferAttribute(f,3));g.setAttribute('normal',at('n',true));g.setAttribute('color',at('c',true));g.setAttribute('rm',at('m',true));
  g.setAttribute('skinIndex',at('bi',false));g.setAttribute('skinWeight',at('bw',true));g.setIndex(at('i',false));if(h.a.uv)g.setAttribute('uv',at('uv',false));
  h.geo=g;return h}
// 絵（色・でこぼこ・つや）を読みこむ
export async function loadMaps(base,q){
  const L=new T.TextureLoader(),[map,normalMap,orm]=await Promise.all(['color','normal','orm'].map(k=>L.loadAsync(`${base}-${k}.jpg?v=${q}`)));
  for(const t of[map,normalMap,orm]){t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4}map.colorSpace=T.SRGBColorSpace;return{map,normalMap,roughnessMap:orm,metalnessMap:orm}}
// 体の材質。1まいで布・肌・くつ・サングラスをかねる（rm = あらさ, 金属, かげ, 光る）
export const rimU={uRim:{value:new T.Color(.35,.75,.9)},uRimP:{value:3.2}};
export function bodyMat(o={}){
  const m=new T.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:1,...o.std}),U=m.userData.u={uEmi:{value:new T.Color(o.emi||0)},uEmiK:{value:1},uFlash:{value:0},uDis:{value:0},uRimK:{value:o.rim??.6},uSpecMax:{value:o.spec??99}};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,rimU);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 rm;attribute vec4 color;varying vec4 vRm;varying vec3 vCol;varying vec3 vRest;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRm=rm;vCol=color.rgb*color.rgb;vRest=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vRm;varying vec3 vCol;varying vec3 vRest;uniform vec3 uEmi,uRim;uniform float uEmiK,uFlash,uDis,uRimK,uRimP,uSpecMax;float h3(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}')
      .replace('#include <map_fragment>','float dis=0.;if(uDis>0.){dis=n3(vRest*16.)*.7+n3(vRest*47.)*.3-uDis*1.15;if(dis<0.)discard;}\n#include <map_fragment>\ndiffuseColor.rgb*=vCol;')
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor*=vRm.x;').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=vRm.y;')
      .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nif(!(dot(normal,normal)>.5))normal=normalize(vViewPosition);').replace('#include <aomap_fragment>','float aoK=vRm.z;reflectedLight.indirectDiffuse*=aoK;reflectedLight.indirectSpecular*=aoK*aoK;reflectedLight.directDiffuse*=mix(1.,aoK,.6);reflectedLight.directSpecular*=aoK;reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(uSpecMax));')
      .replace('#include <emissivemap_fragment>',`float fr=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),uRimP);vec3 nw=inverseTransformDirection(normal,viewMatrix);
        totalEmissiveRadiance+=uRim*fr*uRimK*(gl_FrontFacing?1.:.3)*(.25+.75*smoothstep(-.5,.7,nw.y))*smoothstep(.15,.9,vRm.z)+uEmi*uEmiK*vRm.w+vec3(1.,.93,.88)*uFlash;if(uDis>0.)totalEmissiveRadiance+=uEmi*6.*smoothstep(.13,.0,dis);`)};
  return m}
export function makeRig(h,mat){
  const bones=h.bones.map(n=>{const b=new T.Bone();b.name=n;return b}),J={},R=h.rest.map(r=>new T.Vector3(...r)),root=new T.Group();
  bones.forEach((b,i)=>{J[b.name]=b;const p=h.par[i];b.position.copy(R[i]);if(p>=0){b.position.sub(R[p]);bones[p].add(b)}else root.add(b);b.userData.r0=b.position.clone()});
  root.updateMatrixWorld(true);const mesh=new T.SkinnedMesh(h.geo,mat);mesh.frustumCulled=false;root.add(mesh);mesh.bind(new T.Skeleton(bones),new T.Matrix4());
  mesh.userData.foe=true;const rest={};h.bones.forEach((n,i)=>rest[n]=R[i]);return{root,J,mesh,rest,mat,bones}}
