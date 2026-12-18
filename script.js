// Juegos de jmagesp · animaciones y detalles de la página
(() => {
  document.documentElement.classList.add("js");
  const menosMovimiento = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- Cabecera con fondo al bajar ----
  const cabecera = document.getElementById("cabecera");
  const alBajar = () => cabecera.classList.toggle("con-fondo", scrollY > 30);
  addEventListener("scroll", alBajar, { passive: true });
  alBajar();

  // ---- Estrellas del cielo de la portada ----
  const estrellas = document.getElementById("estrellas");
  if (estrellas) {
    const trozo = document.createDocumentFragment();
    for (let i = 0; i < 90; i++) {
      const e = document.createElement("i");
      const tam = Math.random() < 0.15 ? 3 : Math.random() < 0.5 ? 2 : 1;
      e.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;width:${tam}px;height:${tam}px;--d:${2 + Math.random() * 4}s;--r:${-Math.random() * 6}s`;
      trozo.appendChild(e);
    }
    estrellas.appendChild(trozo);
  }

  // ---- Aparición al hacer scroll (con un pequeño escalonado por grupo) ----
  const revelables = document.querySelectorAll(".revelar");
  const grupos = new Map();
  revelables.forEach((el) => {
    const padre = el.parentElement;
    const n = grupos.get(padre) || 0;
    grupos.set(padre, n + 1);
    el.style.setProperty("--retraso", `${Math.min(n, 6) * 0.08}s`);
  });
  if ("IntersectionObserver" in window && !menosMovimiento) {
    const obs = new IntersectionObserver((entradas) => {
      entradas.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add("visible"); obs.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revelables.forEach((el) => obs.observe(el));
  } else {
    revelables.forEach((el) => el.classList.add("visible"));
  }

  // ---- Contadores que suben ----
  const contadores = document.querySelectorAll("[data-contar]");
  const contar = (el) => {
    const fin = +el.dataset.contar;
    if (menosMovimiento) { el.textContent = fin; return; }
    const t0 = performance.now(), dur = 1400;
    const paso = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(fin * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  };
  if ("IntersectionObserver" in window) {
    const obsC = new IntersectionObserver((entradas) => {
      entradas.forEach((en) => { if (en.isIntersecting) { contar(en.target); obsC.unobserve(en.target); } });
    }, { threshold: 0.6 });
    contadores.forEach((el) => obsC.observe(el));
  }

  // ---- Cartas de la portada que siguen al ratón ----
  const cartas = document.getElementById("cartas");
  if (cartas && !menosMovimiento && matchMedia("(pointer: fine)").matches) {
    const hero = cartas.closest(".hero");
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      cartas.style.setProperty("--mx", `${x * 26}px`);
      cartas.style.setProperty("--my", `${y * 20}px`);
    });
  }

  // ---- Pestañas de las secciones de Modo Avión ----
  const pestanas = [...document.querySelectorAll('.pestanas [role="tab"]')];
  const elegir = (tab, foco) => {
    pestanas.forEach((t) => {
      const activa = t === tab;
      t.setAttribute("aria-selected", activa);
      t.tabIndex = activa ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !activa;
    });
    if (foco) tab.focus();
  };
  pestanas.forEach((t, i) => {
    t.addEventListener("click", () => elegir(t));
    t.addEventListener("keydown", (e) => {
      const mover = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (mover) { e.preventDefault(); elegir(pestanas[(i + mover + pestanas.length) % pestanas.length], true); }
      if (e.key === "Home") { e.preventDefault(); elegir(pestanas[0], true); }
      if (e.key === "End") { e.preventDefault(); elegir(pestanas[pestanas.length - 1], true); }
    });
  });

  // ---- Vídeo de Eaglebolt ----
  const video = document.getElementById("video-eb");
  const play = document.getElementById("play-eb");
  if (video && play) {
    const marco = video.parentElement;
    play.addEventListener("click", () => {
      video.controls = true;
      video.play();
    });
    video.addEventListener("play", () => marco.classList.add("reproduciendo"));
    video.addEventListener("pause", () => { if (!video.seeking) marco.classList.remove("reproduciendo"); });
  }

  // ---- Idioma: recordar la elección y sugerir la otra versión ----
  const idioma = document.documentElement.lang.startsWith("en") ? "en" : "es";
  const guardar = (valor) => { try { localStorage.setItem("idioma", valor); } catch (e) { /* sin almacenamiento */ } };
  let elegido = null;
  try { elegido = localStorage.getItem("idioma"); } catch (e) { /* sin almacenamiento */ }
  document.querySelectorAll("[data-idioma]").forEach((a) => {
    a.addEventListener("click", () => guardar(a.dataset.idioma));
  });
  const aviso = document.getElementById("aviso-idioma");
  if (aviso) {
    const langs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""])
      .map((l) => String(l).toLowerCase().slice(0, 2));
    const primero = langs.find((l) => l === "es" || l === "en");
    const hispano = ["ca", "gl", "eu"].includes(langs[0]);
    const sugerir = elegido
      ? elegido !== idioma
      : idioma === "es" ? (primero === "en" || (!primero && !hispano)) : primero === "es";
    if (sugerir) {
      setTimeout(() => {
        aviso.hidden = false;
        void aviso.offsetWidth; // fuerza el cálculo para que se vea la transición
        aviso.classList.add("visible");
      }, 1200);
      document.getElementById("aviso-cerrar").addEventListener("click", () => {
        guardar(idioma);
        aviso.classList.remove("visible");
        setTimeout(() => { aviso.hidden = true; }, 400);
      });
    }
  }

  // ---- Visor de capturas ----
  const capturas = idioma === "en" ? [
    ["accion", "Desert: waves of planes and tanks"],
    ["cabina", "The cinematic intro, from the fighter's cockpit"],
    ["dragon", "The mecha dragon, in the cherry blossom valley"],
    ["galeon", "The pirate galleon fires broadsides from the sea"],
    ["laser", "The mothership and its laser, over the volcano"],
    ["islas", "The gunship seaplane, among floating islands"],
    ["enfurecido", "It's enraged! The hive drone in the red canyon"],
    ["hangar", "The hangar: 13 planes with three upgrades each"],
    ["vinilos", "25 animated liveries, no random draws"],
    ["dos_jugadores", "Two players at once"],
  ] : [
    ["accion", "Desierto: oleadas de aviones y tanques"],
    ["cabina", "La intro de cine, desde la cabina del caza"],
    ["dragon", "El dragón mecánico, en el valle de cerezos"],
    ["galeon", "El galeón pirata dispara andanadas desde el mar"],
    ["laser", "La nave nodriza y su láser, en el volcán"],
    ["islas", "El hidroavión artillado, entre islas flotantes"],
    ["enfurecido", "¡Se enfurece! El dron colmena en el cañón rojo"],
    ["hangar", "El hangar: 13 aviones con tres mejoras cada uno"],
    ["vinilos", "25 vinilos animados, sin sorteos"],
    ["dos_jugadores", "Dos jugadores a la vez"],
  ];
  const visor = document.getElementById("visor");
  const vImg = document.getElementById("visor-img");
  const vPie = document.getElementById("visor-pie");
  const base = visor.dataset.base || "img/";
  let actual = 0;
  const mostrar = (i) => {
    actual = (i + capturas.length) % capturas.length;
    const [nombre, texto] = capturas[actual];
    vImg.src = `${base}eb-${nombre}-1600.webp`;
    vImg.alt = texto;
    vPie.textContent = `${actual + 1} / ${capturas.length} · ${texto}`;
  };
  document.querySelectorAll('[data-galeria="eb"]').forEach((b) => {
    b.addEventListener("click", () => {
      mostrar(+b.dataset.indice || 0);
      if (typeof visor.showModal === "function") visor.showModal();
      else visor.setAttribute("open", "");
    });
  });
  document.getElementById("visor-ant").addEventListener("click", () => mostrar(actual - 1));
  document.getElementById("visor-sig").addEventListener("click", () => mostrar(actual + 1));
  document.getElementById("visor-cerrar").addEventListener("click", () => visor.close());
  visor.addEventListener("click", (e) => { if (e.target === visor) visor.close(); });
  visor.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") mostrar(actual + 1);
    if (e.key === "ArrowLeft") mostrar(actual - 1);
  });
  // Deslizar con el dedo en el móvil
  let x0 = null;
  visor.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  visor.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) mostrar(actual + (dx < 0 ? 1 : -1));
    x0 = null;
  });

  // ---- El minipodio de la clasificación mundial: los tres primeros de VECTOR RUNNER, en directo ----
  // (Lo del servidor se pone siempre como texto. Si no contesta, se quedan los «¿Tú?».)
  const miniPodio = document.getElementById("mini-podio");
  if (miniPodio && window.fetch) {
    const lengua = document.documentElement.lang === "en" ? "en" : "es";
    const cifra = new Intl.NumberFormat(lengua === "en" ? "en-GB" : "es-ES");
    let paises = null;
    try { paises = new Intl.DisplayNames([lengua], { type: "region" }); } catch (e) { /* (Navegador antiguo: sin país) */ }
    const marca = (unidad, v) => {
      if (unidad === "s") return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`;
      return cifra.format(v) + (unidad === "m" ? "\u00a0m" : "");
    };
    const tono = (texto) => { let h = 0; for (const c of texto) h = (h * 31 + c.codePointAt(0)) >>> 0; return h % 360; };
    fetch("https://modoavion-clasificacion.testerjuegos1.workers.dev/v1/tabla?t=vectorrunner&n=3")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((r) => {
        miniPodio.querySelectorAll(".cp").forEach((cp) => {
          const f = (r.filas || [])[+cp.dataset.i];
          if (!f) return;
          cp.classList.remove("libre");
          const avatar = cp.querySelector(".cp-avatar");
          avatar.textContent = (Array.from(String(f.nick).trim())[0] || "?").toLocaleUpperCase(lengua);
          avatar.style.setProperty("--h", tono(String(f.ref || f.nick)));
          cp.querySelector(".cp-nick").textContent = f.nick;
          cp.querySelector(".cp-valor").textContent = marca(r.unidad, f.valor);
          let pais = "";
          try { pais = f.pais && paises ? paises.of(f.pais) : ""; } catch (e) { /* (Código raro: sin país) */ }
          cp.querySelector(".cp-pais").textContent = pais;
        });
      })
      .catch(() => {});
  }
})();
