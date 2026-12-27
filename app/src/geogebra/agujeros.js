/**
 * Dibujo de los agujeros (discontinuidades evitables) de f_1.
 *
 * Cada agujero se marca como un círculo hueco con un punto blanco de fondo,
 * exactamente igual que los extremos no incluidos de las funciones a trozos
 * (`geogebra/extremos.js`): el fondo blanco tapa la curva y el círculo hueco
 * deja ver el «agujero». Se eliminan los marcadores de la pasada anterior antes
 * de redibujar.
 *
 * Los agujeros de una función periódica con polos (familia
 * `x = 1 / 2 π + k π`) se dibujan los que caen en la **ventana visible**
 * (`ventanaVisible`), con la abscisa exacta `(<x>) + (<k>) * (<periodo>)`; si
 * la ventana no se puede medir o salen demasiados, no se dibujan y se advierte.
 *
 * Los marcadores se registran por agujero (mismo orden que `informe.agujeros`)
 * para poder destacarlos al pulsar su línea del panel: `destacarAgujero`
 * agranda fondo y círculo hueco (tamaño 3 → 6) y `quitarDestacadoDeAgujeros`
 * devuelve el tamaño normal.
 */

import { colorear, ejecutar, eliminar } from "./comandos.js";
import { expresionDe, valorNumerico } from "./expresiones.js";
import { colorFuncion } from "./leyenda.js";
import { ventanaVisible } from "./ventana.js";

const ESTILO_RELLENO = 0;
const ESTILO_HUECO = 2;
const TAMANO_PUNTO = 3;
const TAMANO_DESTACADO = 6;
const COLOR_FONDO = Object.freeze({ rojo: 255, verde: 255, azul: 255 });
const TOLERANCIA_VENTANA = 1e-9;
const MAXIMO_AGUJEROS = 60;

let nombresDibujados = [];

// Marcadores dibujados por agujero (mismo orden que `informe.agujeros`):
// `marcadoresPorAgujero[i] = [{ fondo, hueco }, …]`. En una familia hay uno
// por cada `k` de la ventana visible.
let marcadoresPorAgujero = [];
let destacados = [];

function advertir(advertencias, mensaje) {
    advertencias.push({ tipo: "agujeros", mensaje });
}

function aplicarComando(api, comando) {
    try {
        api.evalCommand(comando);
    } catch (error) {
        // Los comandos de estilo pueden fallar sin impedir el dibujo.
    }
}

function crearPunto(api, etiqueta, x, y, color, estilo, advertencias) {
    try {
        ejecutar(api, `${etiqueta} = (${x}, ${y})`, "agujero");
    } catch (error) {
        advertir(advertencias, error.message);
        return null;
    }

    nombresDibujados.push(etiqueta);

    try {
        colorear(api, etiqueta, color);
    } catch (error) {
        advertir(advertencias, error.message);
    }

    try {
        api.setLabelVisible(etiqueta, false);
    } catch (error) {
        advertir(advertencias, `No se pudo ocultar el rótulo de «${etiqueta}».`);
    }

    try {
        api.setFixed(etiqueta, true, false);
    } catch (error) {
        advertir(advertencias, `No se pudo fijar «${etiqueta}».`);
    }

    aplicarComando(api, `SetPointStyle(${etiqueta}, ${estilo})`);
    aplicarComando(api, `SetPointSize(${etiqueta}, ${TAMANO_PUNTO})`);

    return etiqueta;
}

function dibujarMarcador(api, indice, x, y, color, advertencias) {
    const base = `P_agujero_${indice}`;

    // Fondo blanco relleno debajo, círculo hueco encima.
    const fondo = crearPunto(api, `${base}_fondo`, x, y, COLOR_FONDO, ESTILO_RELLENO, advertencias);
    const hueco = crearPunto(api, base, x, y, color, ESTILO_HUECO, advertencias);

    if (fondo === null || hueco === null) {
        return null;
    }

    return { fondo, hueco };
}

/**
 * Dibuja los agujeros de una familia (`x = x0 + k · periodo`) que caen en la
 * ventana visible. Devuelve el contador de etiquetas actualizado y los
 * marcadores creados.
 */
