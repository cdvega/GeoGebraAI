/**
 * Cortes de f_1 con los ejes de coordenadas.
 *
 * El cálculo se delega en el CAS de GeoGebra. Este módulo decide qué preguntar
 * y cómo leer la respuesta; no resuelve ninguna ecuación por su cuenta:
 *
 *   · cortes con el eje x → `Solve(f_1(x) = 0, x)`, que devuelve las raíces
 *     reales como conjunto de condiciones (`{x = -1, x = 1}`);
 *   · corte con el eje y  → `f_1(0)`, el valor de la función en x = 0.
 *
 * Un `f_1(0)` que el CAS devuelve como infinito (`ln(x)` → `-∞`) o como `?`
 * significa que la función no está definida en x = 0: no hay corte con el eje
 * y, y un infinito no se toma como valor.
 *
 * Una respuesta que no se entiende o que el CAS no calcula se presenta como
 * «sin datos» o «indeterminado»; nunca se inventa un valor.
 */

import { VARIABLE } from "../matematicas/index.js";
import { consultarCAS } from "../geogebra/cas.js";
import { normalizarConjunto } from "./dominio.js";
import { valorDeSolucion } from "./conjuntos.js";
import { interpretarResultado } from "./limites.js";

function nombreDeFuncion(id) {
    return `f_${id}`;
}

/**
 * Indica si el texto del CAS es un valor real de la función: no valen «?» ni
 * un infinito (`ln(0)` devuelve `-∞`). Lo clasifica `limites.js`, que
 * comparten fronteras, asíntotas y cortes.
 */
function esValorFinito(valor) {
    const resultado = interpretarResultado(valor);

    return resultado.tipo !== "indeterminado" && resultado.tipo !== "infinito";
}

/**
 * Situación global del informe a partir de la de cada parte.
 */
function estadoFinal(informe) {
    const partes = [informe.cortesXEstado, informe.corteYEstado];

    if (partes.includes("error")) {
        return "error";
    }

    if (partes.includes("no-disponible")) {
        return "no-disponible";
    }

    if (partes.includes("indeterminado")) {
        return "parcial";
    }

    if (informe.cortesX.length === 0 && informe.corteY === null) {
        return "sin-cortes";
    }

    return "ok";
}

/**
 * Analiza los cortes de f_1 con los ejes.
 *
 * Devuelve un informe con:
 *
 *   · estado         → ok | parcial | sin-cortes | no-disponible | error
 *   · cortesX        → valores de x donde f_1 se anula (texto exacto del CAS)
 *   · cortesXEstado  → ok | indeterminado | no-disponible | error
 *   · corteY         → valor de f_1 en x = 0 (texto exacto del CAS) o null
 *   · corteYEstado   → ok | indeterminado | no-disponible | error
 *   · advertencias   → fallos concretos de las consultas
 */
export function analizarCortes(api, modelo, { id = 1 } = {}) {
    const informe = {
        estado: "ok",
        cortesX: [],
        cortesXEstado: "ok",
        corteY: null,
        corteYEstado: "ok",
        advertencias: []
    };

    if (!modelo) {
        informe.estado = "error";
        informe.cortesXEstado = "error";
        informe.corteYEstado = "error";
        informe.advertencias.push({ mensaje: "No hay ningún modelo que analizar." });

        return informe;
    }

    const nombre = nombreDeFuncion(id);

    // Cortes con el eje x: raíces reales de f_1(x) = 0.
    const respuestaX = consultarCAS(api, `Solve(${nombre}(x) = 0, ${VARIABLE})`);

    if (respuestaX.estado === "error" || respuestaX.estado === "no-disponible") {
        informe.cortesXEstado = respuestaX.estado;
        informe.advertencias.push({
            mensaje: respuestaX.mensaje
                ?? "El CAS no ha calculado los cortes con el eje x."
        });
    } else if (respuestaX.estado === "indeterminado") {
        informe.cortesXEstado = "indeterminado";
        informe.advertencias.push({
            mensaje: "El CAS no ha resuelto los cortes con el eje x."
        });
    } else {
        const conjunto = normalizarConjunto(respuestaX.valor);

        if (conjunto === null) {
            informe.cortesXEstado = "indeterminado";
            informe.advertencias.push({
                mensaje: "No se ha entendido la respuesta de Solve para los cortes con el eje x."
            });
        } else {
            informe.cortesX = conjunto
                .map(valorDeSolucion)
                .filter(valor => valor !== "");
        }
    }

    // Corte con el eje y: valor de la función en x = 0.
    const respuestaY = consultarCAS(api, `${nombre}(0)`);

    if (respuestaY.estado === "error" || respuestaY.estado === "no-disponible") {
        informe.corteYEstado = respuestaY.estado;
        informe.advertencias.push({
            mensaje: respuestaY.mensaje
                ?? "El CAS no ha calculado el corte con el eje y."
        });
    } else if (respuestaY.estado === "ok" && esValorFinito(respuestaY.valor)) {
        informe.corteY = respuestaY.valor;
    } else {
        // «?» o un infinito (`ln(0)` → `-∞`) significan que la función no está
        // definida en x = 0: no hay corte con el eje y. No es un fallo del
        // análisis y un infinito no es un valor de la función.
        informe.corteYEstado = "indeterminado";
    }

    informe.estado = estadoFinal(informe);

    return informe;
}
