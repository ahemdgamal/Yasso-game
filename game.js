const T=THREE,$=s=>document.querySelector(s),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),rnd=(a,b)=>a+Math.random()*(b-a);
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){}return null};
const QA={Low:'خفيفة',Medium:'متوسطة',High:'عالية',Ultra:'أعلى'},Q={Low:[1,0,.35],Medium:[1.25,1024,.65],High:[1.5,1024,1],Ultra:[2,2048,1.5]},COL=['#ff8fab','#8fd8ff','#ffd36e'];
const LEVELS=[
{name:'الغابة المسحورة',goal:'دوري على ٣ بلورات سحرية وافتحي البوابة.',sky:['#3b2f55','#f0a071'],ground:'#56703f',sun:'#ffb36b',amb:.55,gate:'#8d8578'},
{name:'كهوف الكريستال',goal:'لفّي الأعمدة لحد ما ألوانها تبقى زي الأنوار اللي فوق البوابة.',sky:['#07081a','#1d2a55'],ground:'#3b3a52',sun:'#8fa8ff',amb:.45,gate:'#4d5478'},
{name:'مملكة السما',goal:'اجري ونطّي، وصحّي ٣ منصات.',sky:['#5d8fd0','#ffe3cf'],ground:'#e8ddcb',sun:'#fff0d0',amb:.7,gate:'#d9c8a6'},
{name:'الحديقة السرية',goal:'لمّي ٤ رموز، ورتّبيهم عند المذبح.',sky:['#4a3a66','#f4b4bc'],ground:'#5f7d52',sun:'#ffd2b0',amb:.65,gate:'#b98f8f'},
{name:'قصر عيد الميلاد',goal:'روحي للهدية الكبيرة.',sky:['#5b3d5e','#ffd9a8'],ground:'#ead7bd',sun:'#ffe0a8',amb:.7,gate:'#d9b877'}];
const R=new T.WebGLRenderer({canvas:$('#c'),antialias:true});R.toneMapping=T.ACESFilmicToneMapping;R.outputEncoding=T.sRGBEncoding;
const cam=new T.PerspectiveCamera(60,1,.1,400),time={value:0};
const G={n:0,p:V(),vy:0,yaw:0,pitch:.35,keys:{},joy:[0,0],state:'menu',items:[],quality:['Low','Medium','High','Ultra'].includes(store('yq2'))?store('yq2'):'Medium',timers:[]};
const later=(f,ms)=>G.timers.push(setTimeout(f,ms));
const noise=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#ddd';x.fillRect(0,0,256,256);for(let i=0;i<5000;i++){const v=rnd(150,255)|0;x.fillStyle=`rgb(${v},${v},${v})`;x.beginPath();x.arc(rnd(0,256),rnd(0,256),rnd(1,5),0,7);x.fill()}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(6,6);return t})();
const dot=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.3,'#fffc');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
let S,hero,limbs,gate,water;
const col=c=>new T.Color(c).convertSRGBToLinear();
const mat=(c,o={})=>new T.MeshStandardMaterial({color:col(c),roughness:.85,map:noise,...o});
const glow=(c,i=1)=>new T.MeshStandardMaterial({color:col(c),emissive:col(c),emissiveIntensity:i,roughness:.2});
function lite(m){if(!m.isMeshStandardMaterial||m.emissive.getHex())return m;const l=new T.MeshLambertMaterial({color:m.color,map:m.map,transparent:m.transparent,opacity:m.opacity});l.onBeforeCompile=m.onBeforeCompile;m.dispose();return l}
function add(g,m,x,y,z,p=S){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o}
const box=(w,h,d)=>new T.BoxGeometry(w,h,d),cyl=(a,b,h,n=10)=>new T.CylinderGeometry(a,b,h,n),ball=(r,d=1)=>new T.IcosahedronGeometry(r,d),cone=(r,h,n=9)=>new T.ConeGeometry(r,h,n);
function sway(m){m.onBeforeCompile=s=>{s.uniforms.uT=time;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+=sin(uT*1.8+instanceMatrix[3].x+instanceMatrix[3].z)*.12*max(position.y,0.);')};return m}
function many(g,m,n,f){n=Math.round(n*Q[G.quality][2]);const im=new T.InstancedMesh(g,lite(m),n),d=new T.Object3D();for(let i=0;i<n;i++){d.position.set(0,0,0);d.rotation.set(0,0,0);d.scale.set(1,1,1);f(d,i);d.updateMatrix();im.setMatrixAt(i,d.matrix)}im.receiveShadow=true;g.computeBoundingSphere();im.castShadow=g.boundingSphere.radius>.8;S.add(im);return im}
const side=()=>(Math.random()<.5?-1:1)*rnd(8,30);
function points(n,c,size,f){const a=[];for(let i=0;i<n;i++)a.push(...f(i));const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));const p=new T.Points(g,new T.PointsMaterial({color:c,size:size*1.7,map:dot,transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false}));S.add(p);return p}
function item(obj,label,act){const it={obj,label,act};G.items.push(it);return it}
function makeHero(){hero=Hero.root;S.add(hero);hero.rotation.y=Math.PI}
function makeGate(c){const m=mat(c,{...Real.ground(1),color:col(c)}),g=new T.Group();g.position.set(0,0,-34);S.add(g);[-5,5].forEach(x=>{G.solids.push([x,-34,1.7]);add(box(2.4,10,2.4),m,x,5,0,g);add(cone(1.8,2.6,4),m,x,11.3,0,g);add(ball(.4),glow('#ffd98a'),x,7,1.4,g)});add(box(12.4,1.6,2),m,0,9.4,0,g);
 gate=[-1,1].map(s=>{const h=new T.Group();h.position.x=s*3.8;g.add(h);add(box(3.8,8.4,.5),mat(c,{metalness:.3}),-s*1.9,4.2,0,h);for(let y=1.5;y<8;y+=2.5)add(new T.TorusGeometry(.7,.08,8,24),glow('#d9b877',.4),-s*1.9,y,.3,h);h.userData.s=s;return h});
 Real.portal(g);
 add(new T.PlaneGeometry(7.4,8.2),new T.MeshBasicMaterial({color:'#fff1cc',fog:false}),0,4.1,-1.2,g);
 for(let i=0;i<14;i++){add(box(5,.2,2.4),glow('#ffe3a6',.35),0,0,-36-i*3);add(ball(.2),glow('#ffd98a'),i%2?3:-3,1,-36-i*3)}}
