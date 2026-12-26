// La web de los juegos de jmagesp: seis pantallas que se cambian con el
// menú, las flechas del teclado, los números 1–6, la rueda del ratón, el
// dedo (deslizando) o un mando (LB/RB). Une el resto de módulos.

import { iniciarFondo } from './fondo.js?v=20261226f';
import { suena, sonidoActivo, ponerSonido } from './sonido.js?v=20261226f';
import { iniciarLogros, conseguir, anotar, tostada, confeti } from './logros.js?v=20261226f';
import { crearVisor, iniciarEscena, iniciarMoviles } from './capturas.js?v=20261226f';
import { iniciarRuleta } from './ruleta.js?v=20261226f';
import { iniciarVivo } from './vivo.js?v=20261226f';

const html = document.documentElement;
html.classList.add('js');
const DATOS = JSON.parse(document.getElementById('datos-web').textContent);
const T = DATOS.t;
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const escritorio = matchMedia('(min-width: 960px)');
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } };
const leer = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };

const ORDEN = ['inicio', 'eaglebolt', 'modo-avion', 'apps', 'clasificacion', 'ayuda'];
const PANTALLAS = Object.fromEntries(ORDEN.map((id) => [id, document.getElementById(id)]));
const escenario = document.getElementById('contenido');
let actual = null;
// (El escenario nunca se desplaza: si algo lo empuja al enfocar, vuelve a su sitio)
escenario.addEventListener('scroll', () => { if (escenario.scrollLeft || escenario.scrollTop) escenario.scrollTo(0, 0); }, { passive: true });

// ---- Las piezas ----
const fondo = iniciarFondo(document.getElementById('fondo-gl'), { quieto: reducido });
iniciarLogros(DATOS);
const visor = crearVisor();
const escena = iniciarEscena({
  raiz: $('#escena-eb'), tira: $('#tira-eb'), visor, T, activa: () => actual === 'eaglebolt',
  anota: 'eb', inicio: 1, alReproducir: () => conseguir('cine'),
});
const moviles = iniciarMoviles({ cont: $('#moviles'), visor, activa: () => actual === 'modo-avion', anota: 'ma' });
const escenaApps = iniciarEscena({ raiz: $('#escena-ap'), tira: $('#tira-ap'), visor, T, activa: () => actual === 'apps' });
const movilesApps = iniciarMoviles({ cont: $('#moviles-ap'), visor, activa: () => actual === 'apps', inicio: 1 });
const refrescarCapturas = () => { for (const x of [escena, moviles, escenaApps, movilesApps]) x.refrescar(); };
const ruleta = iniciarRuleta({ secciones: DATOS.secciones, T });
const vivo = iniciarVivo({ T, lengua: DATOS.lengua, raiz: DATOS.raiz, aviones: DATOS.aviones });

for (const p of Object.values(PANTALLAS)) {
  p.tabIndex = -1;
  $$('.entra', p).forEach((e, i) => e.style.setProperty('--i', i));
}

