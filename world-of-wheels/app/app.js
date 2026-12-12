{
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const use=n=>window.claude&&claude.use?claude.use(n).catch(()=>null):Promise.resolve(null);
const store={get(k,d){try{const v=localStorage.getItem('wow:'+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem('wow:'+k,JSON.stringify(v))}catch(e){}}};
const hex6=(v,d)=>{const m=String(v||'').match(/#?([0-9a-f]{6})\b/i);return m?parseInt(m[1],16):d};
const hexS=n=>'#'+n.toString(16).padStart(6,'0');
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
if(!window.THREE){document.body.insertAdjacentHTML('beforeend','<p style="position:fixed;top:90px;left:20px">The 3D engine failed to load. Check your connection and reload.</p>');throw 0}

// ================= PHOTOS (Wikimedia Commons, free licences) =================
let PHOTOS=[];const photosReady=fetch('data/photos.json').then(r=>r.json()).then(d=>{PHOTOS=d;return d}).catch(()=>[]);
const phBrand=(t,b)=>PHOTOS.find(p=>p.t===t&&String(p.b).toLowerCase()===String(b).toLowerCase())||PHOTOS.find(p=>String(p.b).toLowerCase()===String(b).toLowerCase());
const phName=n=>{const k=String(n).toLowerCase().replace(/[^a-z0-9]/g,'');return PHOTOS.find(p=>p.name.toLowerCase().replace(/[^a-z0-9]/g,'')===k)||PHOTOS.find(p=>{const q=p.name.toLowerCase().replace(/[^a-z0-9]/g,'').replace(/\d{4}$/,'');return q.length>5&&(k.includes(q)||q.includes(k))})};
const credit=p=>`Photo: ${p.name} by ${p.by||'unknown'}, ${p.lic}`;
// ================= NAVIGATION =================
const VIEWS=['home','explore','models','wallpapers','market','collectibles'];
let view='explore';
function show(v){if(!VIEWS.includes(v))v='home';const prev=view;view=v;
  VIEWS.forEach(n=>$('v-'+n).classList.toggle('on',n===v));document.body.classList.toggle('home',v==='home');
  if(v==='explore'&&prev==='home'){fit();ph=1.2;offX=0;cam.clearViewOffset()}if(v==='home')initHome();
  document.querySelectorAll('.nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));
  document.body.classList.toggle('ex',v==='explore');$('orb').style.display=v==='home'?'none':'';
  if(location.hash.slice(1)!==v)history.replaceState(null,'','#'+v);
  if(v==='wallpapers')initWalls();if(v==='market')initMarket();if(v==='collectibles')initToys();if(v==='models')initModels();}
document.querySelector('.nav').onclick=e=>{const b=e.target.closest('button');if(b)show(b.dataset.v)};
addEventListener('hashchange',()=>show(location.hash.slice(1)));

// ================= MATERIALS =================
const PAINT={gloss:{metalness:.55,roughness:.22,clearcoat:1,clearcoatRoughness:.05},matte:{metalness:.15,roughness:.7,clearcoat:0,clearcoatRoughness:.5},chrome:{metalness:1,roughness:.06,clearcoat:1,clearcoatRoughness:.02}};
// procedural textures: tyre tread, carbon-fibre twill, brushed metal
const canvasTex=(w,h,draw,rep)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(rep)t.repeat.set(rep[0],rep[1]);t.anisotropy=4;return t};
const TX={
  tread:canvasTex(512,128,(x,w,h)=>{x.fillStyle='#808080';x.fillRect(0,0,w,h);x.fillStyle='#202020';
    for(let i=0;i<64;i++){const X=i*w/64;x.beginPath();x.moveTo(X,h*.22);x.lineTo(X+5,h*.22);x.lineTo(X+11,h*.48);x.lineTo(X+6,h*.48);x.fill();x.beginPath();x.moveTo(X+6,h*.52);x.lineTo(X+11,h*.52);x.lineTo(X+5,h*.78);x.lineTo(X,h*.78);x.fill()}
    x.fillRect(0,h*.36,w,3);x.fillRect(0,h*.62,w,3)},[1,1]),
  carbon:canvasTex(64,64,(x,w,h)=>{for(let i=0;i<8;i++)for(let j=0;j<8;j++){const on=(i+j)%2;const g=x.createLinearGradient(i*8,j*8,i*8+(on?8:0),j*8+(on?0:8));g.addColorStop(0,on?'#2a2f36':'#15181d');g.addColorStop(1,on?'#16191e':'#2b3038');x.fillStyle=g;x.fillRect(i*8,j*8,8,8)}},[24,6]),
  brushed:canvasTex(256,256,(x,w,h)=>{x.fillStyle='#9aa1aa';x.fillRect(0,0,w,h);for(let i=0;i<1400;i++){x.fillStyle=`rgba(${Math.random()<.5?255:0},${Math.random()<.5?255:0},255,${Math.random()*.06})`;x.fillRect(Math.random()*w,Math.random()*h,Math.random()*80,1)}},[2,2])};
TX.tread.encoding=THREE.LinearEncoding;TX.carbon.encoding=THREE.sRGBEncoding;
const mats=(getPaint)=>({
  paint:()=>{const p=getPaint();return new THREE.MeshPhysicalMaterial(Object.assign({color:p.hex,side:THREE.DoubleSide},PAINT[p.finish]))},
  carbon:()=>new THREE.MeshPhysicalMaterial({color:0xffffff,map:TX.carbon,metalness:.35,roughness:.32,clearcoat:1,clearcoatRoughness:.05,side:THREE.DoubleSide}),
  glass:()=>new THREE.MeshPhysicalMaterial({color:0x060c14,metalness:.4,roughness:.03,clearcoat:1,transparent:true,opacity:.78,side:THREE.DoubleSide}),
  rubber:()=>new THREE.MeshStandardMaterial({color:0x151618,roughness:.82,bumpMap:TX.tread,bumpScale:.012,side:THREE.DoubleSide}),
  alloy:()=>new THREE.MeshStandardMaterial({color:0xd8dee5,metalness:1,roughness:.2,roughnessMap:TX.brushed}),
  dark:()=>new THREE.MeshStandardMaterial({color:0x22272e,metalness:.8,roughness:.42,side:THREE.DoubleSide}),
  plastic:()=>new THREE.MeshStandardMaterial({color:0x14181e,roughness:.55}),
  seat:()=>new THREE.MeshStandardMaterial({color:0x1d232c,roughness:.8}),
  disc:()=>new THREE.MeshStandardMaterial({color:0x8c939c,metalness:1,roughness:.34,roughnessMap:TX.brushed}),
  amber:()=>new THREE.MeshStandardMaterial({color:0xffb547,metalness:.3,roughness:.3}),
  glow:(c,i)=>new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:i||2})});
const envScene=()=>{const env=new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(20,32,16),new THREE.MeshBasicMaterial({color:0x0b121b,side:THREE.BackSide})));
  const panel=(w,h,c,x,y,z,rx,ry)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide}));m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,0);env.add(m)};
  panel(14,5,0xb8c4d0,0,9,0,Math.PI/2);panel(10,1.2,0x3be8ff,-9,3,0,0,Math.PI/2);panel(10,1.2,0xff6ad5,9,3,0,0,-Math.PI/2);panel(8,3,0xbfd6ff,0,4,-9);panel(8,2,0xffe2b8,0,3,9,0,Math.PI);return env};

// ================= EXPLORE (3D) =================
const stage=$('stage');
const R=new THREE.WebGLRenderer({antialias:true,alpha:true});
R.setPixelRatio(Math.min(devicePixelRatio,2));R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=.95;
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;stage.appendChild(R.domElement);
const S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(38,1,.1,100);
S.environment=new THREE.PMREMGenerator(R).fromScene(envScene(),.04).texture;
{const bgc=new THREE.Color(0x070a10).convertSRGBToLinear();S.background=bgc;S.fog=new THREE.Fog(bgc,14,30)}
let composer=null,outline=null;
if(THREE.EffectComposer&&THREE.OutlinePass&&THREE.GammaCorrectionShader){try{composer=new THREE.EffectComposer(R);composer.addPass(new THREE.RenderPass(S,cam));
  if(THREE.OutlinePass){outline=new THREE.OutlinePass(new THREE.Vector2(512,512),S,cam);Object.assign(outline,{edgeStrength:3.2,edgeGlow:.7,edgeThickness:1.4});outline.visibleEdgeColor.set(0x3be8ff);outline.hiddenEdgeColor.set(0x165a68);composer.addPass(outline)}
  composer.addPass(new THREE.ShaderPass(THREE.GammaCorrectionShader))}catch(e){composer=null}}
S.add(new THREE.HemisphereLight(0x9fdfff,0x0a0d12,.5));
const sun=new THREE.DirectionalLight(0xffffff,1.6);sun.position.set(4,8,5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5});sun.shadow.bias=-.0004;S.add(sun);
const rim=new THREE.DirectionalLight(0x3be8ff,.7);rim.position.set(-6,3,-4);S.add(rim);
const shp=new THREE.Mesh(new THREE.PlaneGeometry(30,30),new THREE.ShadowMaterial({opacity:.55}));shp.rotation.x=-Math.PI/2;shp.receiveShadow=true;S.add(shp);
if(THREE.Reflector){const rf=new THREE.Reflector(new THREE.CircleGeometry(3.4,96),{clipBias:.003,textureWidth:1024,textureHeight:1024,color:0x3a434c});rf.rotation.x=-Math.PI/2;rf.position.y=-.006;S.add(rf)}
const disc=new THREE.Mesh(new THREE.CircleGeometry(3.4,96),new THREE.MeshStandardMaterial({color:0x0a0f16,metalness:.3,roughness:.55,transparent:true,opacity:THREE.Reflector?.86:.92}));disc.rotation.x=-Math.PI/2;disc.position.y=-.002;disc.receiveShadow=true;S.add(disc);
[[3.4,0x3be8ff,.9],[3.0,0x3be8ff,.25],[2.2,0xff6ad5,.18]].forEach(([r,c,o])=>{const g=new THREE.Mesh(new THREE.RingGeometry(r-.015,r,160),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o}));g.rotation.x=-Math.PI/2;g.position.y=.002;S.add(g)});
let paintHex=0x3be8ff,finish='gloss';
const M=mats(()=>({hex:paintHex,finish}));
const car=new THREE.Group();S.add(car);
const parts=[],Vv=(x,y,z)=>new THREE.Vector3(x,y,z);
const add=(name,sys,desc,col,obj,dir,dist,o={})=>{const grp=new THREE.Group();grp.add(obj);car.add(grp);
  const p={id:parts.length,name,sys,desc,col,grp,dir:dir.lengthSq()?dir.clone().normalize():dir.clone(),dist,isPaint:!!o.paint,isShell:!!o.shell,meshes:[]};
  grp.traverse(m=>{if(m.isMesh){m.userData.p=p;p.meshes.push(m);const mt=m.material;m.userData.base={e:mt.emissive?mt.emissive.getHex():0,ei:mt.emissiveIntensity||0,op:mt.opacity,tr:mt.transparent}}});
  parts.push(p);return p};
let veh='coupe',VEH=null,sel=null,hov=null,iso=false,xray=false,exT=0,exNow=1,scan=reduce?1:0;
const beam=new THREE.Mesh(new THREE.BoxGeometry(.02,2.4,2.8),new THREE.MeshBasicMaterial({color:0x3be8ff,transparent:true,opacity:.55}));S.add(beam);
let th=.75,ph=1.2,rad=9,tgt=Vv(0,.62,0),auto=true,idle=0,fitted=false,mouseY=0,offX=0;
addEventListener('pointermove',e=>{mouseY=(e.clientY/innerHeight-.5)});
const fit=()=>{const hf=Math.tan(cam.fov*Math.PI/360)*Math.min(cam.aspect,1.6),L=VEH?VEH.L:4.4;rad=Math.min(18,Math.max(L*1.9,(L*(cam.aspect<1?.66:.95))/hf));tgt.y=VEH&&VEH.kind?.55:.62};

// ================= PRO MODEL (glTF) =================
const PRO_URL='/_blob/cce8245ed269f27b8ab0e28f5e0692c3';
let PRO=null,proLoading=null;
const PRO_PARTS=[
 ['Body shell','Structure','The car’s main shell and pillars: carbon-composite panels over a stiff safety cage.','#3be8ff',['__root'],[0,0,0],0,1,1],
 ['Windscreen','Structure','Laminated windscreen with its gasket and hidden wipers.','#9df3ff',['BodyWindshield','BodyWindshieldGasket','BodyWindshieldWipers','BodyWindshieldWipersBase'],[0,1,0],.6,0,1],
 ['Roof panel','Body panels','Contrast-colour roof panel that floats over the blacked-out pillars.','#3be8ff',['BodyRoofPanel'],[0,1,0],1.1,0,1],
 ['Bonnet & headlights','Body panels','Front clamshell carrying the LED headlights and the top air vent.','#3be8ff',['BodyHood'],[.35,1,0],1.0,1,1],
 ['Rear hatch & tail lights','Body panels','Rear clamshell with the rear glass, full-width tail lights and indicators.','#ff2a4d',['BodyRearPanelsColor1'],[-.45,1,0],.95,1,1],
 ['Left door','Body panels','Door with its window, mirror, flush handle and trimmed inner panel.','#3be8ff',['BodyDoorLColor1'],'side',1.0,1,1],
 ['Right door','Body panels','Door with its window, mirror, flush handle and trimmed inner panel.','#3be8ff',['BodyDoorRColor1'],'side',1.0,1,1],
 ['Powertrain','Powertrain','The drive unit: it turns stored energy into torque for the wheels.','#3be8ff',['Engine'],[0,1,0],1.7,0,0],
 ['Dashboard','Interior','Wraparound dash with the driver display and centre panel.','#3be8ff',['InteriorDashMid','InteriorDashSides','InteriorSteeringDash','InteriorSteeringDashColumn','InteriorMid'],[.2,1,0],1.25,0,0],
 ['Steering yoke','Interior','Yoke-style steering wheel with integrated controls.','#e8eef5',['InteriorSteeringCylinder','InteriorSteeringBase','InteriorSteeringHandleL','InteriorSteeringHandleR'],[0,1,0],1.7,0,0],
 ['Seats','Interior','Sculpted bucket seats on lightweight frames.','#ff6ad5',['InteriorSeatsColor1','InteriorSeatsColor2','InteriorSeatsFrame1','InteriorSeatsFrame2'],[0,1,0],1.4,0,0],
 ['Floor & pedals','Interior','Floor pan, mats and the accelerator and brake pedals.','#8e9aa8',['InteriorFloor','InteriorFloormats','InteriorPedalAccel','InteriorPedalAccelArm','InteriorPedalBrake','InteriorPedalBrakeArm'],[0,1,0],.6,0,0],
 ['Number plate','Body panels','Registration plate mount.','#8e9aa8',['License Plate'],'end',.8,0,0],
 ...[['Front left','FrontL'],['Front right','FrontR'],['Rear left','RearL'],['Rear right','RearR']].flatMap(([n,k])=>[
   [n+' brake','Brakes','Brake disc and caliper. The caliper squeezes pads onto the disc to turn speed into heat.','#ffb547',['Wheel'+k+'BrakeDisc','Wheel'+k+'BrakePad'],'side',.7,0,0],
   [n+' wheel','Wheels','Multi-spoke alloy wheel with a low-profile performance tyre.','#cfd6de',['Wheel'+k],'side',1.3,0,0]])];
