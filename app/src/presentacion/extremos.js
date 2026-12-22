/**
 * Presentación de los extremos en el panel.
 *
 * Solo formatea el informe de `analisis/extremos.js`: no calcula ni clasifica.
 * Cada extremo se escribe en su propia línea con sus coordenadas exactas, como
 * las del resto del panel (`\left(-1, \frac{2}{3}\right)`). Los extremos que son
 * una familia (periódicos, con el parámetro entero) se escriben con `k ∈ ℤ`,
 * sin tratar de clasificarlos ni dibujarlos.
 */

import { latexDeValorCAS } from "./latexConjunto.js";

/** Signo menos tipográfico, coherente con el resto del panel. */
export function formatearValor(valor) {
    return String(valor ?? "").trim().replace(/−/g, "-").replace(/-/g, "−");
}

function formatearPunto(punto) {
    return `(${formatearValor(punto.x)}, ${formatearValor(punto.y)})`;
}

/** Etiqueta de cada extremo; termina en espacio porque precede al punto. */
const ETIQUETAS = Object.freeze({
    maximo: "Máximo en ",
    minimo: "Mínimo en ",
    otro: "Extremo en "
});

function lineaDeExtremo(extremo) {
    if (extremo.crudo !== undefined) {
        return `Extremo en ${extremo.crudo}.`;
    }

    if (extremo.familia) {
        const xLatex = latexDeValorCAS(extremo.x, { conParametros: true });

        if (extremo.y === null || extremo.y === undefined) {
            return {
                latex: `\\text{Extremos en } x = ${xLatex}`,
                texto: `Extremos en x = ${extremo.x}.`,
                // Familia sin ordenada: al señalar se calculará f_1(x) en cada
                // punto de la ventana visible.
                puntos: [{ x: extremo.x, y: null, familia: true }]
            };
        }

        return {
            latex: `\\text{Extremos en } x = ${xLatex},\\ f = ${latexDeValorCAS(extremo.y)}`,
            texto: `Extremos en x = ${extremo.x}, con f = ${formatearValor(extremo.y)}.`,
            // Familia que se señala en la ventana visible al pulsar la línea.
            puntos: [{ x: extremo.x, y: extremo.y, familia: true }]
        };
    }

    const etiqueta = ETIQUETAS[extremo.tipo] ?? ETIQUETAS.otro;

    return {
        latex: `\\text{${etiqueta}}\\left(${latexDeValorCAS(extremo.x)}, ${latexDeValorCAS(extremo.y)}\\right)`,
        texto: `${etiqueta}${formatearPunto(extremo)}.`,
        // Punto que se señala en la gráfica al pulsar la línea del panel.
        puntos: [{ x: extremo.x, y: extremo.y }]
    };
}

/**
 * Convierte el informe en líneas para el panel.
 */
export function lineasDeExtremos(informe) {
    if (!informe) {
        return ["Extremos: sin datos."];
    }

    switch (informe.estado) {
        case "error":
            return ["Extremos: error al consultar el CAS."];
        case "no-disponible":
            return ["Extremos: sin datos (el CAS no está disponible)."];
        case "sin-extremos":
            return ["Sin extremos."];
        default:
            break;
    }

    const extremos = Array.isArray(informe.extremos) ? informe.extremos : [];

    if (extremos.length === 0) {
        return ["Extremos: sin datos."];
    }

    return extremos.map(lineaDeExtremo);
}
