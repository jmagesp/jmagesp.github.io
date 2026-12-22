// La ruleta de los 134 juegos de Modo Avión y Viajes: gira, cae en uno (casi
// siempre en uno que aún no has descubierto) y lo marca en su sección. Lo
// descubierto se guarda en este aparato; descubrirlos todos tiene premio.

import { suena } from './sonido.js?v=20261222d';
import { conseguir } from './logros.js?v=20261222d';

const CLAVE = 'ruleta-vistos';
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

export function iniciarRuleta({ secciones, T }) {
  const raiz = document.getElementById('ruleta');
  const nombre = raiz.querySelector('[data-nombre]');
  const seccion = raiz.querySelector('[data-seccion]');
  const nuevo = raiz.querySelector('[data-nuevo]');
  const boton = raiz.querySelector('[data-girar]');
  const cuenta = raiz.querySelector('[data-cuenta]');
  const barra = raiz.querySelector('[data-barra]');
  const tiraSecciones = document.querySelector('.secciones');
  const botones = [...tiraSecciones.querySelectorAll('button')];
  const listas = [...document.querySelectorAll('.juegos-sec')];
  tiraSecciones.dataset.teclas = '';

  const todos = [];
  secciones.forEach((s, si) => s.j.forEach((n, ji) => todos.push({ si, ji, n, clave: `${si}.${ji}` })));
  const claves = new Set(todos.map((x) => x.clave));
  const vistos = new Set();
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE) || '[]');
    if (Array.isArray(v)) for (const k of v) if (claves.has(k)) vistos.add(k);
  } catch (e) { /* sin almacenamiento */ }
  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify([...vistos])); } catch (e) { /* sin almacenamiento */ } };

  function marcar() {
    listas.forEach((ul, si) => [...ul.children].forEach((li, ji) => li.classList.toggle('visto', vistos.has(`${si}.${ji}`))));
    const n = vistos.size, t = todos.length;
    cuenta.textContent = n >= t ? T.ruTodos : T.ruCuenta.replace('{n}', n).replace('{t}', t);
    barra.style.setProperty('--p', `${(n / t) * 100}%`);
  }
  function verSeccion(si) {
    botones.forEach((b, i) => b.setAttribute('aria-pressed', i === si ? 'true' : 'false'));
    listas.forEach((ul, i) => ul.classList.toggle('visible', i === si));
    const b = botones[si];
    const rb = b.getBoundingClientRect(), rt = tiraSecciones.getBoundingClientRect();
    if (rt.width) tiraSecciones.scrollBy({ left: (rb.left + rb.width / 2) - (rt.left + rt.width / 2), behavior: reducido ? 'auto' : 'smooth' });
  }
  botones.forEach((b, i) => b.addEventListener('click', () => { verSeccion(i); suena.toque(); }));
  tiraSecciones.addEventListener('keydown', (e) => {
    const i = botones.indexOf(document.activeElement);
    if (i < 0 || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault();
    const j = (i + (e.key === 'ArrowRight' ? 1 : -1) + botones.length) % botones.length;
    botones[j].focus();
    verSeccion(j);
  });

  function ponerNombre(x, cae = true) {
    nombre.textContent = x.n;
    seccion.textContent = secciones[x.si].n;
    raiz.style.setProperty('--c', secciones[x.si].c);
    if (cae && !reducido) {
      nombre.classList.remove('cae');
      void nombre.offsetWidth;
      nombre.classList.add('cae');
    }
  }
  function elegir() {
    const quedan = todos.filter((x) => !vistos.has(x.clave));
    const de = quedan.length && Math.random() < 0.85 ? quedan : todos;
    return de[(Math.random() * de.length) | 0];
  }

  let girando = false;
  async function girar() {
    if (girando) return;
    girando = true;
    boton.disabled = true;
    raiz.classList.add('girando');
    nuevo.hidden = true;
    const meta = elegir();
    const pasos = reducido ? 1 : 16;
    for (let k = 0; k < pasos; k++) {
      ponerNombre(k === pasos - 1 ? meta : todos[(Math.random() * todos.length) | 0]);
      suena.tic();
      if (k < pasos - 1) await espera(40 + Math.pow(k / pasos, 2.2) * 270);
    }
    raiz.classList.remove('girando');
    boton.disabled = false;
    girando = false;
    const esNuevo = !vistos.has(meta.clave);
    vistos.add(meta.clave);
    guardar();
    marcar();
    nuevo.hidden = !esNuevo;
    suena.premio();
    verSeccion(meta.si);
    const li = listas[meta.si].children[meta.ji];
    if (li) {
      li.classList.remove('brilla');
      void li.offsetWidth;
      li.classList.add('brilla');
      li.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reducido ? 'auto' : 'smooth' });
    }
    conseguir('suerte');
    if (vistos.size >= 25) conseguir('explorador');
    if (vistos.size >= todos.length) conseguir('coleccionista');
  }
  boton.addEventListener('click', girar);
  document.addEventListener('logros-borrados', () => { vistos.clear(); guardar(); marcar(); });

  verSeccion(0);
  marcar();
  return { girar };
}