function loadPro(onp){if(PRO)return Promise.resolve(PRO);if(proLoading)return proLoading;
  proLoading=new Promise((res,rej)=>{if(!THREE.GLTFLoader)return rej(new Error('no loader'));
    const _b=atob(window.WOW_PRO_B64||'');const _u=new Uint8Array(_b.length);for(let i=0;i<_b.length;i++)_u[i]=_b.charCodeAt(i);if(onp)onp(1);
    new THREE.GLTFLoader().parse(_u.buffer,'',g=>{const sc=g.scene;
      const box=new THREE.Box3().setFromObject(sc),sz=box.getSize(new THREE.Vector3()),c=box.getCenter(new THREE.Vector3());
      const along=sz.x>=sz.z?'x':'z';const hl=sc.getObjectByName('BodyHeadlights');const hc=hl?new THREE.Box3().setFromObject(hl).getCenter(new THREE.Vector3()):c.clone().add(new THREE.Vector3(1,0,1));
      const norm=new THREE.Group(),inner=new THREE.Group();inner.add(sc);sc.position.sub(c);sc.position.y+=sz.y/2;
      let rot=0;if(along==='x')rot=hc.x>c.x?0:Math.PI;else rot=hc.z>c.z?Math.PI/2:-Math.PI/2;
      inner.rotation.y=rot;const s=4.4/Math.max(sz.x,sz.z);inner.scale.setScalar(s);norm.add(inner);
      norm.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
      norm.updateMatrixWorld(true);const b2=new THREE.Box3().setFromObject(norm);norm.position.y-=b2.min.y;
      PRO={norm,W:(b2.max.z-b2.min.z)/2};res(PRO)},e=>{proLoading=null;rej(e)})});
  return proLoading}
function assemblePro(){const root=PRO.norm.clone(true);car.add(root);root.updateMatrixWorld(true);
  root.traverse(o=>{if(o.isMesh){const m=o.material=o.material.clone();const nm=m.name||'';
    if(/^Paint 1/.test(nm)){o.userData.paintable=true;m.color.setHex(paintHex);Object.assign(m,PAINT[finish])}
    else if(/^Paint 2/.test(nm)){m.color.setHex(0x23262c);m.metalness=.6;m.roughness=.3}
    if(/Glass|Mirror/.test(nm)&&m.isMeshPhysicalMaterial||m.transmission>0){m.transmission=0;m.transparent=true;m.opacity=/Mirror/.test(nm)?1:.42;m.color.setHex(/Mirror/.test(nm)?0xcfd6de:0x0a1118);m.metalness=/Mirror/.test(nm)?1:.3;m.roughness=.04;m.depthWrite=!/Glass/.test(nm);m.needsUpdate=true}}});
  const take=names=>{const h=new THREE.Group();car.add(h);names.forEach(n=>{const o=n==='__root'?root:root.getObjectByName(n);if(o)h.attach(o)});car.remove(h);return h};
  const ordered=PRO_PARTS.filter(p=>p[4][0]!=='__root').concat(PRO_PARTS.filter(p=>p[4][0]==='__root'));
  const made=[];
  ordered.forEach(([name,sys,desc,col,names,dir,dist,paint,shell])=>{const h=take(names);if(!h.children.length)return;
    let d;if(Array.isArray(dir))d=Vv(...dir);else{const cc=new THREE.Box3().setFromObject(h).getCenter(new THREE.Vector3());d=dir==='side'?Vv(0,.06,Math.sign(cc.z)||1):Vv(Math.sign(cc.x)||1,0,0)}
    made.push([name,sys,desc,col,h,d,dist,{paint:!!paint,shell:!!shell}])});
  car.remove(root);
  PRO_PARTS.forEach(p=>{const m=made.find(x=>x[0]===p[0]);if(m)add(...m)});
  return WOW_VEH.pro}
function build(type){
  if(!WOW_VEH[type])return false;
  if(WOW_VEH[type].kind==='gltf'&&!PRO){$('toast').style.opacity=1;$('toast').textContent='Loading pro model…';
    loadPro(f=>{$('toast').textContent='Loading pro model '+Math.round(f*100)+'%'}).then(()=>build(type)).catch(()=>{$('toast').textContent='Couldn’t load the pro model. Check your connection.'});
    document.querySelectorAll('#vbar .chip[data-t]').forEach(b=>b.classList.toggle('on',b.dataset.t===type));return true}
  deselect();
  parts.forEach(p=>p.grp.traverse(m=>{if(m.isMesh||m.isLine){if(!(VEH&&VEH.kind==='gltf'))m.geometry.dispose();m.material.dispose()}}));
  while(car.children.length)car.remove(car.children[0]);parts.length=0;
  veh=type;VEH=WOW_VEH[type].kind==='gltf'?assemblePro():WOW_BUILD(type,{M,add});
  $('vcred').innerHTML=WOW_VEH[type].kind==='gltf'?'Model: “Car Concept” by Eric Chadwick, Darmstadt Graphics Group, via Khronos · <a href="https://creativecommons.org/licenses/by/4.0/" style="color:var(--mute)">CC BY 4.0</a> · logos removed':'';
  document.querySelectorAll('#vbar .chip[data-t]').forEach(b=>b.classList.toggle('on',b.dataset.t===type));
  $('vname').textContent=VEH.name;renderList();if(xray)setXray(true);
  if(!reduce){scan=0;exNow=1;beam.visible=true}fit();
  $('toast').style.opacity=1;$('toast').textContent='Scanning…';clearTimeout(build.t1);clearTimeout(build.t2);
  build.t1=setTimeout(()=>{$('toast').textContent='Identified: '+VEH.name+' · tap any part'},1500);build.t2=setTimeout(()=>{$('toast').style.opacity=0},5000);
  return true}
$('vbar').innerHTML=Object.entries(WOW_VEH).map(([k,v])=>`<button class="chip" data-t="${k}">${v.label}</button>`).join('')+
  '<span class="sp"></span><button class="chip" id="partsBtn" aria-expanded="false">Parts</button><button class="chip" id="xray" aria-pressed="false">X-ray</button><button class="chip on" id="spin" aria-pressed="true">Auto-spin</button>';
$('vbar').onclick=e=>{const b=e.target.closest('[data-t]');if(b)build(b.dataset.t)};
function renderList(){const groups=[...new Set(parts.map(p=>p.sys))];
  $('listIn').innerHTML=groups.map(g=>`<div class="g">${esc(g)}</div>`+parts.filter(p=>p.sys===g).map(p=>`<button data-id="${p.id}"><i style="background:${p.col}"></i>${esc(p.name)}</button>`).join('')).join('')}
$('listIn').onclick=e=>{const b=e.target.closest('button');if(b){select(parts[+b.dataset.id]);if(innerWidth<=860)toggleList(false)}};
const toggleList=o=>{$('list').classList.toggle('open',o);$('partsBtn').setAttribute('aria-expanded',o)};
$('partsBtn').onclick=()=>toggleList(!$('list').classList.contains('open'));
const place=()=>{cam.position.set(tgt.x+rad*Math.sin(ph)*Math.cos(th),tgt.y+rad*Math.cos(ph),tgt.z+rad*Math.sin(ph)*Math.sin(th));cam.lookAt(tgt)};
const cv=R.domElement,ptr=new Map();let down=null,pinch=0;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);down={moved:0};idle=0});
cv.addEventListener('pointermove',e=>{if(!ptr.has(e.pointerId)){hover(e);return}
  const [px,py]=ptr.get(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);
  if(ptr.size===2){const [a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)rad=Math.min(22,Math.max(1.6,rad*pinch/d));pinch=d;if(down)down.moved=99;return}
  const dx=e.clientX-px,dy=e.clientY-py;if(down)down.moved+=Math.abs(dx)+Math.abs(dy);th+=dx*.008;ph=Math.min(1.5,Math.max(.35,ph-dy*.006));idle=0});
const up=e=>{ptr.delete(e.pointerId);if(ptr.size<2)pinch=0;if(down&&down.moved<6&&ptr.size===0)pick(e);if(!ptr.size)down=null};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{e.preventDefault();rad=Math.min(22,Math.max(1.6,rad*(1+e.deltaY*.001)));idle=0},{passive:false});
const ray=new THREE.Raycaster(),nd=new THREE.Vector2();ray.params.Line.threshold=.01;
const hit=e=>{const r=cv.getBoundingClientRect();nd.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(nd,cam);
  for(const h of ray.intersectObjects(parts.filter(p=>p.grp.visible).flatMap(p=>p.meshes),false)){const p=h.object.userData.p;if(xray&&p.isShell)continue;return p}return null};
const hover=e=>{if(matchMedia('(hover:none)').matches)return;const p=hit(e);if(p!==hov){hov=p;paintStates()}cv.style.cursor=p?'pointer':'grab'};
const pick=e=>{const p=hit(e);p?select(p):deselect()};
const paintStates=()=>{if(outline)outline.selectedObjects=sel?[sel.grp]:hov?[hov.grp]:[];parts.forEach(p=>p.meshes.forEach(m=>{const b=m.userData.base,mt=m.material;if(!mt.emissive)return;
  if(p===sel&&!outline){mt.emissive.setHex(0x3be8ff);mt.emissiveIntensity=.55}else if(p===sel){mt.emissive.setHex(0x3be8ff);mt.emissiveIntensity=.12}else if(p===hov&&!outline){mt.emissive.setHex(0x3be8ff);mt.emissiveIntensity=.25}else{mt.emissive.setHex(b.e);mt.emissiveIntensity=b.ei}}))};
function select(p){sel=p;$('cSys').textContent=p.sys;$('cName').textContent=p.name;$('cDesc').textContent=p.desc;$('shops').classList.remove('show');$('card').classList.add('show');
  document.querySelectorAll('#listIn button').forEach(b=>b.classList.toggle('sel',+b.dataset.id===p.id));
  $('tag').textContent=p.name;$('tag').style.display='block';paintStates();if(iso)isolate(true);auto=false;setSpin()}
function deselect(){sel=null;$('card').classList.remove('show');$('tag').style.display='none';document.querySelectorAll('#listIn button').forEach(b=>b.classList.remove('sel'));if(iso)isolate(false);paintStates()}
$('close').onclick=deselect;
function isolate(on){iso=on;$('focusBtn').textContent=on?'Show all':'Isolate';parts.forEach(p=>p.grp.visible=!on||p===sel)}
$('focusBtn').onclick=()=>isolate(!iso);
$('findBtn').onclick=()=>{$('shops').innerHTML='<small>Sample results. The full app shows live stock and prices near you.</small>'+
  [['Northside Motor Parts','0.6 mi · in stock'],['Teesway Garage','1.4 mi · can fit it today'],['Riverside Breakers','2.9 mi · used, tested']].map(([a,b])=>`<div><span>${a}</span><small>${b}</small></div>`).join('');$('shops').classList.add('show')};
const ex2=$('explode');ex2.oninput=()=>{exT=ex2.value/100;$('exV').textContent=ex2.value+'%';idle=0};
const setExplode=v=>{v=Math.round(Math.min(100,Math.max(0,v)));ex2.value=v;ex2.oninput()};
function setXray(on){xray=on;$('xray').classList.toggle('on',xray);$('xray').setAttribute('aria-pressed',xray);
  parts.forEach(p=>{if(!p.isShell)return;p.meshes.forEach(m=>{const b=m.userData.base;m.material.transparent=xray||b.tr;m.material.opacity=xray?.1:b.op;m.material.depthWrite=!xray;m.castShadow=!xray})})}
$('xray').onclick=()=>setXray(!xray);
const setSpin=()=>{$('spin').classList.toggle('on',auto);$('spin').setAttribute('aria-pressed',auto)};
$('spin').onclick=()=>{auto=!auto;setSpin()};
const SW=[['Volt cyan',0x3be8ff],['Plasma pink',0xff3dcb],['Solar amber',0xffb547],['Ultra violet',0x8b5cff],['Acid lime',0xb6ff3b],['Pearl white',0xeef2f6],['Carbon black',0x15191f]];
$('sw').innerHTML=SW.map(([n,c],i)=>`<button aria-label="${n}" title="${n}" data-i="${i}" class="${i?'':'on'}" style="background:${hexS(c)}"></button>`).join('');
const repaint=()=>parts.forEach(p=>{if(!p.isPaint)return;p.meshes.forEach(m=>{if(VEH&&VEH.kind==='gltf'&&!m.userData.paintable)return;if(!m.material.isMeshPhysicalMaterial||m.material.opacity<.7&&!xray)return;if(m.material.color.getHex()===0x060c14)return;m.material.color.setHex(paintHex);Object.assign(m.material,PAINT[finish]);m.material.needsUpdate=true})});
let setPaint=(hex,f)=>{if(hex!=null)paintHex=hex;if(f&&PAINT[f])finish=f;
  document.querySelectorAll('#sw button').forEach(x=>x.classList.toggle('on',SW[+x.dataset.i][1]===paintHex));
  document.querySelectorAll('#fin button').forEach(x=>x.classList.toggle('on',x.dataset.f===finish));repaint()};
$('sw').onclick=e=>{const b=e.target.closest('button');if(b)setPaint(SW[+b.dataset.i][1])};
$('fin').onclick=e=>{const b=e.target.closest('button');if(b)setPaint(null,b.dataset.f)};
const size=()=>{const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;R.setSize(w,h,false);if(composer){composer.setPixelRatio(R.getPixelRatio());composer.setSize(w,h)}cam.aspect=w/h;cam.fov=w<h?50:38;cam.updateProjectionMatrix();if(!fitted){fit();fitted=true}};
new ResizeObserver(size).observe(stage);
const ctr=new THREE.Box3(),cv3=Vv(0,0,0);let t0=performance.now();
const loop=now=>{requestAnimationFrame(loop);const dt=Math.min(.05,(now-t0)/1000);t0=now;
  if((view!=='explore'&&view!=='home')||document.hidden)return;
  const L=VEH.L;
  if(scan<1){scan=Math.min(1,scan+dt/1.8);beam.position.x=(L/2+.5)-(L+1)*scan;beam.scale.set(1,VEH.kind&&VEH.kind!=='gltf'?.6:1,VEH.kind&&VEH.kind!=='gltf'?.4:1);beam.material.opacity=.55*(1-scan*scan);if(scan>=1)beam.visible=false}
  if(view==='home'){scan=1;beam.visible=false}
  const goal=view==='home'?0:scan<1?1-scan*.2:exT;exNow+=(goal-exNow)*Math.min(1,dt*(scan<1?3:6));const e=exNow*exNow*(3-2*exNow);
  parts.forEach(p=>p.grp.position.copy(p.dir).multiplyScalar(p.dist*e));
  idle+=dt;if(view==='home'){if(!reduce)th+=dt*.12;const want=Math.min(18,VEH.L*(cam.aspect<1?2.9:1.75));rad+=(want-rad)*Math.min(1,dt*2);ph+=(1.34+mouseY*.08-ph)*Math.min(1,dt*2);tgt.y+=(.48-tgt.y)*Math.min(1,dt*2);
    const W=stage.clientWidth,H=stage.clientHeight;if(cam.aspect>1.1){offX+=(-W*.17-offX)*Math.min(1,dt*2)}else offX+=(0-offX)*Math.min(1,dt*2);cam.setViewOffset(W,H,offX,cam.aspect>1.1?-H*.04:H*.3,W,H)}
  else{if(auto&&idle>1.2&&!reduce)th+=dt*.25;if(Math.abs(offX)>1){offX+=(0-offX)*Math.min(1,dt*4);cam.setViewOffset(stage.clientWidth,stage.clientHeight,offX,0,stage.clientWidth,stage.clientHeight)}else if(cam.view&&cam.view.enabled){offX=0;cam.clearViewOffset()}}place();
  if(sel&&sel.grp.visible){ctr.setFromObject(sel.grp).getCenter(cv3);cv3.y=ctr.max.y;cv3.project(cam);const r=cv.getBoundingClientRect();$('tag').style.left=(r.left+(cv3.x+1)/2*r.width)+'px';$('tag').style.top=(r.top+(1-cv3.y)/2*r.height)+'px'}
  composer?composer.render():R.render(S,cam)};
build('coupe');size();requestAnimationFrame(loop);
let userPicked=false;$('vbar').addEventListener('click',e=>{if(e.target.closest('[data-t]'))userPicked=true});
setTimeout(()=>loadPro().then(()=>{if(!userPicked&&veh==='coupe'){build('pro')}}).catch(()=>{}),400);

// ================= STUDIO RENDERER (wallpapers, listings, models) =================
let SR=null,SRenv=null;
const studio=()=>{if(SR)return SR;SR=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});SR.outputEncoding=THREE.sRGBEncoding;SR.toneMapping=THREE.ACESFilmicToneMapping;SR.toneMappingExposure=1;
  SR.shadowMap.enabled=true;SR.shadowMap.type=THREE.PCFSoftShadowMap;SRenv=new THREE.PMREMGenerator(SR).fromScene(envScene(),.04).texture;return SR};
