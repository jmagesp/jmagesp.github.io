// Los logros de la web: catorce medallas por explorarla, como en los juegos.
// Se guardan en este aparato (localStorage), sin cuentas ni servidores.

import { suena } from './sonido.js?v=20261226f';

const CLAVE = 'jmagesp-web';
const vacio = () => ({ logros: {}, eb: [], ma: [], pantallas: [], idiomas: [] });
let estado = vacio();
let LISTA = [], T = {}, lengua = 'es';
const $ = (id) => document.getElementById(id);

function leer() {
  try {
    const j = JSON.parse(localStorage.getItem(CLAVE) || 'null');
    if (j && typeof j === 'object') estado = Object.assign(vacio(), j);
  } catch (e) { /* sin almacenamiento o dañado: se empieza de cero */ }
}
function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch (e) { /* sin almacenamiento */ }
}

// Lo que hace falta para cada logro que se gana sumando
const UMBRALES = {
  pantallas: [[6, 'vuelta']],
  eb: [[5, 'piloto'], [19, 'halcon']],
  ma: [[10, 'viajero']],
  idiomas: [[2, 'trotamundos']],
};

export function iniciarLogros(datos) {
  LISTA = datos.logros;
  T = datos.t;
  lengua = datos.lengua;
  leer();
  pintarCuenta(false);
  const dialogo = $('d-logros');
  $('b-logros').addEventListener('click', () => {
    pintarLista();
    dialogo.showModal();
    suena.abre();
  });
  dialogo.querySelector('.visor-cerrar').addEventListener('click', () => dialogo.close());
  dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(); });
  $('logros-borrar').addEventListener('click', () => {
    if (!confirm(T.borrarSeguro)) return;
    borrarLogros();
    pintarLista();
  });
  anotar('idiomas', lengua);
  // El primero, nada más llegar (con un respiro para que cargue la web)
  if (!estado.logros.despegue) setTimeout(() => conseguir('despegue'), 1800);
}

export function borrarLogros() {
  estado = vacio();
  guardar();
  pintarCuenta(false);
  document.dispatchEvent(new CustomEvent('logros-borrados'));
}

export const tiene = (id) => !!estado.logros[id];

export function conseguir(id) {
  if (estado.logros[id]) return false;
  const l = LISTA.find((x) => x.id === id);
  if (!l) return false;
  estado.logros[id] = Date.now();
  guardar();
  pintarCuenta(true);
  suena.logro();
  tostada(`<small>${T.logro}</small><b></b><span></span>`, { icono: 'i-medalla', rellenar: (t) => {
    t.querySelector('b').textContent = l.n;
    t.querySelector('span').textContent = l.d;
  } });
  confeti(id === 'coleccionista' || id === 'secreto' ? 2 : 1);
  return true;
}

// Suma algo visto (una captura, una pantalla, un idioma) y mira los umbrales
export function anotar(tipo, valor) {
  const lista = estado[tipo];
  if (!Array.isArray(lista)) return 0;
  if (!lista.includes(valor)) {
    lista.push(valor);
    guardar();
  }
  for (const [n, id] of UMBRALES[tipo] || []) if (lista.length >= n) conseguir(id);
  return lista.length;
}

function pintarCuenta(salta) {
  const n = Object.keys(estado.logros).filter((id) => LISTA.some((l) => l.id === id)).length;
  const c = $('logros-cuenta');
  c.textContent = n;
  if (salta) {
    c.classList.remove('salta');
    void c.offsetWidth;
    c.classList.add('salta');
  }
}

