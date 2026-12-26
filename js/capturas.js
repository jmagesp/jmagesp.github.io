// Las capturas: el visor a pantalla completa, el escenario de Eaglebolt y de
// ChatMule (capturas y vídeo, con filtros y pase automático) y los móviles en
// abanico de Modo Avión y Viajes y de ChatMule (se arrastran, se giran con la
// rueda o las flechas).

import { suena } from './sonido.js?v=20261226f';
import { anotar } from './logros.js?v=20261226f';

const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const visible = (el) => !!(el && el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden');

// Un deslizamiento con el dedo sobre «el»: llama a alDeslizar(-1 | 1)
function deslizable(el, alDeslizar) {
  let ini = null;
  el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') ini = { x: e.clientX, y: e.clientY }; });
  el.addEventListener('pointerup', (e) => {
    if (!ini) return;
    const dx = e.clientX - ini.x, dy = e.clientY - ini.y;
    ini = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) alDeslizar(dx < 0 ? 1 : -1);
  });
  el.addEventListener('pointercancel', () => { ini = null; });
}

// ---------------------------------------------------------------------
//  El visor
// ---------------------------------------------------------------------
export function crearVisor() {
  const d = document.getElementById('visor');
  const img = d.querySelector('.visor-img');
  const pie = d.querySelector('.visor-pie');
  const cuenta = d.querySelector('.visor-cuenta');
  const flechas = [...d.querySelectorAll('.flecha')];
  let lista = [], i = 0, alCambiar = null;

  function pintar() {
    const it = lista[i];
    img.src = it.src;
    img.alt = it.titulo || '';
    img.style.animation = 'none';
    void img.offsetWidth;
    img.style.animation = '';
    pie.replaceChildren();
    if (it.titulo) { const b = document.createElement('b'); b.textContent = it.titulo; pie.append(b); }
    if (it.texto) pie.append(document.createTextNode(' ' + it.texto));
    cuenta.textContent = lista.length > 1 ? `${i + 1} / ${lista.length}` : '';
    flechas.forEach((f) => { f.hidden = lista.length < 2; });
    if (lista.length > 1) { new Image().src = lista[(i + 1) % lista.length].src; new Image().src = lista[(i - 1 + lista.length) % lista.length].src; }
    if (alCambiar) alCambiar(i);
  }
  function mover(n) {
    if (!d.open || lista.length < 2) return;
    i = (i + n + lista.length) % lista.length;
    pintar();
    suena.tic();
  }
  d.querySelector('.ant').addEventListener('click', () => mover(-1));
  d.querySelector('.sig').addEventListener('click', () => mover(1));
  d.querySelector('.visor-cerrar').addEventListener('click', () => d.close());
  d.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); mover(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); mover(1); }
  });
  d.addEventListener('click', (e) => { if (e.target === d || e.target.classList.contains('visor-marco')) d.close(); });
  img.addEventListener('click', () => mover(1));
  deslizable(d.querySelector('.visor-marco'), mover);
  d.addEventListener('close', () => { alCambiar = null; document.dispatchEvent(new CustomEvent('visor-cerrado')); });

  return {
    abrir(items, inicio = 0, cb = null) {
      if (!items.length) return;
      lista = items;
      i = Math.max(0, Math.min(items.length - 1, inicio));
      alCambiar = null;
      pintar();
      alCambiar = cb;
      if (!d.open) d.showModal();
      suena.abre();
    },
    mover,
    get abierto() { return d.open; },
  };
}

