/**
 * Resaltado de tramos (intervalos) del análisis en la vista gráfica.
 *
 * Al pulsar en el panel una línea de intervalo (`Creciente en …`, `Cóncava
 * hacia arriba (⌣) en …`), la parte de la curva correspondiente se señala
 * con un **trazo más grueso**: una función nativa por tramo,
 *
 *     t_1(x) = If(0 < x < 1, f_1(x))
 *
 * con la misma condición de intervalo que usan las funciones a trozos
 * (`If` y desigualdades encadenadas) y el color de `f_1`. Un tramo que cubre
 * toda la recta se dibuja como `t_1(x) = f_1(x)`. Las cotas se escriben con
 * `expresionDe`; si alguna no es dibujable (una familia con `k`), el tramo se
 * omite con una advertencia: nunca se inventa una condición.
 *
 * Los tramos los borra `borrarResaltado` (`resaltado.js`), que es quien
 * garantiza que solo hay un resaltado a la vez (puntos o tramos).
 */

import { colorear, ejecutar, eliminar } from "./comandos.js";
import { expresionDe } from "./expresiones.js";
import { colorFuncion } from "./leyenda.js";

// Por defecto el tramo engrosa f_1; el panel puede indicar otra función con
// `opciones.nombre` (función analizada) y `opciones.color` (el de su curva).
const NOMBRE_FUNCION = "f_1";

// Trazo claramente más grueso que la curva (grosor por defecto del applet).
const GROSOR = 9;

let nombresDibujados = [];

function advertir(advertencias, mensaje) {
    advertencias.push({ tipo: "tramos", mensaje });
}

/** Operador de GeoGebra de una cota, con `x` a la izquierda. */
function operador(cota, esInferior) {
    if (esInferior) {
        return cota.incluido ? ">=" : ">";
    }

    return cota.incluido ? "<=" : "<";
}

/**
 * Condición de GeoGebra de un tramo (`-1 <= x < 1`, `x > 0`, `x <= 2`).
 *
 * Devuelve `{ ok: true, condicion }`, con `condicion` null si el tramo cubre
 * toda la recta, o `{ ok: false }` (con la advertencia ya anotada) si alguna
 * cota no se puede escribir en sintaxis de GeoGebra.
 */
function condicionDeTramo(tramo, advertencias) {
    const inferior = tramo?.inferior ?? null;
    const superior = tramo?.superior ?? null;

    const textoInferior = inferior === null ? null : expresionDe(inferior.valor);
    const textoSuperior = superior === null ? null : expresionDe(superior.valor);

    if (inferior !== null && textoInferior === null) {
        advertir(advertencias, `No se puede dibujar el tramo: la cota ${inferior.valor} no es una expresión dibujable.`);

        return { ok: false };
    }

    if (superior !== null && textoSuperior === null) {
        advertir(advertencias, `No se puede dibujar el tramo: la cota ${superior.valor} no es una expresión dibujable.`);

        return { ok: false };
    }

    if (textoInferior === null && textoSuperior === null) {
        return { ok: true, condicion: null };
    }

    if (textoInferior === null) {
        return {
            ok: true,
            condicion: `x ${operador(superior, false)} (${textoSuperior})`
        };
    }

    if (textoSuperior === null) {
        return {
            ok: true,
            condicion: `x ${operador(inferior, true)} (${textoInferior})`
        };
    }

    // Desigualdad encadenada, admitida por GeoGebra: -1 < x < 1.
    return {
        ok: true,
        condicion: `(${textoInferior}) ${inferior.incluido ? "<=" : "<"} x ${superior.incluido ? "<=" : "<"} (${textoSuperior})`
    };
}

/**
 * Crea la función del tramo y la estiliza. Si falla la creación, no se añade
 * nada; si falla un comando cosmético, el tramo se conserva y se advierte.
 * Devuelve su etiqueta o null.
 */
function crearTramo(api, etiqueta, condicion, color, advertencias, nombre = NOMBRE_FUNCION) {
    const funcion = `${nombre}(x)`;
    const cuerpo = condicion === null ? funcion : `If(${condicion}, ${funcion})`;

    // Como las demás funciones de la escena: definición con etiqueta propia.
    try {
        ejecutar(api, `${etiqueta}(x) = ${cuerpo}`, "tramo");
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
        api.setLineThickness(etiqueta, GROSOR);
    } catch (error) {
        advertir(advertencias, `No se pudo engrosar el tramo «${etiqueta}»: ${error.message}`);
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

    return etiqueta;
}

/**
 * Elimina los tramos dibujados en la pasada anterior. Si la construcción se
 * ha limpiado, los nombres ya no existen y no se intenta borrarlos.
 */
export function borrarTramos(api) {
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

    [...nombres].reverse().forEach(nombre => {
        if (existentes === null || existentes.has(nombre)) {
            eliminar(api, nombre);
        }
    });
}

/**
 * Dibuja un tramo por intervalo recibido (`{ inferior, superior }`, con las
 * cotas del CAS `{ valor, incluido }` o null). Devuelve `{ etiquetas,
 * advertencias }`. No borra los tramos anteriores: de eso se encarga
 * `resaltarTramos` (`resaltado.js`).
 */
export function dibujarTramos(api, tramos = [], opciones = {}) {
    const advertencias = [];
    const { nombre = NOMBRE_FUNCION, color = colorFuncion(0) } = opciones ?? {};

    if (!api || !Array.isArray(tramos)) {
        return { etiquetas: [], advertencias };
    }

    let contador = 0;

    tramos.forEach(tramo => {
        const { ok, condicion } = condicionDeTramo(tramo, advertencias);

        if (!ok) {
            return;
        }

        contador += 1;
        crearTramo(api, `t_${contador}`, condicion, color, advertencias, nombre);
    });

    return { etiquetas: [...nombresDibujados], advertencias };
}