function load(n){G.timers.forEach(clearTimeout);G.timers=[];if(S)S.remove(Hero.root);if(S)S.traverse(o=>{if(o.shadow&&o.shadow.map)o.shadow.map.dispose();if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});R.renderLists.dispose();
 G.n=n;store('yl',n);Sound.level=n;const L=LEVELS[n],q=Q[G.quality];Object.assign(G,{items:[],got:0,open:false,cine:null,vy:0,yaw:0,pitch:.35,shake:0,solids:[],sparks:[],speed:0,done:false,keys:{},runes:[],lid:null,burst:null,petals:null,falls:null,pads:null,butter:null,leaves:null});water=[];
 R.setPixelRatio(Math.min(devicePixelRatio,q[0]));R.shadowMap.enabled=!!q[1];R.shadowMap.type=T.PCFSoftShadowMap;R.toneMappingExposure=1.05;R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=true;S=new T.Scene();S.fog=new T.FogExp2(col(L.sky[1]),n==1?.028:.016);G.p.set(0,0,8);
 Real.sky(L);
 S.add(new T.HemisphereLight(L.sky[1],L.ground,L.amb*.75+.1));const rim=new T.DirectionalLight('#9fb8ff',.55);rim.position.set(14,9,-30);S.add(rim);const sun=new T.DirectionalLight(L.sun,2.3);G.sun=sun;sun.position.set(-18,24,-8);sun.target.position.set(0,0,-12);S.add(sun,sun.target);
 if(q[1]){sun.castShadow=true;sun.shadow.mapSize.set(q[1],q[1]);sun.shadow.bias=-.001;Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,far:90})}
 if(n!=2){add(new T.PlaneGeometry(90,110),Real.ground(n),0,0,-25).rotation.x=-Math.PI/2;Real.path()}
 const rock=(c,k)=>Real.rocks(k*q[2]);
 const blades=c=>many(cone(.07,.7,3).translate(0,.35,0),sway(mat(c,{map:null})),1800,d=>{d.position.set(rnd(-24,24),0,rnd(-34,13));d.rotation.y=rnd(0,7);d.scale.setScalar(rnd(.5,1.4))});
 const river=(x,z,w,l)=>{const m=new T.MeshStandardMaterial({color:col('#4f93b5'),metalness:.7,roughness:.15,transparent:true,opacity:.85});m.onBeforeCompile=h=>{h.uniforms.uT=time;h.vertexShader='uniform float uT;\n'+h.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(vec3(-.14*cos(position.x*2.+uT*2.),.1*sin(position.y*1.5+uT*3.),1.));').replace('#include <begin_vertex>','vec3 transformed=position;transformed.z+=sin(position.x*2.+uT*2.)*.07+cos(position.y*1.5+uT*3.)*.07;')};add(new T.PlaneGeometry(w,l,8,48),m,x,.07,z).rotation.x=-Math.PI/2};
 const falls=(x,y,z,h)=>{G.falls=points(350,'#cfefff',.22,()=>[x+rnd(-1.5,1.5),y+rnd(0,h),z]);G.falls.userData={y,h}};
 if(n==0){const spots=[...Array(Math.round(95*Q[G.quality][2]))].map(()=>[side(),rnd(-55,16),rnd(.7,1.5)]);
  spots.forEach(([x,z,k])=>{if(Math.abs(x)<16)G.solids.push([x,z,.6*k])});Real.forest(spots,q[2]);Real.rays();rock('#77736a',45);river(-12,-14,4,60);falls(-12,0,-43,9);add(box(7,10,2),mat('#655f58'),-12,5,-45);
  G.leaves=points(120,'#d9a441',.1,()=>[rnd(-14,14),rnd(0,10),rnd(-34,10)]);G.butter=points(50,'#ffe28a',.28,()=>[rnd(-9,9),rnd(1,3.5),rnd(-32,6)]);
  [[-7,-3],[7,-15],[-6,-27]].forEach(([x,z])=>{const c=add(ball(.55,0),glow('#8fe6ff'),x,1.2,z),it=item(c,'خدي البلورة',()=>{it.off=true;c.userData.fly=G.got++;Sound.play('star');say(['برافو عليكي! لقيتي أول بلورة.','حلو أوي! فاضل واحدة.',''][G.got-1]);if(G.got==3){say('البلورات بتصحى...');later(complete,2200)}})})}
 if(n==1){many(cone(1.4,6,6),mat('#35344e',{flatShading:true}),120,(d,i)=>{const up=i%2;d.position.set(up?rnd(-20,20):side(),up?14:2,rnd(-45,14));if(up)d.rotation.x=Math.PI;d.scale.setScalar(rnd(.6,1.6))});
  COL.forEach(c=>many(cone(.35,2,5),glow(c,.7),24,d=>{d.position.set(side(),.7,rnd(-40,12));d.rotation.z=rnd(-.5,.5)}));river(11,-12,5,55);const want=[2,0,1],now=[0,1,2];
  want.forEach((w,i)=>add(ball(.6,0),glow(COL[w]),(i-1)*2,11.2,-32.5));
  [-6,0,6].forEach((x,i)=>{const z=[-12,-19,-12][i];G.solids.push([x,z,1]);add(cyl(.8,1,1.4),mat('#6b6a85'),x,.7,z);const c=add(ball(.7,0),glow(COL[now[i]]),x,2.2,z),l=new T.PointLight(COL[now[i]],1,9);c.add(l);
   item(c,['لفّي العمود الشمال','لفّي العمود اللي في النص','لفّي العمود اليمين'][i],()=>{now[i]=(now[i]+1)%3;c.material.color.copy(col(COL[now[i]]));c.material.emissive.copy(c.material.color);l.color.set(COL[now[i]]);Sound.play('tap');G.got=now.filter((v,k)=>v==want[k]).length;if(G.got==3)complete()})})}
 if(n==2){G.pads=[[0,6,3.5],[-3,0,2.2],[2,-5,2.2],[5,-10,2.2],[0,-15,3],[-5,-20,2.2],[-1,-25,2.2],[0,-32,4]];G.pads.forEach(([x,z,r],i)=>{add(cyl(r,r*.95,.6,24),mat(L.ground),x,-.3,z);add(cone(r*.9,r*1.5),mat('#a88f86',{flatShading:true}),x,-.6-r*.75,z).rotation.x=Math.PI;
   if(i==1||i==3||i==5){const ring=add(new T.TorusGeometry(1,.15,8,32),glow('#9d8fa8',.2),x,.1,z);ring.rotation.x=Math.PI/2;const it=item(ring,'صحّي المنصة',()=>{it.off=true;ring.material.color.copy(col('#ffd36e'));ring.material.emissive.copy(ring.material.color);ring.material.emissiveIntensity=1;Sound.play('star');if(++G.got==3)complete()})}});
  many(ball(3,2),mat('#fff1ea',{map:null,transparent:true,opacity:.85}),140,d=>{d.position.set(rnd(-60,60),rnd(-18,-9),rnd(-80,30));d.scale.set(rnd(1,2),.5,rnd(1,2))});falls(-14,-14,-28,22);
  [-22,22].forEach(x=>{add(cyl(3,4,16),mat('#f4e6d8'),x,3,-45);add(cone(4,7),mat('#d98f9c'),x,14.5,-45)})}
 if(n==3){blades('#86a865');['#f08da5','#ffd1d8','#fff0e0'].forEach(c=>many(ball(.22),sway(mat(c,{map:null})),350,d=>d.position.set((Math.random()<.5?-1:1)*rnd(2.5,22),.45,rnd(-33,13))));river(13,-16,5,48);falls(13,0,-41,9);rock('#8d857c',25);
  many(ball(.3),glow('#ffc46b'),40,(d,i)=>d.position.set(i%2?3.2:-3.2,2.4,8-(i>>1)*2.1));
  const names=['الفجر','الزهرة','المطر','النجمة'];[[-10,2],[9,-8],[-9,-18],[8,-28]].forEach(([x,z],i)=>{const c=add(ball(.5,0),glow(['#ffb26b','#ff8fab','#8fd8ff','#fff0a0'][i]),x,1.2,z),it=item(c,'خدي رمز '+names[i],()=>{it.off=true;c.visible=false;G.runes.push(names[i]);G.got++;Sound.play('star')})});
  const altar=add(cyl(1.2,1.5,1.3,8),mat('#d8c5ae'),3,.65,-22);G.solids.push([3,-22,1.5]);item(altar,'استخدمي المذبح',()=>{if(G.got<4)return say('المذبح محتاج الأربع رموز.');let seq=[];
   menu('<h2>المذبح</h2><p>«الأول السما بتصحى، وبعدها المطر ينزل،<br>فالزهرة تفتّح، وفي الآخر الليل ينوّر.»</p><div>'+names.map(x=>`<button>${x}</button>`).join('')+'</div>',[...names.map(x=>b=>{if(b.disabled)return;b.disabled=true;seq.push(x);Sound.play('tap');if(seq.length==4){if(seq.join()=='الفجر,المطر,الزهرة,النجمة'){resume();complete()}else{Sound.play('no');resume();say('لسه، اقري اللغز تاني.')}}}),resume],'<button>رجوع</button>')})}
 if(n==4){[-12,12].forEach(x=>{for(let z=6;z>-34;z-=8){G.solids.push([x,z,.9]);add(cyl(.8,.9,10,16),mat('#fbf0e2'),x,5,z);add(ball(.7),glow('#ffd98a'),x,10.6,z)}});add(box(5,.08,40),mat('#c9677a'),0,.1,-12);
  [-16,0,16].forEach(x=>{add(box(14,14,3),mat('#f7e6d9'),x,7,-48);add(cone(5,8),mat('#d9a96c'),x,18,-48)});
  const gift=new T.Group();gift.position.set(0,0,-20);G.solids.push([0,-20,2.6]);S.add(gift);add(box(4,3,4),mat('#efc9c6'),0,1.5,0,gift);add(box(.7,3.05,4.1),glow('#c9a466',.2),0,1.5,0,gift);const lid=add(box(4.4,.7,4.4),mat('#f6dcd8'),0,3.3,0,gift);add(new T.TorusGeometry(.7,.22,8,24),glow('#d9b877',.3),0,.8,0,lid);
  const it=item(gift,'افتحي الهدية',()=>{it.off=true;finale(lid)})}
 else makeGate(L.gate);
 G.blob=add(new T.CircleGeometry(.55,24),new T.MeshBasicMaterial({map:dot,color:'#000',transparent:true,opacity:.55,depthWrite:false}),0,.1,8);G.blob.rotation.x=-Math.PI/2;G.blob.castShadow=false;
 points(Math.round(250*q[2]),'#ffe6a8',.13,()=>[rnd(-20,20),rnd(0,11),rnd(-40,14)]);makeHero();hud()}
function say(t,ms=3200){const e=$('#say');e.textContent=t;e.style.opacity=1;clearTimeout(say.t);say.t=setTimeout(()=>e.style.opacity=0,ms)}
function hud(){const n=G.n,need=[3,3,3,4,1][n];$('#lv').textContent=`المرحلة ${n+1} من ٥ · ${LEVELS[n].name}`;$('#goal').textContent=LEVELS[n].goal;$('#cnt').textContent=['البلورات','الأنوار المظبوطة','المنصات','الرموز','الهدية'][n]+`: ${G.got} / ${need} · خلصتي: ${n}`;$('#bar').value=n+G.got/need}
function menu(html,fns,extra=''){G.state='menu';G.keys={};G.joy=[0,0];const m=$('#menu');m.classList.remove('end');m.innerHTML=html+extra;m.hidden=false;m.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>fns[i](b))}
function resume(){$('#menu').hidden=true;G.state='play'}
function go(n){const f=$('#fade');f.innerHTML=`<h2>المرحلة ${n+1}</h2><p>${LEVELS[n].name}</p><div id="lp" style="font-size:40px">0%</div><progress id="lb" max="100" value="0" style="width:220px"></progress><p id="le"></p>`;f.hidden=false;$('#menu').hidden=true;G.state='load';
 const set=p=>{$('#lp').textContent=p+'%';$('#lb').value=p};
 const steps=[[10,()=>{}],[55,()=>load(n)],[85,()=>R.compile(S,cam)],[100,()=>{cam.position.set(0,5,16);G.look=V(0,2,0);R.render(S,cam)}]];
 const run=i=>setTimeout(()=>{try{steps[i][1]();set(steps[i][0])}catch(e){console.error(e);$('#le').innerHTML='<span dir="ltr">'+e.message+'</span><br><button onclick="location.reload()">جربي تاني</button>';return}
  if(i<3)return run(i+1);setTimeout(()=>{f.hidden=true;resume();$('#hud').hidden=false;$('#touch').hidden=!matchMedia('(pointer:coarse)').matches;say(n?LEVELS[n].goal:'أهلًا يا ياسو ❤️');if(!n)later(()=>say(LEVELS[0].goal),3400)},300)},80);run(0)}