const VKEYS=Object.keys(WOW_VEH).filter(k=>!WOW_VEH[k].kind||WOW_VEH[k].kind!=='gltf');
function renderScene(p,w,h,type='image/jpeg'){
  const r=studio();r.setPixelRatio(1);r.setSize(w,h,false);
  const sc=new THREE.Scene();sc.environment=SRenv;
  const top=hex6(p.skyTop,0x0b0f1a),bot=hex6(p.skyBottom,0x2a1040),glow=hex6(p.glow,0xff3dcb),light=hex6(p.light,0xffffff),floor=hex6(p.floor,0x0a0d12);
  const c=document.createElement('canvas');c.width=64;c.height=512;const x=c.getContext('2d');const gr=x.createLinearGradient(0,0,0,512);gr.addColorStop(0,hexS(top));gr.addColorStop(1,hexS(bot));x.fillStyle=gr;x.fillRect(0,0,64,512);
  const bg=new THREE.CanvasTexture(c);bg.encoding=THREE.sRGBEncoding;sc.background=bg;
  if(p.sun){const sc2=document.createElement('canvas');sc2.width=sc2.height=256;const y=sc2.getContext('2d');const rg=y.createRadialGradient(128,128,0,128,128,128);
    const sc3=hexS(hex6(p.sunColor,0xffb547));rg.addColorStop(0,'#ffffff');rg.addColorStop(.18,sc3);rg.addColorStop(.45,sc3+'55');rg.addColorStop(1,sc3+'00');y.fillStyle=rg;y.fillRect(0,0,256,256);
    const st=new THREE.CanvasTexture(sc2);const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:st,depthWrite:false,fog:false}));sp.scale.set(14,14,1);sp.position.set(-14,3.5,-26);sc.add(sp)}
  if(p.stars){const pos=[];for(let i=0;i<600;i++){const a=Math.random()*Math.PI*2,e=.08+Math.random()*1.2;pos.push(Math.cos(a)*40*Math.cos(e),40*Math.sin(e),Math.sin(a)*40*Math.cos(e))}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));sc.add(new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:.12,fog:false})))}
  sc.fog=new THREE.Fog(bot,8+(1-(+p.fog||.4))*14,34);
  const fl=new THREE.Mesh(new THREE.CircleGeometry(40,64),new THREE.MeshStandardMaterial({color:floor,metalness:.55,roughness:Math.min(.9,Math.max(.08,p.wet?.12:.4))}));fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;sc.add(fl);
  [[3.2,.9],[4.4,.35]].forEach(([rr,o])=>{const g=new THREE.Mesh(new THREE.RingGeometry(rr-.02,rr,128),new THREE.MeshBasicMaterial({color:glow,transparent:true,opacity:o}));g.rotation.x=-Math.PI/2;g.position.y=.003;sc.add(g)});
  sc.add(new THREE.HemisphereLight(top,floor,.55));
  const key=new THREE.DirectionalLight(light,1.9);key.position.set(5,8,6);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-5,right:5,top:5,bottom:-5});sc.add(key);
  const rl=new THREE.DirectionalLight(glow,1.6);rl.position.set(-6,2.5,-5);sc.add(rl);const rl2=new THREE.PointLight(glow,1.4,9);rl2.position.set(0,.3,0);sc.add(rl2);
  const grp=new THREE.Group();let VV;
  if(p.vehicle==='pro'&&PRO){const c3=PRO.norm.clone(true);c3.traverse(o=>{if(o.isMesh){const m=o.material=o.material.clone();const nm=m.name||'';
      if(/^Paint 1/.test(nm)){m.color.setHex(hex6(p.paint,0x3be8ff));Object.assign(m,PAINT[PAINT[p.finish]?p.finish:'gloss'])}else if(/^Paint 2/.test(nm)){m.color.setHex(0x23262c)}
      if(/Glass/.test(nm)||m.transmission>0){m.transmission=0;m.transparent=true;m.opacity=.42;m.color.setHex(0x0a1118);m.roughness=.04;m.depthWrite=false}}});grp.add(c3);VV=WOW_VEH.pro}
  else{const type2=VKEYS.includes(p.vehicle)?p.vehicle:'coupe';VV=WOW_BUILD(type2,{M:mats(()=>({hex:hex6(p.paint,0x3be8ff),finish:PAINT[p.finish]?p.finish:'gloss'})),add:(n,s,d,co,obj)=>grp.add(obj)})}
  grp.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});sc.add(grp);
  const asp=w/h,portrait=asp<1,c2=new THREE.PerspectiveCamera(portrait?42:30,asp,.1,120);
  const ang=((+p.angle||35)%360)*Math.PI/180,hgt={low:.35,eye:1.1,high:2.4}[p.height]||1.1;
  const hf=Math.tan(c2.fov*Math.PI/360)*Math.min(asp,1.6),dist=Math.max(VV.L*1.25,VV.kind?3.3:0,(VV.L*(portrait?.5:.62))/hf)*(p.close?0.85:1);
  c2.position.set(Math.cos(ang)*dist,hgt*(VV.kind?.7:1),Math.sin(ang)*dist);c2.lookAt(0,portrait?VV.L*.36:(VV.kind?.55:.6),0);
  r.render(sc,c2);const url=r.domElement.toDataURL(type,.9);
  const keep=p.vehicle==='pro'&&PRO;sc.traverse(o=>{if(o.geometry&&!(keep&&o.isMesh&&grp.getObjectById(o.id)))o.geometry.dispose();if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(m.map&&!keep)m.map.dispose();m.dispose()})}});bg.dispose();
  return url}
const later=f=>new Promise(res=>setTimeout(()=>res(f()),30));
const STUDIO={skyTop:'#f3f5f8',skyBottom:'#d9dee5',floor:'#e9edf2',glow:'#c9d2dc',light:'#ffffff',fog:.2,height:'eye',angle:35};

// ================= WALLPAPERS =================
const WALL_PRESETS=[
  {title:'Neon rain',vehicle:'moto',paint:'#15191f',finish:'matte',skyTop:'#0a0418',skyBottom:'#4a0f45',floor:'#0b0710',glow:'#ff3dcb',light:'#9fdfff',wet:1,angle:30,height:'low',fog:.6},
  {title:'Golden hour',vehicle:'suv',paint:'#eef2f6',finish:'gloss',skyTop:'#1d2a4a',skyBottom:'#ff9a4a',floor:'#2a1a12',glow:'#ffb547',light:'#ffd9a8',sun:1,sunColor:'#ffb547',angle:140,height:'eye',fog:.5},
  {title:'Arctic electric',vehicle:'ev',paint:'#3be8ff',finish:'chrome',skyTop:'#9fd4ff',skyBottom:'#eaf6ff',floor:'#dfeaf2',glow:'#3be8ff',light:'#ffffff',angle:215,height:'eye',fog:.3},
  {title:'Midnight GT',vehicle:'coupe',paint:'#8b5cff',finish:'gloss',skyTop:'#02030a',skyBottom:'#101a3a',floor:'#05070c',glow:'#3be8ff',light:'#cfe6ff',stars:1,angle:320,height:'low',fog:.4},
  {title:'Sunset ride',vehicle:'cycle',paint:'#ff3dcb',finish:'gloss',skyTop:'#2b1055',skyBottom:'#ff7b54',floor:'#1a0d1f',glow:'#ffb547',light:'#ffc49a',sun:1,sunColor:'#ff7b54',angle:90,height:'eye',fog:.5,close:1},
  {title:'Acid track',vehicle:'hatch',paint:'#b6ff3b',finish:'gloss',skyTop:'#050806',skyBottom:'#14301a',floor:'#070a07',glow:'#b6ff3b',light:'#ffffff',angle:25,height:'high',fog:.5}];
let walls=[],wallsInit=false,wFmt='phone';
const wallTile=(w,i)=>`<button class="wall${w.fmt==='desktop'?' wide':''}${w.url?'':' busy'}" data-i="${i}" aria-label="${esc(w.title)}">${w.url?`<img src="${w.url}" alt="">`:''}<span>${esc(w.title)}</span></button>`;
const drawWalls=()=>{$('wGrid').innerHTML=walls.map(wallTile).join('')};
async function initWalls(){if(wallsInit)return;wallsInit=true;walls=WALL_PRESETS.map(p=>Object.assign({fmt:'phone'},p));drawWalls();
  await Promise.race([loadPro().catch(()=>{}),new Promise(r=>setTimeout(r,8000))]);if(PRO)walls.forEach(w=>{if(w.title==='Midnight GT'||w.title==='Arctic electric')w.vehicle='pro'});
  for(const w of walls){await later(()=>{w.url=renderScene(w,540,1170)});drawWalls()}}
$('wFmt').onclick=e=>{const b=e.target.closest('[data-f]');if(!b)return;wFmt=b.dataset.f;document.querySelectorAll('#wFmt .chip').forEach(x=>x.classList.toggle('on',x===b))};
$('wGrid').onclick=e=>{const b=e.target.closest('.wall');if(!b)return;const w=walls[+b.dataset.i];if(!w||!w.url)return;
  openModal(`<h2 style="font-size:20px;margin:0 50px 12px 0">${esc(w.title)}</h2><img id="lbImg" src="${w.url}" alt="${esc(w.title)}">
   <div class="row" style="margin-top:12px"><button class="btn pk" id="lbDl">Save image</button><button class="btn gh" id="lbHi">Render in high resolution</button><button class="btn gh" id="lb3d">Open in Explore</button><button class="fav" id="lbFav"></button><span class="sample" id="lbMsg"></span></div>`);
  $('lbDl').onclick=()=>saveImg(w.hi||w.url,(w.title||'wallpaper').replace(/[^a-z0-9]+/gi,'-')+'.jpg');
  $('lbHi').onclick=async()=>{$('lbMsg').textContent='Rendering…';const [W,H]=w.fmt==='desktop'?[2560,1440]:[1290,2796];w.hi=await later(()=>renderScene(w,W,H));$('lbImg').src=w.hi;$('lbMsg').textContent=`${W} × ${H} ready`};
  $('lb3d').onclick=()=>{closeModal();show('explore');userPicked=true;build(w.vehicle);setPaint(hex6(w.paint,paintHex),w.finish)};
  const wp=Object.assign({},w);delete wp.url;delete wp.hi;favBtn($('lbFav'),'walls',Object.assign(wp,{id:w.title+(w.prompt||''),name:w.title,sub:(WOW_VEH[w.vehicle]||WOW_VEH.coupe).label}))};
async function saveImg(url,name){const dl=await use('downloads');const msg=$('lbMsg');
  if(!dl){if(msg)msg.textContent='Saving isn’t available here. Long-press or right-click the image to save it.';return}
  try{const blob=await (await fetch(url)).blob();await dl.save({filename:name,data:blob});if(msg)msg.textContent='Saved.'}catch(e){if(msg)msg.textContent='Not saved.'}}
const pickEnum=(v,list,d)=>list.includes(v)?v:d;
async function makeWallpaper(prompt,fmt){
  const smp=await use('sample');if(!smp)throw new Error('AI is not available on this page');
  const ask=`You are the art director for World of Wheels wallpapers. Turn the request into render settings for a 3D scene with ONE vehicle on a glossy floor.
Vehicles available: ${VKEYS.map(k=>k+' ('+WOW_VEH[k].label+')').join(', ')}${PRO?', pro (the most realistic sports car, prefer it for any car request)':''}. Pick the closest one.
Return ONLY a JSON object with: title (2-4 words), vehicle, paint (#hex), finish (gloss|matte|chrome), skyTop (#hex), skyBottom (#hex, also the horizon fog colour), floor (#hex), glow (#hex neon ring and rim light), light (#hex key light), sun (true/false), sunColor (#hex), stars (true/false), wet (true/false, reflective floor), angle (0-360, camera orbit), height (low|eye|high), fog (0-1), close (true/false).
Make it striking: strong colour contrast between sky, paint and glow.
Request: ${prompt}`;
  let p;try{p=await smp.json(ask,{modelTier:'quick',cache:false})}catch(e){const r=await smp(ask,{modelTier:'quick',cache:false});p=JSON.parse((r.text.match(/\{[\s\S]*\}/)||['{}'])[0])}
  p=p&&typeof p==='object'?p:{};
  const w={title:String(p.title||'Custom wallpaper').slice(0,40),vehicle:pickEnum(p.vehicle,PRO?VKEYS.concat('pro'):VKEYS,'coupe'),paint:p.paint,finish:pickEnum(p.finish,['gloss','matte','chrome'],'gloss'),
    skyTop:p.skyTop,skyBottom:p.skyBottom,floor:p.floor,glow:p.glow,light:p.light,sun:!!p.sun,sunColor:p.sunColor,stars:!!p.stars,wet:!!p.wet,
    angle:Math.max(0,Math.min(360,+p.angle||35)),height:pickEnum(p.height,['low','eye','high'],'eye'),fog:Math.max(0,Math.min(1,+p.fog||.4)),close:!!p.close,fmt:fmt||wFmt,prompt};
  walls.unshift(w);drawWalls();
  w.url=await later(()=>w.fmt==='desktop'?renderScene(w,1280,720):renderScene(w,540,1170));drawWalls();return w}
$('wForm').onsubmit=async e=>{e.preventDefault();const q=$('wq').value.trim();if(!q)return;initWalls();$('wGo').disabled=true;$('wGo').textContent='Directing…';
  try{await makeWallpaper(q)}catch(err){alertBox(err&&err.code==='not_granted'?'Allow AI on this page to generate wallpapers.':err&&err.code==='billing'?'Google needs billing turned on for AI images. In Google AI Studio open your key, set up billing, then try again. Meanwhile a 3D render was made instead.':err&&err.code==='rate_limited'?'Google says your quota is used up (images have no free tier). Turn on billing in Google AI Studio, then try again. Meanwhile a 3D render was made instead.':err&&err.code==='no_image_model'?'Your key has no image model yet: turn on billing in Google AI Studio. Meanwhile a 3D render was made instead.':'Couldn’t generate that one: '+String(err&&err.message||err).slice(0,160))}
  $('wGo').disabled=false;$('wGo').textContent='Generate'};

// ================= MODELS (world encyclopedia) =================
const BRANDS={
 car:['Volkswagen','Toyota','Ford','BMW','Mercedes-Benz','Porsche','Ferrari','Lamborghini','Honda','Nissan','Tesla','Audi','Land Rover','Jaguar','Mini','Volvo','Hyundai','Kia','Peugeot','Renault','Fiat','Alfa Romeo','McLaren','Aston Martin','Rolls-Royce','Bentley','Chevrolet','Mazda','Subaru','BYD','Maruti Suzuki','Tata Motors','Mahindra'],
 moto:['Honda','Yamaha','Kawasaki','Suzuki','Ducati','Harley-Davidson','Triumph','BMW Motorrad','KTM','Royal Enfield','Bajaj','Hero MotoCorp','TVS','Aprilia','MV Agusta','Indian','Moto Guzzi','Husqvarna','Vespa'],
 cycle:['Brompton','Trek','Specialized','Giant','Cannondale','Pinarello','Colnago','Bianchi','Cervélo','Canyon','Scott','Santa Cruz','Orbea','Raleigh','Hero Cycles','BMX: Mongoose','Moulton','Tern']};
const POPN={car:BRANDS.car.length,moto:BRANDS.moto.length,cycle:BRANDS.cycle.length};
const TYPES=[['car','Cars','coupe','#ff3dcb'],['moto','Motorbikes','moto','#ffb547'],['cycle','Bicycles','cycle','#3be8ff']];
let mType='car',mInitM=false,trail=[];
// ---- real data (verified model years)
let VD=null,vdLoading=null,SC={},SCsrc='';const PRETTY={MAZDA:'Mazda',FIAT:'Fiat',MINI:'Mini',HUMMER:'Hummer',INFINITI:'Infiniti',smart:'Smart'};
const nk=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]/g,'');
function loadVD(){if(VD)return Promise.resolve(VD);if(vdLoading)return vdLoading;
  vdLoading=Promise.all([fetch('data/vehicles.json').then(r=>r.json()),fetch('data/supercars.json').then(r=>r.json()).catch(()=>null)]).then(([d,sc])=>{VD={cars:{},motos:{},src:d.sources};
    if(sc){SCsrc=sc.src;for(const [b,ms] of Object.entries(sc.brands))SC[nk(b)]={name:b,models:ms};const have=new Set(BRANDS.car.map(nk));Object.values(SC).forEach(b=>{if(!have.has(nk(b.name))){BRANDS.car.push(b.name);have.add(nk(b.name))}})}
    for(const k of ['cars','motos'])for(const [mk,ms] of Object.entries(d[k]))VD[k][nk(mk)]={name:PRETTY[mk]||mk,models:ms};
    for(const [t,k] of [['car','cars'],['moto','motos']]){const have=new Set(BRANDS[t].map(nk));Object.values(VD[k]).forEach(b=>{if(!have.has(nk(b.name))){BRANDS[t].push(b.name);have.add(nk(b.name))}})}
    return VD}).catch(()=>{vdLoading=null;return null});return vdLoading}
