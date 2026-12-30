# -*- coding: utf-8 -*-
"""Hace index.html y en/index.html a partir de plantilla.html y textos.py.

    python fuente/construir.py [versión]
"""
import datetime
import html
import json
import os
import re
import sys

from PIL import Image

sys.dont_write_bytecode = True
AQUI = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.dirname(AQUI)
sys.path.insert(0, AQUI)
import textos  # noqa: E402
from textos_productos import RUTAS  # noqa: E402

VERSION = sys.argv[1] if len(sys.argv) > 1 else datetime.datetime.now().strftime("%Y%m%d%H%M")
e = html.escape


def tam(ruta):
    return Image.open(os.path.join(WEB, "img", ruta)).size


def tienda(t, clase, enlace, icono, nombre, mini, etiqueta):
    return (f'<a class="tienda {clase}" href="{e(enlace)}"{" download" if clase == "linux" else ""}>'
            f'<svg aria-hidden="true"><use href="#{icono}"/></svg>'
            f'<span><b><span class="oculto">{e(etiqueta)} </span>{nombre}</b> <small>{e(mini)}</small></span> <i class="para">{e(t["para_ti"])}</i></a>')


def construir(t):
    r, es = t["raiz"], t["lang"] == "es"
    v = {k: (x if k.endswith("_video_archivo") else e(x, quote=True)) for k, x in t.items()}
    v["version"] = VERSION
    v.update({f"l_{k}_pagina": r + ruta[t["lang"]] for k, ruta in RUTAS.items()})
    pagina = lambda k: "https://jmagesp.github.io/" + RUTAS[k][t["lang"]]  # noqa: E731
    v["canonica"] = "https://jmagesp.github.io/" + ("" if es else "en/")
    este, otro = ("ES", "EN") if es else ("EN", "ES")
    nombre_otro = "English" if es else "Español"
    a = f'<a href="{"./"}" lang="{t["lang"]}" aria-current="true">{este}</a>'
    b = f'<a href="{t["otro_href"]}" lang="{t["otro_lang"]}" hreflang="{t["otro_lang"]}" aria-label="{nombre_otro}">{otro}</a>'
    v["idiomas"] = a + b if es else b + a
    v["tiendas"] = "\n      ".join([
        tienda(t, "play", t["l_play"], "i-play", "Google Play", t["play_mini"], t["descargar_play"]),
        tienda(t, "ms", t["l_ms"], "i-ms", "Microsoft Store", t["ms_mini"], t["descargar_ms"])])

    # Portada: seis de las capturas de Modo Avión, las mismas de su mano de cartas
    v["mosaico"] = "".join(f'<img src="{r}img/cartas/{f}-{t["lang"]}-300.webp" width="300" height="428" alt="">'
                           for f in ("klondike", "parchis", "bolos", "sudoku", "poker", "topos"))

    # Jefes y aviones: cada uno es un botón de radio con su miniatura y sus datos
    filas = []
    for i, (f, tes, ten) in enumerate(textos.JEFES):
        n, m, alt = tes if es else ten
        w, h = tam(f"jefes/{f}.webp")
        marca = " checked" if f == "dragon" else ""
        filas.append(f'        <label><input type="radio" name="jefe" value="{f}"{marca} data-nombre="{e(n)}" data-mundo="{e(m)}" data-alt="{e(alt)}">'
                     f'<img src="{r}img/jefes/{f}.webp" width="{w}" height="{h}" alt="" loading="lazy"><span class="oculto">{e(n)}</span></label>')
        if marca:
            v["jefe_n"], v["jefe_m"], v["jefe_alt"] = e(n), e(m), e(alt)
    v["jefes"] = "\n".join(filas)

    filas = []
    for i, (f, tes, ten) in enumerate(textos.AVIONES):
        n, arma = tes if es else ten
        w, h = tam(f"aviones/{f}-p.webp")
        marca = " checked" if f == "platillo" else ""
        filas.append(f'        <label><input type="radio" name="avion" value="{f}"{marca} data-nombre="{e(n)}" data-arma="{e(arma)}">'
                     f'<img src="{r}img/aviones/{f}-p.webp" width="{w}" height="{h}" alt="" loading="lazy"><span class="oculto">{e(n)}: {e(arma)}</span></label>')
        if marca:
            v["arma"], v["avion"] = e(arma), e(n)
    v["aviones"] = "\n".join(filas)

    li = '      <li><button type="button" aria-pressed="{p}" data-foto="{f}" data-pie="{pie}"><img src="{r}img/eb-{m}-{l}-720.webp" width="720" height="405" alt="" loading="lazy">{x}<span>{alt}</span></button></li>'
    filas = [li.format(p="true", f="", pie="", r=r, m="dragon", l=t["lang"], alt=e(t["eb_video_t"]), x='<svg aria-hidden="true"><use href="#i-play"/></svg>')]
    for f, pes, pen in textos.CAPTURAS:
        p = e(pes if es else pen)
        filas.append(li.format(p="false", f=f"{r}img/eb-{f}-{t['lang']}-", pie=p, r=r, m=f, l=t["lang"], alt=p, x=""))
    v["tiras"] = "\n".join(filas)

    v["ma_tiendas"] = "\n      ".join([
        tienda(t, "play", t["l_ma_play"], "i-play", "Google Play", t["play_mini"], t["descargar_play"]),
        tienda(t, "ms", t["l_ma_ms"], "i-ms", "Microsoft Store", t["ms_mini"], t["descargar_ms"])])

    # La mano de cartas de Modo Avión: la del centro es la elegida
    filas, centro = [], len(textos.CARTAS) // 2
    for i, (f, tes, ten) in enumerate(textos.CARTAS):
        n, sec = tes if es else ten
        marca = " checked" if i == centro else ""
        base = f"{r}img/cartas/{f}-{t['lang']}"
        filas.append(f'        <label class="carta" style="--d:{i - centro};--a:{abs(i - centro)}"><input type="radio" name="carta" value="{f}"{marca} data-n="{e(n)}" data-s="{e(sec)}">'
                     f'<img src="{base}-600.webp" srcset="{base}-300.webp 300w, {base}-600.webp 600w" sizes="(min-width: 900px) 34vh, 46vw" width="600" height="856" alt="{e(n)}, {e(sec)}" loading="lazy" draggable="false"></label>')
        if marca:
            v["carta_n"], v["carta_s"] = e(n), e(sec)
    v["cartas"] = "\n".join(filas)

    botones, listas = [], []
    for i, ((nes, nen), juegos) in enumerate(textos.SECCIONES):
        n = nes if es else nen
        botones.append(f'        <label><input type="radio" name="seccion" value="{i}"{" checked" if i == 0 else ""}><span>{e(n)} <small>{len(juegos)}</small></span></label>')
        listas.append(f'        <div class="lista"><h3 class="t">{e(n)}</h3><ul>{"".join(f"<li>{e(j[0] if es else j[1])}</li>" for j in juegos)}</ul></div>')
    v["secciones_ma"], v["listas_ma"] = "\n".join(botones), "\n".join(listas)

    filas = [li.format(p="true", f="", pie="", r=r, m="chat", l=t["lang"], alt=e(t["cm_video_t"]), x='<svg aria-hidden="true"><use href="#i-play"/></svg>').replace("img/eb-", "img/cm-")]
    for f, pes, pen in textos.CAPTURAS_CM:
        p = e(pes if es else pen)
        filas.append(li.format(p="false", f=f"{r}img/cm-{f}-{t['lang']}-", pie=p, r=r, m=f, l=t["lang"], alt=p, x="").replace("img/eb-", "img/cm-"))
    v["tiras_cm"] = "\n".join(filas)

    assert os.path.exists(os.path.join(WEB, "distribuciones", textos.DEB)), "falta distribuciones/" + textos.DEB
    v["cm_tiendas"] = "\n      ".join([
        tienda(t, "ms", t["l_cm_ms"], "i-ms", "Microsoft Store", t["ms_mini"], t["descargar_ms"]),
        tienda(t, "linux", t["l_cm_deb"], "i-baja", "Linux (.deb)", t["cm_linux_mini"], t["cm_descargar_linux"])])

    pregs = [p[0] if es else p[1] for p in textos.PREGUNTAS]
    v["indice"] = "\n".join(f'        <label><input type="radio" name="pregunta" value="{i}"{" checked" if i == 0 else ""}><span>{e(p)}</span></label>' for i, (p, x) in enumerate(pregs))
    v["respuestas"] = "\n".join(f'      <div class="respuesta"><h3 class="t">{e(p)}</h3><p>{e(x)}</p></div>' for p, x in pregs)
    v["n_preg"] = str(len(pregs))

    autor = {"@id": "https://jmagesp.github.io/#jmagesp"}
    v["ld"] = json.dumps({
        "@context": "https://schema.org", "@graph": [
            {"@type": "Organization", "@id": "https://jmagesp.github.io/#jmagesp", "name": "jmagesp", "url": "https://jmagesp.github.io/"},
            {"@type": "VideoGame", "name": "Eaglebolt", "description": t["ld_eb"], "url": pagina("eb"),
             "image": "https://jmagesp.github.io/img/eb-portada-1000.webp", "genre": "Shoot 'em up",
             "gamePlatform": ["Android", "Windows"], "operatingSystem": "Android 7+, Windows 10+", "applicationCategory": "GameApplication",
             "playMode": ["SinglePlayer", "CoOp"], "author": autor, "sameAs": [t["l_play"], t["l_ms"]],
             "offers": {"@type": "Offer", "price": "0", "priceCurrency": "EUR", "availability": "https://schema.org/InStock"}},
            {"@type": "VideoGame", "name": t["ma_nombre"], "description": t["ld_ma"], "url": pagina("ma"),
             "image": "https://jmagesp.github.io/img/ma-ventana-960.webp", "genre": ["Puzzle", "Board game", "Card game"],
             "gamePlatform": ["Android", "Windows"], "operatingSystem": "Android 7+, Windows 10+", "applicationCategory": "GameApplication",
             "playMode": ["SinglePlayer", "MultiPlayer"], "numberOfPlayers": {"@type": "QuantitativeValue", "minValue": 1, "maxValue": 4},
             "author": autor, "sameAs": [t["l_ma_play"], t["l_ma_ms"]],
             "offers": {"@type": "Offer", "price": "0", "priceCurrency": "EUR", "availability": "https://schema.org/InStock"}},
            {"@type": "SoftwareApplication", "name": "ChatMule", "description": t["ld_cm"], "url": pagina("cm"),
             "image": f"https://jmagesp.github.io/img/cm-chat-{t['lang']}-1440.webp", "applicationCategory": "CommunicationApplication",
             "operatingSystem": "Windows 10+, Linux (Ubuntu 24.04+)", "author": autor, "sameAs": [t["l_cm_ms"]],
             "downloadUrl": [t["l_cm_ms"], "https://jmagesp.github.io/distribuciones/" + textos.DEB],
             "offers": {"@type": "Offer", "price": "0", "priceCurrency": "EUR", "availability": "https://schema.org/InStock"}},
            {"@type": "FAQPage", "url": v["canonica"] + "#ayuda", "inLanguage": t["lang"], "mainEntity": [
                {"@type": "Question", "name": p, "acceptedAnswer": {"@type": "Answer", "text": x}} for p, x in pregs]}]},
        ensure_ascii=False).replace("</", "<\\/")

    with open(os.path.join(AQUI, "plantilla.html"), encoding="utf-8") as f:
        s = f.read()
    s = re.sub(r"\[\[(\w+)\]\]", lambda m: v[m.group(1)], s)
    destino = os.path.join(WEB, "" if es else "en", "index.html")
    with open(destino, "w", encoding="utf-8", newline="\n") as f:
        f.write(s)
    print("hecho", os.path.relpath(destino, WEB), len(s) // 1024, "KB")


for idioma in (textos.ES, textos.EN):
    construir(idioma)
