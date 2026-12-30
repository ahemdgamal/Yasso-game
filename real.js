// Realism layer: procedural PBR textures, leaf-card trees, grass clumps, stones, sky with clouds, image-based light
const Real=(()=>{const C={};
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
function noise(x,y,p){const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g),h=(a,b)=>hash((a+p)%p,(b+p)%p);return (h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v}
const fbm=(x,y,p)=>{let v=0,a=.5;for(let o=0;o<5;o++){v+=a*noise(x*p*2**o,y*p*2**o,p*2**o);a*=.5}return v};
const canvas=n=>{const c=document.createElement('canvas');c.width=c.height=n;return c};
function wrap(c,srgb,rep){const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);t.anisotropy=8;if(srgb)t.encoding=THREE.sRGBEncoding;return t}
// albedo + normal map from one height function
function pbr(key,rep,a,b,height,strength){if(C[key])return C[key];const N=384,c=canvas(N),n=canvas(N),x=c.getContext('2d'),y=n.getContext('2d'),d=x.createImageData(N,N),e=y.createImageData(N,N),H=new Float32Array(N*N);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++)H[j*N+i]=height(i/N,j/N);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i,h=H[k],m=Math.min(1,Math.max(0,(fbm(i/N+.37,j/N+.11,5)-.3)*2.2)),grain=.8+hash(i,j)*.4,
  dx=(H[j*N+(i+1)%N]-H[j*N+(i+N-1)%N])*strength,dy=(H[((j+1)%N)*N+i]-H[((j+N-1)%N)*N+i])*strength,l=Math.hypot(dx,dy,1);
  for(let q=0;q<3;q++)d.data[k*4+q]=(a[q]+(b[q]-a[q])*m)*(.55+h*.8)*grain;
  e.data.set([128-dx/l*127,128+dy/l*127,128+127/l,255],k*4);d.data[k*4+3]=255}
 x.putImageData(d,0,0);y.putImageData(e,0,0);return C[key]={map:wrap(c,true,rep),normalMap:wrap(n,false,rep)}}
const soil=()=>pbr('soil',14,[92,70,46],[74,96,38],(u,v)=>fbm(u,v,8)*.7+fbm(u,v,48)*.35,5);
const stone=(rep=1)=>pbr('stone'+rep,rep,[132,126,116],[112,110,88],(u,v)=>fbm(u,v,6)*.8+Math.abs(fbm(u,v,16)-.5),4);
const bark=()=>pbr('bark',1,[104,78,58],[84,70,52],(u,v)=>Math.abs(noise(u*24,v*3,24)-.5)*1.3+fbm(u,v,32)*.45,7);
const std=(t,o={})=>new THREE.MeshStandardMaterial({...t,roughness:.92,metalness:0,envMapIntensity:.6,...o});
function leafTex(){if(C.leaf)return C.leaf;const c=canvas(256),x=c.getContext('2d');for(let i=0;i<230;i++){const a=Math.random()*7,r=Math.sqrt(Math.random())*108,px=128+Math.cos(a)*r,py=128+Math.sin(a)*r,h=68+Math.random()*40,l=18+Math.random()*26;x.save();x.translate(px,py);x.rotate(Math.random()*7);x.fillStyle=`hsl(${h},48%,${l}%)`;x.beginPath();x.moveTo(-13,0);x.quadraticCurveTo(0,-8,13,0);x.quadraticCurveTo(0,8,-13,0);x.fill();x.strokeStyle=`hsl(${h},40%,${l+14}%)`;x.beginPath();x.moveTo(-12,0);x.lineTo(12,0);x.stroke();x.restore()}return C.leaf=wrap(c,true,1)}
function merge(list){const out={position:[],normal:[],uv:[]};for(const g0 of list){const g=g0.index?g0.toNonIndexed():g0;for(const k in out){const arr=g.attributes[k].array;for(let i=0;i<arr.length;i++)out[k].push(arr[i])}}const g=new THREE.BufferGeometry();for(const k in out)g.setAttribute(k,new THREE.Float32BufferAttribute(out[k],k=='uv'?2:3));return g}
const R2=(a,b)=>a+Math.random()*(b-a);
function cards(n,rx,ry,y,size){const l=[];for(let i=0;i<n;i++){const g=new THREE.PlaneGeometry(size,size),a=R2(0,7),h=R2(-1,1),r=Math.sqrt(1-h*h)*R2(.5,1);g.rotateX(R2(-.9,.9));g.rotateY(R2(0,7));g.translate(Math.cos(a)*r*rx,y+h*ry,Math.sin(a)*r*rx);
 const p=g.attributes.position,nm=g.attributes.normal,v=new THREE.Vector3();for(let k=0;k<p.count;k++){v.set(p.getX(k),p.getY(k)-y,p.getZ(k)).normalize();nm.setXYZ(k,v.x,v.y*.7+.4,v.z)}l.push(g)}return merge(l)}
