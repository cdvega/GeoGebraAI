/**
 * Presentación de las discontinuidades evitables (agujeros) en el panel.
 *
 * Solo formatea el informe de `analisis/agujeros.js`: no calcula. No añade
 * ruido cuando no hay agujeros (devuelve una lista vacía). Las coordenadas se
 * dibujan con KaTeX y el texto queda como reserva.
 *
 * Los agujeros de una función periódica con polos llegan en familia (llevan
 * `periodo`) y se escriben como las familias de inflexión:
 * `x = 1 / 2 π + k π, k ∈ ℤ`.
 *
 * Cada línea lleva `agujero` con su índice en `informe.agujeros`: al pulsarla
 * se destaca en la gráfica el marcador dibujado con ese mismo índice
 * (`geogebra/agujeros.js`).
 */

import { latexDeValorCAS } from "./latexConjunto.js";

function formatearValor(valor) {
    return String(valor ?? "").trim().replace(/−/g, "-").replace(/-/g, "−");
}

function lineaDeAgujero(agujero, indice) {
    const x = formatearValor(agujero.x);
    const y = formatearValor(agujero.y);

    return {
        latex: `\\text{Discontinuidad evitable en } x = ${latexDeValorCAS(agujero.x)}`
            + `\\text{ (agujero en }\\left(${latexDeValorCAS(agujero.x)}, ${latexDeValorCAS(agujero.y)}\\right)\\text{)}`,
        texto: `Discontinuidad evitable en x = ${x} (agujero en (${x}, ${y})).`,
        // Posición en `informe.agujeros`: la misma con la que se dibuja el
        // marcador, para poder destacarlo al pulsar la línea.
        agujero: indice
    };
}

function lineaDeFamilia(agujero, indice) {
    const x = formatearValor(agujero.x);
    const y = formatearValor(agujero.y);
    const periodo = formatearValor(agujero.periodo);

    return {
        latex: `\\text{Discontinuidad evitable en } x = ${latexDeValorCAS(agujero.x)}`
            + ` + k\\,${latexDeValorCAS(agujero.periodo)},\\ k \\in \\mathbb{Z}`
            + `\\text{ (agujero en }\\left(${latexDeValorCAS(agujero.x)}, ${latexDeValorCAS(agujero.y)}\\right)\\text{)}`,
        texto: `Discontinuidad evitable en x = ${x} + k ${periodo}, k ∈ ℤ (agujero en (${x}, ${y})).`,
        agujero: indice
    };
}

/**
 * Convierte el informe en líneas para el panel.
 */
export function lineasDeAgujeros(informe) {
    if (!informe) {
        return [];
    }

    const agujeros = Array.isArray(informe.agujeros) ? informe.agujeros : [];

    if (agujeros.length === 0) {
        return [];
    }

    return agujeros.map((agujero, indice) => (agujero.periodo
        ? lineaDeFamilia(agujero, indice)
        : lineaDeAgujero(agujero, indice)));
}
