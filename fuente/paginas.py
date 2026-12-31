# -*- coding: utf-8 -*-
"""Viste los manuales, la privacidad y el soporte con el diseño de la web.

    python -X utf8 fuente/paginas.py

Lee las páginas de fuente/paginas/ (copias de las publicadas: ahí se cambia el texto) y las
escribe en la misma dirección que tienen en internet. No toca una palabra del texto ni quita
anclas: cambia los colores y las letras, enseña un idioma cada vez y pone arriba y abajo un
botón para volver al juego o a la app.
"""
import html
import os
import re
import sys

sys.dont_write_bytecode = True
AQUI = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.dirname(AQUI)
FUENTE = os.path.join(AQUI, "paginas")

# destino (la misma dirección que en internet), original, sección de la web, icono y clave
PAGINAS = [
    ("eaglebolt/manual/index.html", "eaglebolt-manual.html", "eaglebolt", "eb-icono.webp", "eb"),
    ("eaglebolt/index.html", "eaglebolt-soporte.html", "eaglebolt", "eb-icono.webp", "eb"),
    ("privacidad/eaglebolt.html", "eaglebolt-privacidad.html", "eaglebolt", "eb-icono.webp", "eb"),
    ("modoavion/manual/index.html", "modoavion-manual.html", "modo-avion", "ma-icono.webp", "ma"),
    ("modoavion/privacidad/index.html", "modoavion-privacidad.html", "modo-avion", "ma-icono.webp", "ma"),
    ("chatmule/manual/index.html", "chatmule-manual.html", "chatmule", "cm-icono.webp", "cm"),
    ("chatmule/privacidad/index.html", "chatmule-privacidad.html", "chatmule", "cm-icono.webp", "cm"),
    ("soporte/index.html", "soporte.html", "ayuda", "marca.svg", "web"),
]
NOMBRE = {
    "eb": {"": "Eaglebolt"},
    "cm": {"": "ChatMule"},
    "web": {"": "jmagesp"},
    "ma": {"": "Airplane Mode & Travel", "es": "Modo Avión y Viajes", "zh": "飞行模式与旅行", "hi": "हवाई जहाज़ मोड और यात्रा",
           "ar": "وضع الطيران والسفر", "fr": "Mode Avion et Voyages", "bn": "বিমান মোড ও ভ্রমণ", "pt": "Modo Avião e Viagens",
           "ru": "«Режим полёта и путешествия»", "id": "Mode Pesawat & Perjalanan"},
}
VOLVER = {"es": "Volver a {}", "en": "Back to {}", "zh": "返回{}", "hi": "{} पर वापस जाएँ", "ar": "العودة إلى {}", "fr": "Retour à {}",
          "bn": "{}-এ ফিরে যান", "pt": "Voltar para {}", "ru": "Назад к игре {}", "id": "Kembali ke {}"}
IDIOMA = {"es": "Español", "en": "English", "zh": "中文", "hi": "हिन्दी", "ar": "العربية", "fr": "Français", "bn": "বাংলা",
          "pt": "Português", "ru": "Русский", "id": "Bahasa Indonesia"}
# Lo que enseñan los buscadores, en las que no lo traían
DESCRIBE = {
    "eaglebolt-manual.html": "Manual de Eaglebolt: controles, mejoras, mundos, jefes, aviones y partidas de dos jugadores.",
    "eaglebolt-soporte.html": "Ayuda de Eaglebolt: compras, devoluciones, partidas por wifi, rendimiento y clasificación mundial.",
    "eaglebolt-privacidad.html": "Política de privacidad de Eaglebolt: qué datos guarda el juego, cuáles envía y cómo borrarlos.",
    "soporte.html": "Soporte de Eaglebolt, Modo Avión y Viajes, y ChatMule: compras, devoluciones, instalación, datos y contacto.",
    "modoavion-manual.html": "Manual de Modo Avión y Viajes: cómo empezar, la versión de prueba, jugar en red y la clasificación.",
    "modoavion-privacidad.html": "Política de privacidad de Modo Avión y Viajes, en diez idiomas.",
}
FLECHA = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'


def lee(ruta):
    with open(ruta, encoding="utf-8", newline="") as f:
        return f.read().replace("\r\n", "\n")


def cambia(s, viejo, nuevo):
    """Un reemplazo que tiene que encontrar justo un sitio: si el original cambia, avisa."""
    assert s.count(viejo) == 1, (viejo[:60], s.count(viejo))
    return s.replace(viejo, nuevo)


def secciones(s, original):
    """Deja cada idioma dentro de su <section class="idioma" id=… lang=…>, sin tocar el texto."""
    if original == "eaglebolt-privacidad.html":
        s = cambia(s, "<main>", '<main>\n<section class="idioma" id="es" lang="es">')
        s = cambia(s, '<hr class="sep">', "</section>")
        s = cambia(s, '<section class="lang-en" lang="en" id="en">', '<section class="idioma" id="en" lang="en">')
        # el título inglés era un h2 porque compartía página con el español
        s = re.sub(r"<h2>(Privacy Policy [^<]*)</h2>", r"<h1>\1</h1>", s, count=1)
    elif original == "eaglebolt-soporte.html":
        s = re.sub(r'<h1>Eaglebolt</h1>\s*<p>Soporte · <a href="#en">Support in English</a></p>\s*', "", s, count=1)
        s = cambia(s, '<h2 id="es">Ayuda</h2>', '<section class="idioma" id="es" lang="es">\n<h1>Eaglebolt: ayuda</h1>')
        s = cambia(s, '<h2 id="en" lang="en">Help</h2>\n<div lang="en">', '</section>\n<section class="idioma" id="en" lang="en">\n<h1>Eaglebolt: help</h1>')
        s = cambia(s, "</div>\n</main>", "</section>\n</main>").replace("<h3>", "<h2>").replace("</h3>", "</h2>")
        s = cambia(s, 'eaglebolt.html">Privacy policy', 'eaglebolt.html#en">Privacy policy')
    else:
        s = re.sub(r'<section (?:class="idioma" )?id="(\w\w)"', r'<section class="idioma" id="\1"', s)
    return s