// ---------------------------------------------------------------------
//  Las pantallas
// ---------------------------------------------------------------------
const ALIAS = {
  juega: ['inicio'], comun: ['ayuda'], app: ['apps'], chatmule: ['apps'],
  'jugar-en-red': ['modo-avion', 'st-red'], 'ma-juegos': ['modo-avion', 'st-juegos'], 'ma-resumen': ['modo-avion', 'st-resumen'],
};
function destino(hash) {
  let id = '';
  try { id = decodeURIComponent(String(hash || '').replace(/^#/, '')); } catch (e) { return null; }
  if (!id) return null;
  if (PANTALLAS[id]) return [id];
  if (ALIAS[id]) return ALIAS[id];
  const el = document.getElementById(id);
  const p = el && el.closest('.pantalla');
  return p ? [p.id] : null;
}

function ir(id, { origen = 'menu', sub = null } = {}) {
  const nueva = PANTALLAS[id];
  if (!nueva) return;
  if (sub) mostrarSub(sub);
  if (id === actual) return;
  const antes = actual;
  const vieja = antes && PANTALLAS[antes];
  const dir = antes ? Math.sign(ORDEN.indexOf(id) - ORDEN.indexOf(antes)) || 1 : 1;
  escenario.style.setProperty('--dir', dir);
  getComputedStyle(nueva).transform; // (que la nueva salga del lado bueno)
  if (vieja) {
    vieja.classList.remove('activa');
    vieja.classList.add('sale');
    vieja.inert = true;
    setTimeout(() => { if (actual !== vieja.id) vieja.classList.remove('sale'); }, 700);
  }
  nueva.classList.remove('sale');
  nueva.inert = false;
  nueva.scrollTop = 0;
  nueva.classList.add('activa');
  actual = id;
  document.body.dataset.pantalla = id;
  fondo.tema(id);
  if (antes) { fondo.impulso(1); suena.pasa(dir); }
  marcarMenu();
  if (origen !== 'carga') history.replaceState(null, '', id === 'inicio' ? location.pathname + location.search : `#${id}`);
  anotar('pantallas', id);
  alEntrar(id, antes);
  if (origen === 'tecla') nueva.focus({ preventScroll: true });
}

function mover(n, origen) {
  const i = ORDEN.indexOf(actual) + n;
  if (i >= 0 && i < ORDEN.length) { ir(ORDEN[i], { origen }); return; }
  // En los extremos, un pequeño rebote
  if (!reducido) PANTALLAS[actual].animate([{ transform: 'none' }, { transform: `translateX(${-n * 18}px)` }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
}

function alEntrar(id, antes) {
  contar(PANTALLAS[id]);
  // (Sus capturas, de una vez: así el abanico no aparece vacío)
  if (id === 'apps') for (const i of $$('img[loading="lazy"]', PANTALLAS[id])) i.loading = 'eager';
  if (id === 'clasificacion') vivo.entrar();
  else if (antes === 'clasificacion') vivo.salir();
  refrescarCapturas();
}

// El menú de arriba (con su pastilla que se desliza) y la barra de abajo
const pistaMenu = $('.menu-pista');
const enlacesIdioma = $$('.idioma a');
enlacesIdioma.forEach((a) => { a.dataset.base = a.getAttribute('href'); });
function marcarMenu() {
  for (const a of $$('.menu a[data-ir], .abajo a[data-ir]')) {
    if (a.dataset.ir === actual) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  const a = $(`.menu a[data-ir="${actual}"]`);
  if (a && pistaMenu && a.offsetWidth) {
    pistaMenu.style.setProperty('--x', `${a.offsetLeft}px`);
    pistaMenu.style.setProperty('--w', `${a.offsetWidth}px`);
  }
  // Cambiar de idioma te deja en la misma pantalla
  for (const l of enlacesIdioma) l.href = l.dataset.base + (actual && actual !== 'inicio' ? `#${actual}` : '');
}
addEventListener('resize', marcarMenu, { passive: true });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(marcarMenu);

// Los enlaces a pantallas (#eaglebolt…) cambian de pantalla sin saltos
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
  const href = a.getAttribute('href');
  if (href === '#contenido') { e.preventDefault(); PANTALLAS[actual].focus(); return; }
  const d = destino(href);
  if (!d) return;
  e.preventDefault();
  ir(d[0], { origen: e.detail === 0 ? 'tecla' : 'menu', sub: d[1] });
});
addEventListener('hashchange', () => {
  const d = destino(location.hash);
  if (d) ir(d[0], { origen: 'hash', sub: d[1] });
});

// Las pestañas del móvil (el juego / las capturas…)
function ponerVista(p, vista) {
  p.dataset.vista = vista;
  for (const b of $$('.vistas button', p)) b.setAttribute('aria-selected', b.dataset.vista === vista ? 'true' : 'false');
  p.scrollTop = 0;
  refrescarCapturas();
}
for (const v of $$('.vistas')) {
  const p = v.closest('.pantalla');
  v.dataset.teclas = '';
  v.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    ponerVista(p, b.dataset.vista);
    suena.toque();
  });
  v.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const bs = $$('button', v);
    const i = bs.indexOf(document.activeElement);
    const j = (i + (e.key === 'ArrowRight' ? 1 : -1) + bs.length) % bs.length;
    bs[j].focus();
    ponerVista(p, bs[j].dataset.vista);
  });
}

// Modo Avión: Resumen / Los 134 juegos / Jugar en red
const subBotones = $$('.subpestanas [role="tab"]');
$('.subpestanas').dataset.teclas = '';
let subActual = 'st-resumen';
function mostrarSub(id, enfocar = false) {
  if (!subBotones.some((b) => b.id === id)) return;
  for (const b of subBotones) {
    const si = b.id === id;
    b.setAttribute('aria-selected', si ? 'true' : 'false');
    b.tabIndex = si ? 0 : -1;
    document.getElementById(b.getAttribute('aria-controls')).classList.toggle('visible', si);
  }
  subActual = id;
  if (enfocar) document.getElementById(id).focus();
  if (id === 'st-red') conseguir('sincables');
  if (PANTALLAS['modo-avion'].dataset.vista !== 'info') ponerVista(PANTALLAS['modo-avion'], 'info');
}
subBotones.forEach((b, i) => {
  b.addEventListener('click', () => { mostrarSub(b.id); suena.toque(); });
  b.addEventListener('keydown', (e) => {
    const n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: subBotones.length - 1 }[e.key];
    if (n == null) return;
    e.preventDefault();
    mostrarSub(subBotones[(n + subBotones.length) % subBotones.length].id, true);
  });
});
mostrarSub('st-resumen');

