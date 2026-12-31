# -*- coding: utf-8 -*-
"""Hace la página de cada producto, en español y en inglés, con producto.html, textos.py y textos_productos.py.

    python -X utf8 fuente/productos.py <versión>

Escribe juegos/eaglebolt/, juegos/modo-avion/ y apps/chatmule/, y las tres de en/. No necesita Pillow.
"""
import html
import json
import os
import re
import sys

sys.dont_write_bytecode = True
AQUI = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.dirname(AQUI)
sys.path.insert(0, AQUI)
import textos  # noqa: E402
import textos_productos as tp  # noqa: E402

if len(sys.argv) < 2:
    sys.exit("Falta la versión: python -X utf8 fuente/productos.py <versión> (el número se sube cada vez)")
VERSION = sys.argv[1]
SITIO = "https://jmagesp.github.io/"
e = html.escape


def tam(ruta):
    """Ancho y alto de un webp, leídos de su cabecera."""
    with open(os.path.join(WEB, "img", ruta), "rb") as f:
        b = f.read(30)
    assert b[:4] == b"RIFF" and b[8:12] == b"WEBP", ruta
    if b[12:16] == b"VP8 ":
        return int.from_bytes(b[26:28], "little") & 0x3FFF, int.from_bytes(b[28:30], "little") & 0x3FFF
    if b[12:16] == b"VP8L":
        n = int.from_bytes(b[21:25], "little")
        return (n & 0x3FFF) + 1, (n >> 14 & 0x3FFF) + 1
    return int.from_bytes(b[24:27], "little") + 1, int.from_bytes(b[27:30], "little") + 1


class Pagina:
    def __init__(self, clave, t, x):
        self.clave, self.t, self.x, self.l = clave, t, x, t["lang"]
        self.ruta = tp.RUTAS[clave][self.l]
        self.r = "../" * self.ruta.count("/")

    def enlace(self, clave):
        """Un enlace de textos.py visto desde esta página. Los de la propia web, siempre relativos."""
        h = self.t[clave].replace(SITIO, "")
        return h if h.startswith("http") else self.r + h.replace("../", "")

    def img(self, archivos, alt="", sizes="", pronto=False, clase=""):
        """La imagen con su tamaño. Con varios archivos, el navegador elige según el ancho."""
        archivos = [archivos] if isinstance(archivos, str) else archivos
        w, h = tam(archivos[-1])
        varios = f' srcset="{", ".join(f"{self.r}img/{a} {tam(a)[0]}w" for a in archivos)}" sizes="{sizes}"' if len(archivos) > 1 else ""
        return (f'<img{f" class={chr(34)}{clase}{chr(34)}" if clase else ""} src="{self.r}img/{archivos[-1]}"{varios} width="{w}" height="{h}" alt="{e(alt)}"'
                + (' fetchpriority="high">' if pronto else ' loading="lazy">'))

    def tienda(self, clase, enlace, icono, nombre, mini, etiqueta):
        return (f'<a class="tienda {clase}" href="{e(enlace)}"{" download" if clase == "linux" else ""}><svg aria-hidden="true"><use href="#{icono}"/></svg>'
                f'<span><b><span class="oculto">{e(etiqueta)} </span>{nombre}</b> <small>{e(mini)}</small></span></a>')

    def tiendas(self):
        t = self.t
        ms = {"eb": "l_ms", "ma": "l_ma_ms", "cm": "l_cm_ms"}[self.clave]
        ms = self.tienda("ms", t[ms], "i-ms", "Microsoft Store", t["ms_mini"], t["descargar_ms"])
        if self.clave == "cm":
            assert os.path.exists(os.path.join(WEB, "distribuciones", textos.DEB)), "falta distribuciones/" + textos.DEB
            return ms + self.tienda("linux", self.enlace("l_cm_deb"), "i-baja", "Linux (.deb)", t["cm_linux_mini"], t["cm_descargar_linux"])
        return self.tienda("play", t["l_play" if self.clave == "eb" else "l_ma_play"], "i-play", "Google Play", t["play_mini"], t["descargar_play"]) + ms

    def clasificacion(self):
        """El botón de la clasificación mundial, debajo de las tiendas. ChatMule no tiene."""
        if self.clave == "cm":
            return ""
        enlace, texto = ("l_clasif", "eb_clasif") if self.clave == "eb" else ("l_ma_clasif", "ma_clasif")
        return f'<a class="clasif" href="{e(self.enlace(enlace))}"><svg aria-hidden="true"><use href="#i-copa"/></svg><b>{e(self.t[texto])}</b></a>\n    '

    def video(self, archivo, cartel, titulo):
        w, h = 1280, 720
        return (f'<video controls preload="none" playsinline width="{w}" height="{h}" poster="{self.r}img/{cartel}" aria-label="{e(titulo)}">'
                f'<source src="{self.r}{archivo}" type="video/mp4"><a href="{self.r}{archivo}">{e(titulo)}</a></video>')

    def captura(self, base, pie, titulo="", texto=""):
        """Una captura del ordenador que se abre en grande, con su pie o con su título y su texto."""
        a = [f"{base}-{self.l}-720.webp", f"{base}-{self.l}-1440.webp"]
        debajo = f"<h3>{e(titulo)}</h3><p>{e(texto)}</p>" if titulo else e(pie)
        return (f'<li><figure><a href="{self.r}img/{a[1]}" aria-label="{e(self.x["ampliar"].format(pie))}">{self.img(a, sizes="(min-width: 60rem) 34rem, 92vw" if titulo else "(min-width: 60rem) 17rem, 46vw")}</a>'
                f"<figcaption>{debajo}</figcaption></figure></li>")


