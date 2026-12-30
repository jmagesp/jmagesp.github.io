// jmagesp. Una sola pantalla y cinco secciones. El 3D (mundo.js) se carga después y es un añadido:
// si el navegador no puede con él, se quedan las fotos y todo lo demás funciona igual.
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const raiz = document.documentElement, cuerpo = document.body, lengua = raiz.lang;
raiz.classList.add("con-js");
const quieto = matchMedia("(prefers-reduced-motion: reduce)"), ancho = matchMedia("(min-width: 560px) and (min-aspect-ratio: 1/1)");

// Destaca la tienda del aparato con el que se entra, sin quitar la otra
const ua = navigator.userAgent, so = navigator.userAgentData?.platform || "";
raiz.dataset.aparato = /android/i.test(so || ua) ? "android" : /windows/i.test(so || ua) ? "windows" : /linux/i.test(so || ua) ? "linux" : "otro";

/* ---------- Rutas: cada parada y cada pestaña tiene su dirección, y «atrás» funciona ---------- */
const PARADAS = ["inicio", "eaglebolt", "modo-avion", "chatmule", "ayuda"];
const VIEJAS = { apps: "chatmule", app: "chatmule", preguntas: "ayuda", mas: "ayuda", "mas/preguntas": "ayuda", "mas/enlaces": "ayuda/enlaces", "sobre-mi": "ayuda", yo: "ayuda", enlaces: "ayuda/enlaces", contacto: "ayuda/enlaces", juegos: "inicio", elige: "inicio" };
const escenas = Object.fromEntries($$(".escena").map((x) => [x.id, x]));
const partes = (hash) => {
  let h = hash.replace(/^#/, ""); h = VIEJAS[h] || h;
  const [id, sub] = h.split("/"), e = escenas[id] ? id : "inicio", tabs = $$("[role=tab]", escenas[e]);
  const tab = tabs.find((x) => x.hash === `#${e}${sub ? "/" + sub : ""}`) || tabs[0];
  return { e, tab, hash: tab ? tab.hash : `#${e}` };
};
const titulo = document.title;
let aqui = null, mundo = null, parado = false;
const base = new URL("../img/mundos/", document.currentScript.src).href, chico = !ancho.matches || innerWidth < 900;

function ve(hash, { modo = "", foco = true } = {}) {
  const a = partes(hash), nueva = a.e !== aqui?.e;
  if (modo === "pon" && a.hash !== location.hash) history[nueva ? "pushState" : "replaceState"](null, "", a.hash);
  if (!nueva && a.tab === aqui.tab) return;
  cierraVideos();
  const s = escenas[a.e], panel = a.tab?.dataset.panel;
  aqui = { ...a, s, panel };
  cuerpo.dataset.escena = a.e;
  for (const k in escenas) escenas[k].classList.toggle("activa", k === a.e);
  if (panel) {
    s.dataset.ve = panel;
    $$("[role=tab]", s).forEach((x) => { const si = x === a.tab; x.setAttribute("aria-selected", si); x.tabIndex = si ? 0 : -1; });
    $$(".panel", s).forEach((x) => x.classList.toggle("activo", x.dataset.panel === panel));
    $$("[data-de]", s).forEach((x) => x.classList.toggle("activo", x.dataset.de.split(" ").includes(panel)));
  }
  $$(".menu a").forEach((x) => (x.hash === `#${a.e}` ? x.setAttribute("aria-current", "page") : x.removeAttribute("aria-current")));
  $$(".idioma a").forEach((x) => { x.hash = a.e === "inicio" ? "" : a.hash; });
  document.title = a.e === "inicio" ? titulo : `${a.tab && a.tab !== $("[role=tab]", s) ? a.tab.textContent + " | " : ""}${s.getAttribute("aria-label") || $("h2", s).textContent} | jmagesp`;
  if (foco && nueva) ((panel ? $(".panel.activo h2", s) : $("h1", s)) || $("main")).focus({ preventScroll: true });
  coloca();
}
document.addEventListener("click", (ev) => {
  const x = ev.target.closest('a[href^="#"]');
  if (!x || ev.ctrlKey || ev.metaKey || ev.shiftKey || x.classList.contains("saltar")) return;
  ev.preventDefault();
  ve(x.hash, { modo: "pon", foco: x.getAttribute("role") !== "tab" });
});
addEventListener("popstate", () => ve(location.hash));
const pasa = (p) => { const i = Math.max(0, PARADAS.indexOf(aqui.e)) + p; if (PARADAS[i]) ve("#" + PARADAS[i], { modo: "pon" }); };
const pasaTab = (p, foco) => {
  const t = $$("[role=tab]", aqui.s), i = t.indexOf(aqui.tab) + p;
  if (t[i]) { ve(t[i].hash, { modo: "pon" }); if (foco) t[i].focus(); } else if (!foco) pasa(p);
};

/* ---------- Pestañas accesibles ---------- */
for (const l of $$("[role=tablist]")) {
  const s = l.closest(".escena"); s.classList.add("montada");
  $$("[role=tab]", l).forEach((x) => {
    const p = $(`.panel[data-panel=${x.dataset.panel}]`, s);
    x.id = `t-${s.id}-${x.dataset.panel}`; p.id = `p-${s.id}-${x.dataset.panel}`;
    x.setAttribute("aria-controls", p.id); p.setAttribute("role", "tabpanel"); p.setAttribute("aria-labelledby", x.id);
  });
  l.addEventListener("keydown", (ev) => {
    const t = $$("[role=tab]", l), i = t.indexOf(document.activeElement);
    const j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: t.length - 1 }[ev.key];
    if (j === undefined || !t[j]) return;
    ev.preventDefault(); ev.stopPropagation(); ve(t[j].hash, { modo: "pon" }); t[j].focus();
  });
}