// ---------------------------------------------------------------------
//  Teclado, mando, dedo y rueda
// ---------------------------------------------------------------------
const pista = $('.pista');
function usarTeclas() {
  conseguir('mando');
  pista.classList.remove('visible');
  guardar('jmagesp-teclas', '1');
}
const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
let kPos = 0;
function konami(e) {
  const k = String(e.key || '').toLowerCase();
  kPos = k === KONAMI[kPos] ? kPos + 1 : (k === KONAMI[0] ? 1 : 0);
  if (kPos === KONAMI.length) {
    kPos = 0;
    fondo.fiesta(10);
    confeti(2.4);
    conseguir('secreto');
  }
}
document.addEventListener('keydown', (e) => {
  konami(e);
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
  if (document.querySelector('dialog[open]')) return;
  const t = e.target;
  if (t && t.closest && t.closest('input, textarea, select, video, [contenteditable]')) return;
  // (Dentro de las capturas o las pestañas, las flechas son suyas; los números no)
  if (t && t.closest && t.closest('[data-teclas]') && e.key.startsWith('Arrow')) return;
  if (e.key === 'ArrowRight') mover(1, 'tecla');
  else if (e.key === 'ArrowLeft') mover(-1, 'tecla');
  else if (/^[1-6]$/.test(e.key)) ir(ORDEN[Number(e.key) - 1], { origen: 'tecla' });
  else return;
  e.preventDefault();
  usarTeclas();
});

// El mando (Gamepad API): LB/RB cambian de pantalla, la cruceta mueve las
// capturas, A abre o gira, B cierra.
let mandos = 0, previo = [];
addEventListener('gamepadconnected', () => {
  if (mandos++ === 0) {
    tostada('', { icono: 'i-dado', simple: true, rellenar: (t) => { t.querySelector('div').textContent = T.mando; } });
    usarTeclas();
    requestAnimationFrame(leerMando);
  }
});
addEventListener('gamepaddisconnected', () => { mandos = Math.max(0, mandos - 1); });
function leerMando() {
  if (!mandos) return;
  const g = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(Boolean);
  if (g) {
    const p = g.buttons.map((b) => b.pressed);
    const eje = g.axes[0] || 0;
    p[100] = eje < -0.6;
    p[101] = eje > 0.6;
    const nuevo = (i) => p[i] && !previo[i];
    if (nuevo(4)) mover(-1, 'mando');
    if (nuevo(5)) mover(1, 'mando');
    if (nuevo(14) || nuevo(100)) accionMando('izq');
    if (nuevo(15) || nuevo(101)) accionMando('der');
    if (nuevo(0)) accionMando('a');
    if (nuevo(1)) accionMando('b');
    if (nuevo(12)) PANTALLAS[actual].scrollBy({ top: -220, behavior: 'smooth' });
    if (nuevo(13)) PANTALLAS[actual].scrollBy({ top: 220, behavior: 'smooth' });
    previo = p;
  }
  requestAnimationFrame(leerMando);
}
function accionMando(q) {
  const abierto = document.querySelector('dialog[open]');
  if (q === 'b') { if (abierto) abierto.close(); return; }
  if (abierto) { if (abierto.id === 'visor' && q !== 'a') visor.mover(q === 'izq' ? -1 : 1); return; }
  if (actual === 'eaglebolt') {
    if (q === 'a') escena.accion(); else escena.mover(q === 'izq' ? -1 : 1);
  } else if (actual === 'modo-avion') {
    if (q === 'a') { if (subActual === 'st-juegos') ruleta.girar(); else moviles.accion(); } else moviles.mover(q === 'izq' ? -1 : 1);
  } else if (actual === 'apps') {
    const x = $('#media-ap').dataset.cat === 'movil' ? movilesApps : escenaApps;
    if (q === 'a') x.accion(); else x.mover(q === 'izq' ? -1 : 1);
  } else if (actual === 'inicio' && q === 'a') ir('eaglebolt', { origen: 'mando' });
}

