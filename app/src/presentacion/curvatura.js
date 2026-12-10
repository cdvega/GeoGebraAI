/**
 * Presentación de la curvatura en el panel.
 *
 * Solo formatea el informe de `analisis/curvatura.js`: no calcula ni resuelve.
 * La concavidad usa la misma maquinaria que el dominio y la monotonía
 * (`estructurarConjunto` + `latexDeConjunto`, con `formatearConjunto` como
 * texto de reserva) y lleva el signo de la forma entre paréntesis: ⌣
 * (`\smile`) hacia arriba y ⌢ (`\frown`) hacia abajo. Los puntos de
 * inflexión se escriben como los extremos.
 */

import { estructurarConjunto, formatearConjunto } from "../analisis/conjuntos.js";
import { latexDeConjunto, latexDeValorCAS } from "./latexConjunto.js";
import { formatearValor } from "./extremos.js";

const ARRIBA = Object.freeze({
    etiqueta: "Cóncava hacia arriba",
    signo: "⌣",
    latexSigno: "\\smile",
    vacio: "Sin intervalos de concavidad hacia arriba.",
    sinDatos: "Concavidad hacia arriba: sin datos."
});

const ABAJO = Object.freeze({
    etiqueta: "Cóncava hacia abajo",
    signo: "⌢",
    latexSigno: "\\frown",
    vacio: "Sin intervalos de concavidad hacia abajo.",
    sinDatos: "Concavidad hacia abajo: sin datos."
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
        return `${config.etiqueta} (${config.signo}) en ${condiciones.join("  o  ")}.`;
    }

    // El signo va en modo matemático (`\smile` / `\frown`), fuera del
    // `\text{}`, para que KaTeX lo dibuje con su propia fuente.
    return {
        latex: `\\text{${config.etiqueta} } (${config.latexSigno}) \\text{ en } ${latexDeConjunto(estructura)}`,
        texto: `${config.etiqueta} (${config.signo}) en ${formatearConjunto(condiciones)}.`
    };
}

function formatearPunto(punto) {
    return `(${formatearValor(punto.x)}, ${formatearValor(punto.y)})`;
}

/**
 * Línea de un punto de inflexión: las coordenadas se dibujan con KaTeX y el
 * texto queda como reserva. Lo que el CAS devuelve sin forma de punto se deja
 * tal cual.
 */
function lineaDeInflexion(punto) {
    if (punto.crudo !== undefined) {
        return `Punto de inflexión en ${punto.crudo}.`;
    }

    return {
        latex: `\\text{Punto de inflexión en }\\left(${latexDeValorCAS(punto.x)}, ${latexDeValorCAS(punto.y)}\\right)`,
        texto: `Punto de inflexión en ${formatearPunto(punto)}.`
    };
}

function lineasDeInflexion(inflexion) {
    if (!inflexion || inflexion.estado !== "ok") {
        return ["Puntos de inflexión: sin datos."];
    }

    const puntos = Array.isArray(inflexion.puntos) ? inflexion.puntos : [];

    if (puntos.length === 0) {
        return ["Sin puntos de inflexión."];
    }

    return puntos.map(lineaDeInflexion);
}

/**
 * Convierte el informe en líneas para el panel.
 */
export function lineasDeCurvatura(informe) {
    if (!informe) {
        return ["Curvatura: sin datos."];
    }

    switch (informe.estado) {
        case "error":
            return ["Curvatura: error al consultar el CAS."];
        case "no-disponible":
            return ["Curvatura: sin datos (el CAS no está disponible)."];
        case "sin-curvatura":
            return ["Sin intervalos de concavidad ni puntos de inflexión."];
        default:
            break;
    }

    return [
        lineaDeLado(informe.arriba, ARRIBA),
        lineaDeLado(informe.abajo, ABAJO),
        ...lineasDeInflexion(informe.inflexion)
    ];
}