const vdBrand=(type,brand)=>VD&&(type==='moto'?VD.motos:type==='car'?VD.cars:null)?.[nk(brand)]||(VD&&type==='moto'&&VD.motos[nk(brand+' motorrad')])||null;
const yrs=r=>r.map(([a,b])=>a===b?a:a+'–'+b).join(', ');
const vdFind=q=>{if(!VD)return null;const t=nk(q);for(const [k,type] of [['cars','car'],['motos','moto']])for(const b of Object.values(VD[k])){const bn=nk(b.name);if(!t.startsWith(bn.slice(0,Math.max(3,bn.length-7))))continue;
  const rest=t.slice(bn.length)||t.replace(nk(b.name.split(' ')[0]),'');const m=b.models.find(m=>nk(m[0])===rest);if(m)return {brand:b.name,type,m}}return null};
loadVD();
const cacheGet=k=>store.get('ai:'+k,null),cacheSet=(k,v)=>{store.set('ai:'+k,v)};
async function initModels(){if(mInitM)return;mInitM=true;
  $('types').innerHTML=TYPES.map(([k,l])=>`<button class="type${k===mType?' on':''}" data-k="${k}"><img alt=""><div><b>${l}</b><small>${BRANDS[k].length} brands · every model</small></div></button>`).join('');
  showBrands();
  for(const [k,,v,c] of TYPES){await photosReady;const tp=phName({car:'Lamborghini Aventador',moto:'Yamaha YZF-R1',cycle:'Pinarello Dogma'}[k]);if(tp){const im=document.querySelector(`.type[data-k="${k}"] img`);if(im){im.src=tp.src;im.title=credit(tp)}continue}const url=await later(()=>renderScene({skyTop:'#05070c',skyBottom:'#1a1030',floor:'#07090d',glow:c,light:'#ffffff',vehicle:k==='car'&&PRO?'pro':v,paint:c,angle:30,height:'eye',fog:.5,close:1},720,300));
    const im=document.querySelector(`.type[data-k="${k}"] img`);if(im)im.src=url}}
$('types').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;mType=b.dataset.k;document.querySelectorAll('.type').forEach(x=>x.classList.toggle('on',x===b));showBrands()};
const crumbs=()=>{$('crumbs').innerHTML=trail.map((t,i)=>i<trail.length-1?`<button data-c="${i}">${esc(t.label)}</button><span>›</span>`:`<span style="color:var(--ink)">${esc(t.label)}</span>`).join('')};
$('crumbs').onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;const t=trail[+b.dataset.c];trail=trail.slice(0,+b.dataset.c);t.go()};
function showBrands(){if(!PHOTOS.length){photosReady.then(()=>{if(trail.length<=1&&view==='models')showBrands()})}document.querySelectorAll('.type').forEach(t=>{const sm=t.querySelector('small');if(sm)sm.textContent=BRANDS[t.dataset.k].length+' brands · every model'});if(!VD){loadVD().then(()=>{if(trail.length<=1&&view==='models')showBrands()})}const T=TYPES.find(t=>t[0]===mType);trail=[{label:T[1],go:showBrands}];crumbs();
  const cnt=b=>{const v=vdBrand(mType,b),c=mType==='car'&&SC[nk(b)];const n=(v?v.models.length:0)+(c?c.models.length:0);return n?n+(n===1?' model':' models'):'›'};
  const POP=POPN[mType]||0;const pop=BRANDS[mType].slice(0,POP),rest=BRANDS[mType].slice(POP).sort((a,b)=>a.localeCompare(b));const list=pop.concat(rest);
  $('hOut').innerHTML=`<div class="sample" style="margin:14px 0 -4px">Popular brands first, then every brand A–Z</div><div class="brands">${list.map((b,i)=>{const p=i<POP?phBrand(mType,b):null;return `<button class="brand-b rise${p?' ph':''}" style="animation-delay:${Math.min(i,30)*20}ms" data-b="${esc(b)}" ${p?`title="${esc(credit(p))}"`:''}>${p?`<img src="${p.src}" alt="" loading="lazy">`:''}<span>${esc(b)}</span><small>${esc(cnt(b))}</small></button>`}).join('')}</div>
   <p class="sample" style="margin-top:12px">${VD&&mType!=='cycle'?'Model lists with counts come from real model data. ':''}History, prices and specs are researched live by AXL.${VD?'<br>Data: '+(mType==='car'&&SCsrc?esc(SCsrc)+'; ':'')+esc(VD.src.cars)+'; '+esc(VD.src.motos)+'.':''}</p>`;
  $('hOut').querySelectorAll('[data-b]').forEach(x=>x.onclick=()=>showBrand(x.dataset.b))}
const askJSON=async(key,prompt,tier)=>{const c=cacheGet(key);if(c)return c;const smp=await use('sample');if(!smp){const e=new Error('noai');e.code='noai';throw e}
  let v;try{v=await smp.json(prompt,{modelTier:tier||'default',cache:true})}catch(e){if(e&&e.code)throw e;const r=await smp(prompt,{cache:true});v=JSON.parse((r.text.match(/\{[\s\S]*\}/)||['{}'])[0])}
  if(v&&typeof v==='object')cacheSet(key,v);return v};
