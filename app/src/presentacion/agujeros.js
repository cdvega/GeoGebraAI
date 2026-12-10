/**
 * Presentación de las discontinuidades evitables (agujeros) en el panel.
 *
 * Solo formatea el informe de `analisis/agujeros.js`: no calcula. No añade
 * ruido cuando no hay agujeros (devuelve una lista vacía). Las coordenadas se
 * dibujan con KaTeX y el texto queda como reserva.
 */

import { latexDeValorCAS } from "./latexConjunto.js";

function formatearValor(valor) {
    return String(valor ?? "").trim().replace(/−/g, "-").replace(/-/g, "−");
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

    return agujeros.map(agujero => {
        const x = formatearValor(agujero.x);
        const y = formatearValor(agujero.y);

        return {
            latex: `\\text{Discontinuidad evitable en } x = ${latexDeValorCAS(agujero.x)}`
                + `\\text{ (agujero en }\\left(${latexDeValorCAS(agujero.x)}, ${latexDeValorCAS(agujero.y)}\\right)\\text{)}`,
            texto: `Discontinuidad evitable en x = ${x} (agujero en (${x}, ${y})).`
        };
    });
}
