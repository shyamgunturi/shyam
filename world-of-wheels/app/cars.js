// World of Wheels — procedural vehicle generator (lofted bodywork + detailed parts)
// build(type, ctx) fills ctx.car with part groups via ctx.add(...)
window.WOW_VEH = {
  pro:{label:'★ Pro model',name:'Car Concept (pro 3D model)',kind:'gltf',L:4.4,W:.95,R:.34},
  coupe:{label:'Coupe',name:'GT coupe concept',L:4.5,WB:2.65,R:.35,W:.98,sill:.3,n:6,gw:.8,gn:3.2,tumble:.28,
    top:[[-2.25,.7],[-2.0,.88],[-1.5,.94],[-.6,.93],[.4,.9],[1.2,.82],[1.9,.7],[2.25,.56]],
    roof:[[-1.75,0],[-1.3,1.05],[-.65,1.22],[-.1,1.24],[.25,1.16],[.55,0]],ws0:.55,rb:-1.75,
    doors:[['Left door','Right door',-.62,.62]],seats:[[-.35,1],[-1.12,.82]],ev:false,tail:'Boot lid'},
  hatch:{label:'Hatchback',name:'Hatchback concept',L:4.25,WB:2.62,R:.33,W:.9,sill:.32,n:6,gw:.84,gn:3.6,tumble:.2,
    top:[[-2.12,.94],[-1.9,1.0],[-.5,.99],[.6,.96],[1.3,.88],[1.9,.77],[2.12,.64]],
    roof:[[-2.0,0],[-1.92,1.3],[-1.6,1.45],[-.4,1.49],[.1,1.45],[.65,0]],ws0:.65,rb:-2.0,
    doors:[['Front left door','Front right door',-.25,.72],['Rear left door','Rear right door',-1.22,-.25]],seats:[[-.1,1],[-1.05,1]],ev:false,tail:'Tailgate'},
  suv:{label:'SUV',name:'SUV concept',L:4.75,WB:2.85,R:.4,W:1.0,sill:.48,n:7,gw:.86,gn:4,tumble:.16,
    top:[[-2.37,1.08],[-2.15,1.17],[0,1.16],[1.3,1.09],[2.05,.99],[2.37,.86]],
    roof:[[-2.22,0],[-2.14,1.66],[-1.7,1.8],[0,1.83],[.4,1.78],[.92,0]],ws0:.92,rb:-2.22,
    doors:[['Front left door','Front right door',-.12,.92],['Rear left door','Rear right door',-1.25,-.12]],seats:[[.05,1],[-.95,1]],ev:false,tail:'Tailgate'},
  ev:{label:'EV saloon',name:'Electric saloon concept',L:4.95,WB:2.95,R:.36,W:.96,sill:.3,n:6,gw:.82,gn:3,tumble:.24,
    top:[[-2.47,.82],[-2.1,.95],[-1,.96],[.5,.93],[1.5,.83],[2.2,.68],[2.47,.56]],
    roof:[[-1.95,0],[-1.45,1.18],[-.75,1.39],[.05,1.42],[.5,1.33],[.98,0]],ws0:.98,rb:-1.95,
    doors:[['Front left door','Front right door',-.28,.98],['Rear left door','Rear right door',-1.38,-.28]],seats:[[.12,1],[-.88,1]],ev:true,tail:'Boot lid'},
  moto:{label:'Motorbike',name:'Sport motorbike concept',kind:'moto',L:2.1,WB:1.42,R:.31,W:.4},
  cycle:{label:'Bicycle',name:'Carbon road bike concept',kind:'cycle',L:1.75,WB:1.0,R:.34,W:.25}
};