const loading=(t)=>{$('hOut').innerHTML=`<p class="lead" style="color:var(--am)">${esc(t)}</p>`+'<div class="skel"></div>'.repeat(4)};
const failed=e=>{$('hOut').innerHTML=`<p class="lead">${e&&e.code==='noai'?'Live AI research needs your Google AI key: open Settings (the gear, top right). Real photos and model lists work without it.':e&&e.code==='not_granted'?'Allow AI on this page to research models.':'AXL couldn’t research that. Try again.'}</p>`};
async function showBrand(brand){const T=TYPES.find(t=>t[0]===mType);trail=[{label:T[1],go:showBrands},{label:brand,go:()=>showBrand(brand)}];crumbs();
  await loadVD();const vb=vdBrand(mType,brand),sb=mType==='car'?SC[nk(brand)]:null;
  if(vb||sb){const CAT={p:'Production',r:'Race',c:'Concept',s:'Special'};
    const ms=[...(sb?sb.models.map(m=>({n:m[0],y:[[m[1],m[2]||m[1]]],present:m[2]===0,b:[],c:m[3],src:'sc'})):[]),
      ...(vb?vb.models.filter(m=>!(sb&&sb.models.some(x=>nk(x[0]).endsWith(nk(m[0]))&&Math.abs(x[1]-m[1][0][0])<2))).map(m=>({n:m[0],y:m[1],b:m[2],c:'p',src:'us'})):[])];
    let dec='All',cf='All';const first=Math.min(...ms.map(m=>m.y[0][0])),last=Math.max(...ms.map(m=>m.present?new Date().getFullYear():m.y[m.y.length-1][1]));
    const decs=['All',...[...new Set(ms.map(m=>String(m.y[0][0]).slice(0,3)+'0s'))].sort()];const cats=['All',...['p','r','c','s'].filter(c=>ms.some(m=>m.c===c))];
    const yt=m=>m.present?m.y[0][0]+'–present':yrs(m.y);
    const draw=()=>{const L=ms.filter(m=>(cf==='All'||m.c===cf)&&(dec==='All'||m.y.some(([a,b])=>String(a).slice(0,3)+'0s'<=dec&&String(m.present?9999:b).slice(0,3)+'0s'>=dec))).sort((a,b)=>a.y[0][0]-b.y[0][0]||a.n.localeCompare(b.n));
      $('mlist').innerHTML=L.slice(0,400).map((m,i)=>`<button class="mitem rise" style="animation-delay:${Math.min(i,24)*25}ms" data-i="${ms.indexOf(m)}"><b>${esc(m.n)}</b><span>${esc(yt(m))}${m.b.length?' · '+esc(m.b.join(', ')):''}</span><br><i>${esc(CAT[m.c]||'')}${m.src==='sc'?'':' · US model years'}</i></button>`).join('')+(L.length>400?`<p class="sample">Showing 400 of ${L.length}. Pick a decade to see the rest.</p>`:'')||'<p class="lead">No models here.</p>';
      $('mlist').querySelectorAll('[data-i]').forEach(x=>x.onclick=()=>{const m=ms[+x.dataset.i];const q=nk(m.n).startsWith(nk(brand).slice(0,4))?m.n:brand+' '+m.n;showModel(q,brand)})};
    const bp=phBrand(mType,brand);
    $('hOut').innerHTML=`${bp?`<div class="bhero rise"><img src="${bp.src}" alt="${esc(bp.name)}"><small>Pictured: ${esc(bp.name)} · ${esc(bp.by)}, ${esc(bp.lic)}</small></div>`:''}<div class="hcols"><div><h2 class="rise" style="font-size:clamp(28px,4vw,40px);margin-top:12px">${esc(brand)}</h2>
      <div style="color:var(--am);font-weight:600;margin-top:6px">${ms.length} models · ${first}–${last}</div><p class="lead" id="bOv"></p>
      ${cats.length>2?`<div class="row" style="margin-top:14px" id="cats">${cats.map(x=>`<button class="chip${x==='All'?' on':''}" data-c="${x}">${x==='All'?'All types':CAT[x]}</button>`).join('')}</div>`:''}
      <div class="row" style="margin-top:10px" id="decs">${decs.map(x=>`<button class="chip${x==='All'?' on':''}" data-d="${x}">${x}</button>`).join('')}</div>
      <div class="mlist" id="mlist"></div></div>
      <div class="side"><div class="box"><h3>Logo &amp; badge history</h3><div id="bLogo"><div class="skel" style="height:40px"></div></div></div>
      <p class="sample">Model lists: ${sb?esc(SCsrc)+'. ':''}${vb?esc(mType==='moto'?VD.src.motos:VD.src.cars)+'. ':''}Overview and badge history by AXL.</p></div></div>`;
    $('decs').onclick=e=>{const b=e.target.closest('[data-d]');if(!b)return;dec=b.dataset.d;document.querySelectorAll('#decs .chip').forEach(x=>x.classList.toggle('on',x===b));draw()};
    if($('cats'))$('cats').onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;cf=b.dataset.c;document.querySelectorAll('#cats .chip').forEach(x=>x.classList.toggle('on',x===b));draw()};draw();
    askJSON('brandinfo:'+mType+':'+brand,`For the World of Wheels encyclopedia, about the ${T[1].toLowerCase()} maker "${brand}". Return ONLY JSON: {"country": "...","founded":"YYYY","overview": 2 sentences,"logo":[{"year":"YYYY","text":"badge change"}]}. Be accurate.`,'quick')
      .then(d=>{if(!$('bOv'))return;$('bOv').textContent=(d.country?d.country+(d.founded?' · founded '+d.founded:'')+'. ':'')+(d.overview||'');$('bLogo').innerHTML=(d.logo||[]).slice(0,10).map(l=>`<div class="logo"><b>${esc(l.year)}</b><span>${esc(l.text)}</span></div>`).join('')||'<span class="sample">No changes recorded.</span>'})
      .catch(()=>{if($('bLogo'))$('bLogo').innerHTML='<span class="sample">Badge history appears when AXL is available.</span>'});
    return}
  loading(`AXL is researching every ${brand} ${T[1].toLowerCase().replace(/s$/,'')} ever made…`);
  try{const d=await askJSON('brand:'+mType+':'+brand,`You are the World of Wheels encyclopedia. List the ${T[1].toLowerCase()} made by "${brand}".
Return ONLY JSON: {"brand": name, "country": country, "founded": "YYYY", "overview": 2 sentences, "logo": [{"year":"YYYY","text":"what changed"}],
"models": [{"name": model name, "years": "YYYY – YYYY or present", "segment": short class e.g. "Compact hatchback" or "Adventure tourer", "status": "In production" or "Discontinued"}]}.
Include up to 40 of the most significant models across the brand's whole history, oldest first. Be accurate; give a decade if unsure of a year.`);
    const ms=(Array.isArray(d.models)?d.models:[]).slice(0,60);let dec='All';
    const decs=['All',...new Set(ms.map(m=>(String(m.years).match(/\d{4}/)||[''])[0].slice(0,3)+'0s').filter(x=>x.length===5))];
    const draw=()=>{$('mlist').innerHTML=ms.filter(m=>dec==='All'||String(m.years).includes(dec.slice(0,3))).map((m,i)=>`<button class="mitem rise" style="animation-delay:${i*30}ms" data-m="${esc(m.name)}"><b>${esc(m.name)}</b><span>${esc(m.years)} · ${esc(m.segment)}</span><br><i>${esc(m.status||'')}</i></button>`).join('');
      $('mlist').querySelectorAll('[data-m]').forEach(x=>x.onclick=()=>showModel(brand+' '+x.dataset.m.replace(new RegExp('^'+brand.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\s*','i'),''),brand))};
    $('hOut').innerHTML=`<div class="hcols"><div>
      <h2 class="rise" style="font-size:clamp(28px,4vw,40px);margin-top:12px">${esc(d.brand||brand)}</h2>
      <div style="color:var(--am);font-weight:600;margin-top:6px">${esc(d.country||'')}${d.founded?' · founded '+esc(d.founded):''} · ${ms.length} models</div>
      <p class="lead">${esc(d.overview||'')}</p>
      <div class="row" style="margin-top:14px" id="decs">${decs.map(x=>`<button class="chip${x==='All'?' on':''}" data-d="${x}">${x}</button>`).join('')}</div>
      <div class="mlist" id="mlist"></div></div>
      <div class="side"><div class="box"><h3>Logo &amp; badge history</h3>${(d.logo||[]).slice(0,10).map(l=>`<div class="logo"><b>${esc(l.year)}</b><span>${esc(l.text)}</span></div>`).join('')||'<span class="sample">No changes recorded.</span>'}</div>
      <p class="sample">Researched by AXL. Check key dates before relying on them.</p></div></div>`;
    $('decs').onclick=e=>{const b=e.target.closest('[data-d]');if(!b)return;dec=b.dataset.d;document.querySelectorAll('#decs .chip').forEach(x=>x.classList.toggle('on',x===b));draw()};draw();
  }catch(e){failed(e)}}
const GOLF={name:'Volkswagen Golf',type:'Car · compact hatchback',span:'1974 – present',kind:'car',
  overview:'Launched in 1974 to take over from the Beetle, the front-wheel-drive Golf became one of the best-selling cars ever made and the yardstick every family hatchback is measured against.',
  generations:[
   {name:'Mk1',years:'1974 – 1983',text:'Sharp, boxy shape by Giorgetto Giugiaro. The 1976 GTI created the hot-hatch class.'},
   {name:'Mk2',years:'1983 – 1992',text:'Larger, roomier and more refined; a 16-valve GTI followed.'},
   {name:'Mk3',years:'1991 – 1997',text:'First Golf with the VR6 engine; European Car of the Year 1992.'},
   {name:'Mk4',years:'1997 – 2003',text:'A big step up in interior quality; the R32 brought a 3.2-litre VR6 and four-wheel drive.'},
   {name:'Mk5',years:'2003 – 2008',text:'New multi-link rear suspension, the DSG gearbox, and a turbocharged GTI back on form.'},
   {name:'Mk6',years:'2008 – 2012',text:'A quieter, more polished evolution of the Mk5.'},
   {name:'Mk7',years:'2012 – 2019',text:'Built on the lighter MQB platform; European Car of the Year 2013. Added the electric e-Golf and the GTE plug-in hybrid.'},
   {name:'Mk8',years:'2019 – present',text:'Digital cockpit, touch controls and mild-hybrid engines.'}],
  logo:[{year:'1930s',text:'V-over-W monogram in a circle'},{year:'2000',text:'Three-dimensional chrome-effect badge'},{year:'2019',text:'Flat, two-dimensional logo for screens, launched with the ID.3'}],
  facts:['GTI stands for Gran Turismo Injection.','In North America the Mk1 was sold as the Rabbit.','The Golf shares its platform with many cars from other VW Group brands.'],explore:'hatch'};
let lastQ='';async function showModel(q,brand){const kind=mType;lastQ=q;
  trail=brand?[trail[0]||{label:'Cars',go:showBrands},{label:brand,go:()=>showBrand(brand)},{label:q,go:()=>showModel(q,brand)}]:[{label:'Search',go:showBrands},{label:q,go:()=>showModel(q)}];crumbs();
  if(/^(vw|volkswagen) golf$/i.test(q.trim())){drawModel(GOLF,false);return GOLF}
  loading(`AXL is building the complete ${q} timeline…`);
  try{const h=await askJSON('model:'+q.toLowerCase(),`You are the World of Wheels encyclopedia. Write the complete production history of "${q}" (a car, motorbike or bicycle model).
Return ONLY JSON: {"name": official name, "type": "Car · segment" | "Motorbike · style" | "Bicycle · style", "kind": "car"|"moto"|"cycle", "span": "first year – last year or present",
"overview": 2 sentences, "produced": approximate total built (e.g. "over 1 million") or "",
"generations": [{"name": generation or era, "years": "YYYY – YYYY", "text": one sentence on what changed, "price": launch price with currency and market, e.g. "£6,000 (UK, 1976)" or "" if unknown, "engine": main engine or drivetrain (or frame material for bicycles), "power": headline power or weight}] covering EVERY generation in order from first to latest,
"logo": [{"year":"YYYY","text":"badge change"}], "facts": [3 short surprising facts], "explore": one of ${VKEYS.join('|')} (closest body style)}.
Be accurate; prices are original launch prices, not today's. If unsure of a figure, leave it empty. If not a real vehicle, return {"name":""}.`);
    if(!h||!h.name){$('hOut').innerHTML=`<p class="lead">AXL couldn’t find “${esc(q)}”. Try the full make and model.</p>`;return null}
    drawModel(h,true);return h}catch(e){failed(e);return null}}
async function drawModel(h,ai){
  await loadVD();const vf=vdFind(h.name)||vdFind(lastQ);
  const gens=(Array.isArray(h.generations)?h.generations:[]).slice(0,24),logo=(Array.isArray(h.logo)?h.logo:[]).slice(0,10),facts=(Array.isArray(h.facts)?h.facts:[]).slice(0,6);
  const ex=VKEYS.includes(h.explore)?h.explore:(h.kind==='moto'?'moto':h.kind==='cycle'?'cycle':'coupe');
  $('hOut').innerHTML=`<div class="hero rise"><img id="heroImg" alt=""><span class="cap">Concept render · real photos come with licensed image partners</span>
    <div class="ht"><h2>${esc(h.name)}</h2><div class="tp">${esc(h.type||'')} · ${esc(h.span||'')}</div></div></div>
    <div class="stats">${[['Production',h.span],['Generations',gens.length||'—'],['Built',h.produced||'—'],['Latest',gens.length?gens[gens.length-1].years:'—']].map(([a,b],i)=>`<div class="stat rise" style="animation-delay:${80+i*60}ms"><small>${a}</small><b>${esc(b)}</b></div>`).join('')}</div>
    <div class="row" style="margin-top:12px"><button class="fav" id="hFav"></button><button class="fav" id="hCmp">Compare with another model</button></div>
    <div class="hcols"><div><p class="lead">${esc(h.overview||'')}</p>
      <div class="tl">${gens.map((g,i)=>`<div class="gen rise" style="animation-delay:${150+i*70}ms"><div class="yr">${esc(g.years)}</div><h3>${esc(g.name)}</h3><p>${esc(g.text)}</p>
        ${(g.price||g.engine||g.power)?`<div class="spec">${g.price?`<span class="pr">Launch price ${esc(g.price)}</span>`:''}${g.engine?`<span>${esc(g.engine)}</span>`:''}${g.power?`<span>${esc(g.power)}</span>`:''}</div>`:''}</div>`).join('')}</div></div>
    <div class="side">
      ${vf?`<div class="box" style="border-color:#3be8ff55"><h3>Verified data · ${esc(vf.brand)} ${esc(vf.m[0])}</h3><div class="logo"><b>Years</b><span>${esc(yrs(vf.m[1]))} (US market)</span></div>${vf.m[2].length?`<div class="logo"><b>Bodies</b><span>${esc(vf.m[2].join(', '))}</span></div>`:''}<p class="sample" style="margin:8px 0 0">Source: ${esc(vf.type==='moto'?VD.src.motos:VD.src.cars)}</p></div>`:''}
      <div class="box"><h3>Logo &amp; badge history</h3>${logo.map(l=>`<div class="logo"><b>${esc(l.year)}</b><span>${esc(l.text)}</span></div>`).join('')||'<span class="sample">No changes recorded.</span>'}</div>
      <div class="box"><h3>Did you know?</h3><ul class="facts" style="padding-left:18px;margin:0">${facts.map(f=>`<li>${esc(f)}</li>`).join('')}</ul></div>
      <div class="box"><h3>Keep exploring</h3><div class="row"><button class="btn cy" id="h3d">Take one apart in 3D</button><button class="btn pk" id="hWall">Make a wallpaper</button><button class="btn vi" id="hBuy">Find one for sale</button><button class="btn gh" id="hToy">Scale models</button></div></div>
      ${ai?'<p class="sample">Researched by AXL from its knowledge. Launch prices are historical; check key figures before relying on them.</p>':'<p class="sample">Launch prices for each generation appear when AXL researches a model.</p>'}
    </div></div>`;
  $('h3d').onclick=()=>{show('explore');build(ex)};
  $('hWall').onclick=()=>{$('wq').value=h.name+', hero shot, dramatic lighting';show('wallpapers')};
  $('hBuy').onclick=()=>{show('market');mTab('buy');$('mq').value='';mkKind={car:'Car',moto:'Motorbike',cycle:'Bicycle'}[WOW_VEH[ex].kind||'car']||'All';drawMarket()};
  $('hToy').onclick=()=>show('collectibles');
  favBtn($('hFav'),'models',{id:h.name.toLowerCase(),name:h.name,sub:h.span||''});$('hCmp').onclick=()=>compare(h.name);
  const im=$('heroImg');await photosReady;const mp=phName(h.name)||phName(lastQ);const bp2=!mp&&phBrand(h.kind||mType,String(h.name).split(' ')[0]);const usep=mp||bp2;
  if(usep&&im){im.src=usep.src;const cp=document.querySelector('.hero .cap');if(cp)cp.textContent=(mp?'Photo: ':'Pictured: ')+usep.name+' · '+usep.by+', '+usep.lic+(mp?'':' (same brand, different model)');return}
  const url=await later(()=>renderScene({skyTop:'#05070c',skyBottom:'#2a1a10',floor:'#07090d',glow:'#ffb547',light:'#ffffff',vehicle:(!WOW_VEH[ex].kind&&PRO)?'pro':ex,paint:'#eef2f6',angle:215,height:'eye',fog:.5,close:!WOW_VEH[ex].kind&&PRO?0:1},1400,560));if(im)im.src=url}
$('hForm').onsubmit=e=>{e.preventDefault();const q=$('hq').value.trim();if(q)showModel(q)};

// ================= MARKET =================
const LISTINGS=[
  {t:'BMW M3 Competition',ph:'BMW M3',k:'Car',y:2022,mi:'14,200 mi',loc:'Leeds',p:61950,v:'pro',paint:'#ff2a2a'},
  {t:'Volkswagen Golf 1.5 TSI Style',ph:'Volkswagen Golf',k:'Car',y:2020,mi:'28,400 mi',loc:'York',p:16450,v:'hatch',paint:'#cfd6de'},
  {t:'Ford Mustang GT 5.0',ph:'Ford Mustang',k:'Car',y:2024,mi:'3,900 mi',loc:'Manchester',p:52990,v:'coupe',paint:'#1e88ff'},
  {t:'Kia EV6 GT-Line S',ph:'Kia EV6',k:'Car',y:2021,mi:'31,000 mi',loc:'Newcastle',p:27995,v:'ev',paint:'#eef2f6'},
  {t:'Mazda MX-5 2.0',ph:'Mazda MX-5',k:'Car',y:2019,mi:'22,100 mi',loc:'Harrogate',p:15750,v:'coupe',paint:'#d81e2a'},
  {t:'Land Rover Defender 90',ph:'Land Rover Defender',k:'Car',y:2015,mi:'61,300 mi',loc:'Durham',p:32500,v:'suv',paint:'#7a1020'},
  {t:'Yamaha YZF-R1',ph:'Yamaha YZF-R1',k:'Motorbike',y:2016,mi:'8,700 mi',loc:'Sheffield',p:11250,v:'moto',paint:'#1e3a8a'},
  {t:'Royal Enfield Bullet 500',ph:'Royal Enfield Bullet',k:'Motorbike',y:2018,mi:'5,200 mi',loc:'Leicester',p:3950,v:'moto',paint:'#7a1020'},
  {t:'KTM 390 Duke',ph:'KTM 390 Duke',k:'Motorbike',y:2021,mi:'4,100 mi',loc:'Hull',p:4295,v:'moto',paint:'#ff7a00'},
  {t:'Pinarello Dogma road bike',ph:'Pinarello Dogma',k:'Bicycle',y:2019,mi:'Size 54',loc:'Harrogate',p:3400,v:'cycle',paint:'#15191f'}];
let mine=store.get('listings',[]),mkKind='All',mInit=false;const thumbs={};
let DB=null,USER=null,uid=null,shared=null,names={};
async function initShared(){DB=await use('db');USER=await use('user');if(!DB)return;try{uid=USER?await USER.id():null}catch(e){uid=null}
  try{DB.collection('listings').onSnapshot(async snap=>{shared=snap.docs.flatMap(d=>{const v=d.data()||{};return (Array.isArray(v.items)?v.items:[]).slice(0,6).map(x=>Object.assign({},x,{seller:d.id}))});
      const ids=[...new Set(shared.map(x=>x.seller))];if(USER&&ids.length){try{const ps=await USER.profiles(ids);ids.forEach(i=>names[i]=(ps[i]&&ps[i].name)||'')}catch(e){}}
      if(mInit)drawMarket()},()=>{})}catch(e){}}
initShared();
const thumb=async(v,paint)=>{const k=v+paint;if(!thumbs[k])thumbs[k]=await later(()=>renderScene(Object.assign({},STUDIO,{vehicle:v,paint,angle:38}),640,400));return thumbs[k]};
const money=n=>'£'+Number(n||0).toLocaleString('en-GB');
function initMarket(){if(mInit)return;mInit=true;$('mChips').innerHTML=['All','Car','Motorbike','Bicycle'].map(k=>`<button class="chip${k==='All'?' on':''}" data-k="${k}">${k==='All'?'All':k+'s'}</button>`).join('');drawMarket();drawDealers()}
$('mChips').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;mkKind=b.dataset.k;document.querySelectorAll('#mChips .chip').forEach(x=>x.classList.toggle('on',x===b));drawMarket()};
$('mq').oninput=()=>drawMarket();
async function drawMarket(){const q=$('mq').value.trim().toLowerCase();
  const live=shared?shared.map(x=>Object.assign({live:1,own:x.seller===uid?1:0},x)):mine.map(x=>Object.assign({own:1},x));
  await photosReady;const all=live.sort((a,b)=>(b.own||0)-(a.own||0)||(b.id||0)-(a.id||0)).concat(LISTINGS);
  const list=all.filter(x=>(mkKind==='All'||x.k===mkKind)&&(!q||[x.t,x.loc,x.k,x.y].join(' ').toLowerCase().includes(q)));
  $('mGrid').innerHTML=list.length?list.map((x,i)=>`<button class="card" data-i="${all.indexOf(x)}" style="text-align:left;padding:0">
    <img class="thumb" data-v="${x.live||x.own||x.ph?'':x.v}" data-p="${x.live||x.own||x.ph?'':x.paint}" ${x.img?`src="${x.img}"`:x.ph&&phName(x.ph)?`src="${phName(x.ph).src}" title="${esc(credit(phName(x.ph)))}"`:''} alt="" loading="lazy">
    <div class="cb"><h3>${esc(x.t)}${x.own?' <span class="sample">· your listing</span>':x.live?' <span class="sample">· '+esc(names[x.seller]||'member')+'</span>':''}</h3><div class="meta">${esc(x.y||'')} · ${esc(x.mi||'')} · ${esc(x.loc||'')}</div><div class="price">${money(x.p)}</div></div></button>`).join('')
    :'<p class="lead">No listings match. Try another search.</p>';
  for(const im of document.querySelectorAll('#mGrid img[data-v]')){if(!im.dataset.v)continue;im.src=await thumb(im.dataset.v,im.dataset.p)}
  $('mGrid').onclick=async e=>{const b=e.target.closest('.card');if(!b)return;const x=all[+b.dataset.i];const pp=x.ph&&phName(x.ph);const img=x.img||(pp?pp.src:x.v?await thumb(x.v,x.paint):'');
    openModal(`${img?`<img src="${img}" alt="" style="width:100%;border-radius:16px">`:''}<h2 style="font-size:24px;margin-top:14px">${esc(x.t)}</h2>
      <div class="meta" style="color:var(--mute)">${esc(x.k)} · ${esc(x.y||'')} · ${esc(x.mi||'')} · ${esc(x.loc||'')}</div><div class="price" style="font:700 26px 'Space Grotesk';color:var(--cy);margin:8px 0">${money(x.p)}</div>
      <p style="color:var(--soft);white-space:pre-wrap">${esc(x.d||(x.live?'No description.':'Sample listing for the demo: the photo shows this model, not a specific car for sale.'))}</p>${x.live&&!x.own?'<p class="sample">Listed by '+esc(names[x.seller]||'a member')+'</p>':''}
      <div class="row">${x.v?'<button class="btn cy" id="l3d">View in 3D</button>':''}<button class="btn vi" id="lMsg">Message seller</button><button class="btn gh" id="lAsk">Ask AXL about it</button>${x.own?'<button class="btn gh" id="lDel">Remove listing</button>':''}<button class="fav" id="lFav"></button></div><p class="sample" id="lNote"></p>
      <div class="box" style="margin-top:12px"><h3>Finance estimate</h3><div class="fin2"><div class="field"><label for="fDep">Deposit (£)</label><input class="inp" id="fDep" type="number" inputmode="numeric" value="${Math.round(x.p*.1)}"></div><div class="field"><label for="fApr">APR (%)</label><input class="inp" id="fApr" type="number" step="0.1" value="8.9"></div><div class="field"><label for="fTerm">Months</label><select class="inp" id="fTerm"><option>24</option><option>36</option><option selected>48</option><option>60</option></select></div></div><p style="font:700 22px 'Space Grotesk';margin:12px 0 2px" id="fOut"></p><p class="sample">Estimate only, before fees. Real quotes depend on the lender and your credit.</p></div>`);
    const fin=()=>{const P=Math.max(0,x.p-(+$('fDep').value||0)),r=(+$('fApr').value||0)/1200,n=+$('fTerm').value;const m=r?P*r/(1-Math.pow(1+r,-n)):P/n;$('fOut').textContent=money(Math.round(m))+' a month · total '+money(Math.round(m*n+(+$('fDep').value||0)))};['fDep','fApr','fTerm'].forEach(i=>$(i).oninput=fin);fin();
    favBtn($('lFav'),'listings',{id:String(x.id||x.t+x.loc+x.p),name:x.t,sub:money(x.p)+' · '+(x.loc||''),x});
    if(x.v)$('l3d').onclick=()=>{closeModal();show('explore');build(x.v);setPaint(hex6(x.paint,paintHex))};
    $('lMsg').onclick=()=>{$('lNote').textContent=x.live&&!x.own?'In-app messaging is coming next. For now, reply to the seller through the person who shared World of Wheels with you.':'Messaging sellers comes with accounts in the full app.'};
    $('lAsk').onclick=()=>{closeModal();openAxl(true);$('ain').value=`What should I check before buying this ${x.y||''} ${x.t} with ${x.mi||'unknown mileage'} for ${money(x.p)}?`;send()};
    if(x.own)$('lDel').onclick=async()=>{if(DB&&uid&&x.live){try{const d=await DB.doc('listings/'+uid).get();const items=((d.exists&&d.data().items)||[]).filter(m=>m.id!==x.id);await DB.doc('listings/'+uid).set({items})}catch(e){$('lNote').textContent='Couldn’t remove it. Try again.';return}}else{mine=mine.filter(m=>m.id!==x.id);store.set('listings',mine)}closeModal();drawMarket()}}}
const mTab=t=>{document.querySelectorAll('.mtabs button').forEach(b=>b.classList.toggle('on',b.dataset.m===t));document.querySelectorAll('.mpane').forEach(p=>p.classList.toggle('on',p.id==='m-'+t))};
document.querySelector('.mtabs').onclick=e=>{const b=e.target.closest('[data-m]');if(b)mTab(b.dataset.m)};
let pics=[];
$('sPics').onchange=async()=>{pics=[];for(const f of [...$('sPics').files].slice(0,6)){pics.push(await shrink(f))}$('sPrev').innerHTML=pics.map(u=>`<img src="${u}" alt="">`).join('')};
const shrink=f=>new Promise(res=>{const im=new Image();im.onload=()=>{const s=Math.min(1,420/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*s;c.height=im.height*s;c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(im.src);res(c.toDataURL('image/jpeg',.8))};im.onerror=()=>res('');im.src=URL.createObjectURL(f)});
$('sAI').onclick=async()=>{const smp=await use('sample');const m=$('sMsg');if(!smp){m.textContent='AXL needs the page to run inside Claude.';return}
  if(!$('sTitle').value.trim()){m.textContent='Add the make and model first.';return}
  m.textContent='AXL is writing…';$('sAI').disabled=true;
  const facts=`${$('sType').value}: ${$('sTitle').value}, year ${$('sYear').value||'not given'}, mileage ${$('sMiles').value||'not given'}, price £${$('sPrice').value||'not given'}, in ${$('sLoc').value||'the UK'}. Seller notes: ${$('sDesc').value||'none'}`;
  try{await smp(`Write a classified advert (90-130 words, plain text, no markdown, no emojis) for this vehicle. Use only the facts given; do not invent service history, extras or condition. End with one line inviting viewings.\n${facts}`,{cache:false,onText:({text})=>{$('sDesc').value=text}});m.textContent='Draft ready. Edit anything before publishing.'}
  catch(e){m.textContent='AXL couldn’t write it this time.'}$('sAI').disabled=false};
$('sForm').onsubmit=async e=>{e.preventDefault();const map={Car:'Car',Motorbike:'Motorbike',Bicycle:'Bicycle'};
  const x={id:Date.now(),t:$('sTitle').value.trim(),k:map[$('sType').value],y:$('sYear').value,mi:$('sMiles').value?Number($('sMiles').value).toLocaleString('en-GB')+' mi':'',loc:$('sLoc').value.trim(),p:+$('sPrice').value||0,d:$('sDesc').value.trim(),img:pics[0]||'',v:''};
  if(DB&&uid){$('sMsg').textContent='Publishing…';try{const ref=DB.doc('listings/'+uid);const d=await ref.get();const items=((d.exists&&d.data().items)||[]).slice(0,5);items.unshift(x);await ref.set({items});}
    catch(err){$('sMsg').textContent=err&&err.code==='permission_denied'?'You need edit access to this page to publish. Saved on this device instead.':'Couldn’t publish online. Saved on this device instead.';mine.unshift(x);store.set('listings',mine);return}}
  else{mine.unshift(x);store.set('listings',mine);if(store.get('listings',[]).length!==mine.length){mine[0].img='';store.set('listings',mine)}}
  e.target.reset();pics=[];$('sPrev').innerHTML='';$('sMsg').textContent='';mTab('buy');drawMarket()};
const DEALERS=[
  {n:'Northgate Motor House',b:'Cars · new and approved used',d:'1.2 mi',h:'Open today 9:00 – 18:00',x:38,y:34},
  {n:'Apex EV Studio',b:'Electric cars · test drives and home charging',d:'2.8 mi',h:'Open today 10:00 – 19:00',x:62,y:52},
  {n:'Twin Peak Motorcycles',b:'Motorbikes · sales, servicing, kit',d:'3.4 mi',h:'Open today 9:30 – 17:30',x:24,y:66},
  {n:'Spokes & Co Cycle Studio',b:'Road, gravel and e-bikes · bike fitting',d:'0.9 mi',h:'Open today 8:30 – 18:00',x:52,y:24},
  {n:'Riverside Car Supermarket',b:'Used cars · 300+ in stock',d:'5.1 mi',h:'Open today 9:00 – 20:00',x:78,y:74}];
function drawDealers(){
  $('dMap').innerHTML=`<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="100" fill="#0b1017"/>
    <path d="M0 40 C30 35 40 60 100 55 M20 0 C25 40 15 70 30 100 M60 0 C55 30 70 60 65 100 M0 80 C40 75 60 90 100 85" stroke="#1e2733" stroke-width="3" fill="none"/>
    <path d="M0 62 C30 58 50 70 100 66" stroke="#12324a" stroke-width="6" fill="none"/>
    ${DEALERS.map((d,i)=>`<circle cx="${d.x}" cy="${d.y}" r="3.2" fill="#a98bff"/><text x="${d.x}" y="${d.y+1.2}" font-size="3.4" text-anchor="middle" fill="#07090d" font-weight="700">${i+1}</text>`).join('')}
    <circle cx="48" cy="46" r="2" fill="#3be8ff"/><circle cx="48" cy="46" r="5" fill="#3be8ff" opacity=".2"/></svg>`;
  const bk=store.get('bookings',{});
  $('dList').innerHTML=DEALERS.map((d,i)=>`<div class="dealer"><div class="n">${i+1}</div><div style="flex:1"><h3>${esc(d.n)}</h3><p>${esc(d.b)}<br>${esc(d.d)} · ${esc(d.h)}</p>
    <div class="row"><button class="btn vi" data-b="${i}" style="height:40px">${bk[i]?'Visit requested · '+esc(bk[i]):'Book a visit'}</button></div></div></div>`).join('');
  $('dList').onclick=e=>{const b=e.target.closest('[data-b]');if(!b)return;const i=+b.dataset.b,d=DEALERS[i];
    openModal(`<h2 style="font-size:22px;margin-right:50px">Book a visit · ${esc(d.n)}</h2><form id="bkF" class="sform" style="margin-top:14px">
      <div class="field"><label for="bkD">Day</label><input class="inp" type="date" id="bkD" required></div><div class="field"><label for="bkT">Time</label><input class="inp" type="time" id="bkT" required value="11:00"></div>
      <div class="field full"><label for="bkN">What do you want to see?</label><input class="inp" id="bkN" placeholder="e.g. test drive an electric saloon"></div>
      <div class="row full"><button class="btn vi">Request visit</button><span class="sample">Demo: the request is saved on this device only.</span></div></form>`);
    $('bkF').onsubmit=ev=>{ev.preventDefault();const b2=store.get('bookings',{});b2[i]=$('bkD').value+' '+$('bkT').value;store.set('bookings',b2);closeModal();drawDealers()}}}

// ================= COLLECTIBLES =================
const SCALE={'1:18':1,'1:24':.62,'1:43':.34,'1:64':.16};let scale='1:18',tInit=false,basket=store.get('basket',[]);
const TOYS=[['Ferrari F40',189],['Porsche 911',169],['McLaren F1',199],['Aston Martin DB5',179],['Jaguar E-Type',159],['Lamborghini Aventador',189],['Suzuki Hayabusa',119],['Honda CB750',99]];
const bN=()=>{$('bN').textContent=basket.length};bN();
function initToys(){if(tInit)return;tInit=true;drawToys()}
async function drawToys(){const f=SCALE[scale];await photosReady;
  const items=[{custom:1,v:veh,paint:hexS(paintHex),n:'Your build: '+WOW_VEH[veh].name,base:249,sub:'3D-printed resin in your Explore paint'}].concat(TOYS.map(([n,base])=>({n,base,ph:phName(n),sub:'Die-cast metal, opening doors and bonnet'})));
  $('tGrid').innerHTML=items.map((t,i)=>`<div class="card"><img class="thumb" data-i="${i}" ${t.ph?`src="${t.ph.src}" title="${esc(credit(t.ph))}"`:''} alt="" loading="lazy"><div class="cb">
    <h3>${esc(t.n.replace(/ \(.*\)$/,''))}</h3><div class="meta">${scale} scale · ${esc(t.sub)}</div>
    <div class="row" style="justify-content:space-between;margin-top:8px"><span class="price" style="margin:0">${money(Math.round(t.base*f/5)*5)}</span><button class="btn li" data-add="${i}" style="height:40px">Add to basket</button></div></div></div>`).join('');
  $('tGrid').onclick=e=>{const b=e.target.closest('[data-add]');if(!b)return;const t=items[+b.dataset.add];basket.push({n:t.n,s:scale,p:Math.round(t.base*f/5)*5});store.set('basket',basket);bN();b.textContent='Added ✓';setTimeout(()=>b.textContent='Add to basket',1400)};
  const c=document.querySelector('#tGrid img[data-i="0"]');if(c)c.src=await thumb(items[0].v,items[0].paint)}
$('tScales').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;scale=b.dataset.s;document.querySelectorAll('#tScales .chip').forEach(x=>x.classList.toggle('on',x===b));drawToys()};
$('bBtn').onclick=()=>{const tot=basket.reduce((a,b)=>a+b.p,0);
  openModal(`<h2 style="font-size:22px;margin-right:50px">Your basket</h2>${basket.length?basket.map((b,i)=>`<div class="logo" style="justify-content:space-between"><span>${esc(b.n)} · ${esc(b.s)}</span><span><b>${money(b.p)}</b> <button class="chip" data-r="${i}">Remove</button></span></div>`).join('')+
    `<div class="row" style="justify-content:space-between;margin-top:14px"><b style="font:700 20px 'Space Grotesk'">${money(tot)}</b><button class="btn li" id="co">Checkout</button></div><p class="sample" id="coN"></p>`:'<p class="lead">Your basket is empty.</p>'}`);
  $('modIn').onclick=e=>{const r=e.target.closest('[data-r]');if(r){basket.splice(+r.dataset.r,1);store.set('basket',basket);bN();$('bBtn').click()}if(e.target.id==='co')$('coN').textContent='Demo: payments come with the full app.'}};

// ================= MODAL =================
let lastFocus=null;
function openModal(html){lastFocus=document.activeElement;$('modIn').innerHTML=html;$('mod').classList.add('on');$('modX').focus()}
function closeModal(){$('mod').classList.remove('on');$('modIn').innerHTML='';if(lastFocus)lastFocus.focus()}
const alertBox=t=>openModal(`<p class="lead" style="margin:6px 50px 6px 0">${esc(t)}</p>`);
$('modX').onclick=closeModal;$('mod').onclick=e=>{if(e.target===$('mod'))closeModal()};
addEventListener('keydown',e=>{if(e.key==='Escape'&&$('mod').classList.contains('on'))closeModal()});

// ================= AXL =================
let smp=null,dic=null,voice=null,speakOn=false,busy=false,heard='',viaVoice=false;const hist=[];
const log=$('log'),say=(cls,text)=>{const d=document.createElement('div');d.className='m '+cls;d.textContent=text;log.appendChild(d);log.scrollTop=log.scrollHeight;return d};
function openAxl(o){$('axl').classList.toggle('open',o);$('orb').setAttribute('aria-expanded',o);if(o){toggleList(false);if(!log.children.length)say('a',"Hi, I'm AXL. I can show and take apart any vehicle, tell you its history, make wallpapers, and search the market. Ask or tap the mic.");if(innerWidth>860)$('ain').focus()}}
$('orb').onclick=()=>openAxl(!$('axl').classList.contains('open'));$('axlX').onclick=()=>openAxl(false);
use('sample').then(x=>{smp=x;if(!x){$('orb').title='AXL works when this page runs inside Claude'}});
use('tts').then(t=>{voice=t;if(!t)return;$('spk').hidden=false;t.onState(({state})=>$('orb').classList.toggle('busy',state==='speaking'||busy))});
$('spk').onclick=()=>{speakOn=!speakOn;$('spk').classList.toggle('on',speakOn);$('spk').setAttribute('aria-pressed',speakOn);if(!speakOn&&voice)voice.stop()};
use('dictation').then(d=>{dic=d;if(!d)return;$('mic').hidden=false;
  d.onPartial(({text})=>{$('ain').value=(heard+' '+text).trim()});d.onFinal(({text})=>{heard=(heard+' '+text).trim();$('ain').value=heard});
  d.onState(({state,reason})=>{const on=state==='listening';$('mic').classList.toggle('on',on);$('axlState').textContent=on?'Listening…':'Your co-pilot · ask or talk';if(!on&&reason==='viewer_stopped'&&$('ain').value.trim()){viaVoice=true;send()}})});
$('mic').onclick=()=>{if(!dic)return;if($('mic').classList.contains('on')){dic.stop().then(()=>{if($('ain').value.trim()){viaVoice=true;send()}}).catch(()=>{});return}
  heard='';$('ain').value='';if(voice)voice.stop();dic.start().catch(e=>{if(e&&e.code==='not_granted'){$('mic').hidden=true;say('s','Microphone is off for this page. You can still type.')}})};
$('chips').onclick=e=>{const b=e.target.closest('button');if(b){$('ain').value=b.textContent;send()}};
$('af').onsubmit=e=>{e.preventDefault();send()};
const findPart=q=>{q=String(q||'').toLowerCase().trim();if(!q)return null;return parts.find(p=>p.name.toLowerCase()===q)||parts.find(p=>p.name.toLowerCase().includes(q))||parts.find(p=>q.includes(p.name.toLowerCase()))||parts.find(p=>q.split(/\s+/).filter(w=>w.length>3).some(w=>p.name.toLowerCase().includes(w)))};
const obj=(props,req)=>({type:'object',properties:props,required:req||[]});
const tools=[
 {name:'go_to',description:'Open a section of the app.',inputSchema:obj({section:{type:'string',enum:VIEWS}},['section']),execute:({section})=>{show(section);return {section:view}}},
 {name:'set_vehicle',description:'Show a different vehicle in the 3D Explore view.',inputSchema:obj({vehicle:{type:'string',enum:Object.keys(WOW_VEH)}},['vehicle']),execute:({vehicle})=>{show('explore');if(!build(vehicle))throw new Error('Unknown vehicle');return {vehicle:VEH.name,parts:parts.map(p=>p.name)}}},
 {name:'show_part',description:'Highlight a part of the current 3D vehicle and open its info card. Use a name from the parts list.',inputSchema:obj({part:{type:'string'}},['part']),execute:({part})=>{show('explore');const p=findPart(part);if(!p)throw new Error('No such part. Available: '+parts.map(x=>x.name).join(', '));select(p);return {shown:p.name}}},
 {name:'set_explode',description:'Pull the 3D vehicle apart: 0 assembled, 100 fully exploded.',inputSchema:obj({percent:{type:'number'}},['percent']),execute:({percent})=>{show('explore');setExplode(+percent||0);return {explode:+ex2.value}}},
 {name:'paint_vehicle',description:'Repaint the 3D vehicle. color is any 6-digit hex; finish gloss, matte or chrome.',inputSchema:obj({color:{type:'string'},finish:{type:'string',enum:['gloss','matte','chrome']}}),execute:({color,finish:f})=>{show('explore');setPaint(color?hex6(color,paintHex):null,f);return {color:hexS(paintHex),finish}}},
 {name:'set_xray',description:'See-through bodywork on (true) or off (false).',inputSchema:obj({on:{type:'boolean'}},['on']),execute:({on})=>{show('explore');setXray(!!on);return {xray}}},
 {name:'isolate_part',description:'Hide everything except the shown part (true) or show all (false).',inputSchema:obj({on:{type:'boolean'}},['on']),execute:({on})=>{if(on&&!sel)throw new Error('Show a part first');isolate(!!on);return {isolated:iso}}},
 {name:'reset_view',description:'Assemble the vehicle, clear selection, x-ray off.',inputSchema:obj({}),execute:()=>{setExplode(0);setXray(false);deselect();return {ok:true}}},
 {name:'open_model',description:'Open the Models encyclopedia page for a real vehicle model (full year-by-year history, launch prices, specs). Takes a while.',inputSchema:obj({model:{type:'string'}},['model']),execute:async({model})=>{show('models');$('hq').value=model;const h=await showModel(model);return h&&h.name?{opened:h.name,generations:(h.generations||[]).length}:{error:'not found'}}},
 {name:'open_brand',description:'Open the Models encyclopedia list of every model a brand has made.',inputSchema:obj({brand:{type:'string'},kind:{type:'string',enum:['car','moto','cycle']}},['brand']),execute:({brand,kind})=>{show('models');if(kind)mType=kind;showBrand(brand);return {opened:brand}}},
 {name:'make_wallpaper',description:'Generate a wallpaper in the Wallpapers section from a description.',inputSchema:obj({description:{type:'string'},format:{type:'string',enum:['phone','desktop']}},['description']),execute:async({description,format})=>{show('wallpapers');initWalls();const w=await makeWallpaper(description,format);return {made:w.title,vehicle:w.vehicle}}},
 {name:'search_market',description:'Open the Market and filter listings by text and type.',inputSchema:obj({query:{type:'string'},type:{type:'string',enum:['All','Car','Motorbike','Bicycle']}}),execute:({query,type})=>{show('market');mTab('buy');$('mq').value=query||'';if(type){mkKind=type;document.querySelectorAll('#mChips .chip').forEach(x=>x.classList.toggle('on',x.dataset.k===type))}drawMarket();return {searching:query||'',type:mkKind}}},
 {name:'open_showrooms',description:'Show nearby showrooms and dealers.',inputSchema:obj({}),execute:()=>{show('market');mTab('dealers');return {dealers:DEALERS.map(d=>d.n+' ('+d.b+')')}}}];
const brief=()=>`You are AXL, the AI co-pilot inside World of Wheels, an all-in-one app for cars, motorbikes and bicycles. Personality: sharp, warm, a little futuristic, an expert mechanic and historian who explains simply.
App sections: explore (3D vehicles you can take apart and repaint), models (encyclopedia of every car, motorbike and bicycle: brands, every model, year-by-year history, launch prices, specs), wallpapers (AI-directed 3D renders), market (buy, sell, showrooms and dealers), collectibles (scale models). Use your tools to act in the app whenever the person asks to see, open, find, make or change something; then reply.
3D vehicles available: ${Object.keys(WOW_VEH).map(k=>k+' = '+WOW_VEH[k].name).join('; ')} (pro is a professional artist-made model, the most realistic). They are original concepts, not real brands.
Current: section ${view}; 3D vehicle ${VEH.name}; parts: ${parts.map(p=>p.name).join(', ')}; explode ${ex2.value}%; paint ${hexS(paintHex)} ${finish}; x-ray ${xray?'on':'off'}; shown part ${sel?sel.name:'none'}.
Rules: answer in 1 to 3 short sentences of plain text, no markdown, because you may be read aloud. Never invent shop names, prices, stock or part numbers for real purchases: say the full app shows live results. Market listings and dealers in this demo are samples. For brakes, steering, tyres or anything safety-critical, suggest a qualified mechanic checks it.`;
async function send(){const q=$('ain').value.trim();if(!q||busy)return;
  if(!smp){openAxl(true);say('s','To talk to AXL on your computer, add your Google AI key in Settings (the gear, top right).');return}
  const spoken=viaVoice;viaVoice=false;$('ain').value='';heard='';openAxl(true);if(innerWidth<=860)$('chips').hidden=true;
  say('u',q);busy=true;$('orb').classList.add('busy');$('axlState').textContent='Thinking…';const out=say('a','…');
  try{const r=await smp(hist.slice(-12).concat([{role:'user',content:brief()+'\n\nThe person says: '+q}]),{tools,cache:false,onText:({text})=>{out.textContent=text||'…';log.scrollTop=log.scrollHeight}});
    const a=(r.text||'').trim()||'Done.';out.textContent=a;hist.push({role:'user',content:q},{role:'assistant',content:a});if(voice&&(speakOn||spoken))voice.speak(a.slice(0,2000)).catch(()=>{})}
  catch(e){const c=e&&e.code;out.remove();say('s',c==='not_granted'?'AXL needs permission to use Claude on this page. Tap the orb and try again to allow it.':c==='rate_limited'?'AXL is busy. Try again in a moment.':'AXL couldn’t answer that time. Try again.')}
  finally{busy=false;$('orb').classList.remove('busy');$('axlState').textContent='Your co-pilot · ask or talk'}}


// ================= MY GARAGE =================
let garage=store.get('garage',{builds:[],models:[],walls:[],listings:[]});
['builds','models','walls','listings'].forEach(k=>{if(!Array.isArray(garage[k]))garage[k]=[]});
const garN=()=>{const n=Object.values(garage).reduce((a,b)=>a+b.length,0);$('garN').textContent=n;$('garN').classList.toggle('on',n>0)};garN();
const saveGar=()=>{store.set('garage',garage);garN()};
function favBtn(el,kind,item){if(!el)return;const has=()=>garage[kind].some(g=>g.id===item.id);
  const paint=()=>{el.classList.toggle('on',has());el.textContent=has()?'♥ Saved to Garage':'♡ Save to Garage';el.setAttribute('aria-pressed',has())};
  el.onclick=()=>{if(has())garage[kind]=garage[kind].filter(g=>g.id!==item.id);else garage[kind].unshift(item);saveGar();paint()};paint()}
{const d=document.createElement('button');d.className='fav';d.id='bFav';$('vbar').appendChild(d);
 const upd=()=>favBtn(d,'builds',{id:veh+hexS(paintHex)+finish,name:VEH.name,sub:(SW.find(c=>c[1]===paintHex)||[hexS(paintHex)])[0]+' · '+finish,v:veh,paint:hexS(paintHex),finish});
 const ob=build;build=function(t){const r=ob(t);upd();return r};const op=setPaint;setPaint=function(a,b){op(a,b);upd()};upd()}
$('garBtn').onclick=()=>{const sec=(k,t,f)=>garage[k].length?`<h3 style="font-size:16px;margin:16px 0 8px">${t}</h3><div class="sres">${garage[k].map((g,i)=>`<button data-k="${k}" data-i="${i}"><span><b>${esc(g.name)}</b><br><small>${esc(g.sub||'')}</small></span><small>${f}</small></button>`).join('')}</div>`:'';
  const any=Object.values(garage).some(a=>a.length);
  openModal(`<h2 style="font-size:24px;margin-right:50px">My Garage</h2>${any?sec('builds','Saved builds','Open in 3D ›')+sec('models','Saved models','Read history ›')+sec('walls','Saved wallpapers','View ›')+sec('listings','Saved listings','View ›')+'<p class="sample" style="margin-top:14px">Saved on this device. Tap an item to open it.</p>':'<p class="lead">Nothing saved yet. Tap “Save to Garage” on a build, a model, a wallpaper or a listing and it lands here.</p>'}`);
  $('modIn').onclick=async e=>{const b=e.target.closest('[data-k]');if(!b)return;const g=garage[b.dataset.k][+b.dataset.i];closeModal();
    if(b.dataset.k==='builds'){show('explore');build(g.v);setPaint(hex6(g.paint,paintHex),g.finish)}
    else if(b.dataset.k==='models'){show('models');showModel(g.name)}
    else if(b.dataset.k==='walls'){show('wallpapers');const w=Object.assign({},g);walls.unshift(w);drawWalls();w.url=await later(()=>w.fmt==='desktop'?renderScene(w,1280,720):renderScene(w,540,1170));drawWalls()}
    else{show('market');mTab('buy');$('mq').value=g.x.t;drawMarket()}}};

// ================= GLOBAL SEARCH =================
$('srchBtn').onclick=()=>{openModal(`<h2 style="font-size:22px;margin-right:50px">Search World of Wheels</h2><input class="inp" id="gq" style="margin-top:12px" placeholder="Models, brands, vehicles, parts…" aria-label="Search everything" autocomplete="off"><div class="sres" id="gres"></div>`);
  const q=$('gq');q.focus();const run=()=>{const t=q.value.trim(),tl=t.toLowerCase();const out=[];
    if(t){Object.entries(WOW_VEH).filter(([k,v])=>(v.label+' '+v.name).toLowerCase().includes(tl)).forEach(([k,v])=>out.push(['v:'+k,v.name,'3D Explore']));
      Object.entries(BRANDS).forEach(([k,list])=>list.filter(b=>b.toLowerCase().includes(tl)).slice(0,6).forEach(b=>out.push(['b:'+k+':'+b,b,TYPES.find(x=>x[0]===k)[1]+' brand'])));
      parts.filter(p=>p.name.toLowerCase().includes(tl)).slice(0,4).forEach(p=>out.push(['p:'+p.id,p.name,'Part on the '+VEH.label.toLowerCase()]));
      if(tl.length>1){let n=0;for(const b of Object.values(SC))for(const m of b.models){if(n>=6)break;if(m[0].toLowerCase().includes(tl)){out.push(['m:'+m[0],m[0],'Car · '+m[1]+(m[2]&&m[2]!==m[1]?'–'+m[2]:m[2]===0?'–present':'')+'']);n++}}}
      if(VD&&tl.length>1){let n=0;for(const [k,lab] of [['cars','Car'],['motos','Motorbike']])for(const b of Object.values(VD[k]))for(const m of b.models){if(n>=8)break;const full=(b.name+' '+m[0]).toLowerCase();if(full.includes(tl)||String(m[0]).toLowerCase().startsWith(tl)){out.push(['m:'+b.name+' '+m[0],b.name+' '+m[0],lab+' · '+yrs(m[1])]);n++}}}
      out.push(['m:'+t,'History of “'+t+'”','Models · researched by AXL'],['k:'+t,'“'+t+'” for sale','Market'],['w:'+t,'Wallpaper: '+t,'Wallpapers'],['a:'+t,'Ask AXL: '+t,'AI co-pilot'])}
    $('gres').innerHTML=out.map(([id,n,sub])=>`<button data-id="${esc(id)}"><b>${esc(n)}</b><small>${esc(sub)}</small></button>`).join('')};
  q.oninput=run;q.onkeydown=e=>{if(e.key==='Enter'){const f=$('gres').querySelector('button');if(f)f.click()}};
  $('gres').onclick=e=>{const b=e.target.closest('[data-id]');if(!b)return;const id=b.dataset.id,[k,...r]=id.split(':'),v=r.join(':');closeModal();
    if(k==='v'){show('explore');build(v)}else if(k==='b'){const [ty,...bn]=r;show('models');mType=ty;document.querySelectorAll('.type').forEach(x=>x.classList.toggle('on',x.dataset.k===ty));showBrand(bn.join(':'))}
    else if(k==='p'){show('explore');select(parts[+v])}else if(k==='m'){show('models');$('hq').value=v;showModel(v)}
    else if(k==='k'){show('market');mTab('buy');$('mq').value=v;drawMarket()}else if(k==='w'){show('wallpapers');$('wq').value=v;$('wForm').requestSubmit()}
    else{openAxl(true);$('ain').value=v;send()}}};

// ================= COMPARE =================
function compare(a){openModal(`<h2 style="font-size:22px;margin-right:50px">Compare ${esc(a)}</h2><form id="cF" class="hsearch"><input class="inp" id="cq" placeholder="with… e.g. Ford Focus" aria-label="Model to compare with" required><button class="btn am">Compare</button></form><div id="cOut"></div>`);
  $('cq').focus();$('cF').onsubmit=async e=>{e.preventDefault();const b=$('cq').value.trim();$('cOut').innerHTML='<div class="skel"></div><div class="skel"></div>';
    try{const d=await askJSON('cmp:'+a.toLowerCase()+'|'+b.toLowerCase(),`Compare the latest generation of "${a}" with the latest generation of "${b}" for a buyer.
Return ONLY JSON: {"a": official name of first, "b": official name of second, "rows": [{"label": e.g. "Years in production","a": value,"b": value}] with 8 rows: years in production, body or style, engine or drivetrain, power, 0-60 mph or top speed, weight, launch price, best for; "verdict": 2 sentences on who should pick which}. Leave a value empty if unsure.`);
      $('cOut').innerHTML=`<table class="cmp"><thead><tr><th></th><th>${esc(d.a)}</th><th>${esc(d.b)}</th></tr></thead><tbody>${(d.rows||[]).slice(0,12).map(r=>`<tr><th>${esc(r.label)}</th><td>${esc(r.a||'—')}</td><td>${esc(r.b||'—')}</td></tr>`).join('')}</tbody></table><p class="lead" style="font-size:15px">${esc(d.verdict||'')}</p><p class="sample">Researched by AXL. Check figures before buying.</p>`}
    catch(err){$('cOut').innerHTML=`<p class="lead">${err&&err.code==='noai'?'Comparisons need this page to run inside Claude.':'AXL couldn’t compare those. Try again.'}</p>`}}}

// ================= HOME =================
let homeInit=false;
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g){e.preventDefault();show(g.dataset.go);if(g.dataset.go!=='home')$('v-'+g.dataset.go).scrollTop=0}});
$('homeBtn').onclick=()=>show('home');
document.addEventListener('click',e=>{if(e.target.id!=='phCred')return;photosReady.then(()=>openModal(`<h2 style="font-size:22px;margin-right:50px">Photo credits</h2><p class="sample">All photos come from Wikimedia Commons under free licences. Some are cropped or resized; the welcome-page BMW is darkened with lights added and its number plate blurred.</p><div class="sres">${PHOTOS.map(p=>`<div class="logo" style="display:block"><b>${esc(p.name)}</b> · ${esc(p.by||'unknown')} · <a href="${esc(p.licUrl||p.page)}" style="color:var(--cy)">${esc(p.lic)}</a> · <a href="${esc(p.page)}" style="color:var(--mute)">source</a></div>`).join('')}</div>`))});
function initHome(){if(homeInit)return;homeInit=true;
  $('homeAxl').onclick=()=>{show('explore');openAxl(true)};$('homeSearch').onclick=()=>$('srchBtn').click();
  const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}}),{root:$('v-home'),threshold:.15});
  document.querySelectorAll('#v-home .reveal').forEach(el=>io.observe(el));
  loadVD().then(()=>{const all=new Set([...BRANDS.car,...BRANDS.moto,...BRANDS.cycle].map(nk));
    const models=Object.values(SC).reduce((a,b)=>a+b.models.length,0)+(VD?Object.values(VD.cars).reduce((a,b)=>a+b.models.length,0)+Object.values(VD.motos).reduce((a,b)=>a+b.models.length,0):0);
    const minY=Math.min(1992,...Object.values(SC).flatMap(b=>b.models.map(m=>m[1])));const yrs=new Date().getFullYear()-minY;
    document.querySelector('[data-count=years]').nextElementSibling.textContent='years of history, '+minY+' → today';
    const go=(el,n)=>{if(reduce){el.textContent=n.toLocaleString('en-GB');return}const t0=performance.now();const step=t=>{const k=Math.min(1,(t-t0)/1600),e=1-Math.pow(1-k,3);el.textContent=Math.round(n*e).toLocaleString('en-GB')+(k>=1?'+':'');if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step)};
    const st=document.querySelector('.stats3');const io2=new IntersectionObserver(es=>{if(es[0].isIntersecting){go(st.querySelector('[data-count=brands]'),all.size);go(st.querySelector('[data-count=models]'),models);go(st.querySelector('[data-count=years]'),yrs);io2.disconnect()}},{root:$('v-home'),threshold:.4});io2.observe(st);
    const names=[...new Set([...BRANDS.car,...BRANDS.moto,...BRANDS.cycle])].sort(()=>Math.random()-.5).slice(0,90);
    $('tick').innerHTML=names.concat(names).map(n=>`<span>${esc(n)}</span>`).join('')});
  photosReady.then(()=>{const F={explore:'Audi R8',models:'McLaren F1',wallpapers:'Lamborghini Aventador',market:'Mini Hatch',collectibles:'Ferrari F40'};
    for(const [k,n] of Object.entries(F)){const im=document.querySelector(`[data-shot="${k}"]`),p=phName(n);if(im&&p){im.src=p.src;im.alt=p.name;im.title=credit(p)}}
    const pick=['Ferrari F40','Porsche 911','Jaguar E-Type','McLaren F1','Aston Martin DB5','Kawasaki Ninja ZX-10R','Lamborghini Aventador','Honda CB750','Nissan GT-R','Royal Enfield Bullet','Land Rover Defender','Mazda MX-5','Yamaha YZF-R1','Peugeot 205','Pinarello Dogma','Chevrolet Corvette','Triumph Bonneville','Audi R8'].map(phName).filter(Boolean);
    $('icons').innerHTML=pick.concat(pick).map(p=>`<button class="icon" data-ph="${esc(p.name)}" title="${esc(credit(p))}"><img src="${p.src}" alt="${esc(p.name)}" loading="lazy"><span>${esc(p.name.replace(/ \(.*\)$/,''))}</span></button>`).join('');
    $('icons').onclick=e=>{const b=e.target.closest('[data-ph]');if(b){show('models');showModel(b.dataset.ph.replace(/ \(.*\)$/,''))}}})}
