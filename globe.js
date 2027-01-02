// 그림책 행성. 몸통 반지름 = 1, 화면에 수직으로 본다. 공과 고리는 픽셀마다 바로 계산해서 그린다.
const RAD = Math.PI / 180;
/** 행성 좌표 -> 화면 좌표 (열 우선). roll: 오른쪽이 올라간 정도, tilt: 위에서 내려다보는 정도 */
function axisOf({ roll, tilt }) {
  const cr = Math.cos(roll * RAD), sr = Math.sin(roll * RAD), ct = Math.cos(tilt * RAD), st = Math.sin(tilt * RAD);
  return new Float32Array([cr, sr, 0, -sr * ct, cr * ct, st, sr * st, -cr * st, ct]);
}

const HEAD = `#version 300 es
precision highp float;
uniform mat3 axis;
uniform vec2 rim;                    // 고리의 안쪽과 바깥쪽. 고리가 없으면 0
const float PI = 3.14159265;
vec3 toSRGB(vec3 c) { c = clamp(c, 0.0, 1.0); return mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
float ringZ(vec2 p) { return -dot(axis[1].xy, p) / axis[1].z; }
`;
const BODY_V = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0, 1); }`;
// 빛은 왼쪽 위 앞에서 온다. 고리가 몸통에, 몸통이 고리에 그림자를 드리운다.
const BODY_F = HEAD + `
uniform vec2 center; uniform float radius, angle, overAngle, overAlpha, t, glow, even, shade, swirl; uniform int mode; uniform vec4 spot;
uniform sampler2D skin, ring, under, over;   // under: 톡 누르면 드러나는 표면, over: 따로 움직이는 구름이나 구덩이
out vec4 color;
void main() {
  vec2 p = (gl_FragCoord.xy - center) / radius;
  vec3 L = normalize(vec3(-0.74, 0.44, 0.50)), N = axis[1];
  float px = 1.0 / radius, d = length(p);

  // 몸통
  vec2 q = d > 0.999 ? p * 0.999 / d : p;
  vec3 S = vec3(q, sqrt(1.0 - dot(q, q))), o = S * axis;
  vec2 uv = vec2(0.5 + (atan(o.x, o.z) - angle) / (2.0 * PI), acos(clamp(o.y, -1.0, 1.0)) / PI);
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  dx.x -= round(dx.x); dy.x -= round(dy.x);
  vec2 at = uv;
  if (spot.z > 0.0) {                // 목성의 큰 점만 제자리에서 돈다
    vec2 e = uv - spot.xy; e.x -= round(e.x); e /= spot.zw;
    if (dot(e, e) < 1.0) at = spot.xy + mat2(cos(swirl), sin(swirl), -sin(swirl), cos(swirl)) * e * spot.zw;
  }
  vec3 b = textureGrad(skin, at, dx, dy).rgb;
  if (t > 0.0) {
    float k = t;
    if (mode == 1) k = smoothstep(-0.02, 0.02, t * 0.6 - 0.04 - abs(uv.y - 0.5) + 0.02 * sin(uv.x * 2.0 * PI * 6.0) + 0.012 * sin(uv.x * 2.0 * PI * 13.0));  // 가운데부터 걷힌다
    if (mode == 2) k = smoothstep(-0.25, 0.25, t * 2.7 - 1.35 - p.x + 0.12 * sin(p.y * 7.0));  // 왼쪽부터 날아간다
    b = mix(b, textureGrad(under, uv, dx, dy).rgb, k);
  }
  if (overAlpha > 0.0) { vec4 c = textureGrad(over, uv + vec2((angle - overAngle) / (2.0 * PI), 0), dx, dy) * overAlpha; c.rgb *= 1.0 - 0.95 * glow * t; b = c.rgb + b * (1.0 - c.a); }
  float lit = dot(S, L), h = -dot(S, N) / dot(L, N), far = length(S + L * h);
  float rs = h > 0.0 ? smoothstep(rim.x - 0.025, rim.x + 0.075, far) * (1.0 - smoothstep(rim.y - 0.112, rim.y + 0.008, far)) * smoothstep(0.0, 0.25, lit) : 0.0;
  vec3 light = mix(vec3(0.17, 0.12, 0.15), vec3(1.06, 1.03, 1.0), smoothstep(-0.2, 0.7, lit));
  b *= mix(light, vec3(1), max(glow * t, even)) * (1.0 - shade * rs * (1.0 - even));
  vec4 ball = vec4(toSRGB(b), 1) * clamp((1.0 - d) / px + 0.5, 0.0, 1.0);

  // 고리
  if (rim.y == 0.0) { color = ball; return; }
  vec3 P = vec3(p, ringZ(p));
  float rho = length(P), w = max(fwidth(rho), 1e-5), along = dot(P, L);
  vec4 r = texture(ring, vec2((rho - rim.x) / (rim.y - rim.x), 0.5));
  float dark = along < 0.0 ? 1.0 - smoothstep(0.93, 1.03, length(P - L * along)) : 0.0;
  r.rgb *= mix(vec3(1), vec3(0.16, 0.12, 0.15), dark * (1.0 - even));
  vec4 band = vec4(toSRGB(r.rgb / max(r.a, 0.001)) * r.a, r.a) * clamp((rho - rim.x) / w + 0.5, 0.0, 1.0) * clamp((rim.y - rho) / w + 0.5, 0.0, 1.0);

  color = P.z > 0.0 ? band + ball * (1.0 - band.a) : ball + band * (1.0 - ball.a);
}`;
const ICE_V = HEAD + `
uniform vec2 center, size; uniform float radius;
layout(location = 0) in vec4 ice; layout(location = 1) in vec3 tint;
out vec3 c, at; out float r, side;
void main() {
  at = axis * ice.xyz; r = ice.w; c = tint; side = 2.0 * r * radius + 2.0;
  gl_Position = vec4((center + at.xy * radius) / size * 2.0 - 1.0, 0, 1);
  gl_PointSize = side;
}`;
const ICE_F = HEAD + `
uniform float radius; in vec3 c, at; in float r, side; out vec4 color;
void main() {
  vec2 o = (gl_PointCoord - 0.5) * vec2(1, -1) * side / radius, p = at.xy + o;
  float d = length(o), z = at.z + sqrt(max(0.0, r * r - d * d)), pz = ringZ(p), rho = length(vec3(p, pz));
  if (dot(p, p) < 1.0 && sqrt(1.0 - dot(p, p)) > z) discard;   // 몸통 뒤
  if (rho > rim.x && rho < rim.y && pz > z) discard;           // 고리 뒤
  color = vec4(c, 1) * clamp((r - d) * radius + 0.5, 0.0, 1.0);
}`;

const BITS = 44, ICE_TINTS = [[1, 1, 1], [0.867, 0.945, 1], [0.969, 0.89, 0.722], [0.788, 0.659, 0.467]];
const ROCK_TINTS = [[0.80, 0.74, 0.69], [0.62, 0.55, 0.52], [0.93, 0.88, 0.82]], DUST_TINTS = [[0.91, 0.60, 0.42], [0.96, 0.74, 0.57], [0.80, 0.45, 0.30]];
const skinOf = (p) => p.skin ?? p.id + '.jpg', filesOf = (p) => [skinOf(p), p.ring, p.under, p.over].filter(Boolean);
const rand = (a, b) => a + Math.random() * (b - a);
const picture = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };

export class Globe {
  angle = 0; over = 0; overAlpha = 0;   // 돌린 각도와 덧그림의 각도 (라디안)
  even = 0;                             // 1이면 그늘 없이 고르게 밝다
  t = 0; swirl = 0;                     // 드러난 정도 0..1, 큰 점이 돈 각도
  ice = [];
  center = [0, 0]; radius = 1;          // 캔버스 픽셀, 왼쪽 아래가 0
  pictures = {}; textures = {}; loading = {};

  /** many: 여러 행성을 번갈아 그린다(그림을 지우지 않고 다 들고 있는다) */
  constructor(canvas, many = false) {
    this.many = many;
    this.canvas = canvas;
    this.gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false });
    if (!this.gl) throw new Error('WebGL2 없음');
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.ready = false; });
    canvas.addEventListener('webglcontextrestored', () => { this.textures = {}; this.setup(); this.onrestore?.(); });
    this.setup();
  }

  /** 행성 하나의 그림을 받아 둔다. 실패하면 다음에 다시 받는다. */
  load(planet) {
    return this.loading[planet.id] ??= Promise.all(filesOf(planet).map(async (f) => { this.pictures[f] ??= await picture('media/' + f); }))
      .catch((e) => { delete this.loading[planet.id]; throw e; });
  }

  /** 그릴 행성을 바꾸고 처음 모습으로 돌려놓는다. */
  show(planet) {
    this.planet = planet;
    this.axis = axisOf(planet);
    this.angle = this.over = -planet.lon * RAD;
    this.overAlpha = planet.over && planet.id !== 'mercury' ? 1 : 0;
    this.t = this.swirl = this.even = 0;
    this.ice = [];
  }

  setup() {
    const gl = this.gl;
    const program = (v, f) => {
      const p = gl.createProgram();
      for (const [type, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, text); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
      const at = {};
      return { p, u: (n) => (n in at ? at[n] : (at[n] = gl.getUniformLocation(p, n))) };   // 자리는 한 번만 묻는다
    };
    this.body = program(BODY_V, BODY_F);
    this.bits = program(ICE_V, ICE_F);
    this.sharp = gl.getExtension('EXT_texture_filter_anisotropic');
    this.empty = gl.createVertexArray();
    this.cloud = gl.createVertexArray();
    gl.bindVertexArray(this.cloud);
    this.data = new Float32Array(BITS * 7);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 28, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 16);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.ready = true;
  }

  /** 그림을 그래픽 메모리에 올린다. 아이패드 메모리를 아끼려고 지금 행성 것만 남긴다. */
  bind() {
    const { gl, planet, sharp } = this, keep = filesOf(planet);
    if (!this.many) for (const f of Object.keys(this.textures)) if (!keep.includes(f)) { gl.deleteTexture(this.textures[f]); delete this.textures[f]; }
    [skinOf(planet), planet.ring, planet.under, planet.over].forEach((f, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      if (!f || this.textures[f]) return gl.bindTexture(gl.TEXTURE_2D, f ? this.textures[f] : null);
      gl.bindTexture(gl.TEXTURE_2D, this.textures[f] = gl.createTexture());
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, this.pictures[f]);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, i === 1 ? gl.CLAMP_TO_EDGE : gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    });
  }

  // 조각들. path(k)는 0..1 동안의 자리다.

  /** 고리에서 조각이 퐁 튀어 올랐다가 제자리로 돌아온다. */
  scatter(now) {
    this.ice = Array.from({ length: BITS }, (_, i) => {
      const a = i / BITS * 2 * Math.PI + rand(-0.06, 0.06), r = rand(1.45, 2.2), high = rand(0.35, 0.95) * (i % 4 ? 1 : -0.6), out = rand(0.02, 0.14), turn = rand(0.25, 0.6);
      return { from: now, time: rand(1500, 2100), size: rand(0.028, 0.075), tint: ICE_TINTS[i % 4], path: (k) => { const up = Math.sin(k * Math.PI), b = a + turn * k, d = r * (1 + out * up); return [d * Math.cos(b), high * up, d * Math.sin(b)]; } };
    });
  }

  /** 돌이 오른쪽 위에서 날아와 콩 부딪치고, 부스러기가 튄다. */
  strike(now, flight) {
    const at = [0, Math.sin(-4 * RAD), Math.cos(4 * RAD)];
    this.ice = [{ from: now, time: flight, size: 0.13, tint: [0.44, 0.36, 0.34], path: (k) => [at[0] + 1.5 * (1 - k), at[1] + 1.3 * (1 - k), 1.15] },
      ...Array.from({ length: 22 }, (_, i) => { const a = i / 22 * 2 * Math.PI, far = rand(0.35, 0.8); return { from: now + flight, time: rand(500, 850), size: rand(0.018, 0.05), tint: ROCK_TINTS[i % 3], path: (k) => [at[0] + far * Math.cos(a) * k, at[1] + far * Math.sin(a) * k + 0.5 * k * (1 - k), 1.15] }; })];
  }

  /** 먼지가 바람에 날려 간다. */
  blow(now) {
    this.ice = Array.from({ length: BITS }, (_, i) => { const y = rand(-0.95, 0.95), x = rand(-1.1, 0.7), wave = rand(0, 6); return { from: now + (x + 1.1) * 330, time: rand(700, 1100), size: rand(0.02, 0.06), tint: DUST_TINTS[i % 3], path: (k) => [x + 1.7 * k * k + 0.2 * k, y + 0.12 * Math.sin(wave + k * 5), 1.1] }; });
  }

  /** box: 캔버스의 이 네모 안에만 그린다 [왼쪽, 아래, 너비, 높이] */
  draw(now, box) {
    if (!this.ready || !this.planet) return;
    const { gl, canvas, center, radius, planet } = this, rim = planet.rim ?? [0, 0], [lo, la, rx, ry] = planet.spot ?? [0, 0, 0, 0];
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (box) { gl.enable(gl.SCISSOR_TEST); gl.scissor(...box); }
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    const { p, u } = this.body;
    gl.useProgram(p);
    this.bind();
    gl.uniformMatrix3fv(u('axis'), false, this.axis);
    gl.uniform2fv(u('rim'), rim);
    gl.uniform2fv(u('center'), center);
    gl.uniform1f(u('radius'), radius);
    gl.uniform1f(u('angle'), this.angle % (2 * Math.PI));
    gl.uniform1f(u('overAngle'), this.over % (2 * Math.PI));
    gl.uniform1f(u('overAlpha'), this.overAlpha);
    gl.uniform1f(u('t'), this.t);
    gl.uniform1f(u('even'), this.even);
    gl.uniform1f(u('glow'), planet.glow ?? 0);
    gl.uniform1f(u('shade'), planet.shade ?? 0);
    gl.uniform1f(u('swirl'), this.swirl);
    gl.uniform1i(u('mode'), planet.mode ?? 0);
    gl.uniform4f(u('spot'), lo / 360 + 0.5, 0.5 - la / 180, rx / 360, ry / 180);
    ['skin', 'ring', 'under', 'over'].forEach((n, i) => gl.uniform1i(u(n), i));
    gl.bindVertexArray(this.empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    this.ice = this.ice.filter((s) => now - s.from < s.time);
    if (!this.ice.length) return;
    const flying = this.ice.filter((s) => now >= s.from);
    if (!flying.length) return;
    flying.forEach((s, i) => this.data.set([...s.path((now - s.from) / s.time), s.size, ...s.tint], i * 7));
    gl.useProgram(this.bits.p);
    gl.uniformMatrix3fv(this.bits.u('axis'), false, this.axis);
    gl.uniform2fv(this.bits.u('rim'), rim);
    gl.uniform2fv(this.bits.u('center'), center);
    gl.uniform2f(this.bits.u('size'), canvas.width, canvas.height);
    gl.uniform1f(this.bits.u('radius'), radius);
    gl.bindVertexArray(this.cloud);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data);
    gl.drawArrays(gl.POINTS, 0, flying.length);
  }
}