function complete(){if(G.done)return;G.done=true;G.open=true;const pt=S.getObjectByName('portal');if(pt)pt.visible=false;G.state='cine';G.shake=1;Sound.play('door');$('#prompt').hidden=true;G.cine={pos:V(0,6,-17),look:V(0,4,-36)};
 later(()=>{say('عاش يا ياسو! خلصتي المرحلة بنجاح.',2400);Sound.play('gift')},2000);later(()=>{G.cine={pos:V(2,5,-29),look:V(0,2,-60)};say('الباب اتفتح! مستنياكي مغامرة جديدة.')},4600);later(()=>G.walk=true,5200);later(()=>say(G.n==3?'استعدي للمرحلة الأخيرة!':'استعدي... اللي جاي أجمل!'),6800);later(()=>{G.walk=false;go(G.n+1)},9500)}
function finale(lid){G.state='cine';G.cine={pos:V(7,5,-10),look:V(0,3,-20)};$('#hud').hidden=$('#touch').hidden=$('#prompt').hidden=true;Sound.play('gift');G.got=1;store('yl',4);
 G.lid=lid;later(()=>{G.burst=points(500,'#ffd98a',.22,()=>[rnd(-1,1),rnd(3,5),-20+rnd(-1,1)]);G.petals=many(ball(.18,0),mat('#f08da5',{map:null}),160,d=>d.position.set(rnd(-7,7),rnd(3,12),rnd(-26,-15)));[523,659,784,659,880,1047].forEach((f,i)=>Sound.note(f,1.5,.12,i*.4))},1500);
 later(()=>menu(`<h2>❤</h2><p class="letter">${MSG.letter}</p>`,[main],'<button>القائمة الرئيسية</button>')||$('#menu').classList.add('end'),6500)}