function wind(m,amp,base){m.onBeforeCompile=s=>{s.uniforms.uT=time;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nfloat w=max(position.y-${base.toFixed(1)},0.)*${amp};transformed.x+=sin(uT*1.6+instanceMatrix[3].x*.7+position.z)*w;transformed.z+=cos(uT*1.3+instanceMatrix[3].z*.5+position.x)*w*.6;`)};return m}
function inst(g,m,n,f,cast){const im=new THREE.InstancedMesh(g,m,n),d=new THREE.Object3D(),c=new THREE.Color();for(let i=0;i<n;i++){d.position.set(0,0,0);d.rotation.set(0,0,0);d.scale.set(1,1,1);f(d,i);d.updateMatrix();im.setMatrixAt(i,d.matrix);const k=R2(.75,1.1);im.setColorAt(i,c.setRGB(k,k*R2(.92,1.08),k*.95))}im.castShadow=!!cast;im.receiveShadow=true;S.add(im);return im}
function rockGeo(){const g=new THREE.IcosahedronGeometry(1,3),p=g.attributes.position,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);v.multiplyScalar(.7+noise(v.x*2+5,v.y*2+v.z*2+5,64)*.55);p.setXYZ(i,v.x,v.y*.65,v.z)}g.computeVertexNormals();return g}
function foliage(amp,base){return wind(new THREE.MeshLambertMaterial({map:leafTex(),alphaTest:.5,side:THREE.DoubleSide,emissive:0x0b1204}),amp,base)}
return{
 portal(g){const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uT:time},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float uT;varying vec2 u;void main(){float r=length(u),a=atan(u.y,u.x);float s=pow(.5+.5*sin(a*5.+r*13.-uT*2.2),3.);float ring=exp(-90.*pow(r-.72,2.))+exp(-160.*pow(r-.5,2.))*(.5+.5*sin(a*16.+uT*3.));float g=(s*.45*(1.-r)+ring)*smoothstep(1.,.8,r);gl_FragColor=vec4(mix(vec3(1.,.62,.22),vec3(1.,.9,.65),ring)*g,g);}'});
  const q=new THREE.Mesh(new THREE.PlaneGeometry(7.6,7.6),m);q.position.set(0,4.4,.7);q.name='portal';g.add(q);
  const arch=new THREE.Mesh(new THREE.TorusGeometry(4.6,.55,10,40,Math.PI),std(stone(2)));arch.position.y=8.4;arch.scale.y=.55;arch.castShadow=true;g.add(arch);
  const l=new THREE.PointLight('#ffb45a',1.3,14);l.position.set(0,3.5,2);g.add(l)},
 ground:n=>std(n==0||n==3?soil():stone(16)),
 rocks(count){inst(rockGeo(),std(stone()),Math.round(count),d=>{d.position.set(side(),.15,R2(-45,14));d.rotation.y=R2(0,7);d.scale.setScalar(R2(.25,1.3))},true)},
 path(){const g=new THREE.CylinderGeometry(.44,.5,.08,9),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),k=.8+noise(x*5+9,z*5+9,64)*.45;p.setX(i,x*k);p.setZ(i,z*k)}g.computeVertexNormals();
  inst(g,std(stone(),{color:0xd8cfc0}),150,(d,i)=>{const z=10-i*.3;d.position.set(Math.sin(z*.4)*.6+(i%3-1)*.78+R2(-.15,.15),R2(0,.035),z+R2(-.15,.15));d.rotation.y=R2(0,7);d.scale.set(R2(.75,1.15),1,R2(.7,1.1))})},
 forest(spots,q){const trunk=new THREE.CylinderGeometry(.22,.55,8,12,6);trunk.translate(0,4,0);const p=trunk.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),x=p.getX(i),z=p.getZ(i),k=1+Math.max(0,1-y)*.7+Math.sin(Math.atan2(z,x)*5+y)*.07;p.setX(i,x*k);p.setZ(i,z*k)}trunk.computeVertexNormals();
  const limbs=[trunk];for(let i=0;i<5;i++){const b=new THREE.CylinderGeometry(.04,.14,3,6);b.translate(0,1.5,0);b.rotateZ(.8+i*.08);b.rotateY(i*1.4);b.translate(0,4.5+i*.6,0);limbs.push(b)}
  const at=(d,i)=>{const[x,z,k]=spots[i];d.position.set(x,0,z);d.scale.setScalar(k);d.rotation.y=i*2.4};
  inst(merge(limbs),std(bark()),spots.length,at,true);inst(cards(q>.5?46:28,3,2.4,8.2,2.1),foliage(.02,5),spots.length,at,q>.5);
  inst(cards(9,.8,.35,.4,.85),foliage(.25,.2),Math.round(260*q),d=>{d.position.set(side()*R2(.45,1),0,R2(-40,13));d.scale.setScalar(R2(.5,1.3))});
  const blades=[];for(let i=0;i<9;i++){const g=new THREE.PlaneGeometry(.07,R2(.35,.8),1,3),h=g.parameters.height,v=g.attributes.position;for(let k=0;k<v.count;k++){const t=(v.getY(k)+h/2)/h;v.setX(k,v.getX(k)*(1-t*.9));v.setZ(k,t*t*.22);v.setY(k,t*h)}g.computeVertexNormals();g.rotateY(R2(0,7));g.translate(R2(-.25,.25),0,R2(-.25,.25));blades.push(g)}
  inst(merge(blades),wind(new THREE.MeshLambertMaterial({color:new THREE.Color('#6d8f35').convertSRGBToLinear(),side:THREE.DoubleSide,emissive:0x0a1203}),.3,0),Math.round(1900*q),d=>{let x=R2(-22,22);const z=R2(-34,13);if(Math.abs(x-Math.sin(z*.4)*.6)<1.5)x+=x<0?-1.8:1.8;d.position.set(x,0,z);d.rotation.y=R2(0,7);d.scale.setScalar(R2(.6,1.3))})},
 rays(){const c=canvas(64),x=c.getContext('2d'),g=x.createLinearGradient(0,0,64,0);g.addColorStop(0,'#000');g.addColorStop(.5,'#fff');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,0,64,64);const m=new THREE.MeshBasicMaterial({map:wrap(c,false,1),color:'#ffb56b',transparent:true,opacity:.09,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  for(let i=0;i<7;i++){const q=new THREE.Mesh(new THREE.PlaneGeometry(R2(1,2.6),22),m);q.position.set(R2(-9,9),8,-6-i*4);q.rotation.z=.55;S.add(q)}},
 sky(L){const u={a:{value:new THREE.Color(L.sky[0])},b:{value:new THREE.Color(L.sky[1])},uT:time};
  const m=new THREE.ShaderMaterial({side:THREE.BackSide,fog:false,depthWrite:false,uniforms:u,vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec3 a,b;uniform float uT;varying vec3 d;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  void main(){vec3 v=normalize(d),c=mix(b,a,smoothstep(0.,.55,v.y));float s=max(dot(v,normalize(vec3(-.45,.32,-.83))),0.);vec2 p=v.xz/(max(v.y,0.)+.15)*2.+uT*.01;float k=n(p)*.55+n(p*2.3)*.28+n(p*5.1)*.17;c=mix(c,mix(b,vec3(1.,.93,.84),.6),smoothstep(.5,.82,k)*smoothstep(0.,.2,v.y));c+=vec3(1.,.66,.36)*(pow(s,8.)*.4+pow(s,600.)*3.);gl_FragColor=vec4(c,1.);}`});
  S.add(new THREE.Mesh(new THREE.SphereGeometry(180,32,20),m));
}
}})();