def parejas(lista, etiqueta="li"):
    return "".join(f"<{etiqueta}><h3>{e(a)}</h3><p>{e(b)}</p></{etiqueta}>" for a, b in lista)


def cabeza(titulo, texto=""):
    return f'<div class="cabeza"><h2>{e(titulo)}</h2>{f"<p>{e(texto)}</p>" if texto else ""}</div>'


def eaglebolt(p):
    t, x, i = p.t, p.x, 1 if p.l == "es" else 2
    arte = p.img(["eb-cartel-700.webp", "eb-cartel-1400.webp"], t["alt_eb_jefe"], "(min-width: 60rem) 60vw, 100vw", pronto=True)
    # El dragón va el primero, en grande: con él, los 17 llenan justo la cuadrícula de 2 y la de 4 columnas
    jefes = sorted(textos.JEFES, key=lambda j: j[0] != "dragon")
    mundos = "".join(
        f'<li>{p.img([f"mundos/{j[0]}-m.webp", f"mundos/{j[0]}.webp"], "", "(min-width: 60rem) 35rem, 100vw" if n == 0 else "(min-width: 60rem) 17rem, 50vw", clase="mundo")}'
        f'{p.img(f"jefes/{j[0]}.webp", j[i][2], clase="jefe")}<p><b>{e(j[i][0])}</b> <span>{e(j[i][1])}</span></p></li>' for n, j in enumerate(jefes))
    aviones = "".join(f'<li>{p.img(f"aviones/{a[0]}.webp" if a is textos.AVIONES[-1] else f"aviones/{a[0]}-p.webp")}<p><b>{e(a[i][0])}</b> <span>{e(a[i][1])}</span></p></li>' for a in textos.AVIONES)
    cuerpo = f"""<section class="video"><div class="dentro">
  {cabeza(x["eb_video_h"], x["eb_video_p"])}
  {p.video(t["eb_video_archivo"], f"eb-dragon-{p.l}-1440.webp", t["eb_video_b"])}
  <ul class="capturas">{"".join(p.captura(f"eb-{c[0]}", c[i]) for c in textos.CAPTURAS)}</ul>
</div></section>

<section class="partida"><div class="dentro">
  {cabeza(x["eb_partida_h"], x["eb_partida_p"])}
  <ol class="pasos">{parejas(x["eb_pasos"])}</ol>
</div></section>

<section class="mundos oscura" id="{"jefes" if p.l == "es" else "bosses"}"><div class="dentro">
  {cabeza(x["eb_mundos_h"], x["eb_mundos_p"])}
  <ul class="rejilla-mundos">{mundos}</ul>
</div></section>

<section class="hangar" id="{"aviones" if p.l == "es" else "planes"}"><div class="dentro">
  {cabeza(x["eb_hangar_h"], x["eb_hangar_p"])}
  <ul class="rejilla-aviones">{aviones}</ul>
</div></section>

<section class="juntos"><div class="dentro dos">
  <div><h2>{e(x["eb_dos_h"])}</h2><p>{e(x["eb_dos_p"])}</p><ul class="maneras">{parejas(x["eb_dos_l"])}</ul></div>
  {p.img([f"eb-dos-{p.l}-720.webp", f"eb-dos-{p.l}-1440.webp"], x["eb_dos_alt"], "(min-width: 60rem) 38rem, 92vw")}
</div></section>"""
    datos = [(t["f_precio"], t["eb_f_precio"]), (x["sistemas"], x["eb_f_sis"]), (t["f_apple"], t["apple"]), (t["f_jugadores"], x["eb_f_jug"]),
             (t["f_contenido"], t["eb_f_cont"]), (x["controles"], x["eb_f_con"]), (x["eb_f_dif_t"], x["eb_f_dif"]), (x["internet"], x["eb_f_int"]), (t["f_idiomas"], t["eb_f_idi"])]
    enlaces = [(t["eb_manual"], p.enlace("l_manual")), (t["eb_clasif"], p.enlace("l_clasif")), (x["eb_ayuda"], f"{p.r}eaglebolt/#{p.l}"), (t["eb_priv"], p.enlace("l_priv"))]
    ld = {"@type": "VideoGame", "genre": "Shoot 'em up", "gamePlatform": ["Android", "Windows"], "operatingSystem": "Android 7+, Windows 10+",
          "applicationCategory": "GameApplication", "playMode": ["SinglePlayer", "CoOp"], "sameAs": [t["l_play"], t["l_ms"]],
          "image": SITIO + "img/eb-portada-1000.webp", "screenshot": [f"{SITIO}img/eb-{c[0]}-{p.l}-1440.webp" for c in textos.CAPTURAS]}
    return arte, cuerpo, datos, enlaces, ld


