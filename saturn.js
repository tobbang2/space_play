// 그림책 토성. 몸통 반지름 = 1, 화면에 수직으로 본다. 공과 고리는 픽셀마다 바로 계산해서 그린다.
export const ROLL = 0.391;           // 오른쪽 고리 끝이 올라간 정도
const TILT = 0.2822;                 // 고리를 위에서 내려다보는 정도
const cr = Math.cos(ROLL), sr = Math.sin(ROLL), ct = Math.cos(TILT), st = Math.sin(TILT);
// 토성 좌표 -> 화면 좌표 (열 우선)
const AXIS = new Float32Array([cr, sr, 0, -sr * ct, cr * ct, st, sr * st, -cr * st, ct]);

const HEAD = `#version 300 es
precision highp float;
uniform mat3 axis;
const float INNER = 1.265, OUTER = 2.312, PI = 3.14159265;
vec3 toSRGB(vec3 c) { c = clamp(c, 0.0, 1.0); return mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
float ringZ(vec2 p) { return -dot(axis[1].xy, p) / axis[1].z; }
`;
const BODY_V = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0, 1); }`;
// 빛은 왼쪽 위 앞에서 온다. 고리가 몸통에, 몸통이 고리에 그림자를 드리운다.
const BODY_F = HEAD + `
uniform vec2 center; uniform float radius, angle; uniform sampler2D skin, ring;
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
  vec3 b = textureGrad(skin, uv, dx, dy).rgb;
  float lit = dot(S, L), t = -dot(S, N) / dot(L, N), far = length(S + L * t);
  float rs = t > 0.0 ? smoothstep(1.24, 1.34, far) * (1.0 - smoothstep(2.2, 2.32, far)) * smoothstep(0.0, 0.25, lit) : 0.0;
  b *= mix(vec3(0.17, 0.12, 0.15), vec3(1.06, 1.03, 1.0), smoothstep(-0.2, 0.7, lit)) * (1.0 - 0.5 * rs);
  vec4 ball = vec4(toSRGB(b), 1) * clamp((1.0 - d) / px + 0.5, 0.0, 1.0);

  // 고리
  vec3 P = vec3(p, ringZ(p));
  float rho = length(P), w = max(fwidth(rho), 1e-5), along = dot(P, L);
  vec3 r = texture(ring, vec2((rho - INNER) / (OUTER - INNER), 0.5)).rgb;
  float dark = along < 0.0 ? 1.0 - smoothstep(0.93, 1.03, length(P - L * along)) : 0.0;
  r *= mix(vec3(1), vec3(0.16, 0.12, 0.15), dark);
  vec4 band = vec4(toSRGB(r), 1) * clamp((rho - INNER) / w + 0.5, 0.0, 1.0) * clamp((OUTER - rho) / w + 0.5, 0.0, 1.0);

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
  if (rho > INNER && rho < OUTER && pz > z) discard;           // 고리 뒤
  color = vec4(c, 1) * clamp((r - d) * radius + 0.5, 0.0, 1.0);
}`;

const ICE = 44, TINTS = [[1, 1, 1], [0.867, 0.945, 1], [0.969, 0.89, 0.722], [0.788, 0.659, 0.467]];
const rand = (a, b) => a + Math.random() * (b - a);
const picture = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };

export class Saturn {
  angle = 0;                         // 돌린 각도 (라디안)
  ice = [];
  center = [0, 0]; radius = 1;       // 캔버스 픽셀, 왼쪽 아래가 0

  constructor(canvas) {
    this.canvas = canvas;
    this.gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false });
    if (!this.gl) throw new Error('WebGL2 없음');
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.ready = false; });
    canvas.addEventListener('webglcontextrestored', () => { this.setup(); this.onrestore?.(); });
  }

  async load() {
    this.pictures = await Promise.all(['media/skin.jpg', 'media/ring.png'].map(picture));
    this.setup();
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
      return { p, u: (n) => gl.getUniformLocation(p, n) };
    };
    this.body = program(BODY_V, BODY_F);
    this.bits = program(ICE_V, ICE_F);
    const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
    this.pictures.forEach((image, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, i ? gl.CLAMP_TO_EDGE : gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    });
    this.empty = gl.createVertexArray();
    this.cloud = gl.createVertexArray();
    gl.bindVertexArray(this.cloud);
    this.data = new Float32Array(ICE * 7);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 28, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 16);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.ready = true;
  }

  /** 고리에서 조각이 퐁 튀어 올랐다가 제자리로 돌아온다. */
  scatter(now) {
    this.ice = Array.from({ length: ICE }, (_, i) => ({
      from: now, time: rand(1500, 2100), a: i / ICE * 2 * Math.PI + rand(-0.06, 0.06), r: rand(1.45, 2.2),
      high: rand(0.35, 0.95) * (i % 4 ? 1 : -0.6), out: rand(0.02, 0.14), turn: rand(0.25, 0.6),
      size: rand(0.028, 0.075), tint: TINTS[i % 4],
    }));
  }

  draw(now) {
    if (!this.ready) return;
    const { gl, canvas, center, radius } = this;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    const { p, u } = this.body;
    gl.useProgram(p);
    gl.uniformMatrix3fv(u('axis'), false, AXIS);
    gl.uniform2fv(u('center'), center);
    gl.uniform1f(u('radius'), radius);
    gl.uniform1f(u('angle'), this.angle % (2 * Math.PI));
    gl.uniform1i(u('skin'), 0); gl.uniform1i(u('ring'), 1);
    gl.bindVertexArray(this.empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    this.ice = this.ice.filter((s) => now - s.from < s.time);
    if (!this.ice.length) return;
    this.ice.forEach((s, i) => {
      const k = Math.max(0, now - s.from) / s.time, up = Math.sin(k * Math.PI), b = s.a + s.turn * k, d = s.r * (1 + s.out * up);
      this.data.set([d * Math.cos(b), s.high * up, d * Math.sin(b), s.size, ...s.tint], i * 7);
    });
    gl.useProgram(this.bits.p);
    gl.uniformMatrix3fv(this.bits.u('axis'), false, AXIS);
    gl.uniform2fv(this.bits.u('center'), center);
    gl.uniform2f(this.bits.u('size'), canvas.width, canvas.height);
    gl.uniform1f(this.bits.u('radius'), radius);
    gl.bindVertexArray(this.cloud);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data);
    gl.drawArrays(gl.POINTS, 0, this.ice.length);
  }
}
