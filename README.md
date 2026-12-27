# Juegos de jmagesp

Página web de **Eaglebolt**, **Modo Avión y Viajes** y, próximamente,
**ChatMule**, publicada en <https://jmagesp.github.io/> (en inglés, en
<https://jmagesp.github.io/en/>).

Seis pantallas a pantalla completa, sin apenas desplazarse hacia abajo:
Inicio, Eaglebolt, Modo Avión, Apps (ChatMule), Clasificación (en directo) y
Ayuda. Se pasa de una a otra con el menú, las flechas del teclado, los números
1–6, la rueda del ratón, deslizando el dedo o con un mando.

- `index.html` y `en/index.html`: las dos páginas, **generadas** (no se editan
  a mano).
- `fuente/`: de donde salen.
  - `plantilla.html`: la página, con `[[huecos]]` para los textos y enlaces.
  - `construir_web.py`: los textos en español e inglés, los enlaces de las
    tiendas y los manuales, las capturas de Modo Avión y de ChatMule, y el
    generador.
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
- `chatmule/privacidad/`: la política de privacidad de ChatMule, en español y en
  inglés (`#es`, `#en`; para borrar los datos, `#borrar` y `#delete`). Tiene
  que decir lo mismo que la que enseña el servidor de ChatMule.
- `img/` y `video/`: capturas, iconos y los vídeos (las de ChatMule empiezan
  por `cm-`).

## Cambiar algo

1. Edita `fuente/plantilla.html`, `fuente/construir_web.py`, `css/web.css` o
   `js/`.
2. Desde esta carpeta, genera las páginas con una versión nueva (la fecha
   y una letra):

   ```
   python fuente/construir_web.py . 20261226a
   ```

3. Sube los cambios a `main`: GitHub Pages lo publica solo en un par de
   minutos.