/* ---------- Jefes, aviones, cartas, secciones, usos y preguntas: todos son botones de radio ---------- */
const elegido = (n) => $(`input[name=${n}]:checked`), quien = (n) => $$(`input[name=${n}]`);
const CUAL = { "r-jefes": "jefe", "r-aviones": "avion", abanico: "carta", indice: "pregunta" };
const reanima = (x) => { x.classList.remove("cambia"); void x.offsetWidth; x.classList.add("cambia"); };
const EFECTO = {
  jefe(r) { ficha(r, "jefes"); foto(".fija.jefe", r.value); },
  avion(r) { ficha(r, "aviones"); foto(".fija.avion", r.value); },
  carta(r) {
    const c = quien("carta"), n = c.indexOf(r), m = Math.floor(c.length / 2);
    c.forEach((x, i) => { const d = ((i - n + m + c.length * 2) % c.length) - m; x.parentElement.style.setProperty("--d", d); x.parentElement.style.setProperty("--a", Math.abs(d)); });
    $("[data-dato=carta]").textContent = r.dataset.n; $("[data-dato=seccion]").textContent = r.dataset.s; reanima($("[data-dato=carta]"));
  },
  seccion(r) { $$(".lista").forEach((x, i) => x.classList.toggle("activa", i === +r.value)); },
  pregunta(r) { $$(".respuesta").forEach((x, i) => x.classList.toggle("activa", i === +r.value)); },
};
function ficha(r, panel) {
  const f = $(`#eaglebolt .panel[data-panel=${panel}] .ficha`);
  $$("[data-dato]", f).forEach((x) => { x.textContent = r.dataset[x.dataset.dato]; });
  reanima($(".t", f));
}
function foto(cual, n) { const x = $(cual); x.src = x.getAttribute("src").replace(/[^/]+$/, `${n}.webp`); }
const cuenta = (n) => {
  const m = $$(".mando").find((x) => CUAL[x.dataset.lista] === n);
  if (m) $(".cuenta", m).textContent = quien(n).indexOf(elegido(n)) + 1;
};
document.addEventListener("change", (ev) => {
  const r = ev.target; if (r.type !== "radio") return;
  EFECTO[r.name]?.(r); cuenta(r.name); coloca();
});
const salta = (n, p) => {
  const l = quien(n), x = l[(l.indexOf(elegido(n)) + p + l.length) % l.length];
  x.checked = true; x.dispatchEvent(new Event("change", { bubbles: true }));
};
for (const m of $$(".mando")) m.addEventListener("click", (ev) => { const b = ev.target.closest("button"); if (b) salta(CUAL[m.dataset.lista], +b.dataset.paso); });
for (const n of ["jefe", "avion", "carta", "seccion", "pregunta"]) { const r = elegido(n); if (r) { EFECTO[n](r); cuenta(n); } }
$$(".cambia").forEach((x) => x.classList.remove("cambia"));

