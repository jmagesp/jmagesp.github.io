// Juegos de jmagesp · lo que se juega en la propia página:
// la ronda relámpago (un minijuego de aviones), la ruleta de Modo Avión,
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
  //  RONDA RELÁMPAGO: 45 segundos, oleadas y un zepelín al final
  // =====================================================================
  const lienzo = document.getElementById("arcade");
  if (lienzo) {
    const A = T.arcade;
    const ctx = lienzo.getContext("2d");
    const W = 960, DURACION = 45, JEFE_EN = 28;
    let H = 540; // En el móvil el marco es más alto (4:3) y el cielo, también
    const caja = lienzo.parentElement;
    const capaInicio = document.getElementById("arcade-inicio");
    const capaFin = document.getElementById("arcade-fin");
    const elRecord = document.querySelectorAll("[data-arcade-record]");
    let record = +leer("arcade-record", 0) || 0;
    const pintarRecord = () => elRecord.forEach((e) => { e.textContent = cifra.format(record); });
    pintarRecord();

    let escala = 1, estado = "inicio";
    const ajustar = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const ancho = caja.clientWidth;
      if (estado !== "jugando") H = Math.round(W * caja.clientHeight / ancho) || 540;
      lienzo.width = Math.round(ancho * dpr);
      lienzo.height = Math.round(ancho * H / W * dpr);
      escala = lienzo.width / W;
    };
    ajustar();
    addEventListener("resize", ajustar);

    // ---- Estado ----
    let j = null, ultimo = 0, enPantalla = true, sacudida = 0;
    const aleatorio = (a, b) => a + Math.random() * (b - a);
    const nuevo = () => ({
      t: 0, puntos: 0, monedas: 0, derribos: 0, blindaje: 3, arma: 1,
      combo: 0, ultimoDerribo: -9, cadencia: 0, invulnerable: 0, siguiente: 1.2,
      x: 170, y: H / 2, ox: 170, oy: H / 2, jefe: null, jefeVisto: false, jefeCaido: false,
      balas: [], enemigos: [], disparos: [], cosas: [], chispas: [], textos: [],
    });

    // ---- Fondo: cielo de atardecer, montañas y nubes ----
    const montes = [0, 1].map((capa) => {
      const pts = []; let x = 0;
      while (x < W + 200) { pts.push([x, (capa ? 70 : 130) + Math.random() * (capa ? 60 : 110)]); x += aleatorio(60, 140); }
      return { pts, vel: capa ? 60 : 22, desp: 0, color: capa ? "#1d1636" : "#352452" };
    });
    const nubes = Array.from({ length: 7 }, () => ({ x: aleatorio(0, W), y: aleatorio(30, 260), r: aleatorio(26, 60), v: aleatorio(18, 46) }));
    const fondo = (dt) => {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#1a1550"); g.addColorStop(0.55, "#a23a6e"); g.addColorStop(0.85, "#ff8a4a"); g.addColorStop(1, "#ffc66b");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const sol = ctx.createRadialGradient(720, H - 180, 10, 720, H - 180, 150);
      sol.addColorStop(0, "rgba(255,236,170,1)"); sol.addColorStop(0.25, "rgba(255,200,110,.85)"); sol.addColorStop(1, "rgba(255,160,80,0)");
      ctx.fillStyle = sol; ctx.fillRect(560, H - 340, 320, 320);
      nubes.forEach((n) => {
        n.x -= n.v * dt; if (n.x < -n.r * 3) { n.x = W + n.r * 2; n.y = aleatorio(30, 260); }
        ctx.fillStyle = "rgba(255,214,230,.16)";
        ctx.beginPath(); ctx.ellipse(n.x, n.y, n.r * 1.8, n.r * 0.55, 0, 0, 7); ctx.ellipse(n.x + n.r * 0.6, n.y - n.r * 0.3, n.r, n.r * 0.5, 0, 0, 7); ctx.fill();
      });
      montes.forEach((m) => {
        m.desp = (m.desp + m.vel * dt) % 1000;
        ctx.fillStyle = m.color; ctx.beginPath(); ctx.moveTo(0, H);
        for (let k = -1; k <= 1; k++) m.pts.forEach(([x, alto]) => ctx.lineTo(x - m.desp + k * 1000, H - alto));
        ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
      });
    };

    // ---- Dibujos ----
    const avion = (x, y, inclina, parpadea) => {
      if (parpadea) return;
      ctx.save(); ctx.translate(x, y); ctx.rotate(inclina);
      const llama = 10 + Math.random() * 10;
      const f = ctx.createLinearGradient(-30 - llama, 0, -26, 0);
      f.addColorStop(0, "rgba(255,90,40,0)"); f.addColorStop(1, "#ffd56b");
      ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(-26, -4); ctx.lineTo(-30 - llama, 0); ctx.lineTo(-26, 4); ctx.fill();
      ctx.fillStyle = "#cfd8ea";
      ctx.beginPath(); ctx.moveTo(34, 0); ctx.quadraticCurveTo(20, -7, -26, -6); ctx.lineTo(-26, 6); ctx.quadraticCurveTo(20, 7, 34, 0); ctx.fill();
      ctx.fillStyle = "#8f9bb8";
      ctx.beginPath(); ctx.moveTo(8, 2); ctx.lineTo(-12, 22); ctx.lineTo(-20, 22); ctx.lineTo(-10, 3); ctx.fill();
      ctx.beginPath(); ctx.moveTo(4, -3); ctx.lineTo(-10, -16); ctx.lineTo(-16, -16); ctx.lineTo(-8, -3); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-16, -4); ctx.lineTo(-26, -18); ctx.lineTo(-30, -18); ctx.lineTo(-26, -3); ctx.fill();
      ctx.fillStyle = "#ff7a3d"; ctx.fillRect(-4, -1.5, 22, 3);
      ctx.fillStyle = "#2aa7ff"; ctx.beginPath(); ctx.ellipse(16, -4, 8, 3.5, -0.1, 0, 7); ctx.fill();
      ctx.restore();
    };
    const enemigo = (e) => {
      ctx.save(); ctx.translate(e.x, e.y);
      if (e.golpe > 0) ctx.globalAlpha = 0.55 + 0.45 * Math.sin(e.golpe * 60);
      if (e.tipo === "dron") {
        ctx.fillStyle = "#38e1ff"; ctx.beginPath(); ctx.arc(0, 0, 9, 0, 7); ctx.fill();
        ctx.strokeStyle = "#9df1ff"; ctx.lineWidth = 2; ctx.beginPath();
        const g = e.t * 30; ctx.moveTo(-15 * Math.cos(g), -15 * Math.sin(g)); ctx.lineTo(15 * Math.cos(g), 15 * Math.sin(g)); ctx.stroke();
        ctx.fillStyle = "#0d1a3a"; ctx.beginPath(); ctx.arc(-2, 0, 3.5, 0, 7); ctx.fill();
      } else if (e.tipo === "caza") {
        ctx.fillStyle = "#ff3d5e";
        ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(14, -6); ctx.lineTo(20, -18); ctx.lineTo(26, -18); ctx.lineTo(22, -4); ctx.lineTo(22, 4); ctx.lineTo(26, 18); ctx.lineTo(20, 18); ctx.lineTo(14, 6); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#ffd0d8"; ctx.beginPath(); ctx.ellipse(-8, -2, 6, 2.5, 0, 0, 7); ctx.fill();
      } else {
        ctx.fillStyle = "#6f7a52";
        ctx.beginPath(); ctx.ellipse(0, 0, 40, 11, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "#525c3c"; ctx.fillRect(-12, -30, 18, 60);
        ctx.fillRect(28, -16, 10, 32);
        ctx.fillStyle = "#ffd56b"; ctx.beginPath(); ctx.arc(-30, 0, 3, 0, 7); ctx.fill();
      }
      ctx.restore();
    };
    const zepelin = (z) => {
      ctx.save(); ctx.translate(z.x, z.y);
      if (z.golpe > 0) ctx.globalAlpha = 0.6 + 0.4 * Math.sin(z.golpe * 60);
      const g = ctx.createLinearGradient(0, -60, 0, 60);
      g.addColorStop(0, z.furia ? "#c0392b" : "#9aa3b5"); g.addColorStop(1, z.furia ? "#4a0d0d" : "#4a5266");
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 150, 52, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,.25)"; ctx.lineWidth = 2;
      for (let k = -100; k <= 100; k += 40) { ctx.beginPath(); ctx.ellipse(k * 0.2, 0, 150 - Math.abs(k) * 0.4, 52, 0, -1.1, 1.1); ctx.stroke(); }
      ctx.fillStyle = "#3a3f4f";
      ctx.beginPath(); ctx.moveTo(120, -20); ctx.lineTo(178, -62); ctx.lineTo(186, -62); ctx.lineTo(150, -6); ctx.fill();
      ctx.beginPath(); ctx.moveTo(120, 20); ctx.lineTo(178, 62); ctx.lineTo(186, 62); ctx.lineTo(150, 6); ctx.fill();
      ctx.fillStyle = "#2b2f3b"; ctx.fillRect(-50, 44, 90, 22);
      ctx.fillStyle = z.furia ? "#ff5b3d" : "#ffd56b";
      for (let k = 0; k < 4; k++) ctx.fillRect(-40 + k * 22, 50, 10, 8);
      ctx.fillStyle = "#1a1d26"; ctx.beginPath(); ctx.arc(-150, 0, 10, 0, 7); ctx.fill();
      ctx.restore();
    };

    // ---- Lo que pasa ----
    const sacude = (n) => { if (!menosMovimiento) sacudida = Math.max(sacudida, n); };
    const explota = (x, y, n, colores) => {
      for (let k = 0; k < n; k++) {
        const a = Math.random() * 6.28, v = aleatorio(60, 320);
        j.chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: aleatorio(0.35, 0.9), max: 0.9, r: aleatorio(2, 5), c: colores[k % colores.length] });
      }
    };
    const texto = (x, y, s, c) => j.textos.push({ x, y, s, c, vida: 1 });
    const multiplicador = () => Math.min(5, 1 + Math.floor(j.combo / 4));

    const derribar = (e) => {
      e.muerto = true;
      if (j.t - j.ultimoDerribo > 2.5) j.combo = 0;
      j.combo++; j.ultimoDerribo = j.t; j.derribos++;
      const m = multiplicador();
      const pts = e.valor * m;
      j.puntos += pts;
      texto(e.x, e.y - 18, `+${pts}`, m > 1 ? "#ffd56b" : "#fff");
      if (m > 1 && j.combo % 4 === 0) texto(e.x, e.y - 40, `${A.combo} x${m}!`, "#ff7a3d");
      explota(e.x, e.y, e.tipo === "bomb" ? 34 : 18, ["#ffd56b", "#ff7a3d", "#ff3d77", "#fff"]);
      sacude(e.tipo === "bomb" ? 10 : 4);
      const premio = Math.random();
      if (e.tipo !== "dron" && premio < (e.tipo === "bomb" ? 0.55 : 0.14) && j.arma < 3) j.cosas.push({ tipo: "arma", x: e.x, y: e.y, t: 0 });
      else if (e.tipo === "bomb" && premio < 0.75 && j.blindaje < 3) j.cosas.push({ tipo: "repara", x: e.x, y: e.y, t: 0 });
      const n = e.tipo === "dron" ? 1 : e.tipo === "caza" ? 2 : 5;
      for (let k = 0; k < n; k++) j.cosas.push({ tipo: "moneda", x: e.x + aleatorio(-14, 14), y: e.y + aleatorio(-14, 14), t: aleatorio(0, 1) });
    };
    const recibir = () => {
      if (j.invulnerable > 0) return;
      j.blindaje--; j.combo = 0; j.arma = Math.max(1, j.arma - 1); j.invulnerable = 1.4;
      explota(j.x, j.y, 26, ["#ff3d5e", "#ffd56b", "#fff"]); sacude(14);
      texto(j.x, j.y - 30, A.tocado, "#ff6b81");
      if (j.blindaje <= 0) terminar(false);
    };

    const aparecer = () => {
      const avance = Math.min(1, j.t / JEFE_EN);
      const r = Math.random();
      if (r < 0.5 - avance * 0.15) {
        const y0 = aleatorio(60, H - 90), n = 3 + Math.floor(avance * 3);
        for (let k = 0; k < n; k++) j.enemigos.push({ tipo: "dron", x: W + 30 + k * 46, y: y0, y0, fase: k * 0.6, vida: 1, valor: 50, vel: aleatorio(170, 220) + avance * 60, t: 0, golpe: 0, r: 15 });
      } else if (r < 0.85) {
        const n = 1 + Math.floor(Math.random() * (1 + avance * 2));
        for (let k = 0; k < n; k++) j.enemigos.push({ tipo: "caza", x: W + 30 + k * 70, y: aleatorio(50, H - 70), vida: 2, valor: 100, vel: aleatorio(280, 340) + avance * 80, t: 0, golpe: 0, r: 20 });
      } else {
        j.enemigos.push({ tipo: "bomb", x: W + 50, y: aleatorio(90, H - 150), vida: 7, valor: 300, vel: 80, t: 0, golpe: 0, r: 36, dispara: 1 });
      }
      j.siguiente = Math.max(0.55, 1.5 - avance * 0.9) * aleatorio(0.8, 1.2);
    };

    const disparar = () => {
      const pat = j.arma === 1 ? [0] : j.arma === 2 ? [-7, 7] : [-10, 0, 10];
      pat.forEach((dy, k) => j.disparos.push({ x: j.x + 30, y: j.y + dy, vx: 900, vy: j.arma === 3 ? (k - 1) * 90 : 0 }));
    };
    const balaHacia = (x, y, vel, desvio = 0) => {
      const a = Math.atan2(j.y - y, j.x - x) + desvio;
      j.balas.push({ x, y, vx: Math.cos(a) * vel, vy: Math.sin(a) * vel });
    };

    const actualizar = (dt) => {
      j.t += dt;
      // Movimiento: sigue al dedo o al ratón; también flechas o WASD
      const tec = 420 * dt;
      if (teclas.has("ArrowUp") || teclas.has("w")) j.oy -= tec;
      if (teclas.has("ArrowDown") || teclas.has("s")) j.oy += tec;
      if (teclas.has("ArrowLeft") || teclas.has("a")) j.ox -= tec;
      if (teclas.has("ArrowRight") || teclas.has("d")) j.ox += tec;
      j.ox = Math.max(40, Math.min(W - 60, j.ox)); j.oy = Math.max(30, Math.min(H - 30, j.oy));
      const vy = (j.oy - j.y) * Math.min(1, dt * 12);
      j.x += (j.ox - j.x) * Math.min(1, dt * 12); j.y += vy;
      j.inclina = Math.max(-0.35, Math.min(0.35, vy * 0.08));
      j.invulnerable = Math.max(0, j.invulnerable - dt);

      j.cadencia -= dt;
      if (j.cadencia <= 0) { disparar(); j.cadencia = 0.12; }

      // El jefe
      if (!j.jefeVisto && j.t >= JEFE_EN) {
        j.jefeVisto = true;
        j.jefe = { x: W + 200, y: H / 2 - 40, vida: 90, max: 90, t: 0, golpe: 0, furia: false, cadencia: 1.5 };
        texto(W / 2, 90, A.jefe, "#ffd56b");
        sacude(8);
      }
      if (!j.jefeVisto) { j.siguiente -= dt; if (j.siguiente <= 0) aparecer(); }

      j.disparos.forEach((d) => { d.x += d.vx * dt; d.y += d.vy * dt; });
      j.disparos = j.disparos.filter((d) => d.x < W + 20 && d.y > -20 && d.y < H + 20 && !d.fuera);

      j.enemigos.forEach((e) => {
        e.t += dt; e.golpe = Math.max(0, e.golpe - dt);
        e.x -= e.vel * dt;
        if (e.tipo === "dron") e.y = e.y0 + Math.sin(e.t * 3 + e.fase) * 50;
        if (e.tipo === "caza") e.y += Math.sign(j.y - e.y) * Math.min(Math.abs(j.y - e.y), 40 * dt);
        if (e.tipo === "bomb") {
          if (e.x < W - 120) e.vel = 30;
          e.dispara -= dt;
          if (e.dispara <= 0 && e.x < W - 20) { balaHacia(e.x - 30, e.y, 230); e.dispara = 1.6; }
        }
        j.disparos.forEach((d) => {
          if (!d.fuera && !e.muerto && Math.abs(d.x - e.x) < e.r + 4 && Math.abs(d.y - e.y) < e.r * (e.tipo === "bomb" ? 0.6 : 1) + 4) {
            d.fuera = true; e.vida--; e.golpe = 0.12;
            if (e.vida <= 0) derribar(e);
          }
        });
        if (!e.muerto && j.invulnerable <= 0 && Math.hypot(e.x - j.x, e.y - j.y) < e.r + 14) { e.vida = 0; derribar(e); recibir(); }
      });
      j.enemigos = j.enemigos.filter((e) => !e.muerto && e.x > -80);

      const z = j.jefe;
      if (z) {
        z.t += dt; z.golpe = Math.max(0, z.golpe - dt);
        z.x += ((W - 210) - z.x) * Math.min(1, dt * 1.5);
        z.y = H / 2 - 40 + Math.sin(z.t * (z.furia ? 1.6 : 1)) * 120;
        z.cadencia -= dt;
        if (z.cadencia <= 0 && z.x < W - 160) {
          const n = z.furia ? 7 : 5;
          for (let k = 0; k < n; k++) balaHacia(z.x - 150, z.y, z.furia ? 260 : 210, (k - (n - 1) / 2) * 0.16);
          z.cadencia = z.furia ? 0.85 : 1.3;
        }
        j.disparos.forEach((d) => {
          if (!d.fuera && Math.abs(d.x - z.x) < 150 && Math.abs(d.y - z.y) < 50 * Math.sqrt(Math.max(0, 1 - ((d.x - z.x) / 150) ** 2)) + 4) {
            d.fuera = true; z.vida--; z.golpe = 0.1;
            if (Math.random() < 0.3) explota(d.x, d.y, 3, ["#ffd56b", "#fff"]);
            if (!z.furia && z.vida <= z.max / 2) { z.furia = true; texto(z.x, z.y - 80, A.furia, "#ff5b3d"); sacude(10); }
            if (z.vida <= 0) {
              const pts = 5000 + Math.round((DURACION - j.t) * 100);
              j.puntos += pts; j.jefeCaido = true;
              for (let k = 0; k < 6; k++) explota(z.x + aleatorio(-120, 120), z.y + aleatorio(-40, 40), 26, ["#ffd56b", "#ff7a3d", "#ff3d77", "#fff"]);
              for (let k = 0; k < 14; k++) j.cosas.push({ tipo: "moneda", x: z.x + aleatorio(-100, 100), y: z.y + aleatorio(-40, 40), t: aleatorio(0, 1) });
              texto(z.x, z.y - 70, `${A.jefeCaido} +${cifra.format(pts)}`, "#ffd56b");
              sacude(22); j.jefe = null; j.fin = 2.2;
            }
          }
        });
        if (j.jefe && j.invulnerable <= 0 && Math.abs(j.x - z.x) < 150 && Math.abs(j.y - z.y) < 46) recibir();
      }

      j.balas.forEach((b) => { b.x += b.vx * dt; b.y += b.vy * dt; if (j.invulnerable <= 0 && Math.hypot(b.x - j.x, b.y - j.y) < 12) { b.fuera = true; recibir(); } });
      j.balas = j.balas.filter((b) => !b.fuera && b.x > -20 && b.x < W + 20 && b.y > -20 && b.y < H + 20);

      j.cosas.forEach((c) => {
        c.t += dt; c.x -= 70 * dt;
        const d = Math.hypot(c.x - j.x, c.y - j.y);
        if (c.tipo === "moneda" && d < 120) { c.x += (j.x - c.x) * dt * 6; c.y += (j.y - c.y) * dt * 6; }
        if (d < 26) {
          c.fuera = true;
          if (c.tipo === "moneda") { j.monedas++; j.puntos += 10; }
          else if (c.tipo === "arma") { j.arma = Math.min(3, j.arma + 1); texto(j.x, j.y - 30, A.arma, "#ffb14a"); }
          else { j.blindaje = Math.min(3, j.blindaje + 1); texto(j.x, j.y - 30, A.repara, "#3ee08f"); }
        }
      });
      j.cosas = j.cosas.filter((c) => !c.fuera && c.x > -20);

      j.chispas.forEach((c) => { c.x += c.vx * dt; c.y += c.vy * dt; c.vx *= 0.94; c.vy *= 0.94; c.vida -= dt; });
      j.chispas = j.chispas.filter((c) => c.vida > 0);
      j.textos.forEach((s) => { s.y -= 40 * dt; s.vida -= dt * 0.8; });
      j.textos = j.textos.filter((s) => s.vida > 0);

      if (j.fin !== undefined) { j.fin -= dt; if (j.fin <= 0) terminar(true); }
      else if (j.t >= DURACION) terminar(false);
    };

    const hud = () => {
      ctx.font = "800 26px Unbounded, system-ui, sans-serif"; ctx.textBaseline = "top"; ctx.textAlign = "left";
      ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillText(cifra.format(j.puntos), 22, 20);
      ctx.fillStyle = "#fff"; ctx.fillText(cifra.format(j.puntos), 20, 18);
      ctx.font = "600 13px Inter, system-ui, sans-serif"; ctx.fillStyle = "rgba(255,255,255,.8)";
      ctx.fillText(`${A.record}: ${cifra.format(Math.max(record, j.puntos))}`, 20, 52);
      // Tiempo
      const resto = Math.max(0, DURACION - j.t);
      ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.fillRect(W / 2 - 120, 22, 240, 10);
      ctx.fillStyle = resto < 8 ? "#ff3d5e" : "#ffd56b"; ctx.fillRect(W / 2 - 120, 22, 240 * resto / DURACION, 10);
      ctx.textAlign = "center"; ctx.font = "700 13px Inter, system-ui, sans-serif"; ctx.fillStyle = "#fff";
      ctx.fillText(`${Math.ceil(resto)} s`, W / 2, 38);
      // Combo
      const m = multiplicador();
      if (m > 1 && j.t - j.ultimoDerribo < 2.5) {
        ctx.textAlign = "right"; ctx.font = "900 30px Unbounded, system-ui, sans-serif";
        ctx.fillStyle = m >= 5 ? "#ff3d5e" : "#ffd56b"; ctx.fillText(`x${m}`, W - 20, 16);
        ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.fillRect(W - 120, 54, 100, 5);
        ctx.fillStyle = "#fff"; ctx.fillRect(W - 120, 54, 100 * (1 - (j.t - j.ultimoDerribo) / 2.5), 5);
      }
      // Blindaje y arma
      for (let k = 0; k < 3; k++) { ctx.fillStyle = k < j.blindaje ? "#3ee08f" : "rgba(255,255,255,.2)"; ctx.fillRect(20 + k * 26, H - 34, 20, 14); }
      for (let k = 0; k < j.arma; k++) { ctx.fillStyle = "#ff9a3d"; ctx.beginPath(); ctx.moveTo(106 + k * 16, H - 34); ctx.lineTo(116 + k * 16, H - 27); ctx.lineTo(106 + k * 16, H - 20); ctx.fill(); }
      // Vida del jefe
      if (j.jefe) {
        const z = j.jefe;
        ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.fillRect(W / 2 - 200, H - 36, 400, 14);
        ctx.fillStyle = z.furia ? "#ff3d5e" : "#ff9a3d"; ctx.fillRect(W / 2 - 200, H - 36, 400 * z.vida / z.max, 14);
        ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.fillRect(W / 2, H - 38, 2, 18);
        ctx.textAlign = "center"; ctx.font = "800 12px Inter, system-ui, sans-serif"; ctx.fillStyle = "#fff";
        ctx.fillText(A.nombreJefe, W / 2, H - 54);
      }
    };

    const dibujar = (dt) => {
      ctx.setTransform(escala, 0, 0, escala, 0, 0);
      if (sacudida > 0) { ctx.translate(aleatorio(-sacudida, sacudida), aleatorio(-sacudida, sacudida)); sacudida = Math.max(0, sacudida - dt * 40); }
      fondo(estado === "jugando" ? dt : dt * 0.4);
      if (!j) return;
      j.cosas.forEach((c) => {
        if (c.tipo === "moneda") {
          const a = Math.abs(Math.cos(c.t * 5));
          ctx.fillStyle = "#ffd23d"; ctx.beginPath(); ctx.ellipse(c.x, c.y, 7 * a + 1, 7, 0, 0, 7); ctx.fill();
          ctx.fillStyle = "#fff6c0"; ctx.beginPath(); ctx.ellipse(c.x - 1, c.y - 2, 2 * a, 2, 0, 0, 7); ctx.fill();
        } else {
          const r = 13 + Math.sin(c.t * 6) * 1.5;
          ctx.fillStyle = c.tipo === "arma" ? "rgba(255,140,40,.85)" : "rgba(40,210,120,.85)";
          ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, 7); ctx.fill();
          ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
          ctx.fillStyle = "#fff"; ctx.font = "900 14px Inter, system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText(c.tipo === "arma" ? "▲" : "+", c.x, c.y + 1);
        }
      });
      if (j.jefe) zepelin(j.jefe);
      j.enemigos.forEach(enemigo);
      ctx.fillStyle = "#fff4b8";
      j.disparos.forEach((d) => { ctx.fillRect(d.x - 10, d.y - 1.5, 16, 3); });
      j.balas.forEach((b) => {
        ctx.fillStyle = "#ff3d77"; ctx.beginPath(); ctx.arc(b.x, b.y, 6, 0, 7); ctx.fill();
        ctx.fillStyle = "#ffe0ea"; ctx.beginPath(); ctx.arc(b.x, b.y, 2.5, 0, 7); ctx.fill();
      });
      if (estado !== "fin") avion(j.x, j.y, j.inclina || 0, j.invulnerable > 0 && Math.floor(j.invulnerable * 14) % 2 === 0);
      j.chispas.forEach((c) => { ctx.globalAlpha = Math.max(0, c.vida / c.max); ctx.fillStyle = c.c; ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, 7); ctx.fill(); });
      ctx.globalAlpha = 1;
      j.textos.forEach((s) => {
        ctx.globalAlpha = Math.min(1, s.vida * 2); ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = "800 18px Unbounded, system-ui, sans-serif"; ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.fillText(s.s, s.x + 1, s.y + 2);
        ctx.fillStyle = s.c; ctx.fillText(s.s, s.x, s.y);
      });
      ctx.globalAlpha = 1;
      if (estado === "jugando") hud();
    };

    const bucle = (ahora) => {
      const dt = Math.min(0.05, Math.max(0, (ahora - ultimo) / 1000) || 0);
      ultimo = ahora;
      if (estado === "jugando" && enPantalla) actualizar(dt);
      dibujar(enPantalla ? dt : 0);
      if (enPantalla && !document.hidden) requestAnimationFrame(bucle); else parado = true;
    };
    let parado = true;
    const arrancarBucle = () => { if (parado) { parado = false; ultimo = performance.now(); requestAnimationFrame(bucle); } };

    const empezar = () => {
      j = nuevo(); estado = "jugando";
      capaInicio.hidden = true; capaFin.hidden = true;
      caja.classList.add("jugando");
      arrancarBucle();
    };
    const terminar = (gano) => {
      if (estado !== "jugando") return;
      estado = "fin"; caja.classList.remove("jugando");
      const nuevoRecord = j.puntos > record;
      if (nuevoRecord) { record = j.puntos; guardar("arcade-record", record); pintarRecord(); }
      const medalla = A.medallas.slice().reverse().find((m) => j.puntos >= m.desde);
      capaFin.querySelector("[data-titulo]").textContent = gano ? A.ganaste : (j.blindaje <= 0 ? A.derribado : A.tiempo);
      capaFin.querySelector("[data-puntos]").textContent = cifra.format(j.puntos);
      capaFin.querySelector("[data-detalle]").textContent = A.detalle.replace("{d}", j.derribos).replace("{m}", j.monedas);
      const elM = capaFin.querySelector("[data-medalla]");
      elM.textContent = medalla ? medalla.nombre : A.sinMedalla;
      elM.dataset.tipo = medalla ? medalla.tipo : "";
      const sig = A.medallas.find((m) => j.puntos < m.desde);
      capaFin.querySelector("[data-siguiente]").textContent = sig ? A.siguiente.replace("{n}", cifra.format(sig.desde - j.puntos)).replace("{m}", sig.nombre.toLowerCase()) : A.todas;
      capaFin.querySelector("[data-nuevo]").hidden = !nuevoRecord;
      setTimeout(() => { capaFin.hidden = false; capaFin.querySelector("[data-otra]").focus({ preventScroll: true }); }, 500);
      if (nuevoRecord && j.puntos > 0) confeti(caja);
    };

    // ---- Mandos ----
    const teclas = new Set();
    const apuntar = (e) => {
      if (estado !== "jugando") return;
      const r = lienzo.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
      // Con el dedo, el avión va un poco por delante para que el dedo no lo tape
      j.ox = x + (e.pointerType === "touch" ? 40 : 0); j.oy = y - (e.pointerType === "touch" ? 50 : 0);
    };
    lienzo.addEventListener("pointermove", apuntar);
    lienzo.addEventListener("pointerdown", (e) => { apuntar(e); if (e.pointerType === "touch") lienzo.setPointerCapture(e.pointerId); });
    addEventListener("keydown", (e) => {
      if (estado !== "jugando") return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w", "a", "s", "d"].includes(k)) { teclas.add(k); e.preventDefault(); }
    });
    addEventListener("keyup", (e) => teclas.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
    document.querySelectorAll("[data-arcade-empezar]").forEach((b) => b.addEventListener("click", empezar));

    // Solo se mueve cuando se ve: si sales de la pantalla, se queda parado
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([en]) => { enPantalla = en.isIntersecting; if (enPantalla) arrancarBucle(); }, { threshold: 0.25 }).observe(caja);
    }
    document.addEventListener("visibilitychange", () => { if (!document.hidden) arrancarBucle(); });
    arrancarBucle();
  }

  // =====================================================================
  //  CONFETI (para los récords y los descubrimientos)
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
