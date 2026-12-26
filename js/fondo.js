// El cielo de fondo: un atardecer retro en WebGL2 (GLSL): sol a rayas,
// montañas, estrellas que titilan y una rejilla que avanza hacia ti.
// Cada pantalla tiene sus colores y el cambio es suave. Sin WebGL2 se
// queda el cielo de CSS. Con «reducir movimiento», el cielo está quieto.

const TEMAS = {
  inicio:          { a: '#0a0420', b: '#62186f', s1: '#ffd84a', s2: '#ff3d77', r: '#ff3dbb', x: 0.36 },
  eaglebolt:       { a: '#05081c', b: '#7c2e12', s1: '#ffe98a', s2: '#ff5a1f', r: '#ff7a3d', x: -0.42 },
  'modo-avion':    { a: '#041029', b: '#155f8f', s1: '#fff2a8', s2: '#ff9f43', r: '#38c8ff', x: 0.42 },
  apps:            { a: '#03131a', b: '#0b5a4d', s1: '#ffe6cf', s2: '#ef6a33', r: '#3ee0b0', x: -0.42 },
  clasificacion:   { a: '#0c0720', b: '#5e3a08', s1: '#fff6c4', s2: '#ffb000', r: '#ffc43d', x: 0.0 },
  ayuda:           { a: '#060a20', b: '#33197c', s1: '#b9f6ff', s2: '#9b6bff', r: '#8b5cf6', x: 0.0 },
};

const VERTICES = `#version 300 es
in vec2 pos;
void main() { gl_Position = vec4(pos, 0.0, 1.0); }`;

