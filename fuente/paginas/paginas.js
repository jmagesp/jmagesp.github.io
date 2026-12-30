// Un idioma cada vez. La dirección manda (#es, #en, #borrar…); si no dice nada, el del navegador
(function () {
  var raiz = document.documentElement, partes = [].slice.call(document.querySelectorAll(".idioma")), lenguas = [].slice.call(document.querySelectorAll(".idiomas a"));
  var volver = document.querySelector(".volver"), ids = partes.map(function (p) { return p.id; });
  function delNavegador() {
    var l = (navigator.languages || [navigator.language || "es"]);
    for (var i = 0; i < l.length; i++) { var c = l[i].slice(0, 2).toLowerCase(); if (/^(ca|gl|eu)$/.test(c)) c = "es"; if (ids.indexOf(c) >= 0) return c; }
    return "en";
  }
  function pon() {
    var a = null; try { a = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) { /* un ancla rara: se ignora */ }
    var parte = a && a.closest(".idioma"), l = parte ? parte.id : (document.querySelector(".idioma.visible") || {}).id || delNavegador();
    partes.forEach(function (p) { p.classList.toggle("visible", p.id === l); });
    lenguas.forEach(function (b) { if (b.hash === "#" + l) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
    volver.querySelectorAll("[data-l]").forEach(function (x) { x.hidden = x.dataset.l !== l; });
    var s = document.getElementById(l); volver.href = s.querySelector(".fin a").href;
    raiz.lang = s.lang; document.title = s.querySelector("h1").textContent.trim();
    if (parte) { if (a === parte) scrollTo({ top: 0, behavior: "instant" }); else a.scrollIntoView({ behavior: "instant" }); }
  }
  addEventListener("hashchange", pon);
  pon();
})();