// ---------------------------------------------------------------------
//  El escenario de capturas y vídeo (Eaglebolt y ChatMule)
//  anota: la lista de js/logros.js donde se apuntan las vistas (si cuentan)
// ---------------------------------------------------------------------
export function iniciarEscena({ raiz, tira, visor, T, activa, anota = '', inicio = 0, alReproducir = () => {} }) {
  const media = raiz.closest('.juego-media');
  const filtros = media.querySelector('.filtros');
  const img = raiz.querySelector('.escena-img');
  const video = raiz.querySelector('.escena-video');
  const play = raiz.querySelector('.escena-play');
  const titulo = raiz.querySelector('.escena-titulo');
  const texto = raiz.querySelector('.escena-texto');
  const cuenta = raiz.querySelector('.escena-cuenta');
  const reloj = raiz.querySelector('.escena-reloj');
  const DUR = 6000;
  raiz.dataset.teclas = '';
  raiz.dataset.desliza = '';

  const items = [...tira.querySelectorAll('.tira-item')].map((el) => ({
    el,
    grande: el.href,
    mini: el.querySelector('img').src,
    cartel: el.dataset.cartel || '',
    titulo: el.dataset.titulo,
    texto: el.dataset.texto,
    cat: el.dataset.cat,
    clave: el.dataset.clave || '',
    video: el.hasAttribute('data-video'),
  }));
  let visibles = items, actual = 0, temporizador = 0, encima = false, dentro = false, reproduciendo = false;

  function poner(n, anim = true) {
    if (!visibles.length) { pararVideo(); programar(); return; }
    actual = (n + visibles.length) % visibles.length;
    const it = visibles[actual];
    for (const x of items) {
      x.el.classList.toggle('actual', x === it);
      if (x === it) x.el.setAttribute('aria-current', 'true'); else x.el.removeAttribute('aria-current');
    }
    pararVideo();
    raiz.classList.toggle('es-video', it.video);
    play.hidden = !it.video;
    img.alt = it.titulo;
    if (it.video) {
      raiz.style.setProperty('--fondo-escena', `url("${it.mini}")`);
      img.src = it.cartel || it.mini;
    } else {
      img.src = it.mini;
      if (raiz.clientWidth * (window.devicePixelRatio || 1) > 860) {
        const pre = new Image();
        pre.onload = () => { if (visibles[actual] === it) img.src = it.grande; };
        pre.src = it.grande;
      }
      it.el.classList.add('visto');
      if (anota && it.clave) anotar(anota, it.clave);
    }
    if (anim && !reducido) {
      img.classList.remove('vivo');
      void img.offsetWidth;
      if (!it.video) img.classList.add('vivo');
      img.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' });
    }
    titulo.textContent = it.titulo;
    texto.textContent = it.texto;
    cuenta.textContent = T.cuenta.replace('{i}', actual + 1).replace('{n}', visibles.length);
    centrar(it.el);
    programar();
  }

  function centrar(el) {
    if (!visible(tira)) return;
    const r = el.getBoundingClientRect(), rt = tira.getBoundingClientRect();
    tira.scrollBy({ left: (r.left + r.width / 2) - (rt.left + rt.width / 2), behavior: reducido ? 'auto' : 'smooth' });
  }

  const puedeCorrer = () => activa() && !document.hidden && !encima && !dentro && !reproduciendo && !visor.abierto && !reducido && visible(raiz) && visibles.length > 1;
  function programar() {
    clearTimeout(temporizador);
    reloj.classList.remove('corre');
    if (!puedeCorrer()) return;
    void reloj.offsetWidth;
    reloj.style.setProperty('--dur', `${DUR}ms`);
    reloj.classList.add('corre');
    temporizador = setTimeout(() => poner(actual + 1), DUR);
  }

  function reproducir() {
    const it = visibles[actual];
    if (!it || !it.video) return;
    video.hidden = false;
    play.hidden = true;
    raiz.classList.add('reproduce');
    reproduciendo = true;
    const p = video.play();
    if (p && p.catch) p.catch(() => {});
    alReproducir();
    programar();
  }
  function pararVideo() {
    if (!video.hidden) { video.pause(); video.hidden = true; }
    raiz.classList.remove('reproduce');
    reproduciendo = false;
  }
  video.addEventListener('ended', () => {
    pararVideo();
    play.hidden = false;
    programar();
  });

  function abrirVisor() {
    const fotos = visibles.filter((x) => !x.video);
    const it = visibles[actual];
    const k = Math.max(0, fotos.indexOf(it));
    visor.abrir(fotos.map((x) => ({ src: x.grande, titulo: x.titulo, texto: x.texto })), k, (i) => {
      const x = fotos[i];
      x.el.classList.add('visto');
      if (anota && x.clave) anotar(anota, x.clave);
      const n = visibles.indexOf(x);
      if (n >= 0 && n !== actual) poner(n, false);
    });
  }
  function accion() {
    if (visibles[actual] && visibles[actual].video) reproducir(); else abrirVisor();
  }

  filtros.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    elegirFiltro(b.dataset.cat);
    suena.toque();
  });
  function elegirFiltro(cat) {
    media.dataset.cat = cat;
    for (const b of filtros.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.cat === cat ? 'true' : 'false');
    visibles = cat === 'todo' ? items : items.filter((x) => x.cat === cat);
    for (const x of items) x.el.hidden = !visibles.includes(x);
    tira.scrollLeft = 0;
    poner(0);
  }
  tira.addEventListener('click', (e) => {
    const a = e.target.closest('.tira-item');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const n = visibles.findIndex((x) => x.el === a);
    if (n < 0) return;
    if (n === actual) accion(); else { poner(n); suena.tic(); }
  });
  raiz.querySelector('.flecha.ant').addEventListener('click', () => { poner(actual - 1); suena.tic(); });
  raiz.querySelector('.flecha.sig').addEventListener('click', () => { poner(actual + 1); suena.tic(); });
  raiz.querySelector('.escena-grande').addEventListener('click', abrirVisor);
  play.addEventListener('click', reproducir);
  img.addEventListener('click', accion);
  raiz.addEventListener('keydown', (e) => {
    if (e.target === video) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); poner(actual - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); poner(actual + 1); }
    else if (e.key === 'Enter' && e.target === raiz) { e.preventDefault(); accion(); }
  });
  deslizable(raiz.querySelector('.escena-marco'), (n) => poner(actual + n));
  raiz.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { encima = true; programar(); } });
  raiz.addEventListener('pointerleave', () => { encima = false; programar(); });
  raiz.addEventListener('focusin', () => { dentro = true; programar(); });
  raiz.addEventListener('focusout', () => { setTimeout(() => { dentro = raiz.contains(document.activeElement); programar(); }); });
  document.addEventListener('visibilitychange', programar);
  document.addEventListener('visor-cerrado', programar);

  poner(inicio, false);
  return {
    mover: (n) => poner(actual + n),
    accion,
    // (Al cambiar de pantalla, el vídeo se para)
    refrescar() {
      if (reproduciendo && !(activa() && visible(raiz))) { pararVideo(); play.hidden = false; }
      programar();
    },
    irAlVideo() {
      elegirFiltro('todo');
      poner(0, false);
      reproducir();
    },
  };
}

