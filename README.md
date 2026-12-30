# jmagesp.github.io

La web de jmagesp: Eaglebolt, Modo Avión y Viajes, y ChatMule. HTML, CSS y JavaScript, sin framework, en español e inglés.
Está en https://jmagesp.github.io/

- `fuente/textos.py` tiene los textos y los enlaces, y `fuente/plantilla.html`, la estructura. Después de cambiar algo: `python -X utf8 fuente/construir.py <versión>` (necesita Pillow). El número se sube cada vez.
- `fuente/paginas/` tiene el texto de los manuales, el soporte y la privacidad. Después de cambiarlo: `python -X utf8 fuente/paginas.py`. Genera también `modoavion/` y `privacidad/`, que van a los repositorios `modoavion` y `privacidad`, no a este.
- `distribuciones/` tiene el paquete de ChatMule para Linux. Su nombre está en `DEB`, en `fuente/textos.py`.
- `clasificacion/` y `eaglebolt/clasificacion/` son páginas aparte. Usan `favicon.svg` y, de `img/`, `ma-icon.png`, `eb-icon.png`, `ma-key-960.webp`, `eb-key-960.webp` y `og.jpg`.
- `sw.js` borra las copias que dejó la web anterior en los navegadores.
- Las letras son Anybody e Inter, con licencia OFL (en `letras/`).