function act(){if(G.state!='play'||!G.near)return;Hero.act=1;G.near.act();hud()}
function jump(){if(G.state=='play'&&G.ground)G.vy=8}
function pause(){if(G.state!='play')return;menu('<h2>استراحة</h2>',[resume,()=>go(G.n),b=>b.textContent=Sound.toggle()?'الصوت: مقفول':'الصوت: شغال',b=>{const k=Object.keys(Q);G.quality=k[(k.indexOf(G.quality)+1)%4];store('yq2',G.quality);b.textContent='الجودة: '+QA[G.quality]+' (المرحلة هتتعاد)';G.redo=true},()=>$('#perf').hidden=!$('#perf').hidden,main],`<button>كمّلي</button><button>عيدي المرحلة</button><button>الصوت: ${Sound.muted?'مقفول':'شغال'}</button><button>الجودة: ${QA[G.quality]}</button><button>عداد الأداء</button><button>القائمة الرئيسية</button>`);
 $('#menu button').onclick=()=>{if(G.redo){G.redo=false;go(G.n)}else resume()}}
function main(){G.timers.forEach(clearTimeout);G.walk=false;$('#hud').hidden=$('#touch').hidden=$('#prompt').hidden=true;const s=+store('yl')||0;
 const start=n=>{Sound.start();if(store('yh'))return go(n);store('yh',1);menu('<h2>طريقة اللعب</h2><p>الحركة: WASD أو عصاية التحكم<br>الجري: Shift أو زقّي العصاية للآخر<br>الكاميرا: اسحبي الشاشة<br>النط: Space أو زر «نطّي»<br>التفاعل: E أو زر «تفاعل»</p>',[()=>go(n)],'<button>يلا</button>')};
 menu('<h1>YASSO</h1><h2 dir="ltr">THE ULTIMATE BIRTHDAY ADVENTURE</h2><p>مستعدة تخوضي مغامرة مختلفة؟<br>العالم ده اتعمل مخصوص علشان يومك يبقى مميز.</p>',[()=>start(0),()=>start(s)],'<button>يلا نبدأ المغامرة</button>'+(s?`<button>كمّلي من المرحلة ${s+1}</button>`:''))}