// ---------------------------------------------------------------------
//  Los móviles en abanico (Modo Avión y Viajes, que además tiene el
//  ordenador, y ChatMule)
// ---------------------------------------------------------------------
export function iniciarMoviles({ cont, visor, activa, anota = '', inicio = 0 }) {
  const media = cont.closest('.juego-media');
  const pie = media.querySelector('.moviles-pie');
  const textoPie = pie.querySelector('.moviles-texto');
  const portatil = media.querySelector('.portatil');
  const items = [...cont.querySelectorAll('.movil')];
  const ESPERA = 4200, CALMA = 12000;
  const apuntar = (el) => { if (anota) anotar(anota, el.dataset.clave); };
  let actual = inicio, arrastre = null, sinClick = false, temporizador = 0, tocado = 0, encima = false;
  cont.dataset.teclas = '';

  function colocar(desplaza = 0) {
    items.forEach((el, i) => {
      const d = i - actual + desplaza;
      const ad = Math.abs(d);
      el.style.setProperty('--d', d.toFixed(3));
      el.style.setProperty('--ad', Math.min(ad, 4).toFixed(3));
      el.classList.toggle('lejos', ad > 3.3);
      el.classList.toggle('centro', i === actual && !desplaza);
      el.tabIndex = i === actual ? 0 : -1;
    });
  }
  function ir(n, { usuario = true, vuelta = true } = {}) {
    const total = items.length;
    actual = vuelta ? (n + total) % total : Math.max(0, Math.min(total - 1, n));
    colocar();
    const el = items[actual];
    textoPie.textContent = el.dataset.titulo;
    apuntar(el);
    if (usuario) { tocado = Date.now(); suena.tic(); }
    programar();
  }
  const puedeCorrer = () => activa() && !document.hidden && !encima && !visor.abierto && !reducido && visible(cont) && Date.now() - tocado > CALMA;
  function programar() {
    clearTimeout(temporizador);
    if (puedeCorrer()) temporizador = setTimeout(() => ir(actual + 1, { usuario: false }), ESPERA);
    else if (activa() && !reducido) temporizador = setTimeout(programar, 2500);
  }
  function abrirVisor() {
    visor.abrir(items.map((el) => ({ src: el.href, titulo: el.dataset.titulo })), actual, (i) => {
      if (i !== actual) { actual = i; colocar(); textoPie.textContent = items[i].dataset.titulo; apuntar(items[i]); }
    });
  }

  // Arrastrar con el ratón o el dedo
  cont.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    arrastre = { x: e.clientX, y: e.clientY, id: e.pointerId, dx: 0, movido: false, paso: Math.max(80, (items[actual].offsetWidth || 200) * 0.56) };
  });
  cont.addEventListener('pointermove', (e) => {
    if (!arrastre || e.pointerId !== arrastre.id) return;
    const dx = e.clientX - arrastre.x;
    if (!arrastre.movido && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - arrastre.y)) {
      arrastre.movido = true;
      cont.classList.add('arrastra');
      try { cont.setPointerCapture(e.pointerId); } catch (err) { /* (ya suelto) */ }
    }
    if (arrastre.movido) { arrastre.dx = dx; colocar(dx / arrastre.paso); }
  });
  const soltar = () => {
    if (!arrastre) return;
    const a = arrastre;
    arrastre = null;
    cont.classList.remove('arrastra');
    if (a.movido) {
      sinClick = true;
      setTimeout(() => { sinClick = false; }, 60);
      ir(Math.round(actual - a.dx / a.paso), { vuelta: false });
    }
  };
  cont.addEventListener('pointerup', soltar);
  cont.addEventListener('pointercancel', soltar);
  cont.addEventListener('click', (e) => {
    const a = e.target.closest('.movil');
    e.preventDefault();
    if (!a || sinClick) return;
    const i = items.indexOf(a);
    if (i === actual) abrirVisor(); else ir(i);
  });
  let ultimaRueda = 0;
  cont.addEventListener('wheel', (e) => {
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(d) < 3) return;
    e.preventDefault();
    e.stopPropagation();
    const ahora = performance.now();
    if (ahora - ultimaRueda < 240) return;
    ultimaRueda = ahora;
    ir(actual + Math.sign(d));
  }, { passive: false });
  cont.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); ir(actual - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); ir(actual + 1); }
    else if (e.key === 'Home') { e.preventDefault(); ir(0); }
    else if (e.key === 'End') { e.preventDefault(); ir(items.length - 1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrirVisor(); }
  });
  pie.querySelector('.ant').addEventListener('click', () => ir(actual - 1));
  pie.querySelector('.sig').addEventListener('click', () => ir(actual + 1));
  media.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') encima = true; });
  media.addEventListener('pointerleave', () => { encima = false; });
  document.addEventListener('visibilitychange', programar);
  document.addEventListener('visor-cerrado', programar);

  // El móvil o el ordenador
  const aparatos = media.querySelector('.aparatos');
  if (aparatos) aparatos.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    media.dataset.aparato = b.dataset.aparato;
    for (const x of aparatos.querySelectorAll('button')) x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
    suena.toque();
    programar();
  });
  if (portatil) portatil.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    visor.abrir([{ src: portatil.href, titulo: portatil.dataset.titulo, texto: portatil.dataset.texto }], 0);
  });

  colocar();
  textoPie.textContent = items[actual].dataset.titulo;
  return {
    mover: (n) => ir(actual + n),
    accion: abrirVisor,
    refrescar: programar,
  };
}