/* ---------- Visores: el vídeo no se pide hasta que alguien lo pulsa ---------- */
const visores = $$(".visor").map((visor) => {
  const s = visor.closest(".escena"), pantalla = $(".pantalla", visor), ver = $(".ver", visor), pie = $(".pie", visor), f = $("img", pantalla), cartel = [f.src, f.srcset, f.alt], tiras = $$(".tiras button", s);
  const quita = () => { const v = $("video", pantalla); if (v) { v.pause(); v.removeAttribute("src"); v.remove(); f.hidden = false; marcha(); } };
  const pon = (b) => {
    tiras.forEach((x) => x.setAttribute("aria-pressed", x === b)); quita();
    const d = b.dataset.foto; f.srcset = d ? `${d}720.webp 720w, ${d}1440.webp 1440w` : cartel[1]; f.src = d ? `${d}1440.webp` : cartel[0];
    f.alt = b.dataset.pie || cartel[2]; pie.textContent = b.dataset.pie; ver.hidden = !!d;
  };
  ver.addEventListener("click", (ev) => {
    ev.preventDefault();
    const v = document.createElement("video");
    Object.assign(v, { src: visor.dataset.video, controls: true, autoplay: true, playsInline: true });
    v.setAttribute("aria-label", $("b", ver).textContent);
    f.hidden = ver.hidden = true; pantalla.append(v); v.focus(); v.play().catch(() => {}); marcha();
  });
  tiras.forEach((b) => b.addEventListener("click", () => pon(b)));
  return { s, cierra() { if ($("video", pantalla)) pon(tiras[0]); }, abierto: () => !!$("video", pantalla), mueve(p) { const i = tiras.findIndex((x) => x.getAttribute("aria-pressed") === "true"); pon(tiras[(i + p + tiras.length) % tiras.length]); } };
});
function cierraVideos() { visores.forEach((v) => v.cierra()); }

/* ---------- Teclado: flechas para lo que se ve, AvPág y RePág para las secciones, Esc cierra el vídeo ---------- */
const avanza = (p) => {
  const v = visores.find((x) => x.s === aqui.s && $(".visor.activo", x.s)), m = $(".mando.activo", aqui.s);
  if (v) v.mueve(p); else if (m) salta(CUAL[m.dataset.lista], p); else if (aqui.panel) pasaTab(p); else pasa(p);
};
addEventListener("keydown", (ev) => {
  if (ev.altKey || ev.ctrlKey || ev.metaKey || ev.defaultPrevented) return;
  const x = document.activeElement, suyo = x?.matches("input, video, [role=tab]");
  if (ev.key === "PageDown" || ev.key === "PageUp") { ev.preventDefault(); pasa(ev.key === "PageDown" ? 1 : -1); }
  else if (!suyo && (ev.key === "ArrowRight" || ev.key === "ArrowLeft")) { ev.preventDefault(); avanza(ev.key === "ArrowRight" ? 1 : -1); }
  else if (ev.key === "Escape") { cierraVideos(); }
});

/* ---------- La rueda no desplaza nada: pasa de sección ---------- */
let rueda = 0, ruedaT = 0, descansa = 0;
addEventListener("wheel", (ev) => {
  if (ev.ctrlKey || ev.target.closest("video, input")) return;
  const t = performance.now(); if (t < descansa) return;
  if (t - ruedaT > 260) rueda = 0; ruedaT = t; rueda += ev.deltaY * (ev.deltaMode ? 30 : 1);
  if (Math.abs(rueda) > 70) { descansa = t + 1000; const p = Math.sign(rueda); rueda = 0; pasa(p); }
}, { passive: true });