function step(dt){const p=G.p,k=G.keys;let ix=(k.d?1:0)-(k.a?1:0)+G.joy[0],iz=(k.w?1:0)-(k.s?1:0)-G.joy[1],m=Math.min(1,Math.hypot(ix,iz));if(G.state!='play')m=0;
 const air=!G.ground,want=m>.1?((k.shift||m>.9&&!k.w&&!k.a&&!k.s&&!k.d)?5.5:2.2*Math.max(.7,m))*(air?1:1):0;G.speed+=((air&&want?Math.max(want,4.8):want)-G.speed)*Math.min(1,dt*10);
 if(m>.1){const dir=Math.PI+G.yaw-Math.atan2(ix,iz);G.dir=dir}
 if(G.speed>.05&&G.state=='play'){p.x+=Math.sin(G.dir||0)*G.speed*dt;p.z+=Math.cos(G.dir||0)*G.speed*dt;let d=(G.dir||0)-hero.rotation.y;hero.rotation.y+=Math.atan2(Math.sin(d),Math.cos(d))*Math.min(1,dt*12)}
 G.solids.forEach(([x,z,r])=>{const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz);if(!G.walk&&d<r+.35&&d>0){p.x=x+dx/d*(r+.35);p.z=z+dz/d*(r+.35)}});
 if(G.walk){p.x*=.94;p.z+=(-44-p.z)*dt*.8;m=.6;hero.rotation.y=Math.PI}
 if(!G.walk){p.x=Math.max(-14,Math.min(14,p.x));p.z=Math.min(13,Math.max(G.n==4?-30:-32.5,p.z))}
 const on=!G.pads||G.walk||G.pads.some(([x,z,r])=>Math.hypot(p.x-x,p.z-z)<r+.2);G.vy-=20*dt;p.y+=G.vy*dt;G.ground=on&&p.y<=0&&p.y>-.6;if(G.ground){p.y=0;G.vy=0}
 if(p.y<-12){const safe=[G.pads[0],...G.items.filter(i=>i.off).map(i=>[i.obj.position.x,i.obj.position.z])].pop();p.set(safe[0],2,safe[1]);G.vy=0;say('الهوا رجّعك، جربي تاني.')}
 hero.position.copy(p);Hero.update(dt,G.walk?2.2:G.state=='play'?G.speed:0,G.ground?0:1)}