// splash
{const t0=performance.now();let pct=10;const bar=$('spBar');const tickP=setInterval(()=>{pct=Math.min(92,pct+Math.random()*9);bar.style.width=pct+'%'},200);
 const done=()=>{clearInterval(tickP);bar.style.width='100%';setTimeout(()=>$('splash').classList.add('out'),Math.max(0,900-(performance.now()-t0)))};
 const hi=document.querySelector('.bmw .dark');Promise.race([new Promise(r=>{if(hi.complete)r();else{hi.onload=r;hi.onerror=r}}),new Promise(r=>setTimeout(r,3000))]).then(done)}
addEventListener('pointermove',e=>{if(view!=='home'||reduce)return;const b=document.querySelector('.bmw');b.style.setProperty('--px',((e.clientX/innerWidth-.5)*-14)+'px');b.style.setProperty('--py',((e.clientY/innerHeight-.5)*-8)+'px')});

// ================= PERSONAL DESKTOP EXTRAS =================
if(window.WOW_LOCAL){
  const AI=window.WOW_AI,LP=window.WOW_PHOTOS;
  // settings button
  const gb=document.createElement('button');gb.className='ib';gb.id='setBtn';gb.setAttribute('aria-label','Settings');gb.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
  document.querySelector('.hact').prepend(gb);
  const openSettings=()=>{const has=AI.hasKey(),u=AI.usage();
    openModal(`<h2 style="font-size:24px;margin-right:50px">Settings</h2>
      <div class="box" style="margin-top:14px"><h3>Google AI (images and AXL)</h3>
      <p class="sample" style="margin:0 0 10px">${has?'Your key is saved on this computer only.':'Paste your Google AI key to switch on AI images, AXL and live model histories. Real photos work without it.'}</p>
      <div class="row"><input class="inp" id="gk" type="password" autocomplete="off" placeholder="${has?'•••••••• saved':'Paste your key here'}" style="flex:1;min-width:220px" aria-label="Google AI key"><button class="btn cy" id="gkSave">Save &amp; test</button>${has?'<button class="btn gh" id="gkDel">Remove</button>':''}</div>
      <p id="gkMsg" class="sample" style="margin-top:8px"></p>
      <div class="row" style="margin-top:6px"><label class="sample"><input type="checkbox" id="gAuto" ${store.get('aiAuto',true)?'checked':''}> Create an AI image automatically when a model has no real photo</label></div>
      <div class="row" style="margin-top:6px"><label class="sample">Image quality <select class="inp" id="gQ" style="height:36px;width:auto;font-size:14px"><option value="fast">Fast (about 3p per image)</option><option value="pro" ${localStorage.getItem('wow:gimgq')==='pro'?'selected':''}>Best (about 11p per image)</option></select></label></div>
      <p class="sample" style="margin-top:8px">AI images created so far: ${u.n||0}. Each new image is charged to your Google account; repeats are free (saved on this computer).</p></div>
      <div class="box" style="margin-top:12px"><h3>How to get a key (about 2 minutes)</h3><ol style="margin:0;padding-left:18px;color:var(--soft);font-size:14px"><li>Open aistudio.google.com in your browser and sign in with Google.</li><li>Click “Get API key”, then “Create API key”, and copy it.</li><li>For images, turn on billing for the key (Google requires it), then paste the key above.</li></ol></div>`);
    $('gQ').onchange=e=>localStorage.setItem('wow:gimgq',e.target.value);$('gAuto').onchange=e=>store.set('aiAuto',e.target.checked);
    $('gkSave').onclick=async()=>{const v=$('gk').value.trim();if(v)AI.setKey(v);$('gkMsg').textContent='Testing your key with Google…';
      try{const t=await AI.test();$('gkMsg').textContent='Connected. Text: '+t.text+(t.image?' · Images: '+t.image:' · No image model on this key yet (billing may be off).')+' Reloading…';setTimeout(()=>location.reload(),1500)}
      catch(e){$('gkMsg').textContent=e.code==='bad_key'?'Google didn’t accept that key. Check it was copied fully.':e.code==='no_key'?'Paste a key first.':'Couldn’t reach Google AI. Check your internet connection.'}};
    if($('gkDel'))$('gkDel').onclick=()=>{AI.clearKey();location.reload()}};
  gb.onclick=openSettings;
  // ---- cinematic gallery on model pages ----
  const gcss=document.createElement('style');gcss.textContent=`.lgal{position:relative;height:clamp(240px,42vw,520px);border-radius:26px;overflow:hidden;margin-top:16px;border:1px solid var(--line);background:#05070b}
   .lgal img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transform:scale(1.04);transition:opacity 1.4s ease,transform 7s ease-out}
   .lgal img.on{opacity:1;transform:scale(1.12)}
   .lgal::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#05070bd9,#05070b40 55%,#05070b00),linear-gradient(0deg,#05070bcc,#0000 40%);pointer-events:none}
   .lgal .ht{position:absolute;z-index:2;left:clamp(16px,4vw,40px);bottom:clamp(16px,3vw,34px);right:16px;max-width:640px}
   .lgal .cap{position:absolute;z-index:2;right:12px;top:12px;font-size:11px;color:#fffc;background:#0009;padding:4px 8px;border-radius:8px;max-width:70%}
   .lgal .dots{position:absolute;z-index:2;right:16px;bottom:16px;display:flex;gap:6px}.lgal .dots i{width:22px;height:3px;border-radius:2px;background:#fff4}.lgal .dots i.on{background:#fff}
   .lgal .ai{position:absolute;z-index:2;left:16px;top:12px;font-size:11px;font-weight:700;color:#07090d;background:var(--pk);padding:3px 8px;border-radius:8px}
   .mthumb{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:10px;margin-bottom:8px;background:#0b1017;display:block}`;document.head.appendChild(gcss);
  const runGallery=async(h)=>{const hero=document.querySelector('#hOut .hero');if(!hero)return;
    const name=h.name;let shots=[];try{shots=await LP.gallery(name,8)}catch(e){}
    let ai=false;if(!shots.length&&AI.hasKey()&&store.get('aiAuto',true)){try{const src=await AI.image(`Photorealistic professional automotive photograph of a ${name}, three-quarter front view, dramatic studio lighting, dark background, sharp focus, no people, no text`, '16:9');shots=[{src,by:'Google AI',lic:'AI-generated image',name}];ai=true}catch(e){}}
    if(!shots.length||!document.body.contains(hero))return;
    const g=document.createElement('div');g.className='lgal rise';
    g.innerHTML=shots.map((p,i)=>`<img src="${p.src}" alt="${esc(p.name)}" ${i?'loading="lazy"':''}>`).join('')+`<div class="ht">${(hero.querySelector('.ht')||{}).innerHTML||''}</div><span class="cap"></span>${ai?'<span class="ai">AI-generated image</span>':''}<div class="dots">${shots.length>1?shots.map(()=>'<i></i>').join(''):''}</div>`;
    hero.replaceWith(g);const ims=g.querySelectorAll('img'),ds=g.querySelectorAll('.dots i');let k=0;
    const set=i=>{ims.forEach((m,j)=>m.classList.toggle('on',j===i));ds.forEach((d,j)=>d.classList.toggle('on',j===i));const p=shots[i];g.querySelector('.cap').textContent=ai?'Created by Google AI from your prompt':`Photo: ${p.by||'unknown'} · ${p.lic} · Wikimedia Commons`};
    set(0);if(shots.length>1&&!reduce){const t=setInterval(()=>{if(!document.body.contains(g))return clearInterval(t);k=(k+1)%shots.length;set(k)},5200)}};
  const _dm=drawModel;drawModel=async function(h,a){const r=await _dm(h,a);runGallery(h);return r};
  // ---- without a key: real model pages from Wikipedia ----
  const _sm=showModel;showModel=async function(q,brand){if(AI.hasKey()||/^(vw|volkswagen) golf$/i.test(q.trim()))return _sm(q,brand);
    lastQ=q;trail=brand?[trail[0]||{label:'Cars',go:showBrands},{label:brand,go:()=>showBrand(brand)},{label:q,go:()=>showModel(q,brand)}]:[{label:'Search',go:showBrands},{label:q,go:()=>showModel(q)}];crumbs();
    loading(`Loading ${q} from Wikipedia…`);const w=await LP.summary(q).catch(()=>null);
    if(!w){$('hOut').innerHTML=`<p class="lead">No encyclopedia page found for “${esc(q)}”. Try the full make and model, or add your Google AI key in Settings for AXL research.</p>`;return null}
    await loadVD();const vf=vdFind(w.title)||vdFind(q);
    const h={name:w.title.replace(/\s*\(.*\)$/,''),type:{car:'Car',moto:'Motorbike',cycle:'Bicycle'}[mType]||'Vehicle',kind:mType,span:vf&&vf.y?yrs(vf.y):'',overview:w.text,generations:[],logo:[],facts:[],explore:mType==='moto'?'moto':mType==='cycle'?'cycle':'coupe'};
    await _dm(h,false);const g=document.querySelector('#hOut .gens,#hOut .tl');
    const note=document.createElement('p');note.className='sample';note.innerHTML=`Overview from <a href="${w.url}" target="_blank" rel="noopener" style="color:var(--cy)">Wikipedia</a> (CC BY-SA). Add your Google AI key in Settings for full generation-by-generation history and prices.`;
    const lead=document.querySelector('#hOut .lead');(lead||$('hOut')).after(note);runGallery(h);return h};
  const _sb=showBrand;showBrand=async function(b){const r=await _sb(b);if(!AI.hasKey()&&$('bOv')){const w=await LP.summary(b,mType==='moto'?'motorcycle manufacturer':mType==='cycle'?'bicycle manufacturer':'car manufacturer').catch(()=>null);if(w&&$('bOv'))$('bOv').textContent=w.text}return r};
  // ---- thumbnails in brand model lists ----
  const thumbObs=new MutationObserver(async()=>{const ml=document.getElementById('mlist');if(!ml||ml.dataset.th===ml.innerHTML.length+'')return;ml.dataset.th=ml.innerHTML.length+'';
    const bs=[...ml.querySelectorAll('.mitem')].slice(0,120).filter(b=>!b.querySelector('.mthumb'));if(!bs.length)return;
    const brand=(document.querySelector('#hOut h2')||{}).textContent||'';
    const titles=bs.map(b=>{const n=b.querySelector('b').textContent;return n.toLowerCase().startsWith(brand.toLowerCase().split(' ')[0])?n:brand+' '+n});
    const th=await LP.thumbs([...new Set(titles)]);bs.forEach((b,i)=>{const s=th[titles[i]];if(s&&!b.querySelector('.mthumb')){const im=document.createElement('img');im.className='mthumb';im.src=s;im.alt='';im.loading='lazy';b.prepend(im)}})});
  thumbObs.observe($('hOut'),{childList:true,subtree:true});
  // ---- AI wallpapers with Google images ----
  const _mw=makeWallpaper;makeWallpaper=async function(prompt,fmt){if(!AI.hasKey())return _mw(prompt,fmt);
    const f=fmt||wFmt;const w={title:prompt.split(/[,.]/)[0].slice(0,36),vehicle:'coupe',fmt:f,prompt,ai:1};walls.unshift(w);drawWalls();
    try{w.url=await AI.image(`Photorealistic wallpaper: ${prompt}. Cinematic lighting, ultra detailed, professional automotive photography, no text, no watermark`, f==='desktop'?'16:9':'9:16');w.hi=w.url;drawWalls();return w}
    catch(e){walls.shift();drawWalls();if(/billing|rate_limited|no_image_model/.test(e.code||'')){try{await _mw(prompt,fmt)}catch(_){}}throw e}};
  // ---- real photo wallpapers (free-licensed, Wikimedia Commons) ----
  const RW=[['Night cars','sports car at night'],['Supercars','supercar'],['Classics','classic car show'],['Motorbikes','motorcycle sunset'],['Racing','racing car circuit'],['Bicycles','road bicycle mountain']];
  let rwInit=false,rwTab=0;const rwShots={};
  const rwBox=document.createElement('section');rwBox.innerHTML=`<h3 style="font-size:22px;margin:34px 0 6px">Real photo wallpapers</h3><p class="sample" style="margin:0 0 12px">Real photographs, free to use with credit, from Wikimedia Commons. Click one to view and save it.</p><div class="row" id="rwTabs"></div><div class="wgrid" id="rwGrid" style="margin-top:12px"></div>`;
  $('wGrid').after(rwBox);
  const rwDraw=async()=>{$('rwTabs').innerHTML=RW.map((t,i)=>`<button class="chip${i===rwTab?' on':''}" data-i="${i}">${t[0]}</button>`).join('');
    const k=RW[rwTab][1];if(!rwShots[k]){$('rwGrid').innerHTML='<div class="skel" style="height:220px"></div>'.repeat(3);rwShots[k]=await LP.commons(k,12).catch(()=>[])}
    const L=rwShots[k];$('rwGrid').innerHTML=L.length?L.map((p,i)=>`<button class="wall wide" data-r="${i}" aria-label="${esc(p.name)}"><img src="${p.src}" alt="" loading="lazy"><span>${esc(p.name)}</span></button>`).join(''):'<p class="sample">Couldn’t load photos. Check your internet connection.</p>'};
  $('rwTabs').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;rwTab=+b.dataset.i;rwDraw()};
  $('rwGrid').onclick=e=>{const b=e.target.closest('[data-r]');if(!b)return;const p=rwShots[RW[rwTab][1]][+b.dataset.r];
    openModal(`<h2 style="font-size:20px;margin:0 50px 12px 0">${esc(p.name)}</h2><img src="${p.src}" alt="${esc(p.name)}" style="width:100%;border-radius:14px"><p class="sample" style="margin-top:10px">Photo: ${esc(p.by||'unknown')} · ${esc(p.lic)} · Wikimedia Commons</p><div class="row"><a class="btn pk" href="${p.full}" target="_blank" rel="noopener">Open full size to save</a><a class="btn gh" href="${p.page}" target="_blank" rel="noopener">Photo page &amp; licence</a></div>`)};
  const _show=show;show=function(v){const r=_show(v);if(v==='wallpapers'&&!rwInit){rwInit=true;rwDraw()}return r};
  if(location.hash==='#wallpapers'){rwInit=true;rwDraw()}
  window.WOWT={show:v=>show(v),showBrand:b=>showBrand(b),showModel:(q,b)=>showModel(q,b),makeWallpaper:(a,b)=>makeWallpaper(a,b),closeModal:()=>closeModal(),view:()=>view,pro:()=>!!PRO};
  if(!AI.hasKey())setTimeout(()=>{const t=document.createElement('div');t.style.cssText='position:fixed;left:50%;top:76px;transform:translateX(-50%);z-index:50;background:#0e131bf2;border:1px solid #3be8ff66;color:#9df3ff;padding:10px 16px;border-radius:14px;font-size:13px;max-width:92vw';t.innerHTML='Real photos are on. Add your Google AI key in <b>Settings</b> (gear, top right) to switch on AI images and AXL.';document.body.appendChild(t);setTimeout(()=>t.remove(),9000)},4000);
}

show(location.hash.slice(1)||'home');
}
