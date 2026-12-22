# Juegos de jmagesp

Página web de **Eaglebolt** y **Modo Avión y Viajes**, publicada en
<https://jmagesp.github.io/> (en inglés, en <https://jmagesp.github.io/en/>).

Cinco pantallas a pantalla completa, sin apenas desplazarse hacia abajo:
Inicio, Eaglebolt, Modo Avión, Clasificación (en directo) y Ayuda. Se pasa de
una a otra con el menú, las flechas del teclado, los números 1–5, la rueda del
ratón, deslizando el dedo o con un mando.

- `index.html` y `en/index.html`: las dos páginas, **generadas** (no se editan
  a mano).
- `fuente/`: de donde salen.
  - `plantilla.html`: la página, con `[[huecos]]` para los textos y enlaces.
  - `construir_web.py`: los textos en español e inglés, los enlaces de las
    tiendas y los manuales, y el generador.
  - `galeria_eb.json` (capturas de Eaglebolt) y `catalogo.json` (los 134
    juegos de Modo Avión y Viajes).
- `css/web.css`: el diseño (colores por pantalla, móvil y ordenador).
- `js/`: módulos de JavaScript.
  - `web.js`: las pantallas, el teclado, el mando y la rueda.
  - `fondo.js`: el cielo animado (WebGL2).
  - `capturas.js`: las capturas, el vídeo y el visor.
  - `ruleta.js`: la ruleta de los 134 juegos.
  - `vivo.js`: la clasificación en directo (con la copia de GitHub si el
    servidor no contesta).
  - `logros.js`: los 14 logros de la web.
  - `sonido.js`: los sonidos (apagados al principio).
- `sw.js` y `manifest.webmanifest`: la web se puede instalar y funciona sin
  conexión una vez vista.
- `404.html`: la página de «no encontrada».
- `clasificacion/` y `eaglebolt/`: la clasificación completa y el manual de
  Eaglebolt.
- `img/` y `video/`: capturas, iconos y el tráiler.

## Cambiar algo

1. Edita `fuente/plantilla.html`, `fuente/construir_web.py`, `css/web.css` o
   `js/`.
2. Desde esta carpeta, genera las páginas con una versión nueva (la fecha
   y una letra):

   ```
   python fuente/construir_web.py . 20261222a
   ```

3. Sube los cambios a `main`: GitHub Pages lo publica solo en un par de
   minutos.