let last=0,frames=0,acc=0,tick=0;const A=V(),B=V();function loop(t){const dt=Math.min(.05,(t-last)/1000);last=t;if(!S||G.state=='load'||document.hidden)return;if(G.state=='menu'&&!G.burst&&tick++%10)return;if(G.state=='play'){frames++;acc+=dt;if(acc>=2){monitor(frames/acc);frames=acc=0}}if(++G.f%2==0){R.shadowMap.needsUpdate=true;if(G.sun){G.sun.position.set(G.p.x-18,24,G.p.z-4);G.sun.target.position.set(G.p.x,0,G.p.z-4)}}if(G.blob){G.blob.position.set(G.p.x,.11,G.p.z);G.blob.visible=G.ground}const paused=G.state=='menu'&&!G.burst;if(!paused)time.value+=dt;const e=time.value;step(dt);
 if(G.falls){const a=G.falls.geometry.attributes.position,u=G.falls.userData;for(let i=0;i<a.count;i++){let y=a.getY(i)-9*dt;if(y<u.y)y+=u.h;a.setY(i,y)}a.needsUpdate=true}
 if(G.leaves){const a=G.leaves.geometry.attributes.position;for(let i=0;i<a.count;i++){let y=a.getY(i)-dt*.6;if(y<0)y=10;a.setY(i,y);a.setX(i,a.getX(i)+Math.sin(e+i)*dt*.3)}a.needsUpdate=true}
 if(G.butter){G.butter.position.set(Math.sin(e*.7),Math.sin(e*2)*.3,Math.cos(e*.5))}
 G.near=null;let best=3;G.items.forEach((it,i)=>{const o=it.obj;if(o.userData.fly!==undefined){const a=e*2+o.userData.fly*2.1;o.position.lerp(A.set(G.done?Math.cos(a)*2:G.p.x+Math.cos(a),G.done?6:3,G.done?-30+Math.sin(a):G.p.z+Math.sin(a)),.05)}if(o.geometry&&o.geometry.type=='IcosahedronGeometry')o.rotation.y=e;const d=Math.hypot(o.position.x-G.p.x,o.position.z-G.p.z)-(G.n==4?3:0);if(!it.off&&d<best){best=d;G.near=it}});
 const pr=$('#prompt');pr.hidden=!(G.near&&G.state=='play');if(!pr.hidden)pr.textContent='E ← '+G.near.label;
 if(G.open&&gate)gate.forEach(h=>h.rotation.y+=(h.userData.s*1.7-h.rotation.y)*dt*.7);
 if(G.lid){G.lid.position.y+=(8-G.lid.position.y)*dt*.6;G.lid.rotation.z+=(-.8-G.lid.rotation.z)*dt}
 if(G.burst){G.burst.scale.addScalar(dt*.08);G.burst.position.z=20*(G.burst.scale.z-1);G.burst.rotation.y=0;G.petals.position.y-=dt*.5}
 if(G.state=='cine'&&G.cine){cam.position.lerp(G.cine.pos,dt*1.2);G.look.lerp(G.cine.look,dt*1.5)}else if(G.state=='play'){const r=6.5,h=Math.max(G.p.y,-2),sx=Math.sin(G.yaw)*Math.cos(G.pitch),sz=Math.cos(G.yaw)*Math.cos(G.pitch);let d=1.5;for(;d<r;d+=.4){const x=G.p.x+sx*d,z=G.p.z+sz*d;if(Math.abs(x)>16||G.solids.some(q=>Math.hypot(x-q[0],z-q[1])<q[2]+.4))break}cam.position.lerp(B.set(G.p.x+sx*d,h+1.6+d*Math.sin(G.pitch),G.p.z+sz*d),Math.min(1,dt*9));(G.look||(G.look=V())).set(G.p.x,h+1.6,G.p.z)}
 if(G.shake>0){G.shake-=dt*.4;cam.position.x+=rnd(-.08,.08)*Math.max(0,G.shake)}if(G.look)cam.lookAt(G.look);R.render(S,cam)}
