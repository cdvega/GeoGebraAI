/**
 * Presentación de la monotonía en el panel.
 *
 * Solo formatea el informe de `analisis/monotonia.js`: no calcula ni resuelve.
 * Los intervalos se escriben con la misma maquinaria que el dominio
 * (`estructurarConjunto` + `latexDeConjunto` para KaTeX, `formatearConjunto`
 * como texto de reserva). En una función periódica se antepone una cabecera con
 * la vuelta analizada (`Monotonía en (0, 2π):`), porque las condiciones son las
 * de ese periodo.
 */

import { estructurarConjunto, formatearConjunto } from "../analisis/conjuntos.js";
import { latexDeConjunto, latexDeValorCAS } from "./latexConjunto.js";
import { conSangria, conTramos, tramosDeEstructura } from "./lineas.js";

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

    // La línea lleva sus tramos para poder resaltarlos en la gráfica.
    return conTramos(
        {
            latex: `\\text{${config.etiqueta} en } ${latexDeConjunto(estructura)}`,
            texto: `${config.etiqueta} en ${formatearConjunto(condiciones)}.`
        },
        tramosDeEstructura(estructura)
    );
}

/**
 * Cabecera de la vuelta analizada: `Monotonía en (0, 2π):`.
 */
function cabeceraDeVuelta(vuelta) {
    return {
        latex: `\\text{Monotonía en } \\left(0, ${latexDeValorCAS(vuelta)}\\right)\\text{:}`,
        texto: `Monotonía en (0, ${vuelta}):`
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

    const lineas = [
        lineaDeLado(informe.creciente, CRECIENTE),
        lineaDeLado(informe.decreciente, DECRECIENTE)
    ];

    if (informe.vuelta) {
        return [cabeceraDeVuelta(informe.vuelta), ...lineas.map(conSangria)];
    }

    return lineas;
}
