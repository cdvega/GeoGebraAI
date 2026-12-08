/**
 * Extremos (máximos y mínimos locales) de f_1.
 *
 * El cálculo se delega en el CAS de GeoGebra. Este módulo decide qué preguntar
 * y cómo clasificar la respuesta; no calcula derivadas ni resuelve nada por su
 * cuenta:
 *
 *   · puntos  → `Extremum(f_1)`, que devuelve el conjunto de extremos;
 *   · máximo o mínimo → el signo de la segunda derivada en cada abscisa:
 *                       `f_1''(x0) > 0` → mínimo, `f_1''(x0) < 0` → máximo.
 *
 * Si el CAS no responde, el extremo se muestra sin clasificar; nunca se
 * inventa un valor ni un tipo.
 */

import { consultarCAS } from "../geogebra/cas.js";
import { normalizarPuntos } from "./puntos.js";
import { interpretarResultado } from "./limites.js";
import { normalizarConjunto } from "./dominio.js";
import { valorDeSolucion, ordenarFamilia } from "./conjuntos.js";

function nombreDeFuncion(id) {
    return `f_${id}`;
}

/** Devuelve el valor numérico de un texto del CAS, o null si es simbólico. */
function aNumero(texto) {
    const resultado = interpretarResultado(texto);

    return resultado.tipo === "numero" ? resultado.valor : null;
}

/**
 * Clasifica un extremo según el signo de la segunda derivada en su abscisa.
 * Devuelve "minimo", "maximo" o null si el CAS no lo decide.
 */
function clasificar(api, nombre, x0) {
    const abscisa = String(x0).replace(/−/g, "-");

    const positivo = consultarCAS(api, `${nombre}''(${abscisa}) > 0`);

    if (positivo.estado === "ok" && positivo.valor.toLowerCase() === "true") {
        return "minimo";
    }

    const negativo = consultarCAS(api, `${nombre}''(${abscisa}) < 0`);

    if (negativo.estado === "ok" && negativo.valor.toLowerCase() === "true") {
        return "maximo";
    }

    return null;
}

/**
 * Cuando `Extremum(f_1)` viene vacío (funciones periódicas como sin(x)),
 * obtiene los puntos críticos con `Solve(f_1'(x) = 0, x)`. Solo se añaden las
 * soluciones que son una **familia** (abscisa simbólica con el parámetro
 * entero): un punto crítico numérico podría no ser extremo (f''=0, inflexión),
 * así que esos se dejan para `Extremum`.
 */
function agregarPuntosCriticos(api, nombre, informe) {
    const respuesta = consultarCAS(api, `Solve(${nombre}'(x) = 0, x)`);

    if (respuesta.estado !== "ok") {
        return;
    }

    const conjunto = normalizarConjunto(respuesta.valor);

    if (conjunto === null) {
        return;
    }

    conjunto.forEach(condicion => {
        if (!/^x\s*=/.test(condicion)) {
            return;
        }

        const valorX = valorDeSolucion(condicion);

        if (valorX === "" || aNumero(valorX) !== null) {
            return;
        }

        informe.extremos.push({ familia: true, x: valorX, y: null, tipo: null });
    });
}

/**
 * Analiza los extremos de f_1.
 *
 * Devuelve un informe con:
 *
 *   · estado       → ok | sin-extremos | parcial | no-disponible | error
 *   · extremos     → [{ x, y, tipo }] o [{ crudo, tipo: null }]
 *   · advertencias → fallos concretos de las consultas
 */
export function analizarExtremos(api, modelo, { id = 1 } = {}) {
    const informe = {
        estado: "ok",
        extremos: [],
        advertencias: []
    };

    if (!modelo) {
        informe.estado = "error";
        informe.advertencias.push({ mensaje: "No hay ningún modelo que analizar." });

        return informe;
    }

    const nombre = nombreDeFuncion(id);
    const respuesta = consultarCAS(api, `Extremum(${nombre})`);

    if (respuesta.estado === "error" || respuesta.estado === "no-disponible") {
        informe.estado = respuesta.estado;
        informe.advertencias.push({
            mensaje: respuesta.mensaje
                ?? "El CAS no ha calculado los extremos."
        });

        return informe;
    }

    if (respuesta.estado === "indeterminado") {
        informe.estado = "parcial";
        informe.advertencias.push({
            mensaje: "El CAS no ha resuelto los extremos."
        });

        return informe;
    }

    const puntos = normalizarPuntos(respuesta.valor);

    if (puntos === null) {
        informe.estado = "parcial";
        informe.advertencias.push({
            mensaje: "No se ha entendido la respuesta de Extremum."
        });

        return informe;
    }

    puntos.forEach(punto => {
        if (punto.crudo !== undefined) {
            informe.extremos.push({ crudo: punto.crudo, tipo: null });
            return;
        }

        // Abscisa u ordenada simbólica → familia (extremos periódicos, como
        // los de sin(x)): no es un punto aislado, así que no se clasifica con
        // f'' ni se dibuja. Se presenta como texto, con el parámetro entero al
        // final (`1 / 2 π + k_{1} π`).
        if (aNumero(punto.x) === null || aNumero(punto.y) === null) {
            informe.extremos.push({
                familia: true,
                x: ordenarFamilia(punto.x),
                y: punto.y,
                tipo: null
            });

            return;
        }

        informe.extremos.push({
            x: punto.x,
            y: punto.y,
            tipo: clasificar(api, nombre, punto.x)
        });
    });

    if (informe.extremos.length === 0) {
        agregarPuntosCriticos(api, nombre, informe);
    }

    if (informe.extremos.length === 0) {
        informe.estado = "sin-extremos";
    } else if (informe.advertencias.length > 0) {
        informe.estado = "parcial";
    }

    return informe;
}