function size(){R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?72:58;cam.updateProjectionMatrix()}
addEventListener('resize',size);size();
const key=e=>e.code=='Space'?' ':e.code.startsWith('Key')?e.code[3].toLowerCase():e.code.startsWith('Shift')?'shift':{ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d',Escape:'escape'}[e.code]||'';
addEventListener('keydown',e=>{const k=key(e);G.keys[k]=true;if(k==' '){e.preventDefault();jump()}if(k=='e'&&!e.repeat)act();if(k=='escape')pause()});addEventListener('keyup',e=>G.keys[key(e)]=false);addEventListener('blur',()=>G.keys={});document.addEventListener('visibilitychange',()=>document.hidden&&pause());
let drag;const c=$('#c');c.onpointerdown=e=>{drag=[e.pointerId,e.clientX,e.clientY];c.setPointerCapture(e.pointerId)};c.onpointermove=e=>{if(!drag||drag[0]!=e.pointerId)return;G.yaw-=(e.clientX-drag[1])*.006;G.pitch=Math.max(.05,Math.min(1.1,G.pitch+(e.clientY-drag[2])*.004));drag=[e.pointerId,e.clientX,e.clientY]};c.onpointerup=c.onpointercancel=()=>drag=null;
const joy=$('#joy'),stick=(x,y)=>{G.joy=[x,y];joy.firstChild.style.transform=`translate(${x*36}px,${y*36}px)`};
joy.onpointerdown=joy.onpointermove=e=>{if(e.type=='pointerdown')joy.setPointerCapture(e.pointerId);if(!joy.hasPointerCapture(e.pointerId))return;const r=joy.getBoundingClientRect(),x=(e.clientX-r.left-60)/45,y=(e.clientY-r.top-60)/45,l=Math.max(1,Math.hypot(x,y));stick(x/l,y/l)};joy.onpointerup=joy.onpointercancel=()=>stick(0,0);
$('#use').onpointerdown=$('#prompt').onclick=act;$('#jump').onpointerdown=jump;$('#pause').onclick=pause;
G.f=0;G.scale=1;
function monitor(f){const m=performance.memory;$('#perf').textContent=`${f.toFixed(0)} إطار/ث · ${(1000/f).toFixed(1)} مللي · ${R.info.render.calls} رسمة · ${R.info.render.triangles} مثلث${m?' · '+(m.usedJSHeapSize/1048576|0)+' م.ب':''}`;
 if(f<28&&G.scale>.6){G.scale-=.15;R.setPixelRatio(Math.min(devicePixelRatio,Q[G.quality][0])*G.scale);size()}else if(f<24){R.shadowMap.enabled=false;S.traverse(o=>{if(o.material)o.material.needsUpdate=true;if(o.isPoints)o.geometry.setDrawRange(0,o.geometry.attributes.position.count/2)})}}
const start=()=>{main();R.setAnimationLoop(loop);bootSet(100);window.booted=true;$('#retry').hidden=true;$('#boot').hidden=true};
Promise.race([Hero.load(),new Promise((r,j)=>setTimeout(()=>j(Error('model timeout')),15000))]).catch(e=>{console.warn(e);
 // fallback: keep the game playable if the model cannot load
 const g=new T.Group(),add1=(geo,c,y)=>{const o=new T.Mesh(geo,new T.MeshLambertMaterial({color:c}));o.position.y=y;g.add(o)};add1(new T.ConeGeometry(.5,1.4,12),'#d9838f',.7);add1(new T.SphereGeometry(.28,12,10),'#e8b99a',1.65);Hero.root=g;Hero.update=()=>{}}).then(start);