window.WOW_BUILD = function(type, C){
  const T=THREE, V=WOW_VEH[type], M=C.M, add=C.add, Vc=(x,y,z)=>new T.Vector3(x,y,z);
  if(V.kind)return WOW_BIKE(V,C);
  const k=V.L/4.4, half=V.L/2, WB2=V.WB/2, R=V.R;
  // ---------- curves ----------
  const curve=pts=>x=>{const n=pts.length;if(x<=pts[0][0])return pts[0][1];if(x>=pts[n-1][0])return pts[n-1][1];
    let i=0;while(x>pts[i+1][0])i++;const p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(n-1,i+2)];
    const h=p2[0]-p1[0],t=(x-p1[0])/h,m1=(p2[1]-p0[1])/(p2[0]-p0[0])*h,m2=(p3[1]-p1[1])/(p3[0]-p1[0])*h,t2=t*t,t3=t2*t;
    return (2*t3-3*t2+1)*p1[1]+(t3-2*t2+t)*m1+(-2*t3+3*t2)*p2[1]+(t3-t2)*m2};
  const top=curve(V.top), rf=.34;
  const W=x=>{let f=1;const uf=(x-(half-rf))/rf,ur=((-half+rf)-x)/rf;
    if(uf>0)f=Math.sqrt(Math.max(0,1-uf*uf));if(ur>0)f=Math.sqrt(Math.max(0,1-ur*ur));return V.W*f*(1-.035*(x/half)**2)};
  const base=curve([[-half,V.sill+.1],[-half+.55,V.sill],[half-.55,V.sill],[half,V.sill+.12]]);
  const RA=R+.075;
  const bottom=x=>{let b=base(x);for(const xw of [WB2,-WB2]){const d=Math.abs(x-xw);if(d<RA)b=Math.max(b,R+Math.sqrt(RA*RA-d*d))}return Math.min(b,top(x)-.12)};
  const secB=x=>({w:W(x),y0:bottom(x),y1:top(x),n:V.n,tp:.05});
  const roofC=curve(V.roof.map(([x,y])=>[x,y||top(x)-.01]));
  const secG=x=>{const y1=Math.max(top(x)-.06,roofC(x)),yc=top(x)-.07,f=Math.min(1,Math.max(0,(y1-yc)/.28));
    return {w:W(x)*V.gw*Math.sqrt(f)+.001,y0:2*yc-y1,y1,n:V.gn,tp:V.tumble}};
  // ---------- geometry helpers ----------
  const pt=(sec,x,a,off)=>{const s=sec(x),yc=(s.y0+s.y1)/2,H=Math.max(1e-4,(s.y1-s.y0)/2),e=2/s.n,c=Math.cos(a),si=Math.sin(a);
    const zr=Math.sign(c)*Math.pow(Math.abs(c),e),yr=Math.sign(si)*Math.pow(Math.abs(si),e);
    let y=yc+H*yr,z=s.w*zr*(1-(s.tp||0)*(yr+1)/2);if(off){y+=off*si;z+=off*c}return Vc(x,y,z)};
  const loft=(sec,x0,x1,nx,a0,a1,na,off)=>{const pos=[],idx=[],uv=[];
    for(let i=0;i<=nx;i++){const t=i/nx,x=x0+(x1-x0)*(.5-.5*Math.cos(Math.PI*t));
      for(let j=0;j<=na;j++){const p=pt(sec,x,a0+(a1-a0)*j/na,off||0);pos.push(p.x,p.y,p.z);uv.push(j/na,i/nx)}}
    for(let i=0;i<nx;i++)for(let j=0;j<na;j++){const a=i*(na+1)+j,b=a+na+1;idx.push(a,b,a+1,b,b+1,a+1)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g};
  const rbox=(w,h,d,r)=>{const b=Math.min(r/2,w/4,h/4,d/4),sw=w-2*b,sh=h-2*b,c=Math.min(b,sw/2,sh/2),s=new T.Shape(),x0=-sw/2,y0=-sh/2;
    s.moveTo(x0+c,y0);s.lineTo(x0+sw-c,y0);s.quadraticCurveTo(x0+sw,y0,x0+sw,y0+c);s.lineTo(x0+sw,y0+sh-c);s.quadraticCurveTo(x0+sw,y0+sh,x0+sw-c,y0+sh);
    s.lineTo(x0+c,y0+sh);s.quadraticCurveTo(x0,y0+sh,x0,y0+sh-c);s.lineTo(x0,y0+c);s.quadraticCurveTo(x0,y0,x0+c,y0);
    const dd=Math.max(.001,d-2*b),g=new T.ExtrudeGeometry(s,{depth:dd,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:3,curveSegments:5});g.translate(0,0,-dd/2);return g};
  const mesh=(g,m,x,y,z)=>{const o=new T.Mesh(g,m);o.position.set(x||0,y||0,z||0);o.castShadow=true;o.receiveShadow=true;return o};
  const tube=(pts,r,m,closed)=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts,!!closed),Math.max(24,pts.length*8),r,10,!!closed),m);
  const strip=(sec,xa,xb,a,n,off)=>{const L=[],Rr=[];for(let i=0;i<=n;i++){const x=xa+(xb-xa)*i/n;L.push(pt(sec,x,a,off));Rr.push(pt(sec,x,Math.PI-a,off))}return L.concat(Rr.reverse())};
  const g2=(...o)=>{const g=new T.Group();o.forEach(m=>g.add(m));return g};

  // ---------- bodywork ----------
  const NA=56, A0=-Math.PI/2, A1=3*Math.PI/2;
  add('Body shell','Structure','The monocoque: one welded steel and aluminium shell that every panel, door and the suspension bolt to. Its crumple zones absorb crash energy before it reaches the cabin.','#3be8ff',
    mesh(loft(secB,-half,half,110,A0,A1,NA),M.paint()),Vc(0,0,0),0,{paint:1,shell:1});
  add('Glasshouse','Structure','Laminated windscreen, side glass and rear window, held by the A, B and C pillars that also stiffen the roof.','#9df3ff',
    mesh(loft(secG,V.rb,V.ws0,70,A0,A1,48),M.glass()),Vc(0,1,0),.55*k,{shell:1});
  const r0=V.roof[1][0]+.06,r1=V.roof[V.roof.length-2][0]-.02;
  add('Roof panel','Body panels','The roof skin, finished as a floating panel over blacked-out pillars.','#3be8ff',
    mesh(loft(secG,r0,r1,40,Math.PI/2-.95,Math.PI/2+.95,20,.006),M.paint()),Vc(0,1,0),1.15*k,{paint:1,shell:1});
  add('Bonnet','Body panels','Covers the engine bay or front storage. Designed to crumple and lift slightly to protect pedestrians.','#3be8ff',
    mesh(loft(secB,V.ws0+.03,half-.34,40,Math.PI/2-.98,Math.PI/2+.98,24,.006),M.paint()),Vc(.35,1,0),1.0*k,{paint:1,shell:1});
  add(V.tail,'Body panels','Rear access panel, with the number-plate light, rear camera and latch.','#3be8ff',
    mesh(loft(secB,-half+.33,V.rb-.03,24,Math.PI/2-.98,Math.PI/2+.98,20,.006),M.paint()),Vc(-.45,1,0),.95*k,{paint:1,shell:1});
  V.doors.forEach(([nl,nr,xa,xb])=>[[nl,1,-.56,.6],[nr,-1,Math.PI-.6,Math.PI+.56]].forEach(([nm,s,a0,a1])=>{
    const d=mesh(loft(secB,xa+.01,xb-.01,30,a0,a1,24,.006),M.paint());
    const hp=pt(secB,xb-.28,s>0?.3:Math.PI-.3,.012),h=mesh(rbox(.17,.025,.02,.01),M.dark(),hp.x,hp.y,hp.z);
    add(nm,'Body panels','Door with side-impact beam, window motor, speaker and a flush pop-out handle.','#3be8ff',g2(d,h),Vc(0,.06,s),1.0*k,{paint:1,shell:1})}));
  add('Front fascia','Body panels','Front bumper cover in gloss carbon. Hides the crash beam, radar and parking sensors, and channels air to the radiators.','#8e9aa8',
    mesh(loft(secB,half-.32,half,22,-1.25,Math.PI+1.25,48,.008),M.carbon()),Vc(1,0,0),.9*k,{shell:1});
  const rearF=mesh(loft(secB,-half,-half+.3,22,-1.25,Math.PI+1.25,48,.008),M.carbon());
  const dif=new T.Group();for(let i=-2;i<=2;i++)dif.add(mesh(new T.BoxGeometry(.32,.07,.012),M.carbon(),-half+.2,V.sill-.02,i*.16*V.W));
  add('Rear fascia & diffuser','Body panels','Rear bumper cover with a diffuser that smooths the air leaving from under the car.','#8e9aa8',g2(rearF,dif),Vc(-1,0,0),.9*k,{shell:1});
  // mirrors
  const mg=new T.Group();[1,-1].forEach(s=>{const x=V.ws0-.1,y=top(x)+.02,z=s*(W(x)*.86+.07);
    const hsg=mesh(rbox(.2,.09,.13,.05),M.paint(),x,y,z);mg.add(hsg);mg.add(mesh(new T.BoxGeometry(.06,.03,.1),M.carbon(),x+.02,y-.04,z-s*.08));
    mg.add(mesh(new T.BoxGeometry(.008,.07,.11),M.glow(0xff9a2e,1.2),x-.1,y,z))});
  add('Side mirrors','Body panels','Heated, folding door mirrors with built-in indicators and blind-spot cameras.','#3be8ff',mg,Vc(0,.3,1),.6*k,{paint:1,shell:1});
  // lights
  const hl=new T.Group();hl.add(tube(strip(secB,half-.22,half,.42,12,.012),.007,M.glow(0xe6fbff,3.2)));
  hl.add(tube(strip(secB,half-.5,half-.2,.55,8,.012),.022,M.glow(0xffffff,2.6)));
  hl.add(tube(strip(secB,half-.16,half,-.15,8,.012),.006,M.glow(0x3be8ff,3)));
  add('LED headlights','Electrics','Matrix LED headlights with a full-width light blade. Hundreds of LEDs dim individually so you never dazzle oncoming drivers.','#e6fbff',hl,Vc(1,.12,0),1.3*k);
  const tl=new T.Group();tl.add(tube(strip(secB,-half,-half+.4,.42,14,.012),.016,M.glow(0xff2a4d,2.8)));
  tl.add(tube(strip(secB,-half,-half+.25,.1,8,.012),.007,M.glow(0xff2a4d,2)));
  add('Tail lights','Electrics','Full-width OLED tail light: position, brake and sequential indicator lights in one blade.','#ff2a4d',tl,Vc(-1,.12,0),1.3*k);

  // ---------- wheels, brakes, suspension ----------
  const Ri=R*.68,tw=R*.72,hw=tw/2;
  const prof=[[Ri,-hw*.9],[R*.83,-hw],[R*.96,-hw*.93],[R,-hw*.7],[R*.988,-hw*.5],[R,-hw*.32],[R,-hw*.08],[R*.988,0],[R,hw*.08],[R,hw*.32],[R*.988,hw*.5],[R,hw*.7],[R*.96,hw*.93],[R*.83,hw],[Ri,hw*.9]];
  const tireG=new T.LatheGeometry(prof.map(([r,y])=>new T.Vector2(r,y)),72);
  const sp=new T.Shape();sp.moveTo(-.024,.055);sp.lineTo(.024,.055);sp.lineTo(.011,Ri-.012);sp.lineTo(-.011,Ri-.012);sp.lineTo(-.024,.055);
  const spG=new T.ExtrudeGeometry(sp,{depth:.022,bevelEnabled:true,bevelThickness:.006,bevelSize:.005,bevelSegments:2});
  const corners=[[WB2,1,'Front left'],[WB2,-1,'Front right'],[-WB2,1,'Rear left'],[-WB2,-1,'Rear right']];
  corners.forEach(([x,s,n])=>{
    const zc=s*(V.W-hw-.035);
    const w=new T.Group();w.position.set(x,R,zc);
    const tire=mesh(tireG,M.rubber());tire.rotation.x=Math.PI/2;w.add(tire);
    const barrel=mesh(new T.CylinderGeometry(Ri,Ri,tw*.86,48,1,true),M.dark());barrel.rotation.x=Math.PI/2;w.add(barrel);
    const lip=mesh(new T.TorusGeometry(Ri-.004,.011,8,64),M.alloy());lip.position.z=s*hw*.86;w.add(lip);
    const face=new T.Group();face.position.z=s*hw*.55;
    for(let i=0;i<5;i++)for(const d of [-.13,.13]){const m=mesh(spG,M.alloy());m.rotation.z=i*Math.PI*2/5+d;m.position.z=-.011;face.add(m)}
    const hub=mesh(new T.CylinderGeometry(.075,.085,.05,28),M.alloy());hub.rotation.x=Math.PI/2;face.add(hub);
    for(let i=0;i<5;i++){const a=i*Math.PI*2/5+.6,l=mesh(new T.CylinderGeometry(.011,.011,.03,10),M.dark(),Math.cos(a)*.047,Math.sin(a)*.047,s*.03);l.rotation.x=Math.PI/2;face.add(l)}
    const cap=mesh(new T.CylinderGeometry(.03,.03,.02,24),M.glow(0x3be8ff,1.6),0,0,s*.035);cap.rotation.x=Math.PI/2;face.add(cap);
    w.add(face);
    add(n+' wheel','Wheels','Forged twin-spoke alloy with a low-profile performance tyre. The tyre’s palm-sized contact patch is all that connects the car to the road.','#cfd6de',w,Vc(0,0,s),1.35*k);
    const b=new T.Group();b.position.set(x,R,zc-s*(hw*.2));
    const disc=mesh(new T.CylinderGeometry(Ri-.035,Ri-.035,.028,56),M.disc());disc.rotation.x=Math.PI/2;b.add(disc);
    const hat=mesh(new T.CylinderGeometry(.1,.1,.06,32),M.dark());hat.rotation.x=Math.PI/2;b.add(hat);
    for(let i=0;i<12;i++){const a=i*Math.PI/6,sl=mesh(new T.BoxGeometry(.06,.006,.03),M.dark(),Math.cos(a)*(Ri-.1),Math.sin(a)*(Ri-.1),0);sl.rotation.z=a+.5;b.add(sl)}
    const cal=mesh(rbox(.19,.1,.085,.04),M.amber(),-(Ri-.075)*Math.sin(.5),(Ri-.075)*Math.cos(.5),s*.01);cal.rotation.z=.5;b.add(cal);
    add(n+' brake','Brakes','Ventilated, slotted brake disc with a 6-piston caliper. Pressing the pedal clamps pads onto the spinning disc, turning speed into heat.','#ffb547',b,Vc(0,0,s),.75*k);
    const sk=new T.Group();sk.position.set(x,R+.16,zc-s*(hw+.13));
    class Hx extends T.Curve{getPoint(u,o=new T.Vector3()){const a=u*7*Math.PI*2;return o.set(Math.cos(a)*.07,u*.3-.15,Math.sin(a)*.07)}}
    sk.add(mesh(new T.TubeGeometry(new Hx(),220,.011,8),M.amber()));
    sk.add(mesh(new T.CylinderGeometry(.03,.03,.46,16),M.alloy()));
    sk.add(mesh(new T.CylinderGeometry(.09,.09,.02,24),M.dark(),0,.17,0));sk.add(mesh(new T.CylinderGeometry(.09,.09,.02,24),M.dark(),0,-.17,0));
    add(n+' suspension','Suspension','Coil-over: the spring carries the car’s weight while the damper inside controls how fast it moves, so the tyre stays planted over bumps.','#ffb547',sk,Vc(0,.7,s*.6),.85*k)});

  // ---------- powertrain ----------
  const xe=(V.ws0+half)/2+.05, yTopE=top(xe)-.08;
  if(!V.ev){
    const en=new T.Group();const eh=Math.min(.36,yTopE-V.sill-.12);en.position.set(xe,yTopE-eh/2-.22,0);
    en.add(mesh(rbox(.6,eh,.56,.05),M.dark()));
    [-.12,.12].forEach(z=>en.add(mesh(rbox(.56,.07,.15,.03),M.glow(0x3be8ff,.5),0,eh/2+.03,z)));
    en.add(mesh(rbox(.36,.08,.16,.04),M.alloy(),0,eh/2+.06,0));
    const belt=mesh(new T.TorusGeometry(.09,.012,8,32),M.rubber(),.31,0,.15);belt.rotation.y=Math.PI/2;en.add(belt);
    add('Engine','Powertrain','Turbocharged four-cylinder petrol engine. Fuel and air burn in the cylinders to push the pistons, which spin the crankshaft that drives the wheels.','#3be8ff',en,Vc(.15,1,0),1.85*k);
    const gb=mesh(new T.CylinderGeometry(.15,.2,.44,28),M.alloy());gb.rotation.z=Math.PI/2;gb.position.set(xe-.5,en.position.y-.04,0);
    add('Gearbox','Powertrain','Dual-clutch gearbox: one clutch pre-selects the next gear while the other drives, so shifts happen in milliseconds.','#cfd6de',gb,Vc(-.25,1,0),1.4*k);
    add('Radiator','Cooling','Hot coolant from the engine flows through thousands of thin fins, where air from the front intake carries the heat away.','#8e9aa8',
      g2(mesh(rbox(.05,.34,V.W*1.25,.02),M.dark(),half-.36,V.sill+.24,0),mesh(new T.BoxGeometry(.055,.012,V.W*1.2),M.glow(0x3be8ff,1),half-.36,V.sill+.41,0)),Vc(1,.35,0),1.4*k);
    const ex=new T.Group(),z=.32*V.W;
    ex.add(tube([Vc(xe-.25,V.sill+.05,.1),Vc(xe-.7,V.sill-.06,z),Vc(0,V.sill-.08,z),Vc(-half+.7,V.sill-.06,z)],.035,M.disc()));
    const muf=mesh(rbox(.55,.16,.4,.06),M.dark(),-half+.55,V.sill-.02,z*.5);ex.add(muf);
    [z*.95,-z*.95+z].forEach(zz=>{const tp=mesh(new T.CylinderGeometry(.045,.045,.14,24),M.alloy(),-half+.15,V.sill-.01,zz);tp.rotation.z=Math.PI/2;ex.add(tp)});
    add('Exhaust','Powertrain','Carries exhaust gases to the back of the car. The catalyst cleans them and the silencer tunes the sound.','#8c939c',ex,Vc(0,0,1),.9*k);
  }else{
    const pk=new T.Group();const L2=V.WB-.75;pk.position.set(0,V.sill+.02,0);
    pk.add(mesh(rbox(L2,.11,V.W*1.55,.04),M.dark()));
    for(let i=1;i<8;i++)pk.add(mesh(new T.BoxGeometry(.006,.006,V.W*1.45),M.glow(0x3be8ff,2),-L2/2+i*L2/8,.058,0));
    add('Battery pack','Powertrain','The high-voltage battery: thousands of lithium-ion cells in a flat pack under the floor. Keeping it low gives the car its planted handling.','#3be8ff',pk,Vc(0,1,0),2.5*k);
    [[WB2,'Front motor'],[-WB2,'Rear motor']].forEach(([x,n])=>{const mo=new T.Group();mo.position.set(x,R+.02,0);
      const c=mesh(new T.CylinderGeometry(.15,.15,.42,36),M.alloy());c.rotation.x=Math.PI/2;mo.add(c);
      [.22,-.22].forEach(z=>{const e=mesh(new T.CylinderGeometry(.11,.11,.03,32),M.glow(0x3be8ff,1.2),0,0,z);e.rotation.x=Math.PI/2;mo.add(e)});
      add(n,'Powertrain','Electric drive unit: a motor, single-speed gearbox and differential in one compact case. Full torque arrives the instant you press the pedal.','#cfd6de',mo,Vc(x>0?.2:-.2,1,0),1.6*k)});
    add('Power inverter','Electrics','Turns the battery’s direct current into the alternating current the motors need, thousands of times a second.','#b6ff3b',
      mesh(rbox(.32,.12,.28,.03),M.glow(0x2c4a0e,.5),WB2+.32,R+.22,0),Vc(.3,1,0),1.7*k);
  }
  add('12V battery','Electrics','Powers the lights, screens, locks and computers, and wakes up the main system when you get in.','#b6ff3b',
    mesh(rbox(.24,.18,.17,.03),M.glow(0x3a5a12,.35),xe-.05,V.sill+.2,V.W*.55),Vc(.2,1,.7),1.6*k);

  // ---------- interior ----------
  V.seats.forEach(([x,sc],row)=>[1,-1].forEach(s=>{const z=s*.37*V.W/.95,g=new T.Group();g.position.set(x,V.sill+.04,z*.92);g.scale.setScalar(sc*.9);
    g.add(mesh(rbox(.52,.12,.5,.06),M.seat(),0,0,0));
    const bk=mesh(rbox(.13,.62,.5,.07),M.seat(),-.27,.34,0);bk.rotation.z=.2;g.add(bk);
    const hr=mesh(rbox(.1,.16,.28,.05),M.seat(),-.34,.72,0);hr.rotation.z=.2;g.add(hr);
    const st=mesh(new T.BoxGeometry(.02,.5,.025),M.glow(0xff6ad5,1.4),-.2,.34,0);st.rotation.z=.2;g.add(st);
    const nm=(row?'Rear ':'')+(s>0?'left':'right')+' seat';
    add(row?nm.replace('Rear left','Rear left'):(s>0?'Driver seat':'Passenger seat'),'Interior','Sculpted sports seat with side bolsters, memory adjustment, heating and ventilation.','#ff6ad5',g,Vc(0,1,0),(row?1.25:1.45)*k)}));
  const xd=V.ws0-.2,yd=top(xd)-.13,dash=new T.Group();
  dash.add(mesh(rbox(.34,.18,V.W*1.65,.07),M.plastic(),xd,yd,0));
  const scr=mesh(new T.BoxGeometry(.012,.12,V.W*1.1),M.glow(0x3be8ff,1.3),xd-.17,yd+.1,0);scr.rotation.z=-.25;dash.add(scr);
  add('Dashboard','Interior','Pillar-to-pillar display with the instruments, navigation and climate, plus the passenger airbag behind it.','#3be8ff',dash,Vc(.2,1,0),1.3*k);
  const xs=V.seats[0][0]+.42,swg=new T.Group();swg.position.set(xs,yd+.04,.37*V.W/.95);
  const ring=mesh(new T.TorusGeometry(.16,.022,14,48),M.plastic());ring.rotation.y=Math.PI/2;swg.add(ring);
  [0,Math.PI*2/3,Math.PI*4/3].forEach(a=>{const sp2=mesh(new T.BoxGeometry(.02,.15,.03),M.alloy(),0,Math.cos(a)*.075,Math.sin(a)*.075);sp2.rotation.x=a;swg.add(sp2)});
  const col=mesh(new T.CylinderGeometry(.025,.03,.3,16),M.dark(),.15,-.08,0);col.rotation.z=1.1;swg.add(col);swg.rotation.z=.35;
  add('Steering wheel','Interior','Turns the front wheels through an electric power-steering rack, and carries the driver airbag and controls.','#e8eef5',swg,Vc(0,1,0),1.75*k);
  add('Centre console','Interior','Storage, wireless charging and the drive selector between the front seats.','#8e9aa8',
    mesh(rbox(.95,.16,.22,.05),M.plastic(),V.seats[0][0]+.1,V.sill+.24,0),Vc(0,1,0),1.1*k);
  return V;
};