/* ---------- Puntero: pilota en la portada, gira los modelos y pasa con el dedo ---------- */
const GIRA = { "eaglebolt/jefes": "jefe", "eaglebolt/aviones": "avion", "eaglebolt/juego": "caza", "chatmule/app": "movil", "chatmule/usos": "movil" };
const queGira = () => (mundo ? GIRA[`${aqui.e}/${aqui.panel}`] : null);
let toque = null;
const control = "a, button, input, label, video, select";
addEventListener("pointermove", (ev) => {
  if (toque?.id === ev.pointerId) {
    const dx = ev.clientX - toque.ux, dt = Math.max(1, ev.timeStamp - toque.ut); toque.v = toque.v * .6 + (dx / dt) * .4;
    if (toque.gira) mundo.gira(toque.gira, dx, toque.v);
    toque.ux = ev.clientX; toque.ut = ev.timeStamp;
  }
  if (aqui.e === "inicio" && !toque && !ev.target.closest?.(".vista")) mundo?.sale(); // en la portada solo se pilota sobre la escena
  else if (ev.pointerType === "mouse" || toque) mundo?.puntero(ev.clientX, ev.clientY, true);
}, { passive: true });
addEventListener("pointerdown", (ev) => {
  if (ev.button) return;
  const enMando = ev.target.closest(control), enVista = ev.target.closest(".vista"), carta = ev.target.closest(".abanico");
  if ((enMando && !carta) || !ev.target.closest("main")) return;
  toque = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, t: ev.timeStamp, ux: ev.clientX, ut: ev.timeStamp, v: 0, raton: ev.pointerType === "mouse", carta, gira: enVista && !carta && queGira() };
  if (aqui.e === "inicio" && enVista) { mundo?.puntero(ev.clientX, ev.clientY, true); mundo?.dispara(true); $("#inicio .pista").classList.add("fuera"); }
  if (toque.gira) mundo.coge(toque.gira);
}, { passive: true });
const suelta = (ev) => {
  if (toque?.id !== ev.pointerId) return;
  const { x, y, v, raton, carta, gira } = toque, dx = ev.clientX - x, dy = ev.clientY - y; toque = null;
  if (aqui.e === "inicio") { mundo?.dispara(false); if (!raton) mundo?.sale(); return; }
  if (gira) { mundo.suelta(); return; }
  // pasar con el dedo: hace falta recorrido y dirección clara; un gesto rápido necesita menos
  const largo = Math.abs(dx) > (Math.abs(v) > .45 ? 28 : 56) && Math.abs(dx) > Math.abs(dy) * 1.4;
  if (ev.type === "pointerup" && largo && (carta || (!raton && x > 24 && x < innerWidth - 24))) avanza(dx < 0 ? 1 : -1);
};
addEventListener("pointerup", suelta); addEventListener("pointercancel", suelta);
raiz.addEventListener("pointerleave", () => mundo?.sale());