def modo_avion(p):
    t, x, es = p.t, p.x, p.l == "es"
    i = 1 if es else 2
    arte = (f'<div class="ventanilla">{p.img(["ma-paisaje-640.webp", "ma-paisaje-1100.webp"], t["alt_ma_ventana"], "(min-width: 60rem) 30rem, 70vw", pronto=True)}</div>'
            f'<div class="bandeja" aria-hidden="true">{"".join(p.img(f"cartas/{c}-{p.l}-300.webp") for c in ("parchis", "klondike", "bolos"))}</div>')
    # Klondike va el primero, en grande: con él, las siete llenan la cuadrícula de 2 y la de 5 columnas
    cartas = sorted(textos.CARTAS, key=lambda c: c[0] != "klondike")
    capturas = "".join(
        f'<li><figure>{p.img([f"cartas/{c[0]}-{p.l}-300.webp", f"cartas/{c[0]}-{p.l}-600.webp"], "", "(min-width: 60rem) 28rem, 92vw" if n == 0 else "(min-width: 60rem) 14rem, 46vw")}'
        f"<figcaption><b>{e(c[i][0])}</b> <span>{e(c[i][1])}</span></figcaption></figure></li>" for n, c in enumerate(cartas))
    total = sum(len(j) for _, j in textos.SECCIONES)
    assert total == 134 and len(textos.SECCIONES) == 12, "los textos dicen 134 juegos en doce secciones"
    catalogo = "".join(f'<li><h3>{e(n[i - 1])} <small>{len(js)}</small></h3><ul>{"".join(f"<li>{e(j[i - 1])}</li>" for j in js)}</ul></li>' for n, js in textos.SECCIONES)
    lista = lambda k: "".join(f"<li>{e(v)}</li>" for v in x[k])  # noqa: E731
    cuerpo = f"""<section class="cartas"><div class="dentro">
  {cabeza(x["ma_capturas_h"], x["ma_capturas_p"])}
  <ul class="rejilla-cartas">{capturas}</ul>
</div></section>

<section class="catalogo oscura" id="{"juegos" if es else "games"}"><div class="dentro">
  {cabeza(x["ma_cat_h"], x["ma_cat_p"])}
  <ul class="secciones">{catalogo}</ul>
</div></section>

<section class="precio"><div class="dentro">
  {cabeza(x["ma_precio_h"])}
  <div class="planes"><div><h3>{e(x["ma_gratis_t"])}</h3><ul>{lista("ma_gratis")}</ul></div><div><h3>{e(x["ma_todo_t"])}</h3><ul>{lista("ma_todo")}</ul></div></div>
</div></section>

<section class="juntos"><div class="dentro dos">
  <div><h2>{e(x["ma_red_h"])}</h2><p>{e(t["ma_red_p"])}</p><ul class="maneras">{parejas(x["ma_red_l"])}</ul></div>
  <div class="aparatos">{p.img([f"ma-red-pc-{p.l}-720.webp", f"ma-red-pc-{p.l}-1440.webp"], t["alt_ma_red_pc"], "(min-width: 60rem) 36rem, 92vw")}{p.img([f"ma-red-movil-{p.l}-300.webp", f"ma-red-movil-{p.l}-600.webp"], x["ma_red_movil_alt"], "(min-width: 60rem) 11rem, 30vw")}</div>
</div></section>

<section class="solo"><div class="dentro">
  {cabeza(x["ma_solo_h"])}
  <ul class="pasos">{parejas(x["ma_solo"])}</ul>
</div></section>"""
    datos = [(t["f_gratis"], t["ma_f_gratis"]), (t["f_completo"], t["ma_f_todo"]), (x["sistemas"], x["ma_f_sis"]), (t["f_apple"], t["apple"]),
             (t["f_jugadores"], t["ma_f_jug"]), (x["internet"], x["ma_f_int"]), (t["f_idiomas"], t["ma_f_idi"])]
    enlaces = [(t["ma_manual"], p.enlace("l_ma_manual")), (t["ma_clasif"], p.enlace("l_ma_clasif")), (x["ayuda"], p.enlace("pie_l_soporte")), (t["ma_priv"], p.enlace("l_ma_priv"))]
    ld = {"@type": "VideoGame", "genre": ["Puzzle", "Board game", "Card game"], "gamePlatform": ["Android", "Windows"], "operatingSystem": "Android 7+, Windows 10+",
          "applicationCategory": "GameApplication", "playMode": ["SinglePlayer", "MultiPlayer"], "numberOfPlayers": {"@type": "QuantitativeValue", "minValue": 1, "maxValue": 4},
          "sameAs": [t["l_ma_play"], t["l_ma_ms"]], "image": SITIO + "img/ma-ventana-960.webp", "screenshot": [f"{SITIO}img/cartas/{c[0]}-{p.l}-600.webp" for c in cartas]}
    return arte, cuerpo, datos, enlaces, ld


