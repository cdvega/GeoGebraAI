/**
 * Utilidades para los textos de expresiones que devuelve el CAS.
 *
 *   · `expresionDe(valor)` → sintaxis de GeoGebra (o null si no es dibujable:
 *     vacío, `?`, infinito o una familia con `k_`).
 *   · `valorNumerico(valor)` → número, para cálculos auxiliares de dibujo
 *     (decidir qué puntos de una familia caen en la ventana visible). No se
 *     usa para el análisis.
 *   · `sustituirK(expresion, valor)` → cambia el parámetro entero (`k_{1}`,
 *     `k`…) por otro texto (`"(0)"`, `"(2)"`…).
 *
 * No decide nada matemático: solo traduce y evalúa texto ya calculado.
 */

import { interpretarTextoCAS } from "../presentacion/casTexto.js";
import { textoGeoGebra } from "./textoGeoGebra.js";

/** Sustituye el parámetro entero (`k_{1}`, `k`…) por `valor`. */
export function sustituirK(expresion, valor) {
    return String(expresion)
        .replace(/k_\{[^}]*\}/g, valor)
        .replace(/\bk\b/g, valor);
}

/**
 * Convierte un valor del CAS en una expresión de GeoGebra. Devuelve null si
 * no es dibujable: vacío, indeterminado, infinito o una familia con `k_`.
 */
export function expresionDe(valor) {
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

/**
 * Convierte un texto del CAS en número (`π`, `1 / 2 π`, `sqrt(2)`). Es un
 * cálculo auxiliar de dibujo; si el texto no tiene forma evaluable devuelve
 * null.
 */
export function valorNumerico(valor) {
    const ast = interpretarTextoCAS(String(valor ?? "").trim());

    return ast === null ? null : evaluarPresentacion(ast);
}

function evaluarPresentacion(nodo) {
    if (!nodo || typeof nodo !== "object") {
        return null;
    }

    switch (nodo.tipo) {
        case "numero": {
            const numero = Number(nodo.texto);

            return Number.isFinite(numero) ? numero : null;
        }

        case "simbolo":
            if (nodo.nombre === "π" || nodo.nombre === "pi") {
                return Math.PI;
            }

            return nodo.nombre === "e" ? Math.E : null;

        case "operacion": {
            const valores = nodo.operandos.map(evaluarPresentacion);

            if (valores.some(elemento => elemento === null)) {
                return null;
            }

            switch (nodo.operador) {
                case "+":
                    return valores.reduce((total, elemento) => total + elemento, 0);
                case "*":
                    return valores.reduce((total, elemento) => total * elemento, 1);
                case "-":
                    return valores.length === 1 ? -valores[0] : valores[0] - valores[1];
                case "/":
                    return valores.length === 2 && valores[1] !== 0
                        ? valores[0] / valores[1]
                        : null;
                case "^":
                    return valores.length === 2 ? valores[0] ** valores[1] : null;
                default:
                    return null;
            }
        }

        case "funcion": {
            const valores = nodo.argumentos.map(evaluarPresentacion);

            if (valores.length !== 1 || valores[0] === null) {
                return null;
            }

            if (nodo.nombre === "sqrt") {
                return Math.sqrt(valores[0]);
            }

            return nodo.nombre === "abs" ? Math.abs(valores[0]) : null;
        }

        default:
            return null;
    }
}
