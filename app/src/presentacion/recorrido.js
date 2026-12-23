/**
 * Presentación del recorrido en el panel.
 *
 * Solo formatea el informe de `analisis/recorrido.js`: no calcula. Reutiliza la
 * misma maquinaria que el dominio (`latexDeConjunto` para KaTeX y el texto de
 * reserva del propio informe).
 */

import { latexDeConjunto } from "./latexConjunto.js";
import { contieneFamilias } from "./lineas.js";

/**
 * Convierte el informe en líneas para el panel.
 */
export function lineasDeRecorrido(informe) {
    if (!informe) {
        return ["Recorrido: sin datos."];
    }

    switch (informe.estado) {
        case "error":
            return ["Recorrido: error al consultar el CAS."];
        case "no-disponible":
            return ["Recorrido: sin datos (el CAS no está disponible)."];
        case "indeterminado":
            return [informe.detalle === "periodica"
                ? "Recorrido: no calculable (función periódica u oscilante)."
                : "Recorrido: indeterminado."];
        default:
            break;
    }

    if (!informe.estructura) {
        return [informe.conjunto
            ? `Recorrido: ${informe.conjunto}`
            : "Recorrido: indeterminado."];
    }

    const linea = {
        latex: `\\text{Recorrido: } ${latexDeConjunto(informe.estructura)}`,
        texto: `Recorrido: ${informe.conjunto ?? "indeterminado"}`
    };

    // El recorrido resuelto (sin familias) se puede resaltar sobre el eje Y.
    return [contieneFamilias(informe.estructura)
        ? linea
        : { ...linea, recorrido: informe.estructura }];
}
