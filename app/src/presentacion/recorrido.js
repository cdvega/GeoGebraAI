/**
 * Presentación del recorrido en el panel.
 *
 * Solo formatea el informe de `analisis/recorrido.js`: no calcula. Reutiliza la
 * misma maquinaria que el dominio (`latexDeConjunto` para KaTeX y el texto de
 * reserva del propio informe).
 */

import { latexDeConjunto } from "./latexConjunto.js";
import { familiasEnCotas } from "./lineas.js";

/**
 * Motivos por los que el recorrido no se puede calcular (no es falta de datos
 * del CAS, sino que no hay límites que consultar).
 */
const NO_CALCULABLE = Object.freeze({
    periodica: "Recorrido: no calculable (función periódica u oscilante).",
    oscilante: "Recorrido: no calculable (el límite lateral no existe en un punto del dominio).",
    familia: "Recorrido: no calculable (el dominio excluye infinitos puntos)."
});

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
            return [NO_CALCULABLE[informe.detalle] ?? "Recorrido: indeterminado."];
        default:
            break;
    }

    if (!informe.estructura) {
        return [informe.conjunto
            ? `Recorrido: ${informe.conjunto}`
            : "Recorrido: indeterminado."];
    }

    // Recorrido aproximado (vía numérica, `x/sin(x)`): se marca como tal, pero
    // se puede resaltar igualmente sobre el eje Y (las cotas son números; el
    // panel ya avisa de que son aproximadas).
    const aproximado = informe.aproximado === true;
    const linea = {
        latex: `\\text{Recorrido: } ${latexDeConjunto(informe.estructura)}`
            + (aproximado ? "\\text{ (aprox.)}" : ""),
        texto: `Recorrido: ${informe.conjunto ?? "indeterminado"}${aproximado ? " (aprox.)" : ""}`
    };

    // El recorrido resuelto se puede resaltar sobre el eje Y (salvo con
    // familias en las cotas o en los puntos, que no se pueden situar).
    return [familiasEnCotas(informe.estructura)
        ? linea
        : { ...linea, recorrido: informe.estructura }];
}