// Deslizar el dedo de lado cambia de pantalla (menos sobre las capturas)
let toque = null;
escenario.addEventListener('touchstart', (e) => {
  if (e.touches.length !== 1 || e.target.closest('[data-desliza], [data-teclas]')) { toque = null; return; }
  const t = e.touches[0];
  toque = { x: t.clientX, y: t.clientY, ms: Date.now() };
}, { passive: true });
escenario.addEventListener('touchend', (e) => {
  if (!toque) return;
  const t = e.changedTouches[0];
  const dx = t.clientX - toque.x, dy = t.clientY - toque.y;
  const rapido = Date.now() - toque.ms < 650;
  toque = null;
  if (rapido && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8) mover(dx < 0 ? 1 : -1, 'gesto');
}, { passive: true });

// La rueda del ratón, en el ordenador: un gesto, una pantalla (si lo que hay
// debajo no se puede desplazar más hacia ese lado)
let ultimaRueda = 0, gestoUsado = false, acumulado = 0;
function sePuedeDesplazar(el, d, horizontal) {
  for (let n = el; n && n !== escenario; n = n.parentElement) {
    const s = getComputedStyle(n);
    if (horizontal) {
      if (/(auto|scroll)/.test(s.overflowX) && n.scrollWidth > n.clientWidth + 1
        && (d > 0 ? n.scrollLeft + n.clientWidth < n.scrollWidth - 1 : n.scrollLeft > 0)) return true;
    } else if (/(auto|scroll)/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 1
      && (d > 0 ? n.scrollTop + n.clientHeight < n.scrollHeight - 1 : n.scrollTop > 0)) return true;
  }
  return false;
}
escenario.addEventListener('wheel', (e) => {
  if (!escritorio.matches || e.ctrlKey || visor.abierto) return;
  const ahora = performance.now();
  if (ahora - ultimaRueda > 280) { gestoUsado = false; acumulado = 0; }
  ultimaRueda = ahora;
  const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
  const d = horizontal ? e.deltaX : e.deltaY;
  if (sePuedeDesplazar(e.target, d, horizontal)) { gestoUsado = true; return; }
  if (gestoUsado) return;
  acumulado += d;
  if (Math.abs(acumulado) > 50) {
    gestoUsado = true;
    acumulado = 0;
    mover(Math.sign(d), 'rueda');
  }
}, { passive: true });

// ---------------------------------------------------------------------
//  Detalles
// ---------------------------------------------------------------------
// Los números que cuentan hasta su valor
function contar(p) {
  for (const b of $$('[data-contar]', p)) {
    if (b.dataset.contado) continue;
    b.dataset.contado = '1';
    if (reducido) continue;
    const fin = Number(b.dataset.contar), t0 = performance.now(), dur = 1200;
    b.textContent = '0';
    const paso = (ms) => {
      const k = Math.min(1, (ms - t0) / dur);
      b.textContent = String(Math.round(fin * (1 - Math.pow(1 - k, 3))));
      if (k < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }
}

// Las cartas de la portada se inclinan con el ratón (holograma)
if (!reducido && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  for (const c of $$('.cartucho')) {
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.classList.add('inclina');
      c.style.setProperty('--ry', `${(x - 0.5) * 18}deg`);
      c.style.setProperty('--rx', `${(0.5 - y) * 14}deg`);
      c.style.setProperty('--mx', `${x * 100}%`);
      c.style.setProperty('--my', `${y * 100}%`);
    });
    c.addEventListener('pointerleave', () => {
      c.classList.remove('inclina');
      c.style.setProperty('--rx', '0deg');
      c.style.setProperty('--ry', '0deg');
    });
  }
}

// «Ver el tráiler» (o el vídeo de la app): a su pantalla, y el vídeo empieza
for (const b of $$('[data-trailer]')) {
  b.addEventListener('click', () => {
    const id = b.dataset.trailer;
    ir(id);
    ponerVista(PANTALLAS[id], 'media');
    (id === 'apps' ? escenaApps : escena).irAlVideo();
  });
}

// Los sonidos
const bSonido = $('#b-sonido');
const pintarSonido = () => bSonido.setAttribute('aria-pressed', sonidoActivo() ? 'true' : 'false');
pintarSonido();
bSonido.addEventListener('click', () => {
  ponerSonido(!sonidoActivo());
  pintarSonido();
  if (sonidoActivo()) suena.premio();
  tostada('', { icono: sonidoActivo() ? 'i-sonido' : 'i-mudo', simple: true, ms: 1800, rellenar: (t) => { t.querySelector('div').textContent = sonidoActivo() ? T.sonidoSi : T.sonidoNo; } });
});
let ultimoToque = 0;
document.addEventListener('pointerover', (e) => {
  if (!sonidoActivo() || e.pointerType !== 'mouse') return;
  const el = e.target.closest('.menu a, .boton, .tienda, .cartucho, .atajos a, .ayuda-botones a, .flecha, .tira-item');
  if (!el || (e.relatedTarget && el.contains(e.relatedTarget))) return;
  const ahora = performance.now();
  if (ahora - ultimoToque < 60) return;
  ultimoToque = ahora;
  suena.toque();
});