def chatmule(p):
    t, x = p.t, p.x
    arte = (p.img([f"cm-chat-{p.l}-720.webp", f"cm-chat-{p.l}-1440.webp"], t["alt_cm_chat"], "(min-width: 60rem) 52rem, 92vw", pronto=True, clase="monitor")
            + p.img(f"pantallas/m-llamada-{p.l}.webp", clase="movil", pronto=True))
    usos = "".join(p.captura(f"cm-{f}", t[f"cm_u{n}"], t[f"cm_u{n}"], t[f"cm_u{n}_p"]) for n, f in ((1, "chat"), (2, "video"), (3, "carpetas"), (4, "grupo")))
    equipo = lambda n: f'<span class="punto"><svg aria-hidden="true"><use href="#i-equipo"/></svg><b>{e(n)}</b></span>'  # noqa: E731
    tramo = '<span class="tramo" aria-hidden="true"><svg><use href="#i-sobre"/></svg></span>'
    servidor = f'<span class="punto servidor"><svg aria-hidden="true"><use href="#i-servidor"/></svg><b>{e(x["cm_serv"])}</b> <small>{e(x["cm_sin"])}</small></span>'
    lista = lambda k: "".join(f"<li>{e(v)}</li>" for v in x[k])  # noqa: E731
    *pasos, ultimo = x["cm_linux"]
    cuerpo = f"""<section class="video"><div class="dentro">
  {cabeza(x["cm_video_h"], x["cm_video_p"])}
  {p.video(t["cm_video_archivo"], f"cm-chat-{p.l}-1440.webp", t["cm_video_b"])}
</div></section>

<section class="usos"><div class="dentro">
  {cabeza(x["cm_usos_h"])}
  <ul class="funciones">{usos}</ul>
</div></section>

<section class="vias oscura"><div class="dentro">
  {cabeza(x["cm_vias_h"], t["cm_quien_p"])}
  <ul class="caminos">
    <li><div class="camino">{equipo(x["cm_tu"])}{tramo}{equipo(x["cm_su"])}</div><h3>{e(t["cm_d1"])}</h3><p>{e(t["cm_d1_p"])}</p></li>
    <li><div class="camino">{equipo(x["cm_tu"])}{tramo}{servidor}{tramo}{equipo(x["cm_su"])}</div><h3>{e(t["cm_d2"])}</h3><p>{e(t["cm_d2_p"])}</p></li>
  </ul>
</div></section>

<section class="precio" id="{"servidor" if p.l == "es" else "server"}"><div class="dentro">
  <div class="cabeza"><h2>{e(x["cm_ve_h"])}</h2><p>{e(x["cm_ve_p"])} <a href="{p.enlace("l_cm_priv")}">{e(x["cm_ve_l"])}</a>.</p></div>
  <div class="planes"><div><h3>{e(x["cm_no_t"])}</h3><ul>{lista("cm_no")}</ul></div><div><h3>{e(x["cm_si_t"])}</h3><ul>{lista("cm_si")}</ul></div></div>
</div></section>

<section class="instalar" id="linux"><div class="dentro dos">
  <div><h2>{e(x["cm_linux_h"])}</h2><p>{e(x["cm_linux_p"])}</p></div>
  <ol>{"".join(f"<li>{e(v)}</li>" for v in pasos)}<li>{e(ultimo)} <code tabindex="0">{e(x["cm_linux_orden"])}</code></li></ol>
</div></section>"""
    datos = [(t["f_precio"], t["cm_f_precio"]), (x["sistemas"], x["cm_f_sis"]), (x["cm_f_movil_t"], x["cm_f_movil"]), (t["f_cifrado"], t["cm_f_cif"]),
             (x["cm_f_grupo_t"], x["cm_f_grupo"]), (x["cm_f_arch_t"], x["cm_f_arch"]), (t["f_idiomas"], t["cm_f_idi"])]
    enlaces = [(t["cm_manual"], p.enlace("l_cm_manual")), (x["ayuda"], p.enlace("pie_l_soporte")), (t["ma_priv"], p.enlace("l_cm_priv"))]
    ld = {"@type": "SoftwareApplication", "applicationCategory": "CommunicationApplication", "operatingSystem": "Windows 10+, Linux (Ubuntu 24.04+)",
          "sameAs": [t["l_cm_ms"]], "downloadUrl": [t["l_cm_ms"], SITIO + "distribuciones/" + textos.DEB], "image": f"{SITIO}img/cm-chat-{p.l}-1440.webp",
          "screenshot": [f"{SITIO}img/cm-{f}-{p.l}-1440.webp" for f in ("chat", "grupo", "video", "carpetas")]}
    return arte, cuerpo, datos, enlaces, ld


