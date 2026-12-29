// 仕上げ：にじむ光、色しらべ、「時間がとまる」ときは 赤（あぶない）と 緑（敵の目）だけ残して 白黒に
import * as T from './three.js';
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export function makePost(R,Q){
  const mk=(s=0)=>new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:s,depthBuffer:!!s||true});const A=mk(Q.msaa),B=[mk(),mk(),mk(),mk()];
  const cam=new T.OrthographicCamera(-1,1,1,-1,0,1),q=new T.Mesh(new T.PlaneGeometry(2,2)),sc=new T.Scene();q.frustumCulled=false;sc.add(q);
  const M=(u,f)=>new T.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:'varying vec2 v;'+f,depthTest:false,depthWrite:false});
  const br=M({t:{value:null},p:{value:new T.Vector2()}},'uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.)*p;vec3 a=min(texture2D(t,v+o).rgb,vec3(9.));if(!(a.r+a.g+a.b>=0.))a=vec3(0.);float l=max(a.r,max(a.g,a.b));c+=a*smoothstep(.75,1.7,l);}gl_FragColor=vec4(c*.25,1.);}');
  const bl=M({t:{value:null},p:{value:new T.Vector2()}},'uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+p*1.385).rgb+texture2D(t,v-p*1.385).rgb)*.316;c+=(texture2D(t,v+p*3.231).rgb+texture2D(t,v-p*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}');
  const U={t:{value:null},b:{value:null},b2:{value:null},uS:{value:0},uW:{value:0},uH:{value:0},uT:{value:0},uV:{value:1},uF:{value:0}};
  const fi=M(U,`uniform sampler2D t,b,b2;uniform float uS,uW,uH,uT,uV,uF;
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec2 d=v-.5;float r=dot(d,d);vec2 u=v;float w=uW*smoothstep(.02,.5,r);u-=d*w*.09;vec3 c;if(uW>.01||uS>.01){vec2 o=d*(uW*.018+uS*r*.012);c=vec3(texture2D(t,u+o).r,texture2D(t,u).g,texture2D(t,u-o).b);}else c=texture2D(t,u).rgb;
      if(!(c.r+c.g+c.b>=0.))c=vec3(0.);c+=texture2D(b,u).rgb*.55+texture2D(b2,u).rgb*.75;
      c=aces(c*1.12);float l=dot(c,vec3(.30,.56,.14));c=mix(vec3(l),c,1.08);c=mix(c,c*c*(3.-2.*c),.30);c+=vec3(-.004,.004,.008)*(1.-l);
      float red=smoothstep(.10,.34,c.r-max(c.g,c.b)*1.38),grn=smoothstep(.10,.30,c.g-max(c.r,c.b)*1.4);vec3 bw=vec3(pow(l,1.12)*1.10)*vec3(.96,1.0,1.04);c=mix(c,mix(mix(bw,vec3(.18,1.1,.42)*max(c.g,.3),grn),vec3(1.25,.16,.10)*max(c.r,.35),red),uS);
      c=mix(c,vec3(.75,.05,.03)*(.3+l),uH*smoothstep(.10,.42,r));c+=uF;
      c*=1.-uV*smoothstep(.12,.62,r)*(.62+uS*.25);
      c=pow(c,vec3(1./2.2));c+=(fract(sin(dot(v*vec2(911.,517.)+uT,vec2(12.99,78.23)))*43758.5)-.5)*.022;gl_FragColor=vec4(c,1.);}`);
  const pass=(m,to)=>{q.material=m;R.setRenderTarget(to);R.render(sc,cam)};
  return{A,U,size(w,h){A.setSize(w,h);const a=[4,4,10,10];B.forEach((t,i)=>t.setSize(Math.max(2,w/a[i]|0),Math.max(2,h/a[i]|0)))},
    run(){const w=B[0].width,h=B[0].height;br.uniforms.t.value=A.texture;br.uniforms.p.value.set(.25/w,.25/h);pass(br,B[0]);
      const g=(a,b,x,y)=>{bl.uniforms.t.value=a.texture;bl.uniforms.p.value.set(x,y);pass(bl,b)};g(B[0],B[1],1/w,0);g(B[1],B[0],0,1/h);const w2=B[2].width,h2=B[2].height;g(B[0],B[2],1/w2,0);g(B[2],B[3],0,1/h2);g(B[3],B[2],2/w2,0);g(B[2],B[3],0,2/h2);
      U.t.value=A.texture;U.b.value=B[0].texture;U.b2.value=B[3].texture;pass(fi,null)}}}
