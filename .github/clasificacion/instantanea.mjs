// =============================================================================
//  instantanea.mjs — la copia de la clasificación mundial, para cuando el
//  servidor no contesta
// -----------------------------------------------------------------------------
//  En España, durante el fútbol, los operadores cortan direcciones de
//  Cloudflare, también las de workers.dev: la página de la clasificación no
//  llega al servidor. Esto lo lanza cada 15 minutos el proceso de GitHub
//  Actions de la web (clasificacion.yml, que va en jmagesp.github.io, en
//  .github/workflows), desde GitHub, fuera de España: pide todas las tablas,
//  cada una con sus periodos, y las deja en un solo archivo. La página lo lee
//  si el servidor no le contesta, y avisa de cuándo es (el campo 'generado').
//
//      node instantanea.mjs <salida.json>
//
//  Para probarla en este ordenador: SERVIDOR=http://127.0.0.1:8787.
//  El archivo: { generado: '<ISO>', tablas: <lo de /v1/tablas>, datos: {
//  'jugadores|<periodo>': <lo de /v1/jugadores>, '<tabla>|<periodo>': <lo de
//  /v1/tabla> } }, con las 100 primeras filas de cada una.
// =============================================================================
import { writeFileSync } from 'node:fs';

const SERVIDOR = process.env.SERVIDOR || 'https://modoavion-clasificacion.testerjuegos1.workers.dev';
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
                headers: { 'User-Agent': 'jmagesp-clasificacion-copia' },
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
for (const periodo of PERIODOS) datos[`jugadores|${periodo}`] = await pedir(`/v1/jugadores?n=100&periodo=${periodo}`);
for (const { tabla } of tablas.tablas) {
    // (Un reto es de un día: sin periodos.)
    for (const periodo of tabla.startsWith('reto-') ? ['todo'] : PERIODOS) {
        datos[`${tabla}|${periodo}`] = await pedir(`/v1/tabla?t=${encodeURIComponent(tabla)}&n=100&periodo=${periodo}`);
    }
}
writeFileSync(salida, JSON.stringify({ generado: new Date().toISOString(), tablas, datos }));
console.log(`Copia hecha: ${Object.keys(datos).length} tablas con su periodo.`);