HACE = {"eb": eaglebolt, "ma": modo_avion, "cm": chatmule}


def construir(clave, t, x):
    p = Pagina(clave, t, x)
    otra = "en" if p.l == "es" else "es"
    nombres = {"eb": "Eaglebolt", "ma": t["ma_nombre"], "cm": "ChatMule"}
    nombre, lema = nombres[clave], t[f"{clave}_h2"]
    arte, cuerpo, datos, enlaces, ld = HACE[clave](p)
    ir = lambda k, l: p.r + tp.RUTAS[k][l]  # noqa: E731
    inicio = p.r + ("" if p.l == "es" else "en/")

    menu = "".join(f'<a href="{ir(k, p.l)}"{" aria-current=" + chr(34) + "page" + chr(34) if k == clave else ""}>{e(t["n_" + k])}</a>' for k in HACE)
    menu += f'<a href="{inicio}#ayuda">{e(t["n_ayuda"])}</a>'
    idiomas = "".join(
        f'<a href="{ir(clave, l)}" lang="{l}"' + (' aria-current="true"' if l == p.l else f' hreflang="{l}" aria-label="{n}"') + f">{l.upper()}</a>"
        for l, n in (("es", "Español"), ("en", "English")))
    otros = "".join(f'<li><a href="{ir(k, p.l)}">{p.img(f"{k}-icono.webp")}<span><b>{e(nombres[k])}</b> <span>{e(t["p_" + k])}</span></span></a></li>' for k in HACE if k != clave)

    url, autor = SITIO + p.ruta, {"@id": SITIO + "#jmagesp"}
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "Organization", "@id": SITIO + "#jmagesp", "name": "jmagesp", "url": SITIO},
        {**ld, "@id": url + "#producto", "name": nombre, "description": t["ld_" + clave], "url": url, "author": autor,
         "offers": {"@type": "Offer", "price": "0", "priceCurrency": "EUR", "availability": "https://schema.org/InStock"}},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "jmagesp", "item": SITIO + ("" if p.l == "es" else "en/")},
            {"@type": "ListItem", "position": 2, "name": nombre, "item": url}]},
        {"@type": "FAQPage", "url": url, "inLanguage": p.l, "mainEntity": [
            {"@type": "Question", "name": a, "acceptedAnswer": {"@type": "Answer", "text": b}} for a, b in x[clave + "_preguntas"]]}]}

    # Lo que va tal cual y lo que hay que escapar, por separado
    v = {k: e(s) for k, s in {
        "lang": p.l, "locale": t["locale"], "locale_otro": (textos.EN if p.l == "es" else textos.ES)["locale"], "clave": clave, "version": VERSION, "r": p.r,
        "ruta": p.ruta, "ruta_es": tp.RUTAS[clave]["es"], "ruta_en": tp.RUTAS[clave]["en"], "og": f"img/compartir-{clave}-{p.l}.jpg", "inicio": inicio,
        "titulo": x[clave + "_titulo"], "descripcion": x[clave + "_descripcion"], "nombre": nombre, "lema": lema, "presenta": t[clave + "_p"], "pronto": x[clave + "_pronto"],
        "saltar": t["saltar"], "idioma": t["idioma"], "productos": x["productos"], "ficha": x["ficha"], "preguntas": x["preguntas"], "otros_t": x["otros"],
        "bajar": x["bajar"].format(nombre), "pie_web": t["pie_web"], "pie_soporte": t["pie_soporte"], "soporte": p.enlace("pie_l_soporte")}.items()}
    v.update(menu=menu, idiomas=idiomas, tiendas=p.tiendas(), clasif=p.clasificacion(), arte=arte, cuerpo=cuerpo, otros=otros,
             datos="".join(f"<div><dt>{e(a)}</dt><dd>{e(b)}</dd></div>" for a, b in datos),
             respuestas=parejas(x[clave + "_preguntas"], "div"), enlaces="".join(f'<li><a href="{e(h)}">{e(a)}</a></li>' for a, h in enlaces),
             ld=json.dumps(ld, ensure_ascii=False).replace("</", "<\\/"))

    with open(os.path.join(AQUI, "producto.html"), encoding="utf-8") as f:
        s = re.sub(r"\[\[(\w+)\]\]", lambda m: v[m.group(1)], f.read())
    destino = os.path.join(WEB, *p.ruta.split("/"), "index.html")
    os.makedirs(os.path.dirname(destino), exist_ok=True)
    with open(destino, "w", encoding="utf-8", newline="\n") as f:
        f.write(s)
    if not os.path.exists(os.path.join(WEB, "img", f"compartir-{clave}-{p.l}.jpg")):
        print("  falta", f"img/compartir-{clave}-{p.l}.jpg")
    print("hecha", p.ruta, len(s) // 1024, "KB")


for clave in HACE:
    construir(clave, textos.ES, tp.ES)
    construir(clave, textos.EN, tp.EN)
