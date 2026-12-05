// GPU aurora: a full-screen fragment shader (fbm noise) that bends toward the pointer or tracked hand.
// Falls back silently (returns null) where WebGL is unavailable.
const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `precision mediump float;
uniform vec2 r; uniform float t; uniform vec2 m; uniform float e;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), u.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), u.x), u.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * n(p); p *= 2.0; a *= 0.5; } return v; }
void main(){
  vec2 uv = gl_FragCoord.xy / r; vec2 q = uv; q.x *= r.x / r.y;
  vec2 mm = m; mm.x *= r.x / r.y;
  float d = distance(q, mm);
  float pull = e * 0.35 * exp(-d * 3.0);
  float f = fbm(q * 2.2 + vec2(t * 0.04, -t * 0.03) + pull);
  float band = smoothstep(0.35, 0.95, fbm(vec2(q.x * 1.4 + t * 0.05, q.y * 3.0 + f * 1.8)));
  vec3 deep = vec3(0.027, 0.031, 0.047);
  vec3 blue = vec3(0.23, 0.42, 1.0);
  vec3 ice = vec3(0.62, 0.77, 1.0);
  vec3 col = mix(deep, blue, band * 0.55 * (1.0 - uv.y * 0.6));
  col = mix(col, ice, pow(band, 4.0) * 0.35);
  col += blue * 0.35 * exp(-d * 6.0) * e;
  col *= 1.0 - smoothstep(0.55, 1.15, length(uv - 0.5));
  gl_FragColor = vec4(col, 1.0);
}`;

export function startAurora(canvas, getPointer) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
  const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;
  const prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(prog, n), ur = U("r"), ut = U("t"), um = U("m"), ue = U("e");
  const scale = 0.5; // render at half resolution: soft aurora, cheap GPU
  let raf = 0, sm = { x: 0.5, y: 0.5, e: 0 };
  const frame = (now) => {
    const w = Math.max(1, Math.floor(canvas.clientWidth * scale)), h = Math.max(1, Math.floor(canvas.clientHeight * scale));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    const p = getPointer();
    sm.x += (p.x - sm.x) * 0.06; sm.y += (p.y - sm.y) * 0.06; sm.e += (p.e - sm.e) * 0.05;
    gl.uniform2f(ur, w, h); gl.uniform1f(ut, now / 1000); gl.uniform2f(um, sm.x, 1 - sm.y); gl.uniform1f(ue, sm.e);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return { stop: () => cancelAnimationFrame(raf) };
}
