# jmagesp.github.io

La web de jmagesp: Eaglebolt, Modo Avión y Viajes, y ChatMule. HTML, CSS y JavaScript, sin framework, en español e inglés.
Está en https://jmagesp.github.io/

- `fuente/textos.py` tiene los textos y los enlaces, y `fuente/plantilla.html`, la estructura. Después de cambiar algo: `python -X utf8 fuente/construir.py <versión>` (necesita Pillow) y `python -X utf8 fuente/productos.py <versión>`. El número se sube cada vez.
- `juegos/eaglebolt/`, `juegos/modo-avion/`, `apps/chatmule/` y sus versiones de `en/` son la página propia de cada producto. Su texto está en `fuente/textos_productos.py` (los precios, los enlaces y las listas, en `textos.py`) y su estructura, en `fuente/producto.html`; usan `css/producto.css` y `js/producto.js`. Después de cambiar algo: `python -X utf8 fuente/productos.py <versión>`. No necesita Pillow. Las imágenes para compartir son `img/compartir-{eb,ma,cm}-{es,en}.jpg`, de 1200x630.
- `fuente/paginas/` tiene el texto de los manuales, el soporte y la privacidad. Después de cambiarlo: `python -X utf8 fuente/paginas.py`. Genera también `modoavion/` y `privacidad/`, que van a los repositorios `modoavion` y `privacidad`, no a este.
- `distribuciones/` tiene el paquete de ChatMule para Linux. Su nombre está en `DEB`, en `fuente/textos.py`.
- `clasificacion/` y `eaglebolt/clasificacion/` son páginas aparte, escritas a mano. Comparten `clasificacion/clasificacion.css` y `clasificacion/banderas.webp`, y usan las letras de `letras/` y, de `img/`, `marca.svg`, los iconos de los dos juegos, `ma-key-960.webp`, `eb-manual.webp` y `og.jpg`. Al cambiar algo, se sube el número de `?v=` en las dos.
- `sw.js` borra las copias que dejó la web anterior en los navegadores.
- Las letras son Anybody e Inter, con licencia OFL (en `letras/`).