const PIXELES = `#version 300 es
precision highp float;
out vec4 color;
uniform vec2 uRes;
uniform float uT, uZ, uX, uFiesta;
uniform vec2 uP;
uniform vec3 uA, uB, uS1, uS2, uR;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ruido(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash(vec2(i, 1.7)), hash(vec2(i + 1.0, 1.7)), f); }
float relieve(float x) { return ruido(x) * 0.5 + ruido(x * 2.1) * 0.25 + ruido(x * 4.3) * 0.125 + ruido(x * 8.7) * 0.0625; }
vec3 tono(vec3 c, float a) {
  const mat3 aYIQ = mat3(0.299, 0.596, 0.211, 0.587, -0.274, -0.523, 0.114, -0.322, 0.312);
  const mat3 aRGB = mat3(1.0, 1.0, 1.0, 0.956, -0.272, -1.106, 0.621, -0.647, 1.703);
  vec3 y = aYIQ * c; float h = atan(y.z, y.y) + a, l = length(y.yz);
  return aRGB * vec3(y.x, l * cos(h), l * sin(h));
}

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  p -= uP * vec2(0.03, 0.014);
  float hor = -0.07;
  vec3 col;
  if (p.y >= hor) {
    float t = clamp((p.y - hor) / (0.56 - hor), 0.0, 1.0);
    col = mix(uB, uA, pow(t, 0.62));
    // Estrellas
    vec2 g = (p + uP * vec2(0.012, 0.006)) * 64.0;
    vec2 id = floor(g);
    float h = hash(id);
    if (h > 0.9) {
      vec2 c = fract(g) - 0.5 - (vec2(hash(id + 3.1), hash(id + 7.7)) - 0.5) * 0.55;
      float brilla = 0.55 + 0.45 * sin(uT * (1.2 + h * 3.0) + h * 40.0);
      col += vec3(smoothstep(0.07, 0.0, length(c)) * brilla * smoothstep(0.08, 0.45, t)) * 0.95;
    }
    // El sol, con rayas que bajan
    vec2 sc = vec2(uX, hor + 0.19);
    float r = 0.23, d = length(p - sc);
    vec3 sol = mix(uS2, uS1, clamp((p.y - (sc.y - r)) / (2.0 * r), 0.0, 1.0));
    float yy = (sc.y - p.y) / r;
    float raya = 1.0;
    if (yy > -0.15) {
      float k = fract(yy * 4.6 + uT * 0.22);
      raya = step(clamp((yy + 0.15) * 0.62, 0.0, 0.7), k);
    }
    float disco = smoothstep(r, r - 0.0035, d);
    col = mix(col, sol, disco * raya);
    col += uS2 * 0.6 * exp(-max(d - r, 0.0) * 8.0) * (1.0 - disco * raya * 0.85);
    col += uS1 * 0.12 * exp(-d * 2.2);
    // Montañas: un valle bajo el sol
    float valle = mix(0.3, 1.0, smoothstep(0.02, 0.55, abs(p.x - uX)));
    float px = p.x + uP.x * 0.015;
    float m1 = hor + 0.012 + 0.11 * relieve(px * 2.4 + 11.0) * valle;
    float m2 = hor + 0.004 + 0.06 * relieve(px * 4.2 + 3.0) * valle;
    if (p.y < m1) {
      col = mix(uA, uB, 0.35) * 0.55 + uS2 * 0.05;
      col += uR * smoothstep(0.004, 0.0, m1 - p.y) * 0.55;
    }
    if (p.y < m2) {
      col = mix(uA, uB, 0.15) * 0.4;
      col += uR * smoothstep(0.004, 0.0, m2 - p.y) * 0.9;
    }
  } else {
    // El suelo: rejilla en perspectiva
    float dy = hor - p.y;
    float z = 0.3 / dy;
    vec2 gp = vec2(p.x * z * 1.5, z + uZ);
    vec2 w = fwidth(gp);
    vec2 f = abs(fract(gp - 0.5) - 0.5);
    vec2 linea = 1.0 - smoothstep(vec2(0.0), w * 1.4, f);
    vec2 halo = 1.0 - smoothstep(vec2(0.0), w * 7.0, f);
    float lejos = smoothstep(0.0, 0.22, dy);
    float rej = max(linea.x, linea.y) * lejos;
    float hal = max(halo.x, halo.y) * lejos;
    col = mix(uA * 0.35, uB * 0.3, exp(-dy * 6.0));
    col += uR * (rej * 0.95 + hal * 0.22);
    // El reflejo del sol en el suelo
    float reflejo = exp(-abs(p.x - uX) * 7.0) * exp(-dy * 4.5) * (0.55 + 0.45 * sin(dy * 140.0 - uT * 3.0));
    col += uS2 * reflejo * 0.28;
    col = mix(col, uB * 1.15, exp(-dy * 26.0));
  }
  // La línea del horizonte, encendida
  col += uR * exp(-abs(p.y - hor) * 140.0) * 0.55;
  if (uFiesta > 0.0) col = mix(col, tono(col, uT * 2.5), uFiesta);
  col += (hash(gl_FragCoord.xy + fract(uT)) - 0.5) * 0.025;
  color = vec4(col, 1.0);
}`;

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

