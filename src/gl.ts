// Drift transitions, raw WebGL, no dependencies.
//   dissolve (default): a classic cross-dissolve; the next photo develops in (soft + a touch dark -> clear) while the old one
//                       is held and only fades in the second half, so the frame never dips to black.
//   mist  (?fx=mist):   the next photo clears out of a soft low-frequency fog.
// Photos keep their exact aspect ratio (contain-fit rectangles in CSS px); nothing is cropped.
const VS = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const FS = `precision highp float;
uniform sampler2D uA, uB; uniform vec2 uRes; uniform vec4 uRectA, uRectB; uniform float uT, uDpr, uMode;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 4; i++){ v += a*n(p); p = p*2.03 + 7.1; a *= .5; } return v; }
vec4 smp(sampler2D t, vec4 r, vec2 px){
  vec2 q = (px - r.xy) / r.zw;
  if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return vec4(0.);
  return vec4(texture2D(t, q).rgb, 1.);
}
float inside(vec4 r, vec2 px){ vec2 q = (px - r.xy) / r.zw; return step(0., q.x) * step(q.x, 1.) * step(0., q.y) * step(q.y, 1.); }
vec3 blurAt(sampler2D t, vec4 r, vec2 px, float rad){
  vec3 acc = vec3(0.); float w = 0.;
  for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++){
    float k = exp(-float(i*i + j*j) / 4.5);
    vec2 p2 = clamp(px + vec2(float(i), float(j)) * rad * .5, r.xy + 1., r.xy + r.zw - 1.);
    acc += smp(t, r, p2).rgb * k; w += k;
  }
  return acc / w;
}
vec3 grade(vec3 c, float sat, float bright){ float l = dot(c, vec3(.299, .587, .114)); return mix(vec3(l), c, sat) * bright; }

void dissolve(vec2 px){
  float aA = inside(uRectA, px), aB = inside(uRectB, px);
  float mB = smoothstep(0., .75, uT);
  float kA = 1. - smoothstep(.35, 1., uT);
  vec3 a = smp(uA, uRectA, px).rgb;
  vec3 b = vec3(0.);
  if (aB > 0.) b = grade(mB < 1. ? blurAt(uB, uRectB, px, (1. - mB) * 10.) : smp(uB, uRectB, px).rgb, .8 + .2 * mB, .45 + .55 * mB);
  float ab = aB * mB;
  vec3 col = b * ab + a * aA * kA * (1. - ab);
  float al = ab + aA * kA * (1. - ab);
  gl_FragColor = vec4(col, al);
}
void mist(vec2 px, float s){
  float aA = inside(uRectA, px), aB = inside(uRectB, px);
  float nz = smoothstep(.15, .85, fbm(px / (s * .9) + 3.));
  float f = mix(-.5, 1.5, uT) - nz;
  float m = smoothstep(-.45, .45, f);
  float dip = sin(3.14159 * uT);
  vec3 a = blurAt(uA, uRectA, px, m * 14.), b = blurAt(uB, uRectB, px, (1. - m) * 16.);
  a = grade(a, 1. - .35 * m, 1. - .2 * m - .12 * dip);
  b = grade(b, .45 + .55 * m, .8 + .2 * m - .12 * dip);
  float al = mix(aA, aB, m);
  gl_FragColor = vec4(mix(a, b, m) * al, al);
}
void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
  if (uT <= 0.) { gl_FragColor = smp(uA, uRectA, px); return; } // no transition running: just the photo, no blur work
  if (uMode > .5) mist(px, uRes.y / uDpr); else dissolve(px);
}`;

type Tex = { t: WebGLTexture; r: number; since: number; span: number; from: number; to: number } | null;

