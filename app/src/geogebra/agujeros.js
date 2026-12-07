/**
 * Dibujo de los agujeros (discontinuidades evitables) de f_1.
 *
 * Cada agujero se marca como un círculo hueco con un punto blanco de fondo,
 * exactamente igual que los extremos no incluidos de las funciones a trozos
 * (`geogebra/extremos.js`): el fondo blanco tapa la curva y el círculo hueco
 * deja ver el «agujero». Se eliminan los marcadores de la pasada anterior antes
 * de redibujar.
 */

import { interpretarTextoCAS } from "../presentacion/casTexto.js";
import { colorear, ejecutar, eliminar } from "./comandos.js";
import { colorFuncion } from "./leyenda.js";
import { textoGeoGebra } from "./textoGeoGebra.js";

const ESTILO_RELLENO = 0;
const ESTILO_HUECO = 2;
const TAMANO_PUNTO = 3;
const COLOR_FONDO = Object.freeze({ rojo: 255, verde: 255, azul: 255 });

let nombresDibujados = [];

function advertir(advertencias, mensaje) {
    advertencias.push({ tipo: "agujeros", mensaje });
}

function expresionDe(valor) {
    const texto = String(valor ?? "").trim();

    if (texto === "" || texto === "?"
        || texto.includes("∞") || texto.includes("k_")) {
        return null;
    }

    const ast = interpretarTextoCAS(texto);

    if (ast === null) {
        return null;
    }

    try {
        return textoGeoGebra(ast);
    } catch (error) {
        return null;
    }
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
        return;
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
}

function dibujarAgujero(api, indice, agujero, color, advertencias) {
    const x = expresionDe(agujero.x);
    const y = expresionDe(agujero.y);

    if (x === null || y === null) {
        return;
    }

    const base = `P_agujero_${indice}`;

    // Fondo blanco relleno debajo, círculo hueco encima.
    crearPunto(api, `${base}_fondo`, x, y, COLOR_FONDO, ESTILO_RELLENO, advertencias);
    crearPunto(api, base, x, y, color, ESTILO_HUECO, advertencias);
}

/**
 * Elimina los agujeros de la ejecución anterior.
 */
export function borrarAgujerosDibujados(api) {
    const nombres = nombresDibujados;

    nombresDibujados = [];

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
export function dibujarAgujeros(api, informe) {
    const advertencias = [];

    borrarAgujerosDibujados(api);

    if (!api || !informe) {
        return { etiquetas: [], advertencias };
    }

    const agujeros = Array.isArray(informe.agujeros) ? informe.agujeros : [];
    const color = colorFuncion(0);

    agujeros.forEach((agujero, indice) => {
        dibujarAgujero(api, indice + 1, agujero, color, advertencias);
    });

    return { etiquetas: [...nombresDibujados], advertencias };
}
