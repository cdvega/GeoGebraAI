/**
 * Presentación de la monotonía en el panel.
 *
 * Solo formatea el informe de `analisis/monotonia.js`: no calcula ni resuelve.
 * Los intervalos se escriben con la misma maquinaria que el dominio
 * (`estructurarConjunto` + `latexDeConjunto` para KaTeX, `formatearConjunto`
 * como texto de reserva).
 */

import { estructurarConjunto, formatearConjunto } from "../analisis/conjuntos.js";
import { latexDeConjunto } from "./latexConjunto.js";

const CRECIENTE = Object.freeze({
    etiqueta: "Creciente",
    vacio: "Sin intervalos de crecimiento.",
    sinDatos: "Crecimiento: sin datos."
});

const DECRECIENTE = Object.freeze({
    etiqueta: "Decreciente",
    vacio: "Sin intervalos de decrecimiento.",
    sinDatos: "Decrecimiento: sin datos."
});

function lineaDeLado(lado, config) {
    if (!lado || lado.estado !== "ok") {
        return config.sinDatos;
    }

    const condiciones = Array.isArray(lado.condiciones) ? lado.condiciones : [];

    if (condiciones.length === 0) {
        return config.vacio;
    }

    const estructura = estructurarConjunto(condiciones);

    if (estructura === null) {
        // Sin notación de intervalos se muestran las condiciones del CAS.
        return `${config.etiqueta} en ${condiciones.join("  o  ")}.`;
    }

    return {
        latex: `\\text{${config.etiqueta} en } ${latexDeConjunto(estructura)}`,
        texto: `${config.etiqueta} en ${formatearConjunto(condiciones)}.`
    };
}

/**
 * Convierte el informe en líneas para el panel.
 */
export function lineasDeMonotonia(informe) {
    if (!informe) {
        return ["Monotonía: sin datos."];
    }

    switch (informe.estado) {
        case "error":
            return ["Monotonía: error al consultar el CAS."];
        case "no-disponible":
            return ["Monotonía: sin datos (el CAS no está disponible)."];
        case "sin-monotonia":
            return ["Sin intervalos de crecimiento ni decrecimiento."];
        default:
            break;
    }

    return [
        lineaDeLado(informe.creciente, CRECIENTE),
        lineaDeLado(informe.decreciente, DECRECIENTE)
    ];
}