// Compartir la web
$('#b-compartir').addEventListener('click', async () => {
  const url = location.origin + location.pathname + (actual && actual !== 'inicio' ? `#${actual}` : '');
  if (navigator.share) {
    try { await navigator.share({ title: T.compartirTitulo, text: T.compartirTexto, url }); } catch (e) { /* cancelado */ }
    return;
  }
  try {
    await navigator.clipboard.writeText(url);
    tostada('', { icono: 'i-check', simple: true, ms: 2200, rellenar: (t) => { t.querySelector('div').textContent = T.copiado; } });
  } catch (e) {
    tostada('', { icono: 'i-compartir', simple: true, rellenar: (t) => { t.querySelector('div').textContent = url; } });
  }
});

// Instalar la web (PWA), si el navegador lo ofrece
let avisoInstalar = null;
const bInstalar = $('#b-instalar');
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  avisoInstalar = e;
  bInstalar.hidden = false;
});
bInstalar.addEventListener('click', async () => {
  if (!avisoInstalar) return;
  avisoInstalar.prompt();
  try { await avisoInstalar.userChoice; } catch (e) { /* (da igual) */ }
  avisoInstalar = null;
  bInstalar.hidden = true;
});
addEventListener('appinstalled', () => { bInstalar.hidden = true; });

// Sin conexión: la web guardada sigue funcionando (sw.js)
if ('serviceWorker' in navigator && (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) {
  const registrar = () => navigator.serviceWorker.register(`${DATOS.raiz}sw.js`, { scope: DATOS.raiz || './' }).catch(() => {});
  if (document.readyState === 'complete') registrar(); else addEventListener('load', registrar);
}
const avisoSinRed = () => tostada('', { icono: 'i-sinred', simple: true, ms: 4000, rellenar: (t) => { t.querySelector('div').textContent = T.sinRed; } });
if (!navigator.onLine) setTimeout(avisoSinRed, 1500);
addEventListener('offline', avisoSinRed);

// El idioma: se recuerda la elección y, la primera vez, se ofrece el otro
const otraLengua = DATOS.lengua === 'es' ? 'en' : 'es';
for (const a of $$('[data-idioma]')) a.addEventListener('click', () => guardar('idioma', a.dataset.idioma));
if (!leer('idioma') && !leer('idioma-aviso')) {
  const langs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || '']).map((l) => String(l).toLowerCase().slice(0, 2));
  const primero = langs.find((l) => l === 'es' || l === 'en');
  const hispano = ['ca', 'gl', 'eu'].includes(langs[0]);
  const sugerir = DATOS.lengua === 'es' ? (primero === 'en' || (!primero && !hispano)) : primero === 'es';
  if (sugerir) {
    setTimeout(() => {
      guardar('idioma-aviso', '1');
      const destinoIdioma = $(`.idioma a[data-idioma="${otraLengua}"]`);
      tostada('<span></span> <a></a>', { icono: 'i-mundo', simple: true, ms: 9000, rellenar: (t) => {
        t.querySelector('span').textContent = T.otroIdioma;
        const a = t.querySelector('a');
        a.textContent = T.otroIdiomaEnlace;
        a.href = destinoIdioma.href;
        a.hreflang = otraLengua;
        a.lang = otraLengua;
        a.addEventListener('click', () => guardar('idioma', otraLengua));
      } });
    }, 3200);
  }
}

// La pista del teclado, en el ordenador, hasta que se usa
if (escritorio.matches && matchMedia('(hover: hover)').matches && !leer('jmagesp-teclas')) {
  setTimeout(() => pista.classList.add('visible'), 2600);
  setTimeout(() => pista.classList.remove('visible'), 12000);
}
escritorio.addEventListener('change', () => { marcarMenu(); refrescarCapturas(); });

// ---- ¡A volar! ----
for (const p of Object.values(PANTALLAS)) p.inert = true;
const inicial = destino(location.hash) || ['inicio'];
ir(inicial[0], { origen: 'carga', sub: inicial[1] });
html.classList.add('listo');
const cinta = () => vivo.cinta().catch(() => {});
if ('requestIdleCallback' in window) requestIdleCallback(cinta, { timeout: 2500 }); else setTimeout(cinta, 1200);