function pintarLista() {
  const ul = $('logros-lista');
  const fecha = new Intl.DateTimeFormat(lengua === 'en' ? 'en-GB' : 'es-ES', { day: 'numeric', month: 'short' });
  ul.replaceChildren();
  let n = 0;
  for (const l of LISTA) {
    const cuando = estado.logros[l.id];
    if (cuando) n++;
    const li = document.createElement('li');
    li.className = 'logro' + (cuando ? ' conseguido' : '');
    const oculto = l.id === 'secreto' && !cuando;
    li.innerHTML = `<span class="medalla"><svg aria-hidden="true"><use href="#${cuando ? 'i-medalla' : 'i-candado'}"/></svg></span><div><b></b><span></span></div>`;
    li.querySelector('b').textContent = oculto ? T.secreto : l.n;
    li.querySelector('div span').textContent = oculto ? '???' : l.d;
    if (cuando) {
      const t = document.createElement('time');
      t.dateTime = new Date(cuando).toISOString();
      t.textContent = fecha.format(cuando);
      li.append(t);
    } else {
      li.setAttribute('aria-label', `${oculto ? T.secreto : l.n}: ${T.porDescubrir}`);
    }
    ul.append(li);
  }
  $('logros-barra').style.setProperty('--p', `${(n / LISTA.length) * 100}%`);
  $('logros-resumen').textContent = T.logrosDe.replace('{n}', n).replace('{t}', LISTA.length);
}

// ---- Los avisos que bajan arriba a la derecha ----
export function tostada(html, { icono = 'i-chispa', simple = false, ms = 4600, rellenar = null } = {}) {
  const caja = $('tostadas');
  const t = document.createElement('div');
  t.className = 'tostada' + (simple ? ' simple' : '');
  t.setAttribute('role', 'status');
  t.innerHTML = `<svg aria-hidden="true"><use href="#${icono}"/></svg><div>${html}</div>`;
  if (rellenar) rellenar(t);
  caja.append(t);
  while (caja.children.length > 3) caja.firstElementChild.remove();
  const quitar = () => {
    t.classList.add('fuera');
    setTimeout(() => t.remove(), 420);
  };
  let reloj = setTimeout(quitar, ms);
  t.addEventListener('pointerenter', () => clearTimeout(reloj));
  t.addEventListener('pointerleave', () => { reloj = setTimeout(quitar, 1800); });
  return t;
}

// ---- Confeti (canvas 2D) ----
let piezas = [], pidiendo = 0, ctx = null;
const COLORES = ['#ff3d77', '#ffc43d', '#38b6ff', '#7cf2c9', '#a78bfa', '#ffffff', '#ff7a3d'];
export function confeti(fuerza = 1) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const lienzo = $('confeti');
  if (!ctx) ctx = lienzo.getContext('2d');
  const dpr = Math.min(devicePixelRatio || 1, 2);
  lienzo.width = innerWidth * dpr;
  lienzo.height = innerHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const n = Math.round(110 * fuerza);
  for (let i = 0; i < n; i++) {
    const desdeIzq = i % 2 === 0;
    piezas.push({
      x: desdeIzq ? -10 : innerWidth + 10,
      y: innerHeight * (0.55 + Math.random() * 0.3),
      vx: (desdeIzq ? 1 : -1) * (6 + Math.random() * 9),
      vy: -(10 + Math.random() * 12),
      g: 0.32 + Math.random() * 0.12,
      a: Math.random() * Math.PI,
      va: (Math.random() - 0.5) * 0.35,
      w: 6 + Math.random() * 6,
      h: 4 + Math.random() * 5,
      c: COLORES[(Math.random() * COLORES.length) | 0],
      vida: 0,
    });
  }
  if (!pidiendo) pidiendo = requestAnimationFrame(paso);
}
function paso() {
  pidiendo = 0;
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  piezas = piezas.filter((p) => p.y < innerHeight + 40 && p.vida < 320);
  for (const p of piezas) {
    p.vida++;
    p.vx *= 0.985;
    p.vy = p.vy * 0.985 + p.g;
    p.x += p.vx;
    p.y += p.vy;
    p.a += p.va;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.a);
    ctx.scale(1, Math.cos(p.vida * 0.18));
    ctx.fillStyle = p.c;
    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    ctx.restore();
  }
  if (piezas.length) pidiendo = requestAnimationFrame(paso);
  else ctx.clearRect(0, 0, innerWidth, innerHeight);
}