export function createGL(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) return null;
  const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader'); return s; };
  let prog: WebGLProgram;
  try {
    prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('[drift-gl] link failed'); return null; }
  } catch (e) { console.warn('[drift-gl] shader failed, using CSS crossfade:', e); return null; }
  gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n: string) => gl.getUniformLocation(prog, n);
  const u = { A: U('uA'), B: U('uB'), res: U('uRes'), ra: U('uRectA'), rb: U('uRectB'), t: U('uT'), dpr: U('uDpr'), mode: U('uMode') };
  gl.uniform1i(u.A, 0); gl.uniform1i(u.B, 1);
  const blank = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, blank);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));

  const mode = new URLSearchParams(location.search).get('fx') === 'mist' ? 1 : 0;
  const dur = mode ? 3600 : 3200; // length of the transition itself
  let A: Tex = null, B: Tex = null, t0 = 0, raf = 0, last = 0, dead = false;
  const HOLD_FRAME = 1000 / 30; // between transitions only the very slow zoom moves: 30 fps is plenty
  const GROW = 0.035;
  const dpr = () => Math.min(2, window.devicePixelRatio || 1);

  function resize() {
    const d = dpr();
    canvas.width = Math.round(canvas.clientWidth * d); canvas.height = Math.round(canvas.clientHeight * d);
    gl!.viewport(0, 0, canvas.width, canvas.height);
  }
  // mirrors the CSS: width = min(94vw, (100dvh - top - bottom) * r), centred between the layer's top and bottom padding
  function fit(r: number, scale: number) {
    const vw = canvas.clientWidth, vh = canvas.clientHeight;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const bottom = (vw <= 700 ? 7.5 : 4.5) * rem, top = 3.5 * rem; // same as .layer padding in the CSS
    const w = Math.min(vw * 0.94, (vh - top - bottom) * r) * scale, h = w / r;
    return [vw / 2 - w / 2, top + (vh - top - bottom) / 2 - h / 2, w, h];
  }
  function upload(img: HTMLImageElement) {
    const t = gl!.createTexture()!;
    gl!.bindTexture(gl!.TEXTURE_2D, t);
    gl!.pixelStorei(gl!.UNPACK_FLIP_Y_WEBGL, 0);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGB, gl!.RGB, gl!.UNSIGNED_BYTE, img);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR); gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE); gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
    return t;
  }
  const bind = (unit: number, t: WebGLTexture | null) => { gl!.activeTexture(gl!.TEXTURE0 + unit); gl!.bindTexture(gl!.TEXTURE_2D, t || blank); };
  // Slow zoom, ping-pong: a photo drifts between 1.0 and 1+GROW over `span` ms. The next photo starts exactly at the scale the
  // previous one has reached and moves the opposite way, so the size is continuous through every transition.
  const grow = (x: Tex, now: number) => { if (!x) return 1; const k = Math.min(1, Math.max(0, (now - x.since) / x.span)); return x.from + (x.to - x.from) * k; };

  function frame(now: number) {
    raf = 0;
    if (dead) return;
    if (!B && now - last < HOLD_FRAME - 2) { raf = requestAnimationFrame(frame); return; }
    last = now;
    let T = 0;
    if (B) {
      T = Math.min(1, (now - t0) / dur);
      if (T >= 1) { if (A) gl!.deleteTexture(A.t); A = B; B = null; T = 0; }
    }
    const ra = A ? fit(A.r, grow(A, now)) : [0, 0, 1, 1];
    const rb = B ? fit(B.r, grow(B, now)) : [0, 0, 1, 1];
    bind(0, A?.t ?? null); bind(1, B?.t ?? null);
    gl!.uniform1f(u.mode, mode); gl!.uniform2f(u.res, canvas.width, canvas.height); gl!.uniform1f(u.dpr, dpr());
    gl!.uniform4f(u.ra, ra[0], ra[1], ra[2], ra[3]); gl!.uniform4f(u.rb, rb[0], rb[1], rb[2], rb[3]);
    gl!.uniform1f(u.t, T < .5 ? 2 * T * T : 1 - Math.pow(-2 * T + 2, 2) / 2);
    gl!.clearColor(0, 0, 0, 0); gl!.clear(gl!.COLOR_BUFFER_BIT);
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
    if (B || (A && now < A.since + A.span)) wake(); // otherwise nothing moves any more (e.g. paused): stop until show() or a resize
  }
  function wake() { if (!raf && !dead) raf = requestAnimationFrame(frame); }
  const onResize = () => { resize(); last = 0; wake(); };
  addEventListener('resize', onResize); resize();

  return {
    /** Transition to a decoded image. `dwell` = how long it will stay (ms); the slow zoom is spread over dwell + transition. */
    show(img: HTMLImageElement, ratio: number, dwell = 8000) {
      const now = performance.now();
      if (B) { if (A) gl!.deleteTexture(A.t); A = B; B = null; } // a transition still in flight is completed instantly
      const cur = A;
      const from = cur ? grow(cur, now) : 1;
      const zoomedIn = cur ? cur.to > cur.from : false;
      B = { t: upload(img), r: ratio, since: now, span: dwell + dur, from, to: cur ? (zoomedIn ? 1 : 1 + GROW) : 1 + GROW };
      t0 = now;
      wake();
    },
    destroy() { dead = true; cancelAnimationFrame(raf); removeEventListener('resize', onResize); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
