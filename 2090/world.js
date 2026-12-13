// The 3D world: a holographic core with every project orbiting it as a node you can select.
// Three.js loads from a CDN; if WebGL or the CDN is unavailable, createWorld rejects and the UI falls back to the archive.
const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

export async function createWorld(canvas, projects, { reduce = false, onHover = () => {}, onSelect = () => {} } = {}) {
  const THREE = await import(/* @vite-ignore */ THREE_URL);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x02030a, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x02030a, 0.035);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
  const rig = new THREE.Group(); scene.add(rig);           // rotated by dragging
  const world = new THREE.Group(); rig.add(world);

  const glowTex = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.18, "rgba(255,255,255,.55)"); r.addColorStop(0.5, "rgba(255,255,255,.12)"); r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
  })();
  const glow = (color, size, opacity = 1) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
    s.scale.setScalar(size); return s;
  };
  const label = (text, sub, color) => {
    const c = document.createElement("canvas"); c.width = 512; c.height = 128; const g = c.getContext("2d");
    g.font = "600 46px 'Space Grotesk', system-ui, sans-serif"; g.fillStyle = "#e6f2ff"; g.shadowColor = color; g.shadowBlur = 18; g.fillText(text, 8, 58);
    g.shadowBlur = 0; g.font = "400 26px 'JetBrains Mono', monospace"; g.fillStyle = color; g.fillText(sub, 10, 102);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.85 }));
    s.scale.set(2.6, 0.65, 1); s.center.set(0, 0.5); return s;
  };

  /* core: the subject */
  const core = new THREE.Group(); world.add(core);
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 1), new THREE.MeshBasicMaterial({ color: 0x6ff7ff, wireframe: true, transparent: true, opacity: 0.55 }));
  const shell2 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 0), new THREE.MeshBasicMaterial({ color: 0xa78bfa, wireframe: true, transparent: true, opacity: 0.22 }));
  const heart = new THREE.Mesh(new THREE.SphereGeometry(0.62, 48, 48), new THREE.ShaderMaterial({
    transparent: true, uniforms: { t: { value: 0 } },
    vertexShader: "varying vec3 n; varying vec3 v; void main(){ n=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }",
    fragmentShader: "uniform float t; varying vec3 n; varying vec3 v; void main(){ float f=pow(1.-max(dot(n,v),0.),2.2); vec3 c=mix(vec3(.43,.97,1.),vec3(.65,.55,.98),.5+.5*sin(t*.8+n.y*3.)); gl_FragColor=vec4(c*(.35+f*1.6), .55+f*.45); }",
  }));
  core.add(shell, shell2, heart, glow(0x6ff7ff, 6.5, 0.5), glow(0xa78bfa, 3.2, 0.6));
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.95 + i * 0.22, 0.008, 8, 160), new THREE.MeshBasicMaterial({ color: i === 1 ? 0xa78bfa : 0x6ff7ff, transparent: true, opacity: 0.5 - i * 0.12 }));
    ring.rotation.set(Math.PI / 2 + i * 0.5, i * 0.7, 0); ring.userData.spin = 0.15 + i * 0.08; core.add(ring);
  }

  /* orbits and nodes */
  const featured = projects.filter((p) => p.featured), rest = projects.filter((p) => !p.featured);
  const orbits = [
    { list: featured, r: 3.7, tilt: 0.32, speed: 0.045 },
    { list: rest, r: 5.9, tilt: -0.2, speed: -0.028 },
  ];
  const nodes = [], hits = [];
  for (const o of orbits) {
    const pivot = new THREE.Group(); pivot.rotation.x = o.tilt; world.add(pivot); o.pivot = pivot;
    const pts = Array.from({ length: 241 }, (_, i) => { const a = (i / 240) * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * o.r, 0, Math.sin(a) * o.r); });
    const path = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: 0x6ff7ff, transparent: true, opacity: 0.22, dashSize: 0.25, gapSize: 0.18 }));
    path.computeLineDistances(); pivot.add(path);
    o.list.forEach((p, i) => {
      const a = (i / o.list.length) * Math.PI * 2 + (o.r > 5 ? 0.3 : 0);
      const color = new THREE.Color(p.accent);
      const n = new THREE.Group(); n.position.set(Math.cos(a) * o.r, Math.sin(i * 1.7) * 0.35, Math.sin(a) * o.r);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(p.featured ? 0.3 : 0.22, 0), new THREE.MeshBasicMaterial({ color, wireframe: false, transparent: true, opacity: 0.95 }));
      const cage = new THREE.Mesh(new THREE.OctahedronGeometry(p.featured ? 0.46 : 0.36, 0), new THREE.MeshBasicMaterial({ color, wireframe: true, transparent: true, opacity: 0.6 }));
      const halo = glow(color, p.featured ? 2.2 : 1.6, 0.75);
      const tag = label(p.name, p.metric || "", p.accent); tag.position.set(0.5, 0.05, 0);
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 12), new THREE.MeshBasicMaterial({ visible: false }));
      hit.userData.id = p.id;
      n.add(gem, cage, halo, tag, hit); pivot.add(n);
      // a faint beam from the core to the node, with a data pulse travelling along it
      const beam = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), n.position.clone()]), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.12 }));
      const pulse = glow(color, 0.45, 0.9); pivot.add(beam, pulse);
      const node = { id: p.id, feat: !!p.featured, n, gem, cage, halo, tag, beam, pulse, phase: Math.random(), base: n.position.clone(), hot: 0 };
      nodes.push(node); hits.push(hit);
    });
  }

  /* stars and a holographic floor */
  const starGeo = new THREE.BufferGeometry(), N = 2600, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const r = 30 + Math.random() * 70, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
    pos.set([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) * 0.6, r * Math.sin(ph) * Math.sin(th)], i * 3);
    const c = new THREE.Color().setHSL(0.5 + Math.random() * 0.25, 0.8, 0.6 + Math.random() * 0.4); col.set([c.r, c.g, c.b], i * 3);
  }
  starGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); starGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 0.16, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, fog: false }));
  scene.add(stars);
  const grid = new THREE.GridHelper(80, 80, 0x6ff7ff, 0x163049); grid.position.y = -4.2; grid.material.transparent = true; grid.material.opacity = 0.18; scene.add(grid);

  /* camera, input */
  let dist = 17, targetDist = 17, yaw = -0.35, pitch = 0.26, vy = 0, vp = 0, dragging = false, last = null, moved = 0;
  const pointer = new THREE.Vector2(9, 9), ray = new THREE.Raycaster();
  let hovered = null, focusId = null, auto = !reduce, idleT = 0;

  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.fov = w < 700 ? 64 : 50; camera.updateProjectionMatrix();
    targetDist = w < 700 ? 19 : 17;
  };
  addEventListener("resize", resize); resize(); dist = targetDist;

  canvas.addEventListener("pointerdown", (e) => { dragging = true; moved = 0; last = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); canvas.classList.add("grabbing"); idleT = 0; });
  canvas.addEventListener("pointermove", (e) => {
    pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    if (!dragging) return;
    const dx = e.clientX - last[0], dy = e.clientY - last[1]; last = [e.clientX, e.clientY]; moved += Math.abs(dx) + Math.abs(dy);
    vy = dx * 0.005; vp = dy * 0.003; yaw += vy; pitch = Math.max(-0.5, Math.min(0.9, pitch + vp)); idleT = 0;
  });
  const end = (e) => {
    if (!dragging) return; dragging = false; canvas.classList.remove("grabbing");
    if (moved < 6 && hovered) onSelect(hovered);
  };
  canvas.addEventListener("pointerup", end); canvas.addEventListener("pointercancel", end);
  canvas.addEventListener("pointerleave", () => { pointer.set(9, 9); });
  canvas.addEventListener("wheel", (e) => { e.preventDefault(); targetDist = Math.max(7, Math.min(26, targetDist + e.deltaY * 0.01)); idleT = 0; }, { passive: false });

  /* loop */
  const clock = new THREE.Clock(); let running = true, raf = 0, dim = 0, dimT = 0;
  const tmp = new THREE.Vector3();
  const frame = () => {
    raf = requestAnimationFrame(frame);
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    idleT += dt;
    if (!dragging) { vy *= 0.94; vp *= 0.9; yaw += vy; if (auto && idleT > 2.5) yaw += dt * 0.05; }
    dist += (targetDist - dist) * 0.06;
    rig.rotation.set(pitch, yaw, 0);
    camera.position.set(0, 1.2, dist); camera.lookAt(0, 0, 0);

    if (!reduce) {
      core.rotation.y += dt * 0.25; shell2.rotation.x -= dt * 0.18;
      core.children.forEach((c) => { if (c.userData.spin) c.rotation.z += dt * c.userData.spin; });
      orbits.forEach((o) => { o.pivot.rotation.y += dt * o.speed; });
      stars.rotation.y += dt * 0.004;
    }
    heart.material.uniforms.t.value = t;

    // hover
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects(hits, false)[0];
    const id = hit ? hit.object.userData.id : null;
    if (id !== hovered) { hovered = id; canvas.classList.toggle("pointing", !!id); onHover(id); }

    for (const nd of nodes) {
      const want = nd.id === hovered || nd.id === focusId ? 1 : 0;
      nd.hot += (want - nd.hot) * 0.15;
      const s = 1 + nd.hot * 0.7 + Math.sin(t * 2 + nd.phase * 6) * 0.04;
      nd.gem.scale.setScalar(s); nd.cage.scale.setScalar(s * (1 + Math.sin(t * 1.3 + nd.phase * 9) * 0.06));
      if (!reduce) { nd.gem.rotation.y += dt * 0.8; nd.cage.rotation.y -= dt * 0.5; nd.cage.rotation.x += dt * 0.3; nd.n.position.y = nd.base.y + Math.sin(t * 0.9 + nd.phase * 6) * 0.12; }
      nd.halo.material.opacity = 0.55 + nd.hot * 0.45;
      nd.tag.material.opacity = (nd.feat ? 0.6 : 0.28) + nd.hot * (nd.feat ? 0.4 : 0.72);
      nd.beam.material.opacity = 0.1 + nd.hot * 0.5;
      const k = reduce ? 0.6 : (t * 0.35 + nd.phase) % 1; nd.pulse.position.copy(nd.n.position).multiplyScalar(k);
      nd.pulse.material.opacity = (reduce ? 0.6 : Math.sin(k * Math.PI)) * (0.6 + nd.hot * 0.4);
    }
    // dim the world while a sheet is open
    dim += (dimT - dim) * 0.08; renderer.toneMappingExposure = 1;
    // on wide screens the orbit sits right of the name; it slides further aside while a sheet is open
    const side = innerWidth > 900 ? Math.min(4.2, (innerWidth / innerHeight - 1) * 4.4) : 0;
    world.position.x += (side + dim * 3.5 - world.position.x) * 0.08;
    const lift = innerWidth <= 900 ? Math.min(4.2, (innerHeight / innerWidth - 1) * 4) : 0; // phones: orbit floats above the name
    world.position.y += (lift - world.position.y) * 0.08; grid.material.opacity = 0.18 * (1 - dim * 0.6);
    renderer.render(scene, camera);
  };
  frame();
  document.addEventListener("visibilitychange", () => { running = !document.hidden; clock.getDelta(); });

  return {
    focus(id) { focusId = id; },
    screenOf(id) {
      const nd = nodes.find((x) => x.id === id); if (!nd) return null;
      nd.n.getWorldPosition(tmp); tmp.project(camera);
      return [(tmp.x + 1) / 2 * innerWidth, (1 - tmp.y) / 2 * innerHeight];
    },
    setDim(v) { dimT = v; },
    setAuto(v) { auto = v && !reduce; },
    destroy() { cancelAnimationFrame(raf); renderer.dispose(); },
  };
}