function dibujarFamilia(api, agujero, color, contador, advertencias) {
    const x = expresionDe(agujero.x);
    const y = expresionDe(agujero.y);
    const periodo = expresionDe(agujero.periodo);
    const xNumero = valorNumerico(agujero.x);
    const periodoNumero = valorNumerico(agujero.periodo);
    const vacio = { contador, marcadores: [] };

    if (x === null || y === null || periodo === null
        || xNumero === null || periodoNumero === null || periodoNumero <= 0) {
        advertir(advertencias, `No se pudo dibujar el agujero en familia x = ${agujero.x} + k ${agujero.periodo}.`);

        return vacio;
    }

    const ventana = ventanaVisible(api);

    if (ventana === null) {
        advertir(advertencias, `No se pudo medir la ventana visible para dibujar x = ${agujero.x} + k ${agujero.periodo}.`);

        return vacio;
    }

    const kMinimo = Math.ceil(
        (ventana.xMinimo - xNumero) / periodoNumero - TOLERANCIA_VENTANA
    );
    const kMaximo = Math.floor(
        (ventana.xMaximo - xNumero) / periodoNumero + TOLERANCIA_VENTANA
    );
    const total = kMaximo - kMinimo + 1;

    if (total <= 0) {
        return vacio;
    }

    if (total > MAXIMO_AGUJEROS) {
        advertir(advertencias, `Hay ${total} agujeros en la ventana visible (más de ${MAXIMO_AGUJEROS}); no se dibujan.`);

        return vacio;
    }

    const marcadores = [];

    for (let k = kMinimo; k <= kMaximo; k += 1) {
        const abscisa = k === 0
            ? `(${x})`
            : `(${x}) + (${k}) * (${periodo})`;

        contador += 1;
        const marcador = dibujarMarcador(api, contador, abscisa, y, color, advertencias);

        if (marcador !== null) {
            marcadores.push(marcador);
        }
    }

    return { contador, marcadores };
}

/**
 * Elimina los agujeros de la ejecución anterior. El destacado se olvida: los
 * marcadores nuevos nacen con el tamaño normal.
 */
export function borrarAgujerosDibujados(api) {
    const nombres = nombresDibujados;

    nombresDibujados = [];
    marcadoresPorAgujero = [];
    destacados = [];

    if (!api || nombres.length === 0) {
        return;
    }

    let existentes = null;

    try {
        if (typeof api.getAllObjectNames === "function") {
            existentes = new Set(api.getAllObjectNames());
        }
    } catch (error) {
        existentes = null;
    }

    nombres.forEach(nombre => {
        if (existentes === null || existentes.has(nombre)) {
            eliminar(api, nombre);
        }
    });
}

/**
 * Dibuja los agujeros del informe de `analisis/agujeros.js`.
 */
export function dibujarAgujeros(api, informe, opciones = {}) {
    const advertencias = [];
    const { color = colorFuncion(0) } = opciones ?? {};

    borrarAgujerosDibujados(api);

    if (!api || !informe) {
        return { etiquetas: [], advertencias };
    }

    // Las etiquetas llevan un contador corrido (`P_agujero_1`, `P_agujero_2`…)
    // para que los agujeros aislados y los de una familia no choquen.
    const agujeros = Array.isArray(informe.agujeros) ? informe.agujeros : [];
    let contador = 0;

    marcadoresPorAgujero = [];

    agujeros.forEach((agujero, indice) => {
        if (agujero.periodo) {
            const resultado = dibujarFamilia(api, agujero, color, contador, advertencias);

            contador = resultado.contador;
            marcadoresPorAgujero[indice] = resultado.marcadores;
            return;
        }

        const x = expresionDe(agujero.x);
        const y = expresionDe(agujero.y);

        if (x === null || y === null) {
            marcadoresPorAgujero[indice] = [];
            return;
        }

        contador += 1;
        const marcador = dibujarMarcador(api, contador, x, y, color, advertencias);

        marcadoresPorAgujero[indice] = marcador === null ? [] : [marcador];
    });

    return { etiquetas: [...nombresDibujados], advertencias };
}

/**
 * Agranda el marcador del agujero indicado (su índice en `informe.agujeros`):
 * fondo y círculo hueco pasan a `TAMANO_DESTACADO`. En una familia agranda
 * todos los marcadores dibujados en la ventana visible. Antes restaura el
 * destacado anterior y devuelve `{ etiquetas, advertencias }`.
 */
export function destacarAgujero(api, indice) {
    const advertencias = [];

    quitarDestacadoDeAgujeros(api);

    if (!api || typeof indice !== "number") {
        return { etiquetas: [], advertencias };
    }

    const marcadores = marcadoresPorAgujero[indice] ?? [];

    if (marcadores.length === 0) {
        advertir(advertencias, "El agujero no está dibujado en la ventana visible.");

        return { etiquetas: [], advertencias };
    }

    marcadores.forEach(({ fondo, hueco }) => {
        aplicarComando(api, `SetPointSize(${fondo}, ${TAMANO_DESTACADO})`);
        aplicarComando(api, `SetPointSize(${hueco}, ${TAMANO_DESTACADO})`);

        destacados.push(fondo, hueco);
    });

    return { etiquetas: [...destacados], advertencias };
}

/**
 * Devuelve al tamaño normal los marcadores destacados. Si las etiquetas ya no
 * existen (construcción limpiada o redibujada), no se intenta nada.
 */
export function quitarDestacadoDeAgujeros(api) {
    const etiquetas = destacados;

    destacados = [];

    if (!api || etiquetas.length === 0) {
        return;
    }

    let existentes = null;

    try {
        if (typeof api.getAllObjectNames === "function") {
            existentes = new Set(api.getAllObjectNames());
        }
    } catch (error) {
        existentes = null;
    }

    etiquetas.forEach(etiqueta => {
        if (existentes !== null && !existentes.has(etiqueta)) {
            return;
        }

        aplicarComando(api, `SetPointSize(${etiqueta}, ${TAMANO_PUNTO})`);
    });
}
