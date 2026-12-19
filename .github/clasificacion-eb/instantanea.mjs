// =============================================================================
//  instantanea.mjs — la copia de la clasificación mundial de Eaglebolt, para
//  cuando el servidor no contesta
// -----------------------------------------------------------------------------
//  En España, durante el fútbol, los operadores cortan direcciones de
//  Cloudflare, también las de workers.dev: la página de la clasificación
//  (jmagesp.github.io/eaglebolt/clasificacion/) no llega al servidor. Esto lo
//  lanza cada 15 minutos el proceso de GitHub Actions de la web
//  (clasificacion-eb.yml, que va en jmagesp.github.io, en .github/workflows),
//  desde GitHub, fuera de España: pide las tres tablas (una por dificultad),
//  cada una con sus periodos, y las deja en un solo archivo. La página lo lee
//  si el servidor no le contesta, y avisa de cuándo es (el campo 'generado').
//
//      node instantanea.mjs <salida.json>
//
//  Va en jmagesp.github.io como .github/clasificacion-eb/instantanea.mjs (esta
//  es la fuente: si se cambia aquí, se copia allí). Es otro proceso y otra rama
//  que la copia de Modo Avión y Viajes (.github/clasificacion/, rama «datos»).
//
//  Para probarla en este ordenador: SERVIDOR=http://127.0.0.1:8797.
//  El archivo: { generado: '<ISO>', tablas: <lo de /v1/tablas>, datos: {
//  'puntos-N|<periodo>': <lo de /v1/tabla> } }, con las 100 primeras filas de
//  cada una (el país lo filtra la página).
// =============================================================================
import { writeFileSync } from 'node:fs';

const SERVIDOR = process.env.SERVIDOR || 'https://eaglebolt-clasificacion.testerjuegos1.workers.dev';
const TABLAS = ['puntos-0', 'puntos-1', 'puntos-2'];     // Fácil, normal y difícil
const PERIODOS = ['todo', 'mes', 'semana'];
const salida = process.argv[2];
if (!salida) {
    console.error('Uso: node instantanea.mjs <salida.json>');
    process.exit(2);
}

// (Tres intentos: un fallo suelto no deja la copia sin hacer.)
async function pedir(ruta) {
    for (let intento = 1; ; ++intento) {
        try {
            const r = await fetch(SERVIDOR + ruta, {
                headers: { 'User-Agent': 'jmagesp-clasificacion-eb-copia' },
                signal: AbortSignal.timeout(20000),
            });
            if (!r.ok) throw new Error(`${ruta}: ${r.status}`);
            return await r.json();
        } catch (e) {
            if (intento >= 3) throw e;
            await new Promise(h => setTimeout(h, 2000 * intento));
        }
    }
}

const tablas = await pedir('/v1/tablas');
if (!Array.isArray(tablas.tablas)) throw new Error('/v1/tablas: sin tablas');
const datos = {};
for (const tabla of TABLAS) {
    for (const periodo of PERIODOS) {
        const r = await pedir(`/v1/tabla?t=${tabla}&n=100&periodo=${periodo}`);
        if (!Array.isArray(r.filas)) throw new Error(`${tabla}|${periodo}: sin filas`);
        datos[`${tabla}|${periodo}`] = r;
    }
}
writeFileSync(salida, JSON.stringify({ generado: new Date().toISOString(), tablas, datos }));
console.log(`Copia hecha: ${Object.keys(datos).length} tablas con su periodo.`);
