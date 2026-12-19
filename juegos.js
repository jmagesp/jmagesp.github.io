// Juegos de jmagesp · lo que se juega en la propia página:
// la ruleta de Modo Avión,
// las galerías con filtros y el visor de capturas.
// Los textos de cada idioma vienen en el bloque JSON #textos-web de la página.
(() => {
  const bloque = document.getElementById("textos-web");
  if (!bloque) return;
  const T = JSON.parse(bloque.textContent);
  const menosMovimiento = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const leer = (clave, defecto) => { try { const v = localStorage.getItem(clave); return v === null ? defecto : JSON.parse(v); } catch (e) { return defecto; } };
  const guardar = (clave, valor) => { try { localStorage.setItem(clave, JSON.stringify(valor)); } catch (e) { /* sin almacenamiento */ } };
  const cifra = new Intl.NumberFormat(document.documentElement.lang);

  // =====================================================================
  //  CONFETI (para los descubrimientos de la ruleta)
  // =====================================================================
  function confeti(dentro) {
    if (menosMovimiento) return;
    const c = document.createElement("canvas");
    c.className = "confeti-local"; c.setAttribute("aria-hidden", "true");
    dentro.appendChild(c);
    const r = dentro.getBoundingClientRect();
    c.width = r.width; c.height = r.height;
    const g = c.getContext("2d");
    const colores = ["#ffc43d", "#ff7a3d", "#ff3d77", "#2aa7ff", "#3ee08f", "#ffffff"];
    const p = Array.from({ length: 120 }, () => ({ x: r.width / 2, y: r.height * 0.45, vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 12 - 3, r: Math.random() * 6 + 3, a: Math.random() * 6, va: (Math.random() - 0.5) * 0.4, c: colores[Math.floor(Math.random() * colores.length)] }));
    let t = 0;
    const paso = () => {
      t++; g.clearRect(0, 0, c.width, c.height);
      p.forEach((q) => { q.x += q.vx; q.y += q.vy; q.vy += 0.35; q.vx *= 0.99; q.a += q.va; g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.fillStyle = q.c; g.fillRect(-q.r / 2, -q.r / 4, q.r, q.r / 2); g.restore(); });
      if (t < 150) requestAnimationFrame(paso); else c.remove();
    };
    requestAnimationFrame(paso);
  }

  // =====================================================================
  //  LA RULETA: ¿a qué jugamos hoy?
  // =====================================================================
  const ruleta = document.getElementById("ruleta");
  if (ruleta && T.ruleta) {
    const R = T.ruleta;
    const todos = [];
    // Cada juego se recuerda por su sitio («sección.juego»): vale para los dos idiomas
    // y no confunde los que se llaman igual en dos secciones (el tres en raya).
    R.secciones.forEach((s, si) => s.j.forEach((n, ji) => todos.push({ n, s: s.n, c: s.c, k: `${si}.${ji}` })));
    const elNombre = ruleta.querySelector("[data-nombre]");
    const elSeccion = ruleta.querySelector("[data-seccion]");
    const elBoton = ruleta.querySelector("[data-girar]");
    const elCuenta = ruleta.querySelector("[data-cuenta]");
    const elBarra = ruleta.querySelector("[data-barra]");
    const elNuevo = ruleta.querySelector("[data-nuevo]");
    let vistos = new Set(leer("ruleta-vistos", []).filter((k) => todos.some((x) => x.k === k)));
    const pintarCuenta = () => {
      elCuenta.textContent = R.cuenta.replace("{n}", vistos.size).replace("{t}", todos.length);
      elBarra.style.setProperty("--p", `${(vistos.size / todos.length) * 100}%`);
    };
    pintarCuenta();
    const poner = (x) => {
      elNombre.textContent = x.n;
      elSeccion.textContent = x.s;
      ruleta.style.setProperty("--c", x.c);
    };
    let girando = false;
    elBoton.addEventListener("click", () => {
      if (girando) return;
      girando = true; elBoton.disabled = true; elNuevo.hidden = true;
      ruleta.classList.add("girando");
      // Mejor que salga uno que no hayas visto (si quedan)
      const quedan = todos.filter((x) => !vistos.has(x.k));
      const final = (quedan.length ? quedan : todos)[Math.floor(Math.random() * (quedan.length || todos.length))];
      const pasos = menosMovimiento ? 1 : 26;
      let k = 0;
      const paso = () => {
        k++;
        if (k < pasos) {
          poner(todos[Math.floor(Math.random() * todos.length)]);
          setTimeout(paso, 40 + Math.pow(k / pasos, 3) * 260);
        } else {
          poner(final);
          ruleta.classList.remove("girando");
          ruleta.classList.add("tocado");
          setTimeout(() => ruleta.classList.remove("tocado"), 700);
          const esNuevo = !vistos.has(final.k);
          if (esNuevo) { vistos.add(final.k); guardar("ruleta-vistos", [...vistos]); elNuevo.hidden = false; }
          pintarCuenta();
          if (vistos.size === todos.length) { elNuevo.textContent = R.todos; elNuevo.hidden = false; confeti(ruleta); }
          else if (esNuevo && vistos.size % 10 === 0) confeti(ruleta);
          elBoton.textContent = R.otra;
          elBoton.disabled = false; girando = false;
        }
      };
      paso();
    });
  }

  // =====================================================================
  //  GALERÍAS CON FILTROS Y VISOR DE CAPTURAS
  // =====================================================================
  document.querySelectorAll("[data-filtros]").forEach((barra) => {
    const grupo = document.getElementById(barra.dataset.filtros);
    const botones = [...barra.querySelectorAll("button")];
    botones.forEach((b) => b.addEventListener("click", () => {
      botones.forEach((x) => x.setAttribute("aria-pressed", x === b));
      const cat = b.dataset.cat;
      grupo.querySelectorAll("[data-cat]").forEach((el) => {
        const mostrar = cat === "todo" || el.dataset.cat.split(" ").includes(cat);
        el.classList.toggle("oculta", !mostrar);
      });
    }));
  });

  const visor = document.getElementById("visor");
  if (visor) {
    const vImg = document.getElementById("visor-img");
    const vPie = document.getElementById("visor-pie");
    const vCuenta = document.getElementById("visor-cuenta");
    let lista = [], actual = 0;
    const mostrar = (i) => {
      actual = (i + lista.length) % lista.length;
      const el = lista[actual];
      vImg.src = el.dataset.src;
      vImg.alt = el.dataset.pie || "";
      vPie.textContent = el.dataset.pie || "";
      vCuenta.textContent = `${actual + 1} / ${lista.length}`;
      visor.classList.toggle("vertical", el.dataset.forma === "vertical");
    };
    document.addEventListener("click", (e) => {
      const el = e.target.closest("[data-visor]");
      if (!el) return;
      const grupo = el.closest("[data-grupo]");
      lista = [...(grupo || document).querySelectorAll("[data-visor]")].filter((x) => !x.classList.contains("oculta") && !x.closest(".oculta"));
      mostrar(Math.max(0, lista.indexOf(el)));
      if (typeof visor.showModal === "function") visor.showModal(); else visor.setAttribute("open", "");
    });
    document.getElementById("visor-ant").addEventListener("click", () => mostrar(actual - 1));
    document.getElementById("visor-sig").addEventListener("click", () => mostrar(actual + 1));
    document.getElementById("visor-cerrar").addEventListener("click", () => visor.close());
    visor.addEventListener("click", (e) => { if (e.target === visor) visor.close(); });
    visor.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") mostrar(actual + 1);
      if (e.key === "ArrowLeft") mostrar(actual - 1);
    });
    let x0 = null;
    visor.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    visor.addEventListener("touchend", (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) mostrar(actual + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  }

  // =====================================================================
  //  TARJETAS QUE SE INCLINAN CON EL RATÓN
  // =====================================================================
  if (!menosMovimiento && matchMedia("(pointer: fine)").matches) {
    document.querySelectorAll("[data-inclina]").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty("--rx", `${(-y * 8).toFixed(2)}deg`);
        el.style.setProperty("--ry", `${(x * 10).toFixed(2)}deg`);
        el.style.setProperty("--gx", `${(x + 0.5) * 100}%`);
        el.style.setProperty("--gy", `${(y + 0.5) * 100}%`);
      });
      el.addEventListener("pointerleave", () => { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); });
    });
  }
})();
