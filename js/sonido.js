// Los sonidos de la web, sintetizados al momento con Web Audio (como los de
// los juegos: ni un solo archivo de audio). Empiezan apagados; el botón del
// altavoz los enciende y la elección se guarda en este aparato.

const CLAVE = 'jmagesp-sonido';
let ctx = null, salida = null, ruido = null;
let activo = false;
try { activo = localStorage.getItem(CLAVE) === '1'; } catch (e) { /* sin almacenamiento */ }

export const sonidoActivo = () => activo;

export function ponerSonido(si) {
  activo = !!si;
  try { localStorage.setItem(CLAVE, activo ? '1' : '0'); } catch (e) { /* sin almacenamiento */ }
  if (activo) preparar();
}

// El navegador solo deja sonar después de un toque o una tecla.
function preparar() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    salida = ctx.createDynamicsCompressor();
    const vol = ctx.createGain();
    vol.gain.value = 0.22;
    salida.connect(vol).connect(ctx.destination);
    // Un segundo de ruido blanco, para los «fiuuu»
    ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = ruido.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
if (activo) {
  const despertar = () => { preparar(); removeEventListener('pointerdown', despertar); removeEventListener('keydown', despertar); };
  addEventListener('pointerdown', despertar);
  addEventListener('keydown', despertar);
}

function nota(frec, { dur = 0.12, tipo = 'triangle', vol = 0.6, en = 0, hasta = null, ataque = 0.005 } = {}) {
  if (!activo || !preparar()) return;
  const t = ctx.currentTime + en;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(frec, t);
  if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + ataque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(salida);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function soplo({ dur = 0.4, desde = 300, hasta = 2400, vol = 0.35 } = {}) {
  if (!activo || !preparar()) return;
  const t = ctx.currentTime;
  const s = ctx.createBufferSource();
  s.buffer = ruido;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 1.4;
  f.frequency.setValueAtTime(desde, t);
  f.frequency.exponentialRampToValueAtTime(hasta, t + dur * 0.7);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(salida);
  s.start(t);
  s.stop(t + dur + 0.05);
}

export const suena = {
  toque: () => nota(1320, { dur: 0.05, tipo: 'sine', vol: 0.25 }),
  pasa: (dir = 1) => soplo(dir > 0 ? { desde: 260, hasta: 2600 } : { desde: 2600, hasta: 260 }),
  tic: () => nota(1800, { dur: 0.025, tipo: 'square', vol: 0.12 }),
  abre: () => { nota(660, { dur: 0.09 }); nota(990, { dur: 0.12, en: 0.06 }); },
  premio: () => [523.25, 783.99, 1046.5].forEach((f, i) => nota(f, { dur: 0.22, en: i * 0.07, vol: 0.45 })),
  logro: () => {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => nota(f, { dur: 0.32, en: i * 0.085, tipo: 'square', vol: 0.22 }));
    nota(2093, { dur: 0.6, en: 0.45, tipo: 'sine', vol: 0.3 });
  },
};
