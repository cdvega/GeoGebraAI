/**
 * Interpretación de las listas de puntos que devuelve el CAS.
 *
 * Algunos comandos (`Extremum`, `InflectionPoint`) responden con un conjunto
 * de puntos:
 *
 *   {(-1, 2 / 3), (1, -2 / 3)}
 *
 * Este módulo los trocea sin calcular nada. Si un elemento no tiene forma de
 * punto, se conserva como texto crudo para que el panel lo muestre tal cual:
 * nunca se inventa un valor ni se lanza una excepción. Lo comparten el
 * análisis de extremos y el de puntos de inflexión.
 */

import { normalizarConjunto } from "./dominio.js";

/**
 * Interpreta "(x, y)" como punto. Devuelve null si no tiene esa forma.
 * Respeta los paréntesis anidados al buscar la coma que separa las
 * coordenadas.
 */
export function interpretarPunto(texto) {
    const limpio = String(texto ?? "").trim();

    if (!limpio.startsWith("(") || !limpio.endsWith(")")) {
        return null;
    }

    const interior = limpio.slice(1, -1).trim();
    const partes = [];
    let profundidad = 0;
    let actual = "";

    for (const caracter of interior) {
        if ("{([".includes(caracter)) {
            profundidad += 1;
        }

        if ("})]".includes(caracter)) {
            profundidad -= 1;
        }

        if (caracter === "," && profundidad === 0) {
            partes.push(actual.trim());
            actual = "";
            continue;
        }

        actual += caracter;
    }

    partes.push(actual.trim());

    if (partes.length !== 2 || partes[0] === "" || partes[1] === "") {
        return null;
    }

    return { x: partes[0], y: partes[1] };
}

/**
 * Convierte un conjunto de puntos del CAS en una lista de puntos.
 *
 *   "{(-1, 2), (1, -2)}" → [{ x: "-1", y: "2" }, { x: "1", y: "-2" }]
 *   "{}"                 → []
 *   "" o "?"             → null   (sin resultado)
 *
 * Un elemento que no sea un punto se devuelve como { crudo }.
 */
export function normalizarPuntos(texto) {
    const elementos = normalizarConjunto(texto);

    if (elementos === null) {
        return null;
    }

    return elementos.map(elemento => {
        const punto = interpretarPunto(elemento);

        return punto ?? { crudo: elemento };
    });
}
