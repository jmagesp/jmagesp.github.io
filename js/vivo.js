// La clasificación mundial en directo: los diez primeros de cada juego, con
// podio y banderas, y la cinta de la portada con quién va primero.
// Si el servidor no contesta en 6 s (en España, durante el fútbol, se cortan
// direcciones de Cloudflare), sale de la copia de las tablas en GitHub, que
// se hace cada 15 minutos. Lo del servidor se pone siempre como texto.

import { conseguir } from './logros.js?v=20261226f';

const SERVIDOR = {
  ma: 'https://modoavion-clasificacion.testerjuegos1.workers.dev',
  eb: 'https://eaglebolt-clasificacion.testerjuegos1.workers.dev',
};
const COPIA = {
  ma: 'https://raw.githubusercontent.com/jmagesp/jmagesp.github.io/datos/instantanea.json',
  eb: 'https://raw.githubusercontent.com/jmagesp/jmagesp.github.io/datos-eb/instantanea.json',
};
const N = 10;
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;

function pedir(url, ms) {
  const corte = new AbortController();
  const reloj = setTimeout(() => corte.abort(), ms);
  return fetch(url, { cache: 'no-cache', signal: corte.signal })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .finally(() => clearTimeout(reloj));
}

const copias = {};
function copia(juego) {
  const c = copias[juego];
  if (c && Date.now() - c.cuando < 5 * 60e3) return c.promesa;
  const promesa = pedir(COPIA[juego], 10000);
  promesa.catch(() => { delete copias[juego]; });
  copias[juego] = { promesa, cuando: Date.now() };
  return promesa;
}

// Una tabla: { resp, copia: null (en directo) | minutos que tiene la copia }
const memo = new Map();
function tabla(juego, t, periodo) {
  const clave = `${juego}|${t}|${periodo}`;
  const m = memo.get(clave);
  if (m && Date.now() - m.cuando < 50e3) return m.promesa;
  const q = periodo !== 'todo' ? `&periodo=${periodo}` : '';
  const url = juego === 'ma' && t === 'jugadores'
    ? `${SERVIDOR.ma}/v1/jugadores?n=${N}${q}`
    : `${SERVIDOR[juego]}/v1/tabla?t=${encodeURIComponent(t)}&n=${N}${q}`;
  const promesa = pedir(url, 6000)
    .then((resp) => ({ resp, copia: null }))
    .catch(() => copia(juego).then((c) => {
      const r = c && c.datos && c.datos[`${t}|${periodo}`];
      if (!r) throw new Error('sin copia');
      const min = Math.max(1, Math.round((Date.now() - Date.parse(c.generado)) / 60000));
      return { resp: r, copia: Number.isFinite(min) ? min : 15 };
    }));
  promesa.catch(() => memo.delete(clave));
  memo.set(clave, { promesa, cuando: Date.now() });
  return promesa;
}

const crear = (etq, clase, texto) => {
  const e = document.createElement(etq);
  if (clase) e.className = clase;
  if (texto != null) e.textContent = texto;
  return e;
};
const tono = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.codePointAt(0)) >>> 0; return h % 360; };