/* ---------- El mundo en 3D ---------- */
const caja = (x) => { const r = x.getBoundingClientRect(); return { x: r.left, y: r.top, w: Math.max(1, r.width), h: Math.max(1, r.height) }; };
const MODELOS = {
  inicio: ["a_heroe", "dragon_escamas", "dragon_anillo", "misil", "j_dragon"],
  "eaglebolt/juego": ["a_heroe", "j_fortaleza"],
  "modo-avion/wifi": ["p_portatil", "p_movil"], "chatmule/app": ["p_movil"], "chatmule/mensaje": ["p_portatil", "p_movil", "p_servidor", "p_candado", "p_burbuja"],
};
// El paisaje de cada pantalla: cada jefe, en su mundo; y cada avión, en uno distinto
const MUNDOS = { avioneta: "cosechadora", biplano: "zepelin", ala_delta: "colmena", ala_volante: "ala", ataque: "canonero", autogiro: "titan", bimotor: "galeon", bombardero: "acorazado", caza: "volcan", caza_helice: "hidro", cohete: "satelite", convertiplano: "mantarraya", espia: "fortaleza", furtivo: "crucero", helicoptero: "libelula", invertida: "tuneladora", nave: "nodriza", platillo: "portada", prototipo: "dragon" };
const paisaje = (a) => (a.e !== "eaglebolt" ? "portada" : a.panel === "jefes" ? elegido("jefe").value : a.panel === "aviones" ? MUNDOS[elegido("avion").value] : "volcan");
const modelosDe = (a) => [...(MODELOS[a.panel ? `${a.e}/${a.panel}` : a.e] || []), ...(a.panel === "jefes" ? ["j_" + elegido("jefe").value, "a_heroe", "p_alpaca"] : a.panel === "aviones" ? ["a_" + elegido("avion").value] : [])];
function coloca() {
  if (!aqui) return;
  if (!mundo) { if (aqui.e === "eaglebolt") cuerpo.style.setProperty("--mundo", `url(${base}${paisaje(aqui)}${chico ? "-m" : ""}.webp)`); return; } // sin 3D, el paisaje va de fondo
  if (aqui.e === "ayuda") { clearTimeout(duerme); duerme = setTimeout(() => mundo.para(), 600); return; }
  const v = caja($(".vista", aqui.s)), p = aqui.panel, o = { zona: v, panel: p, vel: 1.5 };
  if (aqui.e === "inicio") { o.cielo = paisaje(aqui); if (!ancho.matches) { const h = Math.max(v.h, 210); o.zona = { ...v, y: v.y + v.h - h, h }; } }
  if (aqui.e === "eaglebolt") Object.assign(o, { jefe: p === "jefes" ? elegido("jefe").value : "fortaleza", avion: elegido("avion").value, vel: p === "aviones" ? 4 : 2.4, cielo: paisaje(aqui) });
  if (aqui.e === "modo-avion") {
    const g = caja($(".ventana", aqui.s)), m = g.w * .085; o.hueco = { x: g.x + m, y: g.y + m, w: g.w - 2 * m, h: g.h - 2 * m, rad: (g.w - 2 * m) * .45, marco: m, tela: p === "juego" ? 0 : 1 };
    o.zona2 = { x: v.x + v.w * .05, y: v.y + v.h * .06, w: v.w * .9, h: v.h * .88 }; o.vel = 3;
  }
  if (aqui.e === "chatmule") {
    Object.assign(o, { hueco: { ...v, rad: 0, chat: 1 }, panel: p === "video" ? "capturas" : p === "mensaje" ? p : "app", pantalla: p === "usos" ? elegido("uso").value : p === "mensaje" ? "chat" : "chats", servidor: elegido("via").value === "1" });
  }
  $$(".vista").forEach((x) => x.classList.toggle("gira", !!queGira() && aqui.s.contains(x)));
  mundo.carga(...modelosDe(aqui)); mundo.escena(aqui.e, o); marcha();
}
// En marcha solo si se ve algo en 3D; con la pausa puesta, lo justo para cambiar de escena, y con un
// vídeo abierto, lo justo para pintar el fondo (si no ha dado tiempo o se gira el móvil, saldría negro)
let duerme = 0;
function marcha() {
  if (!mundo) return;
  const video = visores.some((v) => v.abierto());
  clearTimeout(duerme); mundo.arranca(); if (video || parado) duerme = setTimeout(() => mundo.para(), video ? 600 : 1800);
}
const pausa = $(".pausa");
pausa.addEventListener("click", () => {
  parado = !parado; pausa.setAttribute("aria-pressed", parado); pausa.title = parado ? pausa.dataset.sigue : pausa.dataset.para; pausa.setAttribute("aria-label", pausa.title);
  $("use", pausa).setAttribute("href", parado ? "#i-play" : "#i-pausa"); if (parado) { clearTimeout(duerme); mundo.para(); } else marcha();
});
let pide = 0;
const recoloca = () => { pide ||= requestAnimationFrame(() => { pide = 0; mundo?.mide(); coloca(); }); };
addEventListener("resize", recoloca); ancho.addEventListener("change", recoloca); document.fonts?.ready.then(recoloca);

async function enciende() {
  if (navigator.connection?.saveData) return; // con el ahorro de datos puesto se quedan las fotos
  try {
    const { crea } = await import("./mundo.js");
    mundo = await crea($("#mundo"), { quieto: quieto.matches, lengua, movil: chico });
    await mundo.carga(...modelosDe(aqui)); mundo.mide(); coloca();
    requestAnimationFrame(() => requestAnimationFrame(() => { raiz.classList.add("con3d"); pausa.hidden = quieto.matches; }));
    if (!quieto.matches) setTimeout(() => { let p = Promise.resolve(); for (const l of Object.values(MODELOS)) p = p.then(() => mundo.carga(...l)); }, 1500); // lo demás, cuando ya se ve lo primero
  } catch (e) { mundo = null; console.info("Sin 3D:", e.message); }
}
quieto.addEventListener("change", () => location.reload());

ve(location.hash, { foco: false });
if (location.hash && location.hash !== aqui.hash) history.replaceState(null, "", aqui.hash);
const luego = window.requestIdleCallback || ((f) => setTimeout(f, 200));
if (document.readyState === "complete") luego(enciende); else addEventListener("load", () => luego(enciende));