export function iniciarFondo(lienzo, { quieto = false } = {}) {
  const nada = { tema() {}, impulso() {}, fiesta() {} };
  if (!lienzo || !window.WebGL2RenderingContext) return nada;
  const gl = lienzo.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false });
  if (!gl) return nada;

  const compilar = (tipo, fuente) => {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, fuente);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
    return s;
  };
  let prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, compilar(gl.VERTEX_SHADER, VERTICES));
    gl.attachShader(prog, compilar(gl.FRAGMENT_SHADER, PIXELES));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'programa');
  } catch (e) {
    console.warn('Fondo WebGL:', e.message);
    return nada;
  }
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'pos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = {};
  for (const n of ['uRes', 'uT', 'uZ', 'uX', 'uP', 'uA', 'uB', 'uS1', 'uS2', 'uR', 'uFiesta']) u[n] = gl.getUniformLocation(prog, n);

  // Los colores de ahora y los de la pantalla a la que vamos
  const COLS = ['a', 'b', 's1', 's2', 'r'];
  const ahora = {}, meta = {};
  for (const k of COLS) { ahora[k] = rgb(TEMAS.inicio[k]); meta[k] = ahora[k].slice(); }
  let solX = TEMAS.inicio.x, solMeta = solX;
  let z = 0, empuje = 0, fiesta = 0, fiestaHasta = 0;
  const VELOCIDAD = 0.32;
  const puntero = [0, 0], punteroMeta = [0, 0];
  let ancho = 0, alto = 0, anterior = 0, pedido = 0, vivo = !document.hidden;

  function medir() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = innerWidth, h = innerHeight;
    let esc = dpr;
    const px = w * h * dpr * dpr;
    if (px > 1.5e6) esc *= Math.sqrt(1.5e6 / px);
    const nw = Math.max(1, Math.round(w * esc)), nh = Math.max(1, Math.round(h * esc));
    if (nw !== ancho || nh !== alto) {
      ancho = lienzo.width = nw;
      alto = lienzo.height = nh;
      gl.viewport(0, 0, nw, nh);
    }
  }

  function pintar(ms) {
    pedido = 0;
    if (!vivo) return;
    const dt = Math.min(0.05, anterior ? (ms - anterior) / 1000 : 0.016);
    anterior = ms;
    const k = 1 - Math.exp(-dt * 2.6);
    for (const c of COLS) for (let i = 0; i < 3; i++) ahora[c][i] += (meta[c][i] - ahora[c][i]) * k;
    solX += (solMeta - solX) * k;
    for (let i = 0; i < 2; i++) puntero[i] += (punteroMeta[i] - puntero[i]) * (1 - Math.exp(-dt * 4));
    empuje *= Math.exp(-dt * 1.6);
    if (!quieto) z += dt * (VELOCIDAD + empuje);
    const t = ms / 1000;
    fiesta = t < fiestaHasta ? Math.min(1, fiesta + dt * 2) : Math.max(0, fiesta - dt);
    gl.uniform2f(u.uRes, ancho, alto);
    gl.uniform1f(u.uT, quieto ? 0 : t);
    gl.uniform1f(u.uZ, z);
    gl.uniform1f(u.uX, solX);
    gl.uniform1f(u.uFiesta, fiesta);
    gl.uniform2f(u.uP, puntero[0], puntero[1]);
    gl.uniform3fv(u.uA, ahora.a); gl.uniform3fv(u.uB, ahora.b);
    gl.uniform3fv(u.uS1, ahora.s1); gl.uniform3fv(u.uS2, ahora.s2); gl.uniform3fv(u.uR, ahora.r);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // Quieto: solo se pinta mientras cambian los colores
    const cambiando = COLS.some((c) => Math.abs(meta[c][0] - ahora[c][0]) + Math.abs(meta[c][1] - ahora[c][1]) + Math.abs(meta[c][2] - ahora[c][2]) > 0.003) || Math.abs(solMeta - solX) > 0.001;
    if (!quieto || cambiando) pedir();
  }
  const pedir = () => { if (!pedido && vivo) pedido = requestAnimationFrame(pintar); };

  medir();
  addEventListener('resize', () => { medir(); pedir(); }, { passive: true });
  if (!quieto) {
    addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      punteroMeta[0] = (e.clientX / innerWidth) * 2 - 1;
      punteroMeta[1] = -((e.clientY / innerHeight) * 2 - 1);
    }, { passive: true });
  }
  document.addEventListener('visibilitychange', () => {
    vivo = !document.hidden;
    anterior = 0;
    if (vivo) pedir();
  });
  lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); vivo = false; document.documentElement.classList.remove('gl'); });
  pedir();
  // (Ya pintado el primer fotograma, se apaga el cielo de CSS.)
  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('gl')));

  return {
    tema(nombre) {
      const t = TEMAS[nombre] || TEMAS.inicio;
      for (const c of COLS) meta[c] = rgb(t[c]);
      solMeta = innerWidth < 960 ? t.x * 0.4 : t.x;
      pedir();
    },
    impulso(fuerza = 1) { empuje = Math.min(4, empuje + 2.4 * fuerza); pedir(); },
    fiesta(segundos = 8) { fiestaHasta = performance.now() / 1000 + segundos; empuje = 4; pedir(); },
  };
}