export function iniciarVivo({ T, lengua, raiz, aviones }) {
  const iIdioma = lengua === 'en' ? 1 : 0;
  const cifra = new Intl.NumberFormat(lengua === 'en' ? 'en-GB' : 'es-ES');
  const panel = document.getElementById('clasificacion');
  const estadoVivo = document.getElementById('vivo-estado');
  const arts = { ma: panel.querySelector('.t-ma'), eb: panel.querySelector('.t-eb') };
  const elegida = { ma: 'vectorrunner', eb: '1' };
  const copiaDe = { ma: null, eb: null };
  const ultimo = { ma: '', eb: '' };
  const turno = { ma: 0, eb: 0 };
  let periodo = 'todo', cargado = false, refresco = 0;

  let paises = null;
  const cargarPaises = () => {
    if (!paises) paises = fetch(`${raiz}clasificacion/datos.json`).then((r) => r.json()).catch(() => null);
    return paises;
  };
  function bandera(P, iso) {
    const p = P && iso && P.paises && P.paises[iso];
    if (!p) return crear('span', 'sin-bandera');
    const e = crear('span', 'bandera');
    const { cols, celda, margen } = P.sprite;
    const x = (p.i % cols) * celda[0] + margen, y = Math.floor(p.i / cols) * celda[1] + margen;
    e.style.backgroundPosition = `calc(-${x}px * var(--k)) calc(-${y}px * var(--k))`;
    const nombre = (p.n && p.n[iIdioma]) || iso;
    e.title = nombre;
    e.setAttribute('role', 'img');
    e.setAttribute('aria-label', nombre);
    return e;
  }
  const nombrePais = (P, iso) => { const p = P && iso && P.paises && P.paises[iso]; return (p && p.n && p.n[iIdioma]) || ''; };

  function marca(unidad, v) {
    if (v == null) return T.sinContar;
    if (unidad === 's') {
      const h = Math.floor(v / 3600), m = Math.floor(v / 60) % 60, s = v % 60;
      return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
    }
    if (unidad === 'm') return `${cifra.format(v)}\u00a0${T.m}`;
    if (unidad === 'g') return T.victorias.replace('{n}', cifra.format(v));
    if (unidad === 'pts') return `${cifra.format(v)}\u00a0${T.pts}`;
    return cifra.format(v);
  }
  function meta(f, juego, P) {
    if (juego === 'eb') {
      const avion = aviones[f.avion] || '';
      const fase = f.fase != null ? T.fase.replace('{n}', f.fase) : '';
      return [avion, fase].filter(Boolean).join(' · ');
    }
    if (f.jugadas != null) return T.partidas.replace('{n}', cifra.format(f.jugadas));
    return nombrePais(P, f.pais);
  }
  const inicial = (nick) => (Array.from(String(nick || '?').trim())[0] || '?').toLocaleUpperCase(lengua);

  function escalon(f, k, resp, juego, P) {
    const e = crear('div', `escalon e${k + 1}${f ? '' : ' libre'}`);
    const av = crear('span', 'avatar');
    if (k === 0) av.innerHTML = '<span class="corona" aria-hidden="true"><svg viewBox="0 0 52 40"><path d="M4 14 15 23 26 4 37 23 48 14 44 36H8Z"/></svg></span>';
    av.append(document.createTextNode(f ? inicial(f.nick) : '?'));
    if (f) {
      av.style.setProperty('--h', tono(String(f.ref || f.nick)));
      av.append(bandera(P, f.pais));
    }
    e.append(av, crear('span', 'nick', f ? f.nick : T.tu), crear('span', 'valor', f ? marca(resp.unidad, f.valor) : '—'),
      crear('span', 'meta', f ? meta(f, juego, P) : ''), crear('span', 'peana', String(k + 1)));
    return e;
  }
  function fila(f, pos, resp, juego, P) {
    const li = crear('li');
    li.style.setProperty('--i', pos - 4);
    const nick = crear('span', 'nick', f.nick);
    const m = meta(f, juego, P);
    if (m) nick.append(crear('small', '', m));
    li.append(crear('span', 'pos', String(pos)), bandera(P, f.pais), nick, crear('span', 'valor', marca(resp.unidad, f.valor)));
    return li;
  }

  function pintarTablon(juego, res, P) {
    const art = arts[juego];
    const podio = art.querySelector('.podio'), ol = art.querySelector('.filas'), aviso = art.querySelector('.tablon-aviso');
    const filas = (res.resp && res.resp.filas) || [];
    podio.replaceChildren();
    ol.replaceChildren();
    if (!filas.length) {
      podio.hidden = true;
      aviso.hidden = false;
      aviso.textContent = T.vacio;
      return;
    }
    podio.hidden = false;
    aviso.hidden = true;
    for (let k = 0; k < 3; k++) podio.append(escalon(filas[k], k, res.resp, juego, P));
    filas.slice(3, N).forEach((f, j) => ol.append(fila(f, j + 4, res.resp, juego, P)));
    // Los puestos libres, hasta el 10: el primero te invita
    for (let pos = Math.max(4, filas.length + 1); pos <= N; pos++) {
      const li = crear('li', 'libre');
      li.style.setProperty('--i', pos - 4);
      li.append(crear('span', 'pos', String(pos)), crear('span', 'sin-bandera'), crear('span', 'nick', pos === filas.length + 1 ? T.tu : ''), crear('span', 'valor', '—'));
      ol.append(li);
    }
    // (La peana crece otra vez)
    if (!reducido) for (const p of podio.querySelectorAll('.peana')) p.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 800, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  function fantasmas(juego) {
    const art = arts[juego];
    art.querySelector('.podio').replaceChildren();
    const ol = art.querySelector('.filas');
    ol.replaceChildren(...Array.from({ length: 5 }, () => crear('li', 'fantasma')));
  }
  function pintarEstado() {
    const m = Math.max(copiaDe.ma || 0, copiaDe.eb || 0);
    estadoVivo.textContent = !m ? '' : m < 90 ? T.copia.replace('{m}', m) : T.copiaH.replace('{h}', Math.round(m / 60));
    estadoVivo.classList.toggle('copia', !!m);
  }
  function enlace(juego) {
    const a = arts[juego].querySelector('.tablon-mas');
    const q = periodo !== 'todo' ? `&periodo=${periodo}` : '';
    a.href = juego === 'ma'
      ? `${a.dataset.base}&v=${elegida.ma === 'jugadores' ? 'jugadores' : 'vr'}${q}`
      : `${a.dataset.base}&d=${elegida.eb}${q}`;
  }
  const nombreTabla = (juego) => (juego === 'eb' ? `puntos-${elegida.eb}` : elegida.ma);

  async function cargar(juego, silencioso = false) {
    const art = arts[juego];
    const t = ++turno[juego];
    enlace(juego);
    if (!silencioso) {
      art.classList.add('cargando');
      art.setAttribute('aria-busy', 'true');
      if (!art.querySelector('.filas li:not(.fantasma)') && !art.querySelector('.escalon')) fantasmas(juego);
    }
    const [P, res] = await Promise.all([cargarPaises(), tabla(juego, nombreTabla(juego), periodo).catch(() => null)]);
    if (t !== turno[juego]) return false;
    art.classList.remove('cargando');
    art.removeAttribute('aria-busy');
    if (!res) {
      if (silencioso) return false;
      art.querySelector('.podio').replaceChildren();
      art.querySelector('.filas').replaceChildren();
      const aviso = art.querySelector('.tablon-aviso');
      aviso.hidden = false;
      aviso.textContent = T.error;
      ultimo[juego] = '';
      return false;
    }
    copiaDe[juego] = res.copia;
    pintarEstado();
    const huella = JSON.stringify(res.resp.filas || []);
    if (silencioso && huella === ultimo[juego]) return true;
    ultimo[juego] = huella;
    pintarTablon(juego, res, P);
    return true;
  }

  // Las pestañas de cada tablón y el periodo
  for (const juego of ['ma', 'eb']) {
    const art = arts[juego];
    art.querySelector('.tablon-pestanas').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || b.getAttribute('aria-pressed') === 'true') return;
      elegida[juego] = b.dataset.tabla;
      for (const x of art.querySelectorAll('.tablon-pestanas button')) x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
      ultimo[juego] = '';
      cargar(juego);
    });
    enlace(juego);
  }
  const periodos = document.getElementById('periodos');
  periodos.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.getAttribute('aria-pressed') === 'true') return;
    periodo = b.dataset.periodo;
    for (const x of periodos.querySelectorAll('button')) x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
    ultimo.ma = ultimo.eb = '';
    cargar('ma');
    cargar('eb');
  });

  return {
    entrar() {
      if (!cargado) {
        cargado = true;
        Promise.all([cargar('ma'), cargar('eb')]).then((r) => {
          if (r.some(Boolean)) conseguir('podio');
          else cargado = false;
        });
      } else {
        cargar('ma', true);
        cargar('eb', true);
      }
      clearInterval(refresco);
      refresco = setInterval(() => {
        if (document.hidden) return;
        cargar('ma', true);
        cargar('eb', true);
      }, 60000);
    },
    salir() { clearInterval(refresco); },

    // La cinta de la portada: quién va primero en cada tabla
    async cinta() {
      const pista = document.getElementById('cinta-pista');
      const consultas = [
        ['ma', 'vectorrunner', T.cintaMa],
        ['eb', 'puntos-1', T.cintaEb.replace('{d}', T.dificultades[1])],
        ['ma', 'jugadores', T.cintaJug],
      ];
      const [P, ...res] = await Promise.all([cargarPaises(), ...consultas.map(([j, t]) => tabla(j, t, 'todo').catch(() => null))]);
      const grupo = crear('span', 'cinta-grupo');
      res.forEach((r, k) => {
        const f = r && r.resp && r.resp.filas && r.resp.filas[0];
        if (!f || f.valor == null) return;
        const s = crear('span', 'cinta-item');
        s.append(crear('b', '', consultas[k][2]), bandera(P, f.pais), document.createTextNode(` ${f.nick} ${T.lider} `), crear('strong', '', marca(r.resp.unidad, f.valor)));
        grupo.append(s);
      });
      if (!grupo.children.length) return;
      if (reducido) { pista.replaceChildren(grupo); return; }
      const otra = grupo.cloneNode(true);
      otra.setAttribute('aria-hidden', 'true');
      pista.replaceChildren(grupo, otra);
      pista.classList.add('corre');
      pista.style.setProperty('--dur', `${Math.max(16, grupo.scrollWidth / 55)}s`);
    },
  };
}