def viste(destino, original, donde, icono, clave):
    s = lee(os.path.join(FUENTE, original))
    r = "../" * destino.count("/")
    s = secciones(s, original)
    ids = re.findall(r'<section class="idioma" id="(\w\w)"', s)
    assert ids and ids[0] == "es", (original, ids)

    def vuelta(l):
        n = NOMBRE[clave].get(l, NOMBRE[clave][""])
        return f'{r}{"" if l == "es" else "en/"}#{donde}', VOLVER[l].format(n)

    # Cabecera: volver, y los idiomas. Las que traía cada página sobran
    s = re.sub(r'<div class="barra">.*?</div>\s*', "", s, count=1, flags=re.S)
    s = re.sub(r'<header class="barra">.*?</header>\s*', "", s, count=1, flags=re.S)
    s = re.sub(r"(<main>\s*)<nav>.*?</nav>\s*", r"\1", s, count=1, flags=re.S)
    s = re.sub(r'\s*<hr class="separa?">\s*', "\n\n", s)
    textos = "".join(f'<span data-l="{l}" lang="{l}"{"" if l == "es" else " hidden"}>{html.escape(vuelta(l)[1])}</span>' for l in ids)
    pocos = len(ids) == 2
    idiomas = "".join(f'<a href="#{l}" lang="{l}" hreflang="{l}"' + (f' aria-label="{IDIOMA[l]}">{l.upper()}' if pocos else f">{IDIOMA[l]}") + "</a>" for l in ids)
    cab = (f'<header class="cabecera"><a class="volver" href="{vuelta("es")[0]}"><img src="{r}img/{icono}" alt="" width="36" height="36">{FLECHA}{textos}</a>'
           + (f'<nav class="idiomas" aria-label="Idioma / Language">{idiomas}</nav></header>\n' if pocos else f'</header>\n<nav class="idiomas muchos" aria-label="Idioma / Language">{idiomas}</nav>\n'))
    s = re.sub(r"(<body[^>]*>\s*)", lambda m: m.group(1) + cab, s, count=1)

    # Al final de cada idioma, el mismo botón
    trozos, n = re.split(r"(</section>)", s), 0
    for i, t in enumerate(trozos):
        if t == "</section>":
            h, x = vuelta(ids[n])
            trozos[i] = f'  <p class="fin"><a class="boton" href="{h}">{FLECHA}{html.escape(x)}</a></p>\n</section>'
            n += 1
    assert n == len(ids), (original, n)
    s = "".join(trozos)

    # Los enlaces entre páginas de la web, relativos: valen igual en internet y en el ordenador
    s = s.replace("https://jmagesp.github.io/privacidad/eaglebolt.html", f"{r}privacidad/eaglebolt.html")
    s = s.replace("https://jmagesp.github.io/eaglebolt/manual/", f"{r}eaglebolt/manual/")
    s = re.sub(r'href="https://jmagesp\.github\.io/(en/)?"', lambda m: f'href="{r}{m.group(1) or ""}"', s)

    css = lee(os.path.join(FUENTE, "paginas.css")).replace("RAIZ/", r)
    js = lee(os.path.join(FUENTE, "paginas.js"))
    s = re.sub(r"\s*<script>.*?</script>", "", s, flags=re.S)
    s = re.sub(r'\s*<meta name="theme-color"[^>]*>|\s*<link rel="icon"[^>]*>', "", s)
    s = re.sub(r"<style>.*?</style>", lambda m: f'<meta name="theme-color" content="#231f20">\n<link rel="icon" href="{r}img/{icono}">\n'
               f'<script>document.documentElement.classList.add("js")</script>\n<style>\n{css}</style>', s, count=1, flags=re.S)
    if 'name="description"' not in s:
        s = cambia(s, "</title>", f'</title>\n<meta name="description" content="{html.escape(DESCRIBE[original])}">')
    # Las cabeceras de las tablas, dichas como tales para los lectores de pantalla
    s = re.sub(r"<tr>(?:\s*<th>[^\n]*?</th>){2,}\s*</tr>", lambda m: m.group(0).replace("<th>", '<th scope="col">').replace('<th scope="col"></th>', "<td></td>"), s)
    if "viewport-fit" not in s:
        s = cambia(s, "initial-scale=1", "initial-scale=1, viewport-fit=cover")
    s = s.replace("<html ", f'<html data-de="{clave}" ', 1)
    s = cambia(s, "</body>", f"<script>\n{js}</script>\n</body>")

    ruta = os.path.join(WEB, *destino.split("/"))
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    with open(ruta, "w", encoding="utf-8", newline="\n") as f:
        f.write(s)
    print("hecha", destino, len(s) // 1024, "KB", " ".join(ids))


for p in PAGINAS:
    viste(*p)