window.WOW_BIKE=function(V,C){
  const T=THREE,M=C.M,add=C.add,Vc=(x,y,z)=>new T.Vector3(x,y,z),R=V.R,xf=V.WB/2,xr=-V.WB/2,moto=V.kind==='moto';
  const mesh=(g,m,x,y,z)=>{const o=new T.Mesh(g,m);o.position.set(x||0,y||0,z||0);o.castShadow=true;o.receiveShadow=true;return o};
  const tube=(pts,r,m,closed)=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts,!!closed),Math.max(16,pts.length*10),r,10,!!closed),m);
  const rod=(a,b,r,m)=>tube([a,a.clone().lerp(b,.5),b],r,m);
  const rbox=(w,h,d,r)=>{const b=Math.min(r/2,w/4,h/4,d/4),sw=w-2*b,sh=h-2*b,c=Math.min(b,sw/2,sh/2),s=new T.Shape(),x0=-sw/2,y0=-sh/2;
    s.moveTo(x0+c,y0);s.lineTo(x0+sw-c,y0);s.quadraticCurveTo(x0+sw,y0,x0+sw,y0+c);s.lineTo(x0+sw,y0+sh-c);s.quadraticCurveTo(x0+sw,y0+sh,x0+sw-c,y0+sh);
    s.lineTo(x0+c,y0+sh);s.quadraticCurveTo(x0,y0+sh,x0,y0+sh-c);s.lineTo(x0,y0+c);s.quadraticCurveTo(x0,y0,x0+c,y0);
    const dd=Math.max(.001,d-2*b),g=new T.ExtrudeGeometry(s,{depth:dd,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:3,curveSegments:5});g.translate(0,0,-dd/2);return g};
  const g2=(...o)=>{const g=new T.Group();o.forEach(m=>g.add(m));return g};
  const wheel=(x,front)=>{const w=new T.Group();w.position.set(x,R,0);const tw=moto?(front?.12:.17):.028,hw=tw/2;
    const Ri=moto?R*.7:R-.025;
    const prof=moto?[[Ri,-hw*.9],[R*.86,-hw],[R*.97,-hw*.8],[R,-hw*.35],[R*1.005,0],[R,hw*.35],[R*.97,hw*.8],[R*.86,hw],[Ri,hw*.9]]
      :[[Ri,-hw],[R-.012,-hw*1.1],[R,-hw*.5],[R+.003,0],[R,hw*.5],[R-.012,hw*1.1],[Ri,hw]];
    const t=mesh(new T.LatheGeometry(prof.map(([r,y])=>new T.Vector2(r,y)),64),M.rubber());t.rotation.x=Math.PI/2;w.add(t);
    const rim=mesh(new T.TorusGeometry(Ri,moto?.012:.011,8,72),moto?M.dark():M.carbon());w.add(rim);
    if(moto){const sp=new T.Shape();sp.moveTo(-.018,.06);sp.lineTo(.018,.06);sp.lineTo(.009,Ri-.01);sp.lineTo(-.009,Ri-.01);sp.lineTo(-.018,.06);
      const sg=new T.ExtrudeGeometry(sp,{depth:.018,bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelSegments:2});
      for(let i=0;i<5;i++){const m=mesh(sg,M.alloy());m.rotation.z=i*Math.PI*2/5+(front?0:.3);m.position.z=-.009;w.add(m)}}
    else{const pos=[];for(let i=0;i<24;i++){const a=i*Math.PI/12,s=i%2?1:-1;pos.push(0,0,s*.03,Math.cos(a+.2)*Ri,Math.sin(a+.2)*Ri,0)}
      const ls=new T.BufferGeometry();ls.setAttribute('position',new T.Float32BufferAttribute(pos,3));const L=new T.LineSegments(ls,new T.LineBasicMaterial({color:0xcfd6de}));w.add(L)}
    const hub=mesh(new T.CylinderGeometry(moto?.06:.025,moto?.06:.025,moto?.1:.1,24),M.alloy());hub.rotation.x=Math.PI/2;w.add(hub);
    return w};
  const disc=(x,z,r)=>{const b=new T.Group();b.position.set(x,R,z);const d=mesh(new T.CylinderGeometry(r,r,.006,48),M.disc());d.rotation.x=Math.PI/2;b.add(d);
    const c=mesh(rbox(.07,.05,.04,.015),M.amber(),-r*.6,r*.6,z>0?.02:-.02);c.rotation.z=.8;b.add(c);return b};
  if(!moto){
    // ---------- road bicycle ----------
    const BB=Vc(-.02,.3,0),ST=Vc(-.17,.78,0),HT=Vc(.38,.8,0),HB=Vc(.42,.64,0),RA=Vc(xr,R,0),FA=Vc(xf,R,0);
    const fr=new T.Group();
    fr.add(tube([BB,Vc(.2,.48,0),HB],.024,M.paint()));fr.add(rod(BB,ST,.02,M.paint()));fr.add(rod(ST.clone().add(Vc(-.01,-.04,0)),HT,.017,M.paint()));
    fr.add(rod(HB,HT.clone().add(Vc(-.01,.05,0)),.026,M.paint()));
    [1,-1].forEach(s=>{fr.add(tube([ST.clone().add(Vc(.02,-.05,0)),Vc(-.34,.5,s*.04),Vc(RA.x,RA.y,s*.06)],.011,M.paint()));fr.add(tube([BB,Vc(-.26,.31,s*.04),Vc(RA.x,RA.y,s*.06)],.013,M.paint()))});
    add('Carbon frame','Frame','Monocoque carbon-fibre frame. Layers of carbon sheet are moulded into tubes that are stiff where you push and slightly flexible where it smooths the road.','#3be8ff',fr,Vc(0,1,0),.5,{paint:1});
    const fk=new T.Group();[1,-1].forEach(s=>fk.add(tube([HB.clone().add(Vc(0,0,s*.03)),Vc(.47,.48,s*.045),Vc(FA.x,FA.y,s*.05)],.012,M.paint())));fk.add(rod(HB,HB.clone().add(Vc(.01,-.04,0)),.022,M.paint()));
    add('Front fork','Frame','Carbon fork that holds the front wheel and steers it. Its slight forward curve adds stability.','#3be8ff',fk,Vc(1,.4,0),.45,{paint:1});
    add('Front wheel','Wheels','Deep-section carbon rim on 24 bladed spokes with a 28 mm tyre. The deep rim cuts through the air.','#cfd6de',wheel(xf,true),Vc(1,0,0),.55);
    add('Rear wheel','Wheels','Rear wheel with the freehub, which lets you coast without the pedals turning.','#cfd6de',wheel(xr,false),Vc(-1,0,0),.55);
    const dt=new T.Group();const cr=mesh(new T.TorusGeometry(.1,.008,8,48),M.alloy(),BB.x,BB.y,.06);dt.add(cr);
    for(let i=0;i<5;i++){const c=mesh(new T.TorusGeometry(.03+i*.008,.004,6,32),M.alloy(),RA.x,RA.y,.045-i*.006);dt.add(c)}
    dt.add(tube([Vc(BB.x,BB.y+.1,.06),Vc(-.25,BB.y+.08,.055),Vc(RA.x,RA.y+.05,.045),Vc(RA.x-.05,RA.y,.045),Vc(RA.x,RA.y-.05,.045),Vc(-.25,BB.y-.07,.055),Vc(BB.x,BB.y-.1,.06),Vc(BB.x+.1,BB.y,.06)],.004,M.dark(),true));
    add('Drivetrain','Drivetrain','Chainring, chain and 12-speed cassette. The electronic derailleur moves the chain between sprockets with the press of a button.','#cfd6de',dt,Vc(0,-.3,1),.5);
    const pd=new T.Group();[1,-1].forEach(s=>{const a=s>0?0:Math.PI;const ex=Vc(BB.x+Math.cos(a+.6)*.17,BB.y+Math.sin(a+.6)*.17,s*.09);pd.add(rod(Vc(BB.x,BB.y,s*.07),ex,.008,M.alloy()));pd.add(mesh(rbox(.1,.015,.08,.01),M.dark(),ex.x,ex.y,s*.13))});
    add('Cranks & pedals','Drivetrain','Crank arms turn your leg power into rotation. A power meter inside measures your output in watts.','#8e9aa8',pd,Vc(0,-.2,1),.6);
    const sd=new T.Group();sd.add(rod(ST,ST.clone().add(Vc(-.04,.14,0)),.013,M.carbon()));const sa=mesh(rbox(.27,.035,.13,.03),M.seat(),ST.x-.05,ST.y+.155,0);sd.add(sa);
    add('Saddle & seatpost','Contact points','Lightweight saddle with a cut-out to relieve pressure, on a carbon seatpost.','#ff6ad5',sd,Vc(-.2,1,0),.5);
    const hb=new T.Group();const top=HT.clone().add(Vc(-.01,.07,0));const stem=top.clone().add(Vc(.11,.02,0));hb.add(rod(top,stem,.013,M.carbon()));
    hb.add(tube([Vc(stem.x-.03,stem.y-.12,.2),Vc(stem.x+.06,stem.y-.1,.21),Vc(stem.x+.04,stem.y,.2),Vc(stem.x,stem.y,.1),Vc(stem.x,stem.y,-.1),Vc(stem.x+.04,stem.y,-.2),Vc(stem.x+.06,stem.y-.1,-.21),Vc(stem.x-.03,stem.y-.12,-.2)],.012,M.carbon()));
    add('Handlebar & stem','Contact points','Aero drop handlebar with integrated shifters. The drops give a lower, faster position.','#8e9aa8',hb,Vc(.4,1,0),.5);
    add('Disc brakes','Brakes','Hydraulic disc brakes: strong, consistent stopping in the wet with light finger pressure.','#ffb547',g2(disc(xf,-.04,.08),disc(xr,-.05,.07)),Vc(0,0,-1),.4);
    add('Lights','Electrics','Integrated front and rear LED lights, charged by USB-C.','#e6fbff',g2(mesh(rbox(.05,.03,.04,.01),M.glow(0xe6fbff,3),HT.x+.05,HT.y-.05,0),mesh(rbox(.02,.04,.03,.01),M.glow(0xff2a4d,3),ST.x-.04,ST.y-.14,0)),Vc(0,1,0),.4);
    return V;
  }
  // ---------- sport motorbike ----------
  const fr=new T.Group(),HD=Vc(.43,.86,0),SW=Vc(-.15,.5,0);
  [1,-1].forEach(s=>{fr.add(tube([Vc(HD.x,HD.y,s*.06),Vc(.2,.78,s*.14),Vc(-.05,.66,s*.14),Vc(SW.x,SW.y,s*.12)],.016,M.amber()));
    fr.add(tube([Vc(HD.x,HD.y-.06,s*.05),Vc(.2,.55,s*.13),Vc(-.05,.48,s*.13),Vc(SW.x,SW.y,s*.12)],.014,M.amber()))});
  add('Trellis frame','Frame','Steel trellis frame: a lattice of short tubes that is light, stiff and lets the engine carry part of the load.','#ffb547',fr,Vc(0,1,0),.8);
  const blob=(sx,sy,sz,m,x,y,z,rz)=>{const o=mesh(new T.SphereGeometry(1,40,28),m,x,y,z);o.scale.set(sx,sy,sz);o.rotation.z=rz||0;return o};
  add('Fuel tank','Bodywork','Sculpted 16-litre fuel tank, shaped so your knees can grip it in corners.','#3be8ff',blob(.27,.12,.16,M.paint(),.13,.92,0,-.12),Vc(0,1,0),.9,{paint:1,shell:1});
  const fa=new T.Group();fa.add(blob(.3,.15,.15,M.paint(),.52,.84,0,-.4));fa.add(blob(.26,.12,.165,M.paint(),.36,.66,0,-.55));
  fa.add(blob(.13,.05,.1,M.glass(),.6,1.0,0,-.75));
  [1,-1].forEach(s=>fa.add(mesh(rbox(.06,.025,.05,.012),M.glow(0xe6fbff,3.2),.79,.81,s*.05)));fa.add(mesh(rbox(.015,.008,.2,.004),M.glow(0x3be8ff,3),.78,.76,0));
  add('Front fairing','Bodywork','Aerodynamic nose that slices the air around the rider and houses the LED headlights and instruments.','#3be8ff',fa,Vc(1,.4,0),.8,{paint:1,shell:1});
  add('Belly pan','Bodywork','Lower fairing that wraps under the engine, smoothing airflow and catching oil.','#3be8ff',blob(.36,.1,.17,M.paint(),.08,.3,0,.05),Vc(0,-.2,1),.6,{paint:1,shell:1});
  const tail=new T.Group();tail.add(blob(.34,.075,.1,M.paint(),-.47,.97,0,.18));tail.add(mesh(rbox(.02,.02,.12,.008),M.glow(0xff2a4d,3),-.8,1.03,0));
  add('Tail section','Bodywork','Rear bodywork under the seat with the LED tail light, hiding the battery and electronics.','#3be8ff',tail,Vc(-1,.6,0),.7,{paint:1,shell:1});
  add('Seat','Rider','Firm, grippy seat that lets the rider slide across the bike in corners.','#ff6ad5',blob(.2,.035,.12,M.seat(),-.15,1.0,0,.05),Vc(0,1,0),1.1);
  const en=new T.Group();en.add(mesh(rbox(.36,.26,.28,.06),M.dark(),.05,.46,0));
  for(let i=0;i<4;i++)en.add(mesh(new T.CylinderGeometry(.035,.035,.14,20),M.alloy(),.14,.64,-.105+i*.07));
  en.add(mesh(rbox(.26,.04,.26,.02),M.glow(0x3be8ff,.6),.14,.73,0));
  add('Engine','Powertrain','Inline four-cylinder engine revving past 14,000 rpm. It also acts as part of the frame.','#3be8ff',en,Vc(0,-.2,1),.8);
  add('Radiator','Cooling','Curved radiator behind the front wheel that keeps the engine at its working temperature.','#8e9aa8',mesh(rbox(.04,.26,.36,.015),M.dark(),.34,.55,0),Vc(1,0,0),.6);
  add('Exhaust','Powertrain','Four headers merge into one pipe and a short, upswept silencer under the seat.','#8c939c',g2(tube([Vc(.28,.55,0),Vc(.3,.3,.06),Vc(.05,.2,.12),Vc(-.3,.3,.16),Vc(-.55,.62,.16)],.03,M.disc()),mesh(rbox(.3,.1,.1,.04),M.dark(),-.55,.62,.16)),Vc(0,0,1),.7);
  const fk=new T.Group();[1,-1].forEach(s=>fk.add(rod(Vc(HD.x,HD.y+.06,s*.1),Vc(xf,R,s*.1),.022,M.alloy())));
  add('Front forks','Suspension','Upside-down telescopic forks with adjustable damping. They steer the bike and soak up bumps and braking forces.','#cfd6de',fk,Vc(1,.3,0),.6);
  const sa=new T.Group();[1,-1].forEach(s=>sa.add(rod(Vc(SW.x,SW.y,s*.1),Vc(xr,R,s*.1),.022,M.alloy())));
  add('Swingarm','Suspension','Aluminium arm that pivots on the frame and holds the rear wheel, letting it move up and down.','#cfd6de',sa,Vc(-1,-.2,0),.5);
  const sh=new T.Group();sh.position.set(-.3,.62,0);sh.rotation.z=.6;
  class Hx extends T.Curve{getPoint(u,o=new T.Vector3()){const a=u*8*Math.PI*2;return o.set(Math.cos(a)*.045,u*.22-.11,Math.sin(a)*.045)}}
  sh.add(mesh(new T.TubeGeometry(new Hx(),200,.008,6),M.amber()));sh.add(mesh(new T.CylinderGeometry(.018,.018,.3,12),M.alloy()));
  add('Rear shock','Suspension','Monoshock: a single spring and damper linking the swingarm to the frame.','#ffb547',sh,Vc(-.3,1,0),.9);
  add('Front wheel','Wheels','Five-spoke forged wheel with a 120-section sport tyre.','#cfd6de',wheel(xf,true),Vc(1,0,0),.7);
  add('Rear wheel','Wheels','Wide rear wheel with a 190-section tyre that puts the power down.','#cfd6de',wheel(xr,false),Vc(-1,0,0),.7);
  add('Brakes','Brakes','Twin front discs with radial four-piston calipers and ABS, and a single rear disc.','#ffb547',g2(disc(xf,.08,.15),disc(xf,-.08,.15),disc(xr,-.1,.11)),Vc(0,0,-1),.45);
  add('Chain','Powertrain','O-ring chain carrying drive from the gearbox sprocket to the rear wheel.','#8c939c',
    tube([Vc(.0,.4,-.13),Vc(xr+.1,R+.1,-.13),Vc(xr,R+.1,-.13),Vc(xr-.1,R,-.13),Vc(xr,R-.1,-.13),Vc(xr+.1,R-.1,-.13),Vc(.0,.3,-.13),Vc(.05,.35,-.13)],.008,M.dark(),true),Vc(0,0,-1),.5);
  const hb=new T.Group();[1,-1].forEach(s=>{hb.add(rod(Vc(HD.x,HD.y+.12,s*.1),Vc(HD.x-.05,HD.y+.1,s*.32),.013,M.dark()));hb.add(mesh(new T.CylinderGeometry(.018,.018,.1,12),M.rubber(),HD.x-.05,HD.y+.1,s*.32).rotateX(Math.PI/2))});
  add('Clip-on handlebars','Rider','Low handlebars clamped to the forks for a tucked, aerodynamic riding position.','#8e9aa8',hb,Vc(0,1,0),.9);
    return V;
};
